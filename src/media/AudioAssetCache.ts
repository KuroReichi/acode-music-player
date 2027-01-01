import { parseBuffer, selectCover } from "music-metadata";
import { getAudioFileCacheKey, normalizeAudioFileUrl } from "./AudioFileReference";
import type { AudioFileReference } from "./AudioFileReference";
import { ConcurrencyLimiter } from "./AudioWork";
import { getAudioMimeType, isPlayableAudioFile } from "./AudioFormatRegistry";
import { createAudioPlaybackSource } from "./AudioPlaybackSource";

export interface AudioMetadataResult {
	title?: string;
	artist?: string;
	album?: string;
	artworkBlob?: Blob;
	warning?: string;
}

export interface AudioSource {
	url: string;
	isObjectUrl: boolean;
	release: () => void;
}

export interface QueueAudioAssetLease {
	assetKey: string;
	release: () => void;
}

export interface PreparedQueueAudioAsset {
	metadata: AudioMetadataResult;
	lease: QueueAudioAssetLease;
}

export interface AudioAssetCacheStats {
	metadataHits: number;
	metadataMisses: number;
	metadataInFlight: number;
	metadataEntries: number;
	metadataBytes: number;
	playbackEntries: number;
	maxPlaybackEntries: number;
	playbackHits: number;
	playbackMisses: number;
	playbackEvictions: number;
	audioFileReads: number;
	libraryPreloadPending: number;
	libraryPreloadInFlight: number;
}

export interface AudioAssetCacheOptions {
	maxPlaybackEntries?: number;
	maxMetadataBytes?: number;
	maxMetadataEntries?: number;
	metadataConcurrency?: number;
}

export type AudioMetadataLoader = (file: AudioFileReference) => Promise<AudioMetadataResult>;

interface PlaybackAssetEntry {
	assetKey: string;
	fileName: string;
	fileUrl: string;
	normalizedUrl: string;
	queueLeaseCount: number;
	playbackReferenceCount: number;
}

interface MetadataCacheEntry {
	fileUrl: string;
	promise: Promise<AudioMetadataResult>;
	byteSize: number | null;
}

const defaultMaxPlaybackEntries = 256;
const defaultMaxMetadataBytes = 32 * 1024 * 1024;
const defaultMaxMetadataEntries = 1024;
const defaultMetadataConcurrency = 1;

export default class AudioAssetCache {
	#metadataEntries = new Map<string, MetadataCacheEntry>();
	#playbackEntries = new Map<string, PlaybackAssetEntry>();
	#latestFingerprints = new Map<string, string>();
	#metadataLimiter: ConcurrencyLimiter;
	#metadataInFlight = 0;
	#generation = 0;
	#metadataHits = 0;
	#metadataMisses = 0;
	#metadataBytes = 0;
	#maxPlaybackEntries: number;
	#maxMetadataBytes: number;
	#maxMetadataEntries: number;
	#libraryPreloadQueue = new Map<string, AudioFileReference>();
	#libraryPreloadActiveKeys = new Set<string>();
	#libraryPreloadInFlight = 0;
	#libraryPreloadConcurrency = 1;
	#playbackHits = 0;
	#playbackMisses = 0;
	#playbackEvictions = 0;
	#audioFileReads = 0;

