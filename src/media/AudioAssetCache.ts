import { parseBuffer, selectCover } from "music-metadata";
import { getAudioFileCacheKey, normalizeAudioFileUrl } from "./AudioFileReference";
import type { AudioFileReference } from "./AudioFileReference";
import { ConcurrencyLimiter } from "./AudioWork";
import { getAudioMimeType, isPlayableAudioFile } from "./AudioFormatRegistry";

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
	playbackBlobBytes: number;
	queuePinnedBlobBytes: number;
	protectedBlobBytes: number;
	memoryPressure: boolean;
	maxPlaybackBytes: number;
	maxPlaybackEntries: number;
	playbackHits: number;
	playbackMisses: number;
	playbackInFlightJoins: number;
	playbackEvictions: number;
	audioFileReads: number;
	libraryPreloadPending: number;
	libraryPreloadInFlight: number;
}

export interface AudioAssetCacheOptions {
	maxPlaybackBytes?: number;
	maxPlaybackEntries?: number;
	maxMetadataBytes?: number;
	maxMetadataEntries?: number;
	metadataConcurrency?: number;
	sourcePreparationConcurrency?: number;
}

export type AudioMetadataLoader = (file: AudioFileReference) => Promise<AudioMetadataResult>;

type PlaybackAssetSource =
	| { kind: "url"; url: string }
	| { kind: "blob"; blob: Blob };

interface PlaybackAssetEntry {
	assetKey: string;
	fileUrl: string;
	normalizedUrl: string;
	source: PlaybackAssetSource | null;
	preparationPromise: Promise<void> | null;
	queueLeaseCount: number;
	playbackReferenceCount: number;
}

interface MetadataCacheEntry {
	fileUrl: string;
	promise: Promise<AudioMetadataResult>;
	byteSize: number | null;
}

const defaultMaxPlaybackBytes = 128 * 1024 * 1024;
const defaultMaxPlaybackEntries = 256;
const defaultMaxMetadataBytes = 32 * 1024 * 1024;
const defaultMaxMetadataEntries = 1024;
const defaultMetadataConcurrency = 1;
const defaultSourcePreparationConcurrency = 1;

export default class AudioAssetCache {
	#metadataEntries = new Map<string, MetadataCacheEntry>();
	#playbackEntries = new Map<string, PlaybackAssetEntry>();
	#latestFingerprints = new Map<string, string>();
	#metadataLimiter: ConcurrencyLimiter;
	#sourcePreparationLimiter: ConcurrencyLimiter;
	#metadataInFlight = 0;
	#metadataHits = 0;
	#metadataMisses = 0;
	#metadataBytes = 0;
	#maxPlaybackBytes: number;
	#maxPlaybackEntries: number;
	#maxMetadataBytes: number;
	#maxMetadataEntries: number;
	#memoryPressureWarningIssued = false;
	#libraryPreloadQueue = new Map<string, AudioFileReference>();
	#libraryPreloadActiveKeys = new Set<string>();
	#libraryPreloadInFlight = 0;
	#libraryPreloadConcurrency = 1;
	#playbackHits = 0;
	#playbackMisses = 0;
	#playbackInFlightJoins = 0;
	#playbackEvictions = 0;
	#audioFileReads = 0;

	constructor(options: AudioAssetCacheOptions = {}) {
		this.#maxPlaybackBytes = getPositiveLimit(
			options.maxPlaybackBytes,
			defaultMaxPlaybackBytes
		);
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
		this.#sourcePreparationLimiter = new ConcurrencyLimiter(
			options.sourcePreparationConcurrency ?? defaultSourcePreparationConcurrency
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
		const resolvedFile = await this.getFileReference(file);
		const cacheKey = getAudioFileCacheKey(resolvedFile);
		const cachedEntry = this.#metadataEntries.get(cacheKey);
		if (cachedEntry) {
			this.#metadataHits += 1;
			this.#touchMetadataEntry(cacheKey, cachedEntry);
			if (!loader && isPlayableAudioFile(resolvedFile.name)) {
				const playbackEntry = this.#getOrCreatePlaybackEntry(resolvedFile);
				await this.#ensureMetadataAndPlayback(resolvedFile, playbackEntry);
			}
			return cachedEntry.promise;
		}

