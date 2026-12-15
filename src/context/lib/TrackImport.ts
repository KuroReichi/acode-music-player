import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
import { isAudioFile, scanAudioFolder } from "./TrackFiles";
import type { AudioFileReference } from "./TrackFiles";
import {
	getEmptyImportMessage,
	importAudioFiles,
	releaseAllArtworkUrls,
	releaseArtworkForTrack
} from "./TrackImportBatch";
import type { TrackImportBatchState } from "./TrackImportBatch";

export interface TrackImporterState {
	isLoading: boolean;
	addFile: () => Promise<void>;
	addFolder: () => Promise<void>;
	addFileToQueue: (file: AudioFileReference) => Promise<void>;
	addFolderToQueue: (folderUrl: string) => Promise<void>;
	clearArtwork: () => void;
	releaseArtworkForTrack: (track: MusicTrack, retainedTracks: MusicTrack[]) => void;
}

export function useTrackImporter(
	tracksRef: React.RefObject<MusicTrack[]>,
	currentTrackIdRef: React.RefObject<string | null>,
	setTracks: React.Dispatch<React.SetStateAction<MusicTrack[]>>,
	setCurrentTrackId: React.Dispatch<React.SetStateAction<string | null>>,
	setError: React.Dispatch<React.SetStateAction<string | null>>
): TrackImporterState {
	const [isLoading, setIsLoading] = React.useState(false);
	const artworkUrlsRef = React.useRef(new Set<string>());
	const pendingTrackUrlsRef = React.useRef(new Map<string, number>());
	const importGenerationRef = React.useRef(0);
	const importRequestIdRef = React.useRef(0);
	const activeImportCountRef = React.useRef(0);
	const activeMetadataCountRef = React.useRef(0);
	const metadataWaitersRef = React.useRef<Array<() => void>>([]);
	const mountedRef = React.useRef(true);

	const importState = React.useMemo<TrackImportBatchState>(
		() => ({
			tracksRef,
			currentTrackIdRef,
			setTracks,
			setCurrentTrackId,
			setError,
			artworkUrlsRef,
			pendingTrackUrlsRef,
			importGenerationRef,
			importRequestIdRef,
			activeMetadataCountRef,
			metadataWaitersRef,
			mountedRef
		}),
		[tracksRef, currentTrackIdRef, setTracks, setCurrentTrackId, setError]
	);

	React.useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			releaseAllArtworkUrls(artworkUrlsRef.current);
		};
	}, []);

	const beginLoading = React.useCallback(() => {
		activeImportCountRef.current += 1;
		setIsLoading(true);
	}, []);

	const finishLoading = React.useCallback(() => {
		activeImportCountRef.current = Math.max(0, activeImportCountRef.current - 1);
		if (mountedRef.current) setIsLoading(activeImportCountRef.current > 0);
	}, []);

	const addTracks = React.useCallback(
		(files: AudioFileReference[], generation: number, scanErrorCount = 0) =>
			importAudioFiles(files, generation, scanErrorCount, importState),
		[importState]
	);

	const addFileToQueue = React.useCallback(
		async (file: AudioFileReference) => {
			const generation = importGenerationRef.current;
			beginLoading();
			setError(null);

			try {
				if (!isAudioFile(file.name)) {
					setError("Select a supported audio file.");
					return;
				}
				await addTracks([file], generation);
			} catch (fileError) {
				console.error("Unable to add audio file", fileError);
				if (mountedRef.current && generation === importGenerationRef.current) {
					setError("Unable to add the selected audio file.");
				}
			} finally {
				finishLoading();
			}
		},
		[addTracks, beginLoading, finishLoading, setError]
	);

	const addFile = React.useCallback(async () => {
		const generation = importGenerationRef.current;
		let selectedFile: Awaited<ReturnType<typeof acode.fileBrowser>>;
		try {
			selectedFile = await acode.fileBrowser("file", "Select an audio track");
		} catch (selectionError) {
			console.error("Unable to open audio file selector", selectionError);
			return;
		}

		if (!selectedFile || generation !== importGenerationRef.current) return;
		if (selectedFile.type !== "file") return;
		await addFileToQueue({ name: selectedFile.name, url: selectedFile.url });
	}, [addFileToQueue]);

	const addFolderToQueue = React.useCallback(
		async (folderUrl: string) => {
			const generation = importGenerationRef.current;
			beginLoading();
			setError(null);

			try {
				const scanResult = await scanAudioFolder(folderUrl);
				if (!mountedRef.current || generation !== importGenerationRef.current) return;
				if (scanResult.files.length === 0) {
					setError(getEmptyImportMessage(false, scanResult.scanErrorCount));
					return;
				}
				await addTracks(scanResult.files, generation, scanResult.scanErrorCount);
			} catch (folderError) {
				console.error("Unable to scan music folder", folderError);
				if (mountedRef.current && generation === importGenerationRef.current) {
					setError("Unable to load audio files from the selected folder.");
				}
			} finally {
				finishLoading();
			}
		},
		[addTracks, beginLoading, finishLoading, setError]
	);

	const addFolder = React.useCallback(async () => {
		const generation = importGenerationRef.current;
		let selectedFolder: Awaited<ReturnType<typeof acode.fileBrowser>>;
		try {
			selectedFolder = await acode.fileBrowser("folder", "Select a music folder");
		} catch (selectionError) {
			console.error("Unable to open music folder selector", selectionError);
			return;
		}

		if (!selectedFolder || selectedFolder.type !== "folder") return;
		if (generation !== importGenerationRef.current) return;
		await addFolderToQueue(selectedFolder.url);
	}, [addFolderToQueue]);

	const clearArtwork = React.useCallback(() => {
		importGenerationRef.current += 1;
		pendingTrackUrlsRef.current.clear();
		releaseAllArtworkUrls(artworkUrlsRef.current);
	}, []);

	const removeTrackArtwork = React.useCallback(
		(track: MusicTrack, retainedTracks: MusicTrack[]) =>
			releaseArtworkForTrack(track, retainedTracks, artworkUrlsRef.current),
		[]
	);

	return React.useMemo(
		() => ({
			isLoading,
			addFile,
			addFolder,
			addFileToQueue,
			addFolderToQueue,
			clearArtwork,
			releaseArtworkForTrack: removeTrackArtwork
		}),
		[
			isLoading,
			addFile,
			addFolder,
			addFileToQueue,
			addFolderToQueue,
			clearArtwork,
			removeTrackArtwork
		]
	);
}