	constructor(options: AudioAssetCacheOptions = {}) {
		this.#maxPlaybackEntries = getPositiveLimit(
			options.maxPlaybackEntries,
			defaultMaxPlaybackEntries
		);
		this.#maxMetadataBytes = getPositiveLimit(
			options.maxMetadataBytes,
			defaultMaxMetadataBytes
		);
		this.#maxMetadataEntries = getPositiveLimit(
			options.maxMetadataEntries,
			defaultMaxMetadataEntries
		);
		this.#metadataLimiter = new ConcurrencyLimiter(
			options.metadataConcurrency ?? defaultMetadataConcurrency
		);
	}

	async getFileReference(file: AudioFileReference): Promise<AudioFileReference> {
		const hasFingerprint = hasUsableFingerprint(file);
		if (file.statResolved || hasFingerprint || /^https?:\/\//i.test(file.url)) {
			const resolvedFile = { ...file, statResolved: true };
			this.#recordFingerprint(resolvedFile);
			return resolvedFile;
		}

		try {
			const stat = await acode.fsOperation(file.url).stat();
			const resolvedFile = {
				...file,
				size: stat.size,
				modifiedDate: stat.modifiedDate,
				statResolved: true
			};
			this.#recordFingerprint(resolvedFile);
			return resolvedFile;
		} catch {
			return { ...file, statResolved: true };
		}
	}

	async getOrCreateMetadata(
		file: AudioFileReference,
		loader?: AudioMetadataLoader
	): Promise<AudioMetadataResult> {
		const generation = this.#generation;
		const resolvedFile = await this.getFileReference(file);
		if (generation !== this.#generation) {
			throw new Error("The audio cache was cleared while metadata was being resolved.");
		}
		const cacheKey = getAudioFileCacheKey(resolvedFile);
		const cachedEntry = this.#metadataEntries.get(cacheKey);
		if (cachedEntry) {
			this.#metadataHits += 1;
			this.#touchMetadataEntry(cacheKey, cachedEntry);
			return cachedEntry.promise;
		}

		this.#metadataMisses += 1;
		const entry: MetadataCacheEntry = {
			fileUrl: normalizeAudioFileUrl(resolvedFile.url),
			promise: Promise.resolve<AudioMetadataResult>({}),
			byteSize: null
		};
		entry.promise = this.#metadataLimiter.run(async () => {
			try {
				if (loader) return await loader(resolvedFile);
				this.#audioFileReads += 1;
				const audioBytes = await readAudioBytes(resolvedFile);
				return await parseAudioMetadata(resolvedFile, audioBytes);
			} catch (error) {
				console.error("Unable to extract audio metadata", resolvedFile.name, error);
				return { warning: "Audio metadata could not be read." };
			}
		});
		this.#metadataEntries.set(cacheKey, entry);
		this.#metadataInFlight += 1;

		try {
			const metadata = await entry.promise;
			if (generation === this.#generation && this.#metadataEntries.get(cacheKey) === entry) {
				entry.byteSize = estimateMetadataBytes(metadata);
				this.#metadataBytes += entry.byteSize;
				this.#pruneMetadataEntries();
			}
			return metadata;
		} finally {
			this.#metadataInFlight = Math.max(0, this.#metadataInFlight - 1);
		}
	}

	async getFileMetadata(file: AudioFileReference): Promise<AudioMetadataResult> {
		const generation = this.#generation;
		const resolvedFile = await this.getFileReference(file);
		if (generation !== this.#generation) {
			throw new Error("The audio cache was cleared while metadata was being resolved.");
		}
		const cacheKey = getAudioFileCacheKey(resolvedFile);
		const cachedEntry = this.#metadataEntries.get(cacheKey);
		if (cachedEntry) {
			this.#metadataHits += 1;
			this.#touchMetadataEntry(cacheKey, cachedEntry);
			return cachedEntry.promise;
		}

		this.#metadataMisses += 1;
		const entry: MetadataCacheEntry = {
			fileUrl: normalizeAudioFileUrl(resolvedFile.url),
			promise: Promise.resolve<AudioMetadataResult>({}),
			byteSize: null
		};
		entry.promise = this.#metadataLimiter.run(async () => {
			try {
				this.#audioFileReads += 1;
				const audioBytes = await readAudioBytes(resolvedFile);
				return await parseAudioMetadata(resolvedFile, audioBytes);
			} catch (error) {
				console.warn(
					"Unable to read metadata for Queue ordering",
					resolvedFile.name,
					error
				);
				return { warning: "Audio metadata could not be read." };
			}
		});
		this.#metadataEntries.set(cacheKey, entry);
		this.#metadataInFlight += 1;

		try {
			const metadata = await entry.promise;
			if (generation === this.#generation && this.#metadataEntries.get(cacheKey) === entry) {
				entry.byteSize = estimateMetadataBytes(metadata);
				this.#metadataBytes += entry.byteSize;
				this.#pruneMetadataEntries();
			}
			return metadata;
		} finally {
			this.#metadataInFlight = Math.max(0, this.#metadataInFlight - 1);
		}
	}

	async preloadLibraryAsset(file: AudioFileReference): Promise<AudioMetadataResult> {
		const generation = this.#generation;
		try {
			return await this.getOrCreateMetadata(file);
		} catch (error) {
			console.warn("Unable to preload a Library audio asset", file.name, error);
			const resolvedFile = await this.getFileReference(file);
			if (generation !== this.#generation) {
				return { warning: "Audio metadata could not be preloaded." };
			}
			const cacheKey = getAudioFileCacheKey(resolvedFile);
			return this.#storeMetadata(cacheKey, resolvedFile, {
				warning: "Audio metadata could not be preloaded."
			}).promise;
		}
	}

	scheduleLibraryPreload(files: readonly AudioFileReference[]): void {
		for (const file of files) {
			const cacheKey = getAudioFileCacheKey(file);
			if (
				this.#isLibraryAssetReady(cacheKey) ||
				this.#libraryPreloadQueue.has(cacheKey) ||
				this.#libraryPreloadActiveKeys.has(cacheKey)
			) {
				continue;
			}

			this.#libraryPreloadQueue.set(cacheKey, file);
		}

		this.#drainLibraryPreloads();
	}

	async prepareQueueAsset(file: AudioFileReference): Promise<PreparedQueueAudioAsset> {
		if (!isPlayableAudioFile(file.name)) {
			throw new TypeError("The selected audio format is not supported for playback.");
		}

		const generation = this.#generation;
		const resolvedFile = await this.getFileReference(file);
		if (generation !== this.#generation) {
			throw new Error("The audio cache was cleared while the track was being resolved.");
		}
		const cacheKey = getAudioFileCacheKey(resolvedFile);
		this.#libraryPreloadQueue.delete(cacheKey);

		const existingEntry = this.#playbackEntries.get(cacheKey);
		const entry = this.#getOrCreatePlaybackEntry(resolvedFile);
		if (existingEntry) this.#playbackHits += 1;
		else this.#playbackMisses += 1;
		entry.queueLeaseCount += 1;
		this.#touchPlaybackEntry(entry);

		try {
			const metadata = await this.getOrCreateMetadata(resolvedFile);
			if (generation !== this.#generation) {
				throw new Error("The audio cache was cleared while the track was being prepared.");
			}
			this.#prunePlaybackEntries();
			return { metadata, lease: this.#createQueueLease(entry) };
		} catch (error) {
			entry.queueLeaseCount = Math.max(0, entry.queueLeaseCount - 1);
			this.#removeFailedPlaybackEntry(entry);
			this.#prunePlaybackEntries();
			throw error;
		}
	}

	async acquireQueueAsset(file: AudioFileReference): Promise<QueueAudioAssetLease> {
		const preparedAsset = await this.prepareQueueAsset(file);
		return preparedAsset.lease;
	}

	async createPlaybackSource(assetKey: string): Promise<AudioSource> {
		const entry = this.#playbackEntries.get(assetKey);
		if (!entry) throw new Error("The selected audio file is no longer in the Queue.");

		const generation = this.#generation;
		entry.playbackReferenceCount += 1;
		this.#touchPlaybackEntry(entry);

		let source: AudioSource;
		try {
			source = await createAudioPlaybackSource(
				{ name: entry.fileName, url: entry.fileUrl },
				(fileUrl) => {
					this.#audioFileReads += 1;
					return acode.fsOperation(fileUrl).readFile();
				}
			);
			if (generation !== this.#generation || this.#playbackEntries.get(assetKey) !== entry) {
				source.release();
				throw new Error(
					"The audio cache changed while the playback source was being created."
				);
			}
		} catch (error) {
			entry.playbackReferenceCount = Math.max(0, entry.playbackReferenceCount - 1);
			this.#removeFailedPlaybackEntry(entry);
			this.#prunePlaybackEntries();
			throw error;
		}

		let released = false;
		return {
			url: source.url,
			isObjectUrl: source.isObjectUrl,
			release: () => {
				if (released) return;
				released = true;
				source.release();
				entry.playbackReferenceCount = Math.max(0, entry.playbackReferenceCount - 1);
				this.#prunePlaybackEntries();
			}
		};
	}

	invalidateMetadataForFile(fileUrl: string): void {
		const normalizedUrl = normalizeAudioFileUrl(fileUrl);
		this.#removeQueuedLibraryPreloads(
			(file) => normalizeAudioFileUrl(file.url) === normalizedUrl
		);
		this.#removeMetadataEntries((entry) => entry.fileUrl === normalizedUrl);
		this.#removeUnownedPlaybackEntries((entry) => entry.normalizedUrl === normalizedUrl);
	}

	invalidateMetadataForFolder(folderUrl: string): void {
		const normalizedFolderUrl = normalizeAudioFileUrl(folderUrl);
		this.#removeQueuedLibraryPreloads((file) =>
			isWithinFolder(normalizeAudioFileUrl(file.url), normalizedFolderUrl)
		);
		this.#removeMetadataEntries((entry) => isWithinFolder(entry.fileUrl, normalizedFolderUrl));
		this.#removeUnownedPlaybackEntries((entry) =>
			isWithinFolder(entry.normalizedUrl, normalizedFolderUrl)
		);
		for (const normalizedUrl of this.#latestFingerprints.keys()) {
			if (isWithinFolder(normalizedUrl, normalizedFolderUrl)) {
				this.#latestFingerprints.delete(normalizedUrl);
			}
		}
	}

	getStats(): AudioAssetCacheStats {
		return {
			metadataHits: this.#metadataHits,
			metadataMisses: this.#metadataMisses,
			metadataInFlight: this.#metadataInFlight,
			metadataEntries: this.#metadataEntries.size,
			metadataBytes: this.#metadataBytes,
			playbackEntries: this.#playbackEntries.size,
			maxPlaybackEntries: this.#maxPlaybackEntries,
			playbackHits: this.#playbackHits,
			playbackMisses: this.#playbackMisses,
			playbackEvictions: this.#playbackEvictions,
			audioFileReads: this.#audioFileReads,
			libraryPreloadPending: this.#libraryPreloadQueue.size,
			libraryPreloadInFlight: this.#libraryPreloadInFlight
		};
	}

	#recordFingerprint(file: AudioFileReference): void {
		if (!hasUsableFingerprint(file)) return;
		const normalizedUrl = normalizeAudioFileUrl(file.url);
		const fingerprint = `${file.size}:${file.modifiedDate}`;
		const previousFingerprint = this.#latestFingerprints.get(normalizedUrl);
		if (previousFingerprint && previousFingerprint !== fingerprint) {
			this.invalidateMetadataForFile(file.url);
		}
		this.#latestFingerprints.set(normalizedUrl, fingerprint);
	}

	#getOrCreatePlaybackEntry(file: AudioFileReference): PlaybackAssetEntry {
		const assetKey = getAudioFileCacheKey(file);
		let entry = this.#playbackEntries.get(assetKey);
		if (!entry) {
			entry = {
				assetKey,
				fileName: file.name,
				fileUrl: file.url,
				normalizedUrl: normalizeAudioFileUrl(file.url),
				queueLeaseCount: 0,
				playbackReferenceCount: 0
			};
			this.#playbackEntries.set(assetKey, entry);
		}
		return entry;
	}

	#storeMetadata(
		cacheKey: string,
		file: AudioFileReference,
		metadata: AudioMetadataResult
	): MetadataCacheEntry {
		const existingEntry = this.#metadataEntries.get(cacheKey);
		if (existingEntry) return existingEntry;

		const byteSize = estimateMetadataBytes(metadata);
		const entry: MetadataCacheEntry = {
			fileUrl: normalizeAudioFileUrl(file.url),
			promise: Promise.resolve(metadata),
			byteSize
		};
		this.#metadataEntries.set(cacheKey, entry);
		this.#metadataBytes += byteSize;
		this.#pruneMetadataEntries();
		return entry;
	}

	#createQueueLease(entry: PlaybackAssetEntry): QueueAudioAssetLease {
		let released = false;
		return {
			assetKey: entry.assetKey,
			release: () => {
				if (released) return;
				released = true;
				entry.queueLeaseCount = Math.max(0, entry.queueLeaseCount - 1);
				this.#prunePlaybackEntries();
			}
		};
	}

	#touchMetadataEntry(cacheKey: string, entry: MetadataCacheEntry): void {
		if (this.#metadataEntries.get(cacheKey) !== entry) return;
		this.#metadataEntries.delete(cacheKey);
		this.#metadataEntries.set(cacheKey, entry);
	}

	#touchPlaybackEntry(entry: PlaybackAssetEntry): void {
		if (this.#playbackEntries.get(entry.assetKey) !== entry) return;
		this.#playbackEntries.delete(entry.assetKey);
		this.#playbackEntries.set(entry.assetKey, entry);
	}

	#pruneMetadataEntries(): void {
		while (
			this.#metadataBytes > this.#maxMetadataBytes ||
			this.#metadataEntries.size > this.#maxMetadataEntries
		) {
			const oldestResolved = Array.from(this.#metadataEntries.entries()).find(
				([, entry]) => entry.byteSize !== null
			);
			if (!oldestResolved) return;
			this.#removeMetadataEntry(oldestResolved[0], oldestResolved[1]);
		}
	}

	#removeMetadataEntries(matches: (entry: MetadataCacheEntry) => boolean): void {
		for (const [cacheKey, entry] of this.#metadataEntries) {
			if (matches(entry)) this.#removeMetadataEntry(cacheKey, entry);
		}
	}

	#removeMetadataEntry(cacheKey: string, entry: MetadataCacheEntry): void {
		if (this.#metadataEntries.get(cacheKey) !== entry) return;
		this.#metadataEntries.delete(cacheKey);
		if (entry.byteSize !== null) {
			this.#metadataBytes = Math.max(0, this.#metadataBytes - entry.byteSize);
		}
	}

	#removeUnownedPlaybackEntries(matches: (entry: PlaybackAssetEntry) => boolean): void {
		for (const entry of this.#playbackEntries.values()) {
			if (
				matches(entry) &&
				entry.queueLeaseCount === 0 &&
				entry.playbackReferenceCount === 0
			) {
				this.#removePlaybackEntry(entry);
			}
		}
	}

	#removeFailedPlaybackEntry(entry: PlaybackAssetEntry): void {
		if (entry.queueLeaseCount === 0 && entry.playbackReferenceCount === 0) {
			this.#removePlaybackEntry(entry);
		}
	}

	#removePlaybackEntry(entry: PlaybackAssetEntry, wasEvicted = false): void {
		if (this.#playbackEntries.get(entry.assetKey) !== entry) return;
		this.#playbackEntries.delete(entry.assetKey);
		if (wasEvicted) this.#playbackEvictions += 1;
	}

	#prunePlaybackEntries(): void {
		while (this.#playbackEntries.size > this.#maxPlaybackEntries) {
			const oldestEvictable = Array.from(this.#playbackEntries.values()).find(
				(entry) => entry.queueLeaseCount === 0 && entry.playbackReferenceCount === 0
			);
			if (!oldestEvictable) break;
			this.#removePlaybackEntry(oldestEvictable, true);
		}
	}

	#isLibraryAssetReady(cacheKey: string): boolean {
		const metadataEntry = this.#metadataEntries.get(cacheKey);
		return Boolean(metadataEntry);
	}

	#removeQueuedLibraryPreloads(matches: (file: AudioFileReference) => boolean): void {
		for (const [cacheKey, file] of this.#libraryPreloadQueue) {
			if (matches(file)) this.#libraryPreloadQueue.delete(cacheKey);
		}
	}

	#drainLibraryPreloads(): void {
		while (
			this.#libraryPreloadInFlight < this.#libraryPreloadConcurrency &&
			this.#libraryPreloadQueue.size > 0
		) {
			const nextJob = this.#libraryPreloadQueue.entries().next().value as
				[string, AudioFileReference] | undefined;
			if (!nextJob) return;

			const [cacheKey, file] = nextJob;
			this.#libraryPreloadQueue.delete(cacheKey);

			if (this.#isLibraryAssetReady(cacheKey)) continue;

			const generation = this.#generation;
			this.#libraryPreloadInFlight += 1;
			this.#libraryPreloadActiveKeys.add(cacheKey);
			void this.preloadLibraryAsset(file)
				.catch((error) => {
					console.warn("Unable to preload a Library audio asset", file.name, error);
				})
				.finally(() => {
					if (generation !== this.#generation) return;
					this.#libraryPreloadInFlight = Math.max(0, this.#libraryPreloadInFlight - 1);
					this.#libraryPreloadActiveKeys.delete(cacheKey);
					this.#drainLibraryPreloads();
				});
		}
	}

	clear(): void {
		this.#generation += 1;
		this.#metadataEntries.clear();
		this.#playbackEntries.clear();
		this.#latestFingerprints.clear();
		this.#libraryPreloadQueue.clear();
		this.#libraryPreloadActiveKeys.clear();
		this.#metadataInFlight = 0;
		this.#metadataHits = 0;
		this.#metadataMisses = 0;
		this.#metadataBytes = 0;
		this.#libraryPreloadInFlight = 0;
		this.#playbackHits = 0;
		this.#playbackMisses = 0;
		this.#playbackEvictions = 0;
		this.#audioFileReads = 0;
	}
}

