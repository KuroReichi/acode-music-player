import React from "react";
import type { QueueAudioAssetLease } from "src/media/AudioAssetCache";
import type { AudioFileReference } from "src/media/AudioFileReference";
import { isPlayableAudioFile } from "src/media/AudioFormatRegistry";
import scanAudioFolder from "src/media/AudioScanner";
import type { MusicTrack } from "src/types/MusicTrack";
import {
	getEmptyImportMessage,
	importAudioFiles,
	releaseAllArtworkUrls,
	releaseAllQueueAssetLeases,
	releaseArtworkForTrack,
	releaseQueueAssetForTrack
} from "./TrackImportBatch";
import type { TrackImportBatchState } from "./TrackImportBatch";

export interface TrackImporterState {
	isLoading: boolean;
	addFile: () => Promise<void>;
	addFolder: () => Promise<void>;
	addFileToQueue: (file: AudioFileReference) => Promise<void>;
	addFilesToQueue: (files: AudioFileReference[]) => Promise<void>;
	addFolderToQueue: (folderUrl: string) => Promise<void>;
	clearQueueAssets: () => void;
	releaseTrackResources: (track: MusicTrack, retainedTracks: MusicTrack[]) => void;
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
	const assetLeasesRef = React.useRef(new Map<string, QueueAudioAssetLease>());
	const pendingTrackUrlsRef = React.useRef(new Map<string, number>());
	const importGenerationRef = React.useRef(0);
	const importRequestIdRef = React.useRef(0);
	const activeImportCountRef = React.useRef(0);
	const mountedRef = React.useRef(true);

	const importState = React.useMemo<TrackImportBatchState>(
		() => ({
			tracksRef,
			currentTrackIdRef,
			setTracks,
			setCurrentTrackId,
			setError,
			artworkUrlsRef,
			assetLeasesRef,
			pendingTrackUrlsRef,
			importGenerationRef,
			importRequestIdRef,
			mountedRef
		}),
		[tracksRef, currentTrackIdRef, setTracks, setCurrentTrackId, setError]
	);

	React.useEffect(() => {
		mountedRef.current = true;
		return () => {
			mountedRef.current = false;
			releaseAllArtworkUrls(artworkUrlsRef.current);
			releaseAllQueueAssetLeases(assetLeasesRef.current);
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

	const addFilesToQueue = React.useCallback(
		async (files: AudioFileReference[]) => {
			const generation = importGenerationRef.current;
			beginLoading();
			setError(null);
			try {
				const playableFiles = files.filter((file) => isPlayableAudioFile(file.name));
				if (playableFiles.length === 0) {
					setError("No playable audio files were found in the selection.");
					return;
				}
				await addTracks(playableFiles, generation);
			} catch (importError) {
				console.error("Unable to add audio files to the queue", importError);
				if (mountedRef.current && generation === importGenerationRef.current) {
					setError("Unable to add the selected audio files.");
				}
			} finally {
				finishLoading();
			}
		},
		[addTracks, beginLoading, finishLoading, setError]
	);

	const addFileToQueue = React.useCallback(
		(file: AudioFileReference) => addFilesToQueue([file]),
		[addFilesToQueue]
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
				if (scanResult.excluded) {
					setError("This folder is excluded by Acode's folder-exclusion setting.");
					return;
				}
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

	const clearQueueAssets = React.useCallback(() => {
		importGenerationRef.current += 1;
		pendingTrackUrlsRef.current.clear();
		releaseAllArtworkUrls(artworkUrlsRef.current);
		releaseAllQueueAssetLeases(assetLeasesRef.current);
	}, []);

	const releaseTrackResources = React.useCallback(
		(track: MusicTrack, retainedTracks: MusicTrack[]) => {
			releaseArtworkForTrack(track, retainedTracks, artworkUrlsRef.current);
			releaseQueueAssetForTrack(track, assetLeasesRef.current);
		},
		[]
	);

	return React.useMemo(
		() => ({
			isLoading,
			addFile,
			addFolder,
			addFileToQueue,
			addFilesToQueue,
			addFolderToQueue,
			clearQueueAssets,
			releaseTrackResources
		}),
		[
			isLoading,
			addFile,
			addFolder,
			addFileToQueue,
			addFilesToQueue,
			addFolderToQueue,
			clearQueueAssets,
			releaseTrackResources
		]
	);
}
