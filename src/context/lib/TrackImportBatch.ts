import React from "react";
import { audioAssetCache } from "src/media/AudioAssetCache";
import type { QueueAudioAssetLease } from "src/media/AudioAssetCache";
import type { AudioFileReference } from "src/media/AudioFileReference";
import { normalizeAudioFileUrl } from "src/media/AudioFileReference";
import { isPlayableAudioFile } from "src/media/AudioFormatRegistry";
import type { MusicTrack } from "src/types/MusicTrack";
import type { QueueOrdering } from "./PlayerControls";

export interface TrackImportBatchState {
	tracksRef: React.RefObject<MusicTrack[]>;
	currentTrackIdRef: React.RefObject<string | null>;
	setTracks: React.Dispatch<React.SetStateAction<MusicTrack[]>>;
	setCurrentTrackId: React.Dispatch<React.SetStateAction<string | null>>;
	setError: React.Dispatch<React.SetStateAction<string | null>>;
	artworkUrlsRef: React.RefObject<Set<string>>;
	assetLeasesRef: React.RefObject<Map<string, QueueAudioAssetLease>>;
	pendingTrackUrlsRef: React.RefObject<Map<string, number>>;
	importGenerationRef: React.RefObject<number>;
	importRequestIdRef: React.RefObject<number>;
	mountedRef: React.RefObject<boolean>;
	favoriteTrackIdsRef: React.RefObject<Set<string>>;
}