export const audioAssetCache = new AudioAssetCache();

export function getAudioAssetCacheStats(): AudioAssetCacheStats {
	return audioAssetCache.getStats();
}

async function readAudioBytes(file: AudioFileReference): Promise<Uint8Array> {
	const fileData: unknown = await acode.fsOperation(file.url).readFile();
	if (fileData instanceof ArrayBuffer) return new Uint8Array(fileData);
	if (ArrayBuffer.isView(fileData) && fileData.buffer instanceof ArrayBuffer) {
		return new Uint8Array(fileData.buffer, fileData.byteOffset, fileData.byteLength);
	}
	throw new TypeError("Acode returned an unsupported audio file data format.");
}

async function parseAudioMetadata(
	file: AudioFileReference,
	audioBytes: Uint8Array
): Promise<AudioMetadataResult> {
	try {
		const metadata = await parseBuffer(audioBytes, {
			path: file.name,
			size: audioBytes.byteLength,
			mimeType: getAudioMimeType(file.name)
		});
		const result: AudioMetadataResult = {
			title: getUsableText(metadata.common.title),
			artist: getUsableText(metadata.common.artist),
			album: getUsableText(metadata.common.album)
		};

		try {
			const picture = selectCover(metadata.common.picture);
			const artworkMimeType = getArtworkMimeType(picture?.format);
			if (
				!picture ||
				!artworkMimeType ||
				!(picture.data instanceof Uint8Array) ||
				picture.data.byteLength === 0
			) {
				return result;
			}

			const artworkBytes = new Uint8Array(picture.data.byteLength);
			artworkBytes.set(picture.data);
			result.artworkBlob = new Blob([artworkBytes.buffer], { type: artworkMimeType });
		} catch (artworkError) {
			console.error("Unable to extract embedded artwork", file.name, artworkError);
			result.warning = "Embedded artwork could not be read.";
		}

		return result;
	} catch (error) {
		console.error("Unable to extract audio metadata", file.name, error);
		return { warning: "Audio metadata could not be read." };
	}
}

