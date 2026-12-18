import type { AudioFileReference } from "./AudioFileReference";
import { normalizeAudioFileUrl } from "./AudioFileReference";
import AudioFormatRegistry from "./AudioFormatRegistry";
import mapWithConcurrency from "./AudioWork";

export interface AudioScanDirectory {
	name: string;
	url: string;
	parentUrl: string | null;
	isLoaded: boolean;
}

export interface AudioScanProgress {
	directories: AudioScanDirectory[];
	files: AudioFileReference[];
	scannedDirectoryCount: number;
	scanErrorCount: number;
}

export interface AudioScanResult {
	directories: AudioScanDirectory[];
	files: AudioFileReference[];
	scanErrorCount: number;
	excluded: boolean;
}

export interface AudioScannerOptions {
	folderName?: string;
	onProgress?: (progress: AudioScanProgress) => void | Promise<void>;
}

const directoryEntryBatchSize = 64;
const fileStatConcurrency = 4;


interface SharedAudioFolderScan {
	promise: Promise<AudioScanResult>;
	listeners: Set<(progress: AudioScanProgress) => void | Promise<void>>;
	listenerTails: Map<(progress: AudioScanProgress) => void | Promise<void>, Promise<void>>;
	directories: Map<string, AudioScanDirectory>;
	files: Map<string, AudioFileReference>;
	scannedDirectoryCount: number;
	scanErrorCount: number;
	hasProgress: boolean;
}

const activeFolderScans = new Map<string, SharedAudioFolderScan>();

export default function scanAudioFolder(
	folderUrl: string,
	options: AudioScannerOptions = {}
): Promise<AudioScanResult> {
	const scanKey = normalizeAudioFileUrl(folderUrl);
	const existingScan = activeFolderScans.get(scanKey);
	if (existingScan) {
		if (options.onProgress) {
			existingScan.listeners.add(options.onProgress);
			if (existingScan.hasProgress) {
				void queueScanProgressListener(
					existingScan,
					options.onProgress,
					createScanProgressSnapshot(existingScan)
				);
			}
		}
		return existingScan.promise;
	}

	const sharedScan: SharedAudioFolderScan = {
		promise: Promise.resolve({
			directories: [],
			files: [],
			scanErrorCount: 0,
			excluded: false
		}),
		listeners: new Set(options.onProgress ? [options.onProgress] : []),
		listenerTails: new Map(),
		directories: new Map(),
		files: new Map(),
		scannedDirectoryCount: 0,
		scanErrorCount: 0,
		hasProgress: false
	};

	const scanPromise = scanAudioFolderInternal(folderUrl, {
		...options,
		onProgress: async (progress) => {
			for (const directory of progress.directories) {
				sharedScan.directories.set(normalizeAudioFileUrl(directory.url), directory);
			}
			for (const file of progress.files) {
				sharedScan.files.set(normalizeAudioFileUrl(file.url), file);
			}
			sharedScan.scannedDirectoryCount = progress.scannedDirectoryCount;
			sharedScan.scanErrorCount = progress.scanErrorCount;
			sharedScan.hasProgress = true;

			await Promise.all(
				Array.from(sharedScan.listeners, (listener) =>
					queueScanProgressListener(sharedScan, listener, progress)
				)
			);
		}
	});

	sharedScan.promise = scanPromise;
	activeFolderScans.set(scanKey, sharedScan);
	void scanPromise.then(
		() => {
			if (activeFolderScans.get(scanKey) === sharedScan) activeFolderScans.delete(scanKey);
		},
		() => {
			if (activeFolderScans.get(scanKey) === sharedScan) activeFolderScans.delete(scanKey);
		}
	);

	return scanPromise;
}

function createScanProgressSnapshot(scan: SharedAudioFolderScan): AudioScanProgress {
	return {
		directories: Array.from(scan.directories.values()),
		files: Array.from(scan.files.values()),
		scannedDirectoryCount: scan.scannedDirectoryCount,
		scanErrorCount: scan.scanErrorCount
	};
}