		this.#metadataMisses += 1;
		if (loader) {
			const entry: MetadataCacheEntry = {
				fileUrl: normalizeAudioFileUrl(resolvedFile.url),
				promise: Promise.resolve<AudioMetadataResult>({}),
				byteSize: null
			};
			entry.promise = this.#metadataLimiter.run(async () => {
				try {
					return await loader(resolvedFile);
				} catch (error) {
					console.error("Unable to extract audio metadata", resolvedFile.name, error);
					return { warning: "Audio metadata could not be read." };
				}
			});
			this.#metadataEntries.set(cacheKey, entry);
			this.#metadataInFlight += 1;
			try {
				const metadata = await entry.promise;
				if (this.#metadataEntries.get(cacheKey) === entry) {
					entry.byteSize = estimateMetadataBytes(metadata);
					this.#metadataBytes += entry.byteSize;
					this.#pruneMetadataEntries();
				}
				return metadata;
			} finally {
				this.#metadataInFlight = Math.max(0, this.#metadataInFlight - 1);
			}
		}

		const playbackEntry = this.#getOrCreatePlaybackEntry(resolvedFile);
		return this.#ensureMetadataAndPlayback(resolvedFile, playbackEntry);
	}

	async getFileMetadata(file: AudioFileReference): Promise<AudioMetadataResult> {
		const resolvedFile = await this.getFileReference(file);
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
				console.warn("Unable to read metadata for Queue ordering", resolvedFile.name, error);
				return { warning: "Audio metadata could not be read." };
			}
		});
		this.#metadataEntries.set(cacheKey, entry);
		this.#metadataInFlight += 1;

		try {
			const metadata = await entry.promise;
			if (this.#metadataEntries.get(cacheKey) === entry) {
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
		try {
			return await this.getOrCreateMetadata(file);
		} catch (error) {
			console.warn("Unable to preload a Library audio asset", file.name, error);
			const resolvedFile = await this.getFileReference(file);
			const cacheKey = getAudioFileCacheKey(resolvedFile);
			return this.#storeMetadata(cacheKey, resolvedFile, {
				warning: "Audio metadata or playback data could not be preloaded."
			}).promise;
		}
	}

	scheduleLibraryPreload(files: readonly AudioFileReference[]): void {
		for (const file of files) {
			const cacheKey = getAudioFileCacheKey(file);
			const entry = this.#playbackEntries.get(cacheKey);
			if (
				this.#isLibraryAssetReady(file, cacheKey) ||
				this.#libraryPreloadQueue.has(cacheKey) ||
				this.#libraryPreloadActiveKeys.has(cacheKey) ||
				entry?.preparationPromise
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

		const resolvedFile = await this.getFileReference(file);
		const cacheKey = getAudioFileCacheKey(resolvedFile);
		this.#libraryPreloadQueue.delete(cacheKey);

		const entry = this.#getOrCreatePlaybackEntry(resolvedFile);
		if (entry.source) this.#playbackHits += 1;
		else if (entry.preparationPromise || this.#libraryPreloadActiveKeys.has(cacheKey)) {
			this.#playbackInFlightJoins += 1;
		} else {
			this.#playbackMisses += 1;
		}
		entry.queueLeaseCount += 1;
		this.#touchPlaybackEntry(entry);

		try {
			const metadata = await this.getOrCreateMetadata(resolvedFile);
			if (!entry.source) throw new Error("The audio source was not prepared for playback.");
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

	createPlaybackSource(assetKey: string): AudioSource {
		const entry = this.#playbackEntries.get(assetKey);
		if (!entry?.source) throw new Error("The audio source has not been prepared for playback.");

		entry.playbackReferenceCount += 1;
		this.#touchPlaybackEntry(entry);

		let url: string;
		let isObjectUrl = false;
		try {
			if (entry.source.kind === "blob") {
				url = URL.createObjectURL(entry.source.blob);
				isObjectUrl = true;
			} else {
				url = entry.source.url;
			}
		} catch (error) {
			entry.playbackReferenceCount = Math.max(0, entry.playbackReferenceCount - 1);
			this.#prunePlaybackEntries();
			throw error;
		}

		let released = false;
		return {
			url,
			isObjectUrl,
			release: () => {
				if (released) return;
				released = true;
				try {
					if (isObjectUrl) URL.revokeObjectURL(url);
				} finally {
					entry.playbackReferenceCount = Math.max(0, entry.playbackReferenceCount - 1);
					this.#prunePlaybackEntries();
				}
			}
		};
	}

	invalidateMetadataForFile(fileUrl: string): void {
		const normalizedUrl = normalizeAudioFileUrl(fileUrl);
		this.#removeQueuedLibraryPreloads((file) =>
			normalizeAudioFileUrl(file.url) === normalizedUrl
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
		let playbackBlobBytes = 0;
		let queuePinnedBlobBytes = 0;
		let protectedBlobBytes = 0;
		let protectedPlaybackEntries = 0;

		for (const entry of this.#playbackEntries.values()) {
			if (entry.queueLeaseCount > 0 || entry.playbackReferenceCount > 0) {
				protectedPlaybackEntries += 1;
			}
			if (entry.source?.kind !== "blob") continue;
			const blobSize = entry.source.blob.size;
			playbackBlobBytes += blobSize;
			if (entry.queueLeaseCount > 0) queuePinnedBlobBytes += blobSize;
			if (entry.queueLeaseCount > 0 || entry.playbackReferenceCount > 0) {
				protectedBlobBytes += blobSize;
			}
		}

		return {
			metadataHits: this.#metadataHits,
			metadataMisses: this.#metadataMisses,
			metadataInFlight: this.#metadataInFlight,
			metadataEntries: this.#metadataEntries.size,
			metadataBytes: this.#metadataBytes,
			playbackEntries: this.#playbackEntries.size,
			playbackBlobBytes,
			queuePinnedBlobBytes,
			protectedBlobBytes,
			memoryPressure:
				protectedBlobBytes > this.#maxPlaybackBytes ||
				protectedPlaybackEntries > this.#maxPlaybackEntries,
			maxPlaybackBytes: this.#maxPlaybackBytes,
			maxPlaybackEntries: this.#maxPlaybackEntries,
			playbackHits: this.#playbackHits,
			playbackMisses: this.#playbackMisses,
			playbackInFlightJoins: this.#playbackInFlightJoins,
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
				fileUrl: file.url,
				normalizedUrl: normalizeAudioFileUrl(file.url),
				source: null,
				preparationPromise: null,
				queueLeaseCount: 0,
				playbackReferenceCount: 0
			};
			this.#playbackEntries.set(assetKey, entry);
		}
		return entry;
	}

	async #ensureMetadataAndPlayback(
		file: AudioFileReference,
		entry: PlaybackAssetEntry
	): Promise<AudioMetadataResult> {
		const cacheKey = entry.assetKey;
		const cachedMetadata = this.#metadataEntries.get(cacheKey);
		const needsPlayback = isPlayableAudioFile(file.name) && !entry.source;

		if (cachedMetadata && !needsPlayback) {
			this.#touchMetadataEntry(cacheKey, cachedMetadata);
			this.#touchPlaybackEntry(entry);
			return cachedMetadata.promise;
		}

		if (entry.preparationPromise) {
			await entry.preparationPromise;
			return this.#ensureMetadataAndPlayback(file, entry);
		}

		const preparationPromise = this.#sourcePreparationLimiter.run(async () => {
			const currentMetadata = this.#metadataEntries.get(cacheKey);
			const prepareMetadata = !currentMetadata;
			const preparePlayback = isPlayableAudioFile(file.name) && !entry.source;
			if (!prepareMetadata && !preparePlayback) return;

			const isRemoteUrl = /^https?:\/\//i.test(file.url);
			if (preparePlayback && isRemoteUrl) {
				entry.source = { kind: "url", url: file.url };
			}

			let audioBytes: Uint8Array | null = null;
			const needsFileBytes = prepareMetadata || (preparePlayback && !isRemoteUrl);
			if (needsFileBytes) {
				try {
					if (prepareMetadata && !preparePlayback && entry.source?.kind === "blob") {
						audioBytes = new Uint8Array(await entry.source.blob.arrayBuffer());
					} else {
						this.#audioFileReads += 1;
						audioBytes = await readAudioBytes(file);
					}
				} catch (error) {
					if (preparePlayback && !isRemoteUrl) throw error;
					if (prepareMetadata) {
						this.#storeMetadata(cacheKey, file, {
							warning: "Audio metadata could not be read."
						});
					}
				}
			}

			if (preparePlayback && !isRemoteUrl) {
				if (!audioBytes) throw new Error("Audio bytes were not available for playback preparation.");
				const blobBuffer = new ArrayBuffer(audioBytes.byteLength);
				new Uint8Array(blobBuffer).set(audioBytes);
				entry.source = {
					kind: "blob",
					blob: new Blob([blobBuffer], { type: getAudioMimeType(file.name) })
				};
			}

			if (prepareMetadata && audioBytes) {
				this.#metadataInFlight += 1;
				try {
					const metadata = await this.#metadataLimiter.run(() =>
						parseAudioMetadata(file, audioBytes as Uint8Array)
					);
					this.#storeMetadata(cacheKey, file, metadata);
				} finally {
					this.#metadataInFlight = Math.max(0, this.#metadataInFlight - 1);
				}
			} else if (prepareMetadata && !this.#metadataEntries.has(cacheKey)) {
				this.#storeMetadata(cacheKey, file, {
					warning: "Audio metadata could not be read."
				});
			}
		});

		entry.preparationPromise = preparationPromise;
		try {
			await preparationPromise;
		} finally {
			if (entry.preparationPromise === preparationPromise) {
				entry.preparationPromise = null;
			}
		}

		const metadataEntry = this.#metadataEntries.get(cacheKey);
		if (!metadataEntry) return { warning: "Audio metadata could not be read." };
		if (isPlayableAudioFile(file.name) && !entry.source) {
			throw new Error("The audio source was not prepared for playback.");
		}
		this.#touchMetadataEntry(cacheKey, metadataEntry);
		this.#touchPlaybackEntry(entry);
		this.#prunePlaybackEntries();
		return metadataEntry.promise;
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
				entry.playbackReferenceCount === 0 &&
				entry.preparationPromise === null
			) {
				this.#removePlaybackEntry(entry);
			}
		}
	}

	#removeFailedPlaybackEntry(entry: PlaybackAssetEntry): void {
		if (
			entry.source === null &&
			entry.queueLeaseCount === 0 &&
			entry.playbackReferenceCount === 0 &&
			entry.preparationPromise === null
		) {
			this.#removePlaybackEntry(entry);
		}
	}

	#removePlaybackEntry(entry: PlaybackAssetEntry, wasEvicted = false): void {
		if (this.#playbackEntries.get(entry.assetKey) !== entry) return;
		this.#playbackEntries.delete(entry.assetKey);
		if (wasEvicted) this.#playbackEvictions += 1;
	}

	#prunePlaybackEntries(): void {
		while (
			this.#playbackEntries.size > this.#maxPlaybackEntries ||
			this.#getPlaybackBlobBytes() > this.#maxPlaybackBytes
		) {
			const mustReduceBlobBytes = this.#getPlaybackBlobBytes() > this.#maxPlaybackBytes;
			const oldestEvictable = Array.from(this.#playbackEntries.values()).find(
				(entry) =>
					entry.queueLeaseCount === 0 &&
					entry.playbackReferenceCount === 0 &&
					entry.preparationPromise === null &&
					(!mustReduceBlobBytes || entry.source?.kind === "blob")
			);
			if (!oldestEvictable) break;
			this.#removePlaybackEntry(oldestEvictable, true);
		}

		const stats = this.getStats();
		if (stats.memoryPressure && !this.#memoryPressureWarningIssued) {
			console.warn(
				"Queued or playing audio assets exceed the cache budget; owned sources remain pinned."
			);
			this.#memoryPressureWarningIssued = true;
		} else if (!stats.memoryPressure) {
			this.#memoryPressureWarningIssued = false;
		}
	}

	#isLibraryAssetReady(file: AudioFileReference, cacheKey: string): boolean {
		const metadataEntry = this.#metadataEntries.get(cacheKey);
		if (!metadataEntry) return false;
		if (!isPlayableAudioFile(file.name)) return true;
		return Boolean(this.#playbackEntries.get(cacheKey)?.source);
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
				| [string, AudioFileReference]
				| undefined;
			if (!nextJob) return;

			const [cacheKey, file] = nextJob;
			this.#libraryPreloadQueue.delete(cacheKey);

			const entry = this.#playbackEntries.get(cacheKey);
			if (this.#isLibraryAssetReady(file, cacheKey) || entry?.preparationPromise) continue;

			this.#libraryPreloadInFlight += 1;
			this.#libraryPreloadActiveKeys.add(cacheKey);
			void this.preloadLibraryAsset(file)
				.catch((error) => {
					console.warn("Unable to preload a Library audio asset", file.name, error);
				})
				.finally(() => {
					this.#libraryPreloadInFlight = Math.max(0, this.#libraryPreloadInFlight - 1);
					this.#libraryPreloadActiveKeys.delete(cacheKey);
					this.#drainLibraryPreloads();
				});
		}
	}

	#getPlaybackBlobBytes(): number {
		let totalBytes = 0;
		for (const entry of this.#playbackEntries.values()) {
			if (entry.source?.kind === "blob") totalBytes += entry.source.blob.size;
		}
		return totalBytes;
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
	return fileUrl === folderUrl || fileUrl.startsWith(folderUrl.endsWith("/") ? folderUrl : `${folderUrl}/`);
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
