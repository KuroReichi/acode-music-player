import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
import { useAudioPlayer } from "./AudioPlayer";
import type { AudioPlayerState } from "./AudioPlayer";
import { usePlayerPreferences } from "./PlayerControls";
import type { PlayerPreferences } from "./PlayerControls";
import { useTrackImporter } from "./TrackImport";
import type { AudioFileReference } from "src/media/AudioFileReference";

interface TracksContextValue extends AudioPlayerState, PlayerPreferences {
	tracks: MusicTrack[];
	currentTrack: MusicTrack | null;
	isLoading: boolean;
	error: string | null;
	addFile: () => Promise<void>;
	addFolder: () => Promise<void>;
	addFileToQueue: (file: AudioFileReference) => Promise<void>;
	addFilesToQueue: (files: AudioFileReference[]) => Promise<void>;
	addFolderToQueue: (folderUrl: string) => Promise<void>;
	moveTrack: (trackId: string, direction: -1 | 1) => void;
	reorderTrack: (trackId: string, targetTrackId: string, placement: "before" | "after") => void;
	removeTrack: (trackId: string) => void;
	clearTracks: () => void;
}

const TracksContext = React.createContext<TracksContextValue | null>(null);

export function TracksProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
	const [tracks, setTracks] = React.useState<MusicTrack[]>([]);
	const [currentTrackId, setCurrentTrackId] = React.useState<string | null>(null);
	const [error, setError] = React.useState<string | null>(null);
	const tracksRef = React.useRef(tracks);
	const currentTrackIdRef = React.useRef(currentTrackId);
	const preferences = usePlayerPreferences();

	tracksRef.current = tracks;
	currentTrackIdRef.current = currentTrackId;

	const importer = useTrackImporter(
		tracksRef,
		currentTrackIdRef,
		setTracks,
		setCurrentTrackId,
		setError
	);
	const repeatCurrentTrack = preferences.repeat;
	const player = useAudioPlayer(
		tracks,
		currentTrackId,
		currentTrackIdRef,
		setCurrentTrackId,
		setError,
		preferences.shuffle,
		repeatCurrentTrack,
		preferences.playbackSpeed
	);

	const reorderTrack = React.useCallback(
		(trackId: string, targetTrackId: string, placement: "before" | "after") => {
			if (trackId === targetTrackId) return;

			const currentTracks = tracksRef.current;
			const sourceIndex = currentTracks.findIndex((track) => track.id === trackId);
			const targetIndex = currentTracks.findIndex((track) => track.id === targetTrackId);
			if (sourceIndex < 0 || targetIndex < 0) return;

			const updatedTracks = [...currentTracks];
			const [movedTrack] = updatedTracks.splice(sourceIndex, 1);
			const adjustedTargetIndex = updatedTracks.findIndex(
				(track) => track.id === targetTrackId
			);
			const insertionIndex = adjustedTargetIndex + (placement === "after" ? 1 : 0);
			updatedTracks.splice(insertionIndex, 0, movedTrack);
			tracksRef.current = updatedTracks;
			setTracks(updatedTracks);
		},
		[]
	);

	const moveTrack = React.useCallback(
		(trackId: string, direction: -1 | 1) => {
			const currentTracks = tracksRef.current;
			const currentIndex = currentTracks.findIndex((track) => track.id === trackId);
			if (currentIndex < 0) return;
			const targetTrack = currentTracks[currentIndex + direction];
			if (!targetTrack) return;
			reorderTrack(trackId, targetTrack.id, direction > 0 ? "after" : "before");
		},
		[reorderTrack]
	);

	const removeTrack = React.useCallback(
		(trackId: string) => {
			const removedIndex = tracksRef.current.findIndex((track) => track.id === trackId);
			if (removedIndex < 0) return;

			const removedTrack = tracksRef.current[removedIndex];
			const updatedTracks = tracksRef.current.filter((track) => track.id !== trackId);
			if (currentTrackIdRef.current === trackId) {
				player.stopPlayback();
				const nextTrack =
					updatedTracks[Math.min(removedIndex, updatedTracks.length - 1)] ?? null;
				currentTrackIdRef.current = nextTrack?.id ?? null;
				setCurrentTrackId(nextTrack?.id ?? null);
			}

			tracksRef.current = updatedTracks;
			setTracks(updatedTracks);
			importer.releaseTrackResources(removedTrack, updatedTracks);
		},
		[importer.releaseTrackResources, player.stopPlayback]
	);

	const clearTracks = React.useCallback(() => {
		player.stopPlayback();
		importer.clearQueueAssets();
		tracksRef.current = [];
		currentTrackIdRef.current = null;
		setTracks([]);
		setCurrentTrackId(null);
		setError(null);
	}, [importer.clearQueueAssets, player.stopPlayback]);

	const currentTrack = React.useMemo(
		() => tracks.find((track) => track.id === currentTrackId) ?? null,
		[tracks, currentTrackId]
	);
	const contextValue = React.useMemo<TracksContextValue>(
		() => ({
			...player,
			...preferences,
			tracks,
			currentTrack,
			isLoading: importer.isLoading,
			error,
			addFile: importer.addFile,
			addFolder: importer.addFolder,
			addFileToQueue: importer.addFileToQueue,
			addFilesToQueue: importer.addFilesToQueue,
			addFolderToQueue: importer.addFolderToQueue,
			moveTrack,
			reorderTrack,
			removeTrack,
			clearTracks
		}),
		[
			player,
			preferences,
			tracks,
			currentTrack,
			importer,
			error,
			moveTrack,
			reorderTrack,
			removeTrack,
			clearTracks
		]
	);

	return React.createElement(TracksContext.Provider, { value: contextValue }, children);
}

export function useTracks(): TracksContextValue {
	const context = React.useContext(TracksContext);
	if (!context) throw new Error("useTracks must be used within TracksProvider");
	return context;
}