function queueScanProgressListener(
	scan: SharedAudioFolderScan,
	listener: (progress: AudioScanProgress) => void | Promise<void>,
	progress: AudioScanProgress
): Promise<void> {
	const previous = scan.listenerTails.get(listener) ?? Promise.resolve();
	const next = previous
		.then(() => listener(progress))
		.catch((error) => {
			console.error("Unable to publish audio scan progress", error);
		});
	scan.listenerTails.set(listener, next);
	return next;
}

async function scanAudioFolderInternal(
	folderUrl: string,
	options: AudioScannerOptions
): Promise<AudioScanResult> {
	const excludedFolders = getExcludedFolders();
	if (isExcluded(folderUrl, excludedFolders)) {
		return { directories: [], files: [], scanErrorCount: 0, excluded: true };
	}

	const rootDirectory: AudioScanDirectory = {
		name: options.folderName ?? getDirectoryName(folderUrl),
		url: folderUrl,
		parentUrl: null,
		isLoaded: false
	};
	const rootKey = normalizeAudioFileUrl(folderUrl);
	const directoryQueue = [rootDirectory];
	const directoriesByUrl = new Map<string, AudioScanDirectory>([[rootKey, rootDirectory]]);
	const changedDirectories = new Map<string, AudioScanDirectory>([[rootKey, rootDirectory]]);
	const pendingFiles: AudioFileReference[] = [];
	const scannedDirectories = new Set<string>();
	const scheduledDirectories = new Set<string>([rootKey]);
	const seenFiles = new Set<string>();
	const files: AudioFileReference[] = [];
	let scanErrorCount = 0;

	const emitProgress = async () => {
		if (changedDirectories.size === 0 && pendingFiles.length === 0) return;
		const progress: AudioScanProgress = {
			directories: Array.from(changedDirectories.values()),
			files: pendingFiles.splice(0),
			scannedDirectoryCount: scannedDirectories.size,
			scanErrorCount
		};
		changedDirectories.clear();
		await options.onProgress?.(progress);
	};

	await emitProgress();

	for (let directoryIndex = 0; directoryIndex < directoryQueue.length; directoryIndex += 1) {
		const directory = directoryQueue[directoryIndex];
		const directoryKey = normalizeAudioFileUrl(directory.url);
		if (scannedDirectories.has(directoryKey)) continue;
		scannedDirectories.add(directoryKey);

		let entries: Acode.File[];
		try {
			entries = await acode.fsOperation(directory.url).lsDir();
		} catch (error) {
			console.error("Unable to scan audio directory", directory.url, error);
			if (directoryKey === rootKey) {
				throw new Error("Unable to read the selected music folder.");
			}
			scanErrorCount += 1;
			markDirectoryAndAncestorsUnavailable(directory, directoriesByUrl, changedDirectories);
			await emitProgress();
			await yieldToEventLoop();
			continue;
		}

		for (
			let entryOffset = 0;
			entryOffset < entries.length;
			entryOffset += directoryEntryBatchSize
		) {
			const entryBatch = entries.slice(entryOffset, entryOffset + directoryEntryBatchSize);
			const fileCandidates: AudioFileReference[] = [];

			for (const entry of entryBatch) {
				if (entry.isLink) continue;

				if (entry.isDirectory) {
					if (isExcluded(entry.url, excludedFolders)) continue;
					const childKey = normalizeAudioFileUrl(entry.url);
					if (scheduledDirectories.has(childKey)) continue;

					const childDirectory: AudioScanDirectory = {
						name: entry.name,
						url: entry.url,
						parentUrl: directory.url,
						isLoaded: false
					};
					scheduledDirectories.add(childKey);
					directoriesByUrl.set(childKey, childDirectory);
					changedDirectories.set(childKey, childDirectory);
					directoryQueue.push(childDirectory);
					continue;
				}

				if (!entry.isFile || !AudioFormatRegistry.isSupportedAudioFile(entry.name)) continue;
				const fileKey = normalizeAudioFileUrl(entry.url);
				if (seenFiles.has(fileKey)) continue;
				seenFiles.add(fileKey);
				fileCandidates.push({ name: entry.name, url: entry.url, parentUrl: directory.url });
			}

			const fingerprintedFiles = await mapWithConcurrency(
				fileCandidates,
				fileStatConcurrency,
				readFileFingerprint
			);
			files.push(...fingerprintedFiles);
			pendingFiles.push(...fingerprintedFiles);
			await emitProgress();
			await yieldToEventLoop();
		}

		directory.isLoaded = true;
		changedDirectories.set(directoryKey, directory);
		await emitProgress();
	}

	files.sort((firstFile, secondFile) => {
		const nameOrder = firstFile.name.localeCompare(secondFile.name);
		return nameOrder || normalizeAudioFileUrl(firstFile.url).localeCompare(
			normalizeAudioFileUrl(secondFile.url)
		);
	});

	return {
		directories: Array.from(directoriesByUrl.values()),
		files,
		scanErrorCount,
		excluded: false
	};
}