export async function importAudioFiles(
	files: AudioFileReference[],
	generation: number,
	scanErrorCount: number,
	state: TrackImportBatchState,
	queueOrdering: QueueOrdering,
	preserveInputOrder = false
): Promise<void> {
	if (!isImportActive(generation, state)) return;

	const requestId = state.importRequestIdRef.current + 1;
	state.importRequestIdRef.current = requestId;
	const existingUrlKeys = new Set(
		state.tracksRef.current.map((track) => normalizeAudioFileUrl(track.url))
	);
	const reservedUrlKeys = new Set<string>();
	const importableFiles: AudioFileReference[] = [];

	for (const file of files) {
		const normalizedUrl = normalizeAudioFileUrl(file.url);
		if (
			!isPlayableAudioFile(file.name) ||
			existingUrlKeys.has(normalizedUrl) ||
			state.pendingTrackUrlsRef.current.has(normalizedUrl)
		) {
			continue;
		}
		existingUrlKeys.add(normalizedUrl);
		reservedUrlKeys.add(normalizedUrl);
		state.pendingTrackUrlsRef.current.set(normalizedUrl, requestId);
		importableFiles.push(file);
	}

	if (importableFiles.length === 0) {
		const hasSupportedFiles = files.some((file) => isPlayableAudioFile(file.name));
		state.setError(getEmptyImportMessage(hasSupportedFiles, scanErrorCount));
		return;
	}

	const preparedTracks: PreparedImportedTrack[] = [];
	let addedCount = 0;
	let tracksCommitted = false;
	let metadataFailureCount = 0;
	let preparationFailureCount = 0;

	try {
		const currentUrlKeys = new Set(
			state.tracksRef.current.map((track) => normalizeAudioFileUrl(track.url))
		);

		for (const file of importableFiles) {
			if (!isImportActive(generation, state)) break;

			let assetLease: QueueAudioAssetLease | null = null;
			let artworkUrl: string | undefined;

			try {
				const resolvedFile = await audioAssetCache.getFileReference(file);
				if (!isImportActive(generation, state)) break;

				const preparedAsset = await audioAssetCache.prepareQueueAsset(resolvedFile);
				assetLease = preparedAsset.lease;

				if (!isImportActive(generation, state)) {
					assetLease.release();
					assetLease = null;
					break;
				}

				const normalizedUrl = normalizeAudioFileUrl(resolvedFile.url);
				if (currentUrlKeys.has(normalizedUrl)) {
					assetLease.release();
					assetLease = null;
					continue;
				}

				if (preparedAsset.metadata.warning) metadataFailureCount += 1;
				artworkUrl = createArtworkUrl(preparedAsset.metadata.artworkBlob);
				if (preparedAsset.metadata.artworkBlob && !artworkUrl) metadataFailureCount += 1;
				if (artworkUrl) state.artworkUrlsRef.current.add(artworkUrl);

				const track: MusicTrack = {
					id: resolvedFile.url,
					title: preparedAsset.metadata.title ?? getTrackTitle(resolvedFile.name),
					fileName: resolvedFile.name,
					size: resolvedFile.size,
					modifiedDate: resolvedFile.modifiedDate,
					url: resolvedFile.url,
					playbackAssetKey: assetLease.assetKey,
					artist: preparedAsset.metadata.artist,
					album: preparedAsset.metadata.album,
					artworkUrl,
					isFavorite: state.favoriteTrackIdsRef.current.has(resolvedFile.url)
				};

				preparedTracks.push({ track, file: resolvedFile, lease: assetLease });
				assetLease = null;
				currentUrlKeys.add(normalizedUrl);
				addedCount += 1;
			} catch (error) {
				console.error("Unable to prepare audio file for playback", file.name, error);
				assetLease?.release();
				if (artworkUrl) releaseArtworkUrl(artworkUrl, state.artworkUrlsRef.current);
				preparationFailureCount += 1;
			}

			if (!isImportActive(generation, state)) break;
			await yieldToEventLoop();
		}

		if (!isImportActive(generation, state)) {
			releasePreparedTracks(preparedTracks, state);
			return;
		}

		if (preparedTracks.length > 0) {
			const orderedTracks = preserveInputOrder
				? preparedTracks
				: sortPreparedTracks(preparedTracks, queueOrdering);
			const updatedTracks = [
				...state.tracksRef.current,
				...orderedTracks.map((entry) => entry.track)
			];
			state.tracksRef.current = updatedTracks;
			state.setTracks(updatedTracks);
			for (const entry of orderedTracks) {
				state.assetLeasesRef.current.set(entry.track.id, entry.lease);
			}
			tracksCommitted = true;
			if (!state.currentTrackIdRef.current) {
				const firstTrack = orderedTracks[0].track;
				state.currentTrackIdRef.current = firstTrack.id;
				state.setCurrentTrackId(firstTrack.id);
			}
		}

		if (!isImportActive(generation, state)) return;

		if (addedCount === 0) {
			state.setError(
				preparationFailureCount > 0
					? getPreparationFailureMessage(preparationFailureCount, scanErrorCount)
					: getEmptyImportMessage(true, scanErrorCount)
			);
			return;
		}

		state.setError(
			getImportWarning(
				addedCount,
				metadataFailureCount,
				preparationFailureCount,
				scanErrorCount
			)
		);
	} catch (importError) {
		if (!tracksCommitted) releasePreparedTracks(preparedTracks, state);
		console.error("Unable to import audio files", importError);
		if (state.mountedRef.current && generation === state.importGenerationRef.current) {
			state.setError("Unable to import the selected audio files.");
		}
	} finally {
		for (const normalizedUrl of reservedUrlKeys) {
			if (state.pendingTrackUrlsRef.current.get(normalizedUrl) === requestId) {
				state.pendingTrackUrlsRef.current.delete(normalizedUrl);
			}
		}
	}
}

interface PreparedImportedTrack {
	track: MusicTrack;
	file: AudioFileReference;
	lease: QueueAudioAssetLease;
}

function sortPreparedTracks(
	entries: PreparedImportedTrack[],
	ordering: QueueOrdering
): PreparedImportedTrack[] {
	const sorted = [...entries];
	if (ordering === "random") {
		for (let index = sorted.length - 1; index > 0; index -= 1) {
			const randomIndex = Math.floor(Math.random() * (index + 1));
			[sorted[index], sorted[randomIndex]] = [sorted[randomIndex], sorted[index]];
		}
		return sorted;
	}

	const compareText = (first: string, second: string) =>
		first.localeCompare(second, undefined, { numeric: true, sensitivity: "base" });
	const compareByTitle = (first: PreparedImportedTrack, second: PreparedImportedTrack) =>
		compareText(first.track.title, second.track.title) ||
		compareText(first.track.artist ?? "", second.track.artist ?? "");
	const compareByArtist = (first: PreparedImportedTrack, second: PreparedImportedTrack) =>
		compareText(first.track.artist ?? "", second.track.artist ?? "") ||
		compareText(first.track.title, second.track.title);

	sorted.sort((first, second) => {
		switch (ordering) {
			case "title-desc":
				return compareByTitle(second, first);
			case "artist-asc":
				return compareByArtist(first, second);
			case "artist-desc":
				return compareByArtist(second, first);
			case "newest":
				return (second.file.modifiedDate ?? 0) - (first.file.modifiedDate ?? 0) ||
					compareByTitle(first, second);
			case "oldest":
				return (first.file.modifiedDate ?? 0) - (second.file.modifiedDate ?? 0) ||
					compareByTitle(first, second);
			default:
				return compareByTitle(first, second);
		}
	});
	return sorted;
}