function hasUsableFingerprint(file: AudioFileReference): boolean {
	return Number.isFinite(file.size) && Number.isFinite(file.modifiedDate);
}

function estimateMetadataBytes(metadata: AudioMetadataResult): number {
	return (
		(metadata.title?.length ?? 0) * 2 +
		(metadata.artist?.length ?? 0) * 2 +
		(metadata.album?.length ?? 0) * 2 +
		(metadata.warning?.length ?? 0) * 2 +
		(metadata.artworkBlob?.size ?? 0)
	);
}

function isWithinFolder(fileUrl: string, folderUrl: string): boolean {
	return (
		fileUrl === folderUrl ||
		fileUrl.startsWith(folderUrl.endsWith("/") ? folderUrl : `${folderUrl}/`)
	);
}

function getArtworkMimeType(mimeType: string | undefined): string | null {
	if (!mimeType) return null;
	const normalizedMimeType = mimeType.toLowerCase().split(";")[0].trim();
	return artworkMimeTypes.has(normalizedMimeType) ? normalizedMimeType : null;
}

function getUsableText(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

function getPositiveLimit(value: number | undefined, defaultValue: number): number {
	return Number.isFinite(value) ? Math.max(0, Math.floor(value ?? defaultValue)) : defaultValue;
}

const artworkMimeTypes = new Set([
	"image/avif",
	"image/bmp",
	"image/gif",
	"image/heic",
	"image/heif",
	"image/jpeg",
	"image/png",
	"image/tiff",
	"image/webp"
]);