async function readFileFingerprint(file: AudioFileReference): Promise<AudioFileReference> {
	try {
		const stat = await acode.fsOperation(file.url).stat();
		return {
			...file,
			size: stat.size,
			modifiedDate: stat.modifiedDate,
			statResolved: true
		};
	} catch {
		return { ...file, statResolved: true };
	}
}

function markDirectoryAndAncestorsUnavailable(
	directory: AudioScanDirectory,
	directoriesByUrl: Map<string, AudioScanDirectory>,
	changedDirectories: Map<string, AudioScanDirectory>
): void {
	let currentDirectory: AudioScanDirectory | undefined = directory;
	while (currentDirectory) {
		currentDirectory.isLoaded = false;
		const directoryKey = normalizeAudioFileUrl(currentDirectory.url);
		changedDirectories.set(directoryKey, currentDirectory);
		currentDirectory = currentDirectory.parentUrl
			? directoriesByUrl.get(normalizeAudioFileUrl(currentDirectory.parentUrl))
			: undefined;
	}
}

function getExcludedFolders(): string[] {
	try {
		const value: unknown = acode.require("settings").get("excludeFolders");
		if (typeof value === "string") {
			return value.split(/[\r\n,]+/).map(normalizePath).filter(Boolean);
		}
		if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) {
			return value.map((entry) => normalizePath(entry)).filter(Boolean);
		}
		console.warn("Acode folder exclusions have an unsupported format");
	} catch (error) {
		console.warn("Unable to read Acode folder exclusions", error);
	}

	return [];
}

function isExcluded(url: string, exclusions: string[]): boolean {
	const normalizedUrl = normalizePath(url);
	const path = normalizedUrl.replace(/^[a-z][a-z\d+.-]*:\/\//i, "");
	const finalSegment = path.split("/").filter(Boolean).pop() ?? "";
	const candidates = [normalizedUrl, path, finalSegment, normalizedUrl + "/", path + "/"];
	return exclusions.some((exclusion) =>
		candidates.some((candidate) => globMatches(exclusion, candidate))
	);
}

function normalizePath(path: string): string {
	return path.trim().replace(/\\/g, "/").replace(/\/+$/g, "");
}

function globMatches(pattern: string, value: string): boolean {
	let expression = "^";
	for (let index = 0; index < pattern.length; index += 1) {
		const character = pattern[index];
		if (character === "*" && pattern[index + 1] === "*") {
			if (pattern[index + 2] === "/") {
				expression += "(?:.*/)?";
				index += 2;
			} else {
				expression += ".*";
				index += 1;
			}
		} else if (character === "*") {
			expression += "[^/]*";
		} else if (character === "?") {
			expression += "[^/]";
		} else {
			expression += "\\^$+().|{}[]".includes(character) ? "\\" + character : character;
		}
	}
	return new RegExp(expression + "$").test(value);
}

function getDirectoryName(url: string): string {
	return url.split("/").filter(Boolean).pop() ?? url;
}

function yieldToEventLoop(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}
