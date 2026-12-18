import { audioAssetCache } from "src/media/AudioAssetCache";
import type { AudioFileReference } from "src/media/AudioFileReference";
import { normalizeAudioFileUrl } from "src/media/AudioFileReference";
import { isSupportedAudioFile } from "src/media/AudioFormatRegistry";
import scanAudioFolder from "src/media/AudioScanner";
import type { AudioScanDirectory } from "src/media/AudioScanner";
import mapWithConcurrency from "src/media/AudioWork";
import type { LibraryItem } from "src/types/LibraryItem";
import Database from "./index";

const libraryDatabaseKey = "music-library";
const legacyLibraryStorageKey = "music-player:library:v1";

interface FolderScanResult {
	item: LibraryItem | null;
	audioCount: number;
	errorCount: number;
	excluded: boolean;
}

export default class MusicLibrary {
	#database = new Database();

	load(): LibraryItem[] {
		try {
			const savedItems = this.#database.get(libraryDatabaseKey)?.data;
			if (Array.isArray(savedItems)) return this.#normalizeLibraryItems(savedItems);

			const legacyItems = localStorage.getItem(legacyLibraryStorageKey);
			if (!legacyItems) return [];

			const migratedItems = this.#normalizeLibraryItems(JSON.parse(legacyItems));
			this.save(migratedItems);
			return migratedItems;
		} catch (error) {
			console.error("Unable to load the saved music library", error);
			return [];
		}
	}

	save(items: LibraryItem[]): void {
		this.#database.set(libraryDatabaseKey, items);
	}

	isAudioFile(name: string): boolean {
		return isSupportedAudioFile(name);
	}

	async scanFolder(
		url: string,
		name: string,
		onProgress?: (item: LibraryItem) => void
	): Promise<FolderScanResult> {
		const directoriesByUrl = new Map<string, AudioScanDirectory>();
		const filesByUrl = new Map<string, AudioFileReference>();
		const scanResult = await scanAudioFolder(url, {
			folderName: name,
			onProgress: async (progress) => {
				for (const directory of progress.directories) {
					directoriesByUrl.set(normalizeAudioFileUrl(directory.url), directory);
				}
				for (const file of progress.files) {
					filesByUrl.set(normalizeAudioFileUrl(file.url), file);
				}

				await mapWithConcurrency(progress.files, 4, (file) =>
					audioAssetCache.preloadLibraryAsset(file)
				);

				const progressItem = buildLibraryTree(
					url,
					directoriesByUrl.values(),
					filesByUrl.values()
				);
				if (progressItem) onProgress?.(progressItem);
			}
		});

		if (scanResult.excluded) {
			return { item: null, audioCount: 0, errorCount: 0, excluded: true };
		}

		for (const directory of scanResult.directories) {
			directoriesByUrl.set(normalizeAudioFileUrl(directory.url), directory);
		}
		for (const file of scanResult.files) {
			filesByUrl.set(normalizeAudioFileUrl(file.url), file);
		}

		return {
			item: buildLibraryTree(url, directoriesByUrl.values(), filesByUrl.values()),
			audioCount: scanResult.files.length,
			errorCount: scanResult.scanErrorCount,
			excluded: false
		};
	}

	async toggleFolder(items: LibraryItem[], url: string): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		if (folder.isOpen !== true && folder.isLoaded !== true) {
			audioAssetCache.invalidateMetadataForFolder(folder.url);
			const result = await this.scanFolder(folder.url, folder.name);
			if (!result.item) return this.#removeFolder(items, url);

			const loadedFolder = this.#preserveFolderStates(result.item, folder);
			return this.#replaceFolder(items, url, { ...loadedFolder, isOpen: true });
		}

