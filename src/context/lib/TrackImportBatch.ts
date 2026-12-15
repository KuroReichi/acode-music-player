import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
import { extractAudioMetadata, isAudioFile } from "./TrackFiles";
import type { AudioFileReference, AudioMetadataResult } from "./TrackFiles";

interface ImportedTrack {
	file: AudioFileReference;
	metadata: AudioMetadataResult;
}

export interface TrackImportBatchState {
	tracksRef: React.RefObject<MusicTrack[]>;
	currentTrackIdRef: React.RefObject<string | null>;
	setTracks: React.Dispatch<React.SetStateAction<MusicTrack[]>>;
	setCurrentTrackId: React.Dispatch<React.SetStateAction<string | null>>;
	setError: React.Dispatch<React.SetStateAction<string | null>>;
	artworkUrlsRef: React.RefObject<Set<string>>;
	pendingTrackUrlsRef: React.RefObject<Map<string, number>>;
	importGenerationRef: React.RefObject<number>;
	importRequestIdRef: React.RefObject<number>;
	activeMetadataCountRef: React.RefObject<number>;
	metadataWaitersRef: React.RefObject<Array<() => void>>;
	mountedRef: React.RefObject<boolean>;
}

const metadataConcurrency = 4;

export async function importAudioFiles(
	files: AudioFileReference[],
	generation: number,
	scanErrorCount: number,
	state: TrackImportBatchState
): Promise<void> {
	if (!state.mountedRef.current || generation !== state.importGenerationRef.current) return;

	const requestId = state.importRequestIdRef.current + 1;
	state.importRequestIdRef.current = requestId;
	const existingUrls = new Set(state.tracksRef.current.map((track) => track.url));
	const reservedUrls = new Set<string>();
	const importableFiles: AudioFileReference[] = [];

	for (const file of files) {
		if (
			!isAudioFile(file.name) ||
			existingUrls.has(file.url) ||
			state.pendingTrackUrlsRef.current.has(file.url)
		) {
			continue;
		}
		existingUrls.add(file.url);
		reservedUrls.add(file.url);
		state.pendingTrackUrlsRef.current.set(file.url, requestId);
		importableFiles.push(file);
	}

	if (importableFiles.length === 0) {
		const hasSupportedFiles = files.some((file) => isAudioFile(file.name));
		state.setError(getEmptyImportMessage(hasSupportedFiles, scanErrorCount));
		return;
	}

	try {
		const importedTracks = await mapWithConcurrency(
			importableFiles,
			metadataConcurrency,
			async (file): Promise<ImportedTrack> => {
				if (!state.mountedRef.current || generation !== state.importGenerationRef.current) {
					return { file, metadata: {} };
				}

				const metadata = await runWithConcurrencyLimit<AudioMetadataResult>(
					async () => {
						if (
							!state.mountedRef.current ||
							generation !== state.importGenerationRef.current
						) {
							return {};
						}
						return extractAudioMetadata(file);
					},
					state.activeMetadataCountRef,
					state.metadataWaitersRef,
					metadataConcurrency
				);

				if (metadata.artworkUrl) {
					if (
						state.mountedRef.current &&
						generation === state.importGenerationRef.current
					) {
						state.artworkUrlsRef.current.add(metadata.artworkUrl);
					} else {
						URL.revokeObjectURL(metadata.artworkUrl);
					}
				}
				return { file, metadata };
			}
		);

		if (!state.mountedRef.current || generation !== state.importGenerationRef.current) return;

		const currentUrls = new Set(state.tracksRef.current.map((track) => track.url));
		const additions: MusicTrack[] = [];
		let metadataFailureCount = 0;

		for (const importedTrack of importedTracks) {
			if (currentUrls.has(importedTrack.file.url)) {
				releaseArtworkUrl(importedTrack.metadata.artworkUrl, state.artworkUrlsRef.current);
				continue;
			}

			currentUrls.add(importedTrack.file.url);
			if (importedTrack.metadata.warning) metadataFailureCount += 1;
			additions.push({
				id: importedTrack.file.url,
				title: importedTrack.metadata.title ?? getTrackTitle(importedTrack.file.name),
				url: importedTrack.file.url,
				artist: importedTrack.metadata.artist,
				album: importedTrack.metadata.album,
				artworkUrl: importedTrack.metadata.artworkUrl
			});
		}

		if (additions.length === 0) {
			state.setError(getEmptyImportMessage(true, scanErrorCount));
			return;
		}

		const updatedTracks = [...state.tracksRef.current, ...additions];
		state.tracksRef.current = updatedTracks;
		state.setTracks(updatedTracks);

		if (!state.currentTrackIdRef.current) {
			state.currentTrackIdRef.current = additions[0].id;
			state.setCurrentTrackId(additions[0].id);
		}

		state.setError(getImportWarning(additions.length, metadataFailureCount, scanErrorCount));
	} catch (importError) {
		console.error("Unable to import audio files", importError);
		if (state.mountedRef.current && generation === state.importGenerationRef.current) {
			state.setError("Unable to import the selected audio files.");
		}
	} finally {
		for (const fileUrl of reservedUrls) {
			if (state.pendingTrackUrlsRef.current.get(fileUrl) === requestId) {
				state.pendingTrackUrlsRef.current.delete(fileUrl);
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

export function releaseAllArtworkUrls(ownedArtworkUrls: Set<string>): void {
	for (const artworkUrl of ownedArtworkUrls) URL.revokeObjectURL(artworkUrl);
	ownedArtworkUrls.clear();
}

function getTrackTitle(fileName: string): string {
	const extensionIndex = fileName.lastIndexOf(".");
	return extensionIndex < 0 ? fileName : fileName.slice(0, extensionIndex);
}

function getImportWarning(
	addedCount: number,
	metadataFailureCount: number,
	scanErrorCount: number
): string | null {
	const warnings: string[] = [];
	if (metadataFailureCount > 0) {
		warnings.push(`Metadata could not be read for ${metadataFailureCount} file(s).`);
	}
	if (scanErrorCount > 0) {
		warnings.push(`${scanErrorCount} folder(s) could not be read.`);
	}
	return warnings.length > 0 ? `Added ${addedCount} audio file(s). ${warnings.join(" ")}` : null;
}

function releaseArtworkUrl(artworkUrl: string | undefined, ownedArtworkUrls: Set<string>): void {
	if (!artworkUrl || !ownedArtworkUrls.has(artworkUrl)) return;
	ownedArtworkUrls.delete(artworkUrl);
	URL.revokeObjectURL(artworkUrl);
}

async function runWithConcurrencyLimit<Result>(
	task: () => Promise<Result>,
	activeCountRef: React.RefObject<number>,
	waitersRef: React.RefObject<Array<() => void>>,
	limit: number
): Promise<Result> {
	if (activeCountRef.current >= limit) {
		await new Promise<void>((resolve) => waitersRef.current.push(resolve));
	} else {
		activeCountRef.current += 1;
	}

	try {
		return await task();
	} finally {
		const nextWaiter = waitersRef.current.shift();
		if (nextWaiter) nextWaiter();
		else activeCountRef.current -= 1;
	}
}

async function mapWithConcurrency<T, Result>(
	items: T[],
	concurrency: number,
	mapper: (item: T) => Promise<Result>
): Promise<Result[]> {
	const results = new Array<Result>(items.length);
	let nextIndex = 0;
	const workerCount = Math.min(items.length, concurrency);
	const workers = Array.from({ length: workerCount }, async () => {
		while (nextIndex < items.length) {
			const itemIndex = nextIndex;
			nextIndex += 1;
			results[itemIndex] = await mapper(items[itemIndex]);
		}
	});

	await Promise.all(workers);
	return results;
}
