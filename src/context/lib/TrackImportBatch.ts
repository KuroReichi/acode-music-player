import React from "react";
import { audioAssetCache } from "src/media/AudioAssetCache";
import type { AudioMetadataResult, QueueAudioAssetLease } from "src/media/AudioAssetCache";
import type { AudioFileReference } from "src/media/AudioFileReference";
import { normalizeAudioFileUrl } from "src/media/AudioFileReference";
import mapWithConcurrency from "src/media/AudioWork";
import { isSupportedAudioFile } from "src/media/AudioFormatRegistry";
import type { MusicTrack } from "src/types/MusicTrack";

interface ImportedTrack {
	file: AudioFileReference;
	metadata: AudioMetadataResult;
	assetLease: QueueAudioAssetLease | null;
	failed: boolean;
}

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
}

const importConcurrency = 4;

export async function importAudioFiles(
	files: AudioFileReference[],
	generation: number,
	scanErrorCount: number,
	state: TrackImportBatchState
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
			!isSupportedAudioFile(file.name) ||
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
		const hasSupportedFiles = files.some((file) => isSupportedAudioFile(file.name));
		state.setError(getEmptyImportMessage(hasSupportedFiles, scanErrorCount));
		return;
	}

	let importedTracks: ImportedTrack[] = [];
	try {
		importedTracks = await mapWithConcurrency(
			importableFiles,
			importConcurrency,
			async (file): Promise<ImportedTrack> => {
				if (!isImportActive(generation, state)) {
					return { file, metadata: {}, assetLease: null, failed: false };
				}

				try {
					const resolvedFile = await audioAssetCache.getFileReference(file);
					if (!isImportActive(generation, state)) {
						return { file: resolvedFile, metadata: {}, assetLease: null, failed: false };
					}

					const [metadata, assetLease] = await Promise.all([
						audioAssetCache.getOrCreateMetadata(resolvedFile),
						audioAssetCache.acquireQueueAsset(resolvedFile)
					]);
					if (!isImportActive(generation, state)) {
						assetLease.release();
						return { file: resolvedFile, metadata, assetLease: null, failed: false };
					}

					return { file: resolvedFile, metadata, assetLease, failed: false };
				} catch (error) {
					console.error("Unable to prepare audio file for playback", file.name, error);
					return { file, metadata: {}, assetLease: null, failed: true };
				}
			}
		);

		if (!isImportActive(generation, state)) {
			releaseImportedAssetLeases(importedTracks);
			return;
		}

		const currentUrlKeys = new Set(
			state.tracksRef.current.map((track) => normalizeAudioFileUrl(track.url))
		);
		const additions: MusicTrack[] = [];
		let metadataFailureCount = 0;
		let preparationFailureCount = 0;

		for (const importedTrack of importedTracks) {
			if (importedTrack.failed || !importedTrack.assetLease) {
				if (importedTrack.failed) preparationFailureCount += 1;
				continue;
			}

			const normalizedUrl = normalizeAudioFileUrl(importedTrack.file.url);
			if (currentUrlKeys.has(normalizedUrl)) {
				importedTrack.assetLease.release();
				continue;
			}

			currentUrlKeys.add(normalizedUrl);
			if (importedTrack.metadata.warning) metadataFailureCount += 1;
			const artworkUrl = createArtworkUrl(importedTrack.metadata.artworkBlob);
			if (importedTrack.metadata.artworkBlob && !artworkUrl) metadataFailureCount += 1;
			if (artworkUrl) state.artworkUrlsRef.current.add(artworkUrl);

			const track: MusicTrack = {
				id: importedTrack.file.url,
				title: importedTrack.metadata.title ?? getTrackTitle(importedTrack.file.name),
				url: importedTrack.file.url,
				playbackAssetKey: importedTrack.assetLease.assetKey,
				artist: importedTrack.metadata.artist,
				album: importedTrack.metadata.album,
				artworkUrl
			};
			state.assetLeasesRef.current.set(track.id, importedTrack.assetLease);
			additions.push(track);
		}

		if (additions.length === 0) {
			state.setError(
				preparationFailureCount > 0
					? getPreparationFailureMessage(preparationFailureCount, scanErrorCount)
					: getEmptyImportMessage(true, scanErrorCount)
			);
			return;
		}

		const updatedTracks = [...state.tracksRef.current, ...additions];
		state.tracksRef.current = updatedTracks;
		state.setTracks(updatedTracks);

		if (!state.currentTrackIdRef.current) {
			state.currentTrackIdRef.current = additions[0].id;
			state.setCurrentTrackId(additions[0].id);
		}

		state.setError(
			getImportWarning(
				additions.length,
				metadataFailureCount,
				preparationFailureCount,
				scanErrorCount
			)
		);
	} catch (importError) {
		console.error("Unable to import audio files", importError);
		releaseImportedAssetLeases(importedTracks);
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

function releaseImportedAssetLeases(importedTracks: ImportedTrack[]): void {
	for (const importedTrack of importedTracks) importedTrack.assetLease?.release();
}