		return this.#setFolderOpen(items, url, folder.isOpen !== true);
	}

	async refreshFolder(items: LibraryItem[], url: string): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		audioAssetCache.invalidateMetadataForFolder(folder.url);
		const result = await this.scanFolder(folder.url, folder.name);
		if (!result.item) return this.#removeFolder(items, url);

		return this.#replaceFolder(items, url, this.#preserveFolderStates(result.item, folder));
	}

	#normalizeLibraryItems(value: unknown): LibraryItem[] {
		if (!Array.isArray(value)) return [];

		return value.flatMap((entry): LibraryItem[] => {
			if (typeof entry !== "object" || entry === null) return [];

			const item = entry as Partial<LibraryItem>;
			if (
				typeof item.name !== "string" ||
				typeof item.url !== "string" ||
				(item.type !== "file" && item.type !== "folder")
			) {
				return [];
			}

			if (item.type === "folder") {
				const children = this.#normalizeLibraryItems(item.children);
				const isLoaded =
					typeof item.isLoaded === "boolean" ? item.isLoaded : Array.isArray(item.children);
				if (isLoaded && children.length === 0) return [];

				return [
					{
						name: item.name,
						type: "folder",
						url: item.url,
						children,
						isOpen: item.isOpen === true,
						isLoaded
					}
				];
			}

			return this.isAudioFile(item.name)
				? [{
						name: item.name,
						type: "file",
						url: item.url,
						size: Number.isFinite(item.size) ? item.size : undefined,
						modifiedDate: Number.isFinite(item.modifiedDate) ? item.modifiedDate : undefined,
						statResolved: item.statResolved === true || Number.isFinite(item.size)
					}]
				: [];
		});
	}

	#findFolder(items: LibraryItem[], url: string): LibraryItem | null {
		for (const item of items) {
			if (item.type !== "folder") continue;
			if (item.url === url) return item;

			const nestedFolder = this.#findFolder(item.children ?? [], url);
			if (nestedFolder) return nestedFolder;
		}

		return null;
	}

	#preserveFolderStates(item: LibraryItem, previous: LibraryItem): LibraryItem {
		if (item.type !== "folder" || previous.type !== "folder") return item;

		return {
			...item,
			isOpen: previous.isOpen === true,
			children: (item.children ?? []).map((child) => {
				if (child.type !== "folder") return child;
				const previousChild = this.#findFolder(previous.children ?? [], child.url);
				return previousChild ? this.#preserveFolderStates(child, previousChild) : child;
			})
		};
	}

	#replaceFolder(items: LibraryItem[], url: string, replacement: LibraryItem): LibraryItem[] {
		return items.map((item) => {
			if (item.type !== "folder") return item;
			if (item.url === url) return replacement;

			return {
				...item,
				children: this.#replaceFolder(item.children ?? [], url, replacement)
			};
		});
	}

	#removeFolder(items: LibraryItem[], url: string): LibraryItem[] {
		return items.flatMap((item) => {
			if (item.type !== "folder") return [item];
			if (item.url === url) return [];

			const children = this.#removeFolder(item.children ?? [], url);
			if (item.isLoaded === true && children.length === 0) return [];
			return [{ ...item, children }];
		});
	}

	#setFolderOpen(items: LibraryItem[], url: string, isOpen: boolean): LibraryItem[] {
		return items.map((item) => {
			if (item.type !== "folder") return item;
			if (item.url === url) return { ...item, isOpen };

			return {
				...item,
				children: this.#setFolderOpen(item.children ?? [], url, isOpen)
			};
		});
	}
}

function buildLibraryTree(
	rootUrl: string,
	directories: Iterable<AudioScanDirectory>,
	files: Iterable<AudioFileReference>
): LibraryItem | null {
	const foldersByUrl = new Map<string, LibraryItem>();
	const directoryList = Array.from(directories);

	for (const directory of directoryList) {
		foldersByUrl.set(normalizeAudioFileUrl(directory.url), {
			name: directory.name,
			type: "folder",
			url: directory.url,
			children: [],
			isOpen: false,
			isLoaded: directory.isLoaded
		});
	}

	for (const file of files) {
		const parentUrl = file.parentUrl ?? rootUrl;
		const parentFolder = foldersByUrl.get(normalizeAudioFileUrl(parentUrl));
		parentFolder?.children?.push({
			name: file.name,
			type: "file",
			url: file.url,
			size: file.size,
			modifiedDate: file.modifiedDate,
			statResolved: file.statResolved === true
		});
	}

	for (const directory of directoryList.slice(1).reverse()) {
		const directoryUrl = normalizeAudioFileUrl(directory.url);
		const parentUrl = directory.parentUrl;
		if (!parentUrl) continue;

		const childFolder = foldersByUrl.get(directoryUrl);
		if (!childFolder || countAudioFiles(childFolder) === 0) continue;

		const parentFolder = foldersByUrl.get(normalizeAudioFileUrl(parentUrl));
		parentFolder?.children?.push(childFolder);
	}

	const rootFolder = foldersByUrl.get(normalizeAudioFileUrl(rootUrl));
	return rootFolder && countAudioFiles(rootFolder) > 0 ? rootFolder : null;
}

function countAudioFiles(item: LibraryItem): number {
	if (item.type === "file") return 1;
	return (item.children ?? []).reduce((count, child) => count + countAudioFiles(child), 0);
}