function releasePreparedTracks(
	entries: PreparedImportedTrack[],
	state: TrackImportBatchState
): void {
	for (const entry of entries) {
		entry.lease.release();
		releaseArtworkUrl(entry.track.artworkUrl, state.artworkUrlsRef.current);
	}
	entries.length = 0;
}

export function getEmptyImportMessage(hasSupportedFiles: boolean, scanErrorCount: number): string {
	const message = hasSupportedFiles
		? "No new supported audio files were found."
		: "No supported audio files were found.";
	return scanErrorCount > 0
		? `${message} ${scanErrorCount} folder(s) could not be read.`
		: message;
}

export function releaseArtworkForTrack(
	track: MusicTrack,
	retainedTracks: MusicTrack[],
	ownedArtworkUrls: Set<string>
): void {
	if (!track.artworkUrl) return;
	const isArtworkRetained = retainedTracks.some(
		(retainedTrack) => retainedTrack.artworkUrl === track.artworkUrl
	);
	if (!isArtworkRetained) releaseArtworkUrl(track.artworkUrl, ownedArtworkUrls);
}

export function releaseQueueAssetForTrack(
	track: MusicTrack,
	assetLeases: Map<string, QueueAudioAssetLease>
): void {
	const assetLease = assetLeases.get(track.id);
	if (!assetLease) return;
	assetLeases.delete(track.id);
	assetLease.release();
}

export function releaseAllArtworkUrls(ownedArtworkUrls: Set<string>): void {
	for (const artworkUrl of ownedArtworkUrls) URL.revokeObjectURL(artworkUrl);
	ownedArtworkUrls.clear();
}

export function releaseAllQueueAssetLeases(
	assetLeases: Map<string, QueueAudioAssetLease>
): void {
	for (const assetLease of assetLeases.values()) assetLease.release();
	assetLeases.clear();
}

function createArtworkUrl(artworkBlob: Blob | undefined): string | undefined {
	if (!artworkBlob) return undefined;
	try {
		return URL.createObjectURL(artworkBlob);
	} catch (error) {
		console.error("Unable to create embedded artwork URL", error);
		return undefined;
	}
}

function getTrackTitle(fileName: string): string {
	const extensionIndex = fileName.lastIndexOf(".");
	return extensionIndex < 0 ? fileName : fileName.slice(0, extensionIndex);
}

function getImportWarning(
	addedCount: number,
	metadataFailureCount: number,
	preparationFailureCount: number,
	scanErrorCount: number
): string | null {
	const warnings: string[] = [];
	if (metadataFailureCount > 0) {
		warnings.push(`Metadata or artwork could not be read for ${metadataFailureCount} file(s).`);
	}
	if (preparationFailureCount > 0) {
		warnings.push(`${preparationFailureCount} file(s) could not be prepared for playback.`);
	}
	if (scanErrorCount > 0) {
		warnings.push(`${scanErrorCount} folder(s) could not be read.`);
	}
	return warnings.length > 0 ? `Added ${addedCount} audio file(s). ${warnings.join(" ")}` : null;
}

function getPreparationFailureMessage(failureCount: number, scanErrorCount: number): string {
	const message = `Unable to prepare ${failureCount} audio file(s) for playback.`;
	return scanErrorCount > 0
		? `${message} ${scanErrorCount} folder(s) could not be read.`
		: message;
}

function isImportActive(generation: number, state: TrackImportBatchState): boolean {
	return state.mountedRef.current && generation === state.importGenerationRef.current;
}

function releaseArtworkUrl(artworkUrl: string | undefined, ownedArtworkUrls: Set<string>): void {
	if (!artworkUrl || !ownedArtworkUrls.has(artworkUrl)) return;
	ownedArtworkUrls.delete(artworkUrl);
	URL.revokeObjectURL(artworkUrl);
}

function yieldToEventLoop(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}
