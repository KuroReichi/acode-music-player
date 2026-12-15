import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
import { useAudioPlayer } from "./AudioPlayer";
import type { AudioPlayerState } from "./AudioPlayer";
import { usePlayerPreferences } from "./PlayerControls";
import type { PlayerPreferences } from "./PlayerControls";
import { useTrackImporter } from "./TrackImport";
import type { AudioFileReference } from "./TrackFiles";

interface TracksContextValue extends AudioPlayerState, PlayerPreferences {
	tracks: MusicTrack[];
	currentTrack: MusicTrack | null;
	isLoading: boolean;
	error: string | null;
	addFile: () => Promise<void>;
	addFolder: () => Promise<void>;
	addFileToQueue: (file: AudioFileReference) => Promise<void>;
	addFolderToQueue: (folderUrl: string) => Promise<void>;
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
	const player = useAudioPlayer(
		tracks,
		currentTrackId,
		currentTrackIdRef,
		setCurrentTrackId,
		setError,
		preferences.shuffle,
		preferences.repeat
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
			importer.releaseArtworkForTrack(removedTrack, updatedTracks);
		},
		[importer.releaseArtworkForTrack, player.stopPlayback]
	);

	const clearTracks = React.useCallback(() => {
		importer.clearArtwork();
		player.stopPlayback();
		tracksRef.current = [];
		currentTrackIdRef.current = null;
		setTracks([]);
		setCurrentTrackId(null);
		setError(null);
	}, [importer.clearArtwork, player.stopPlayback]);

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
			addFolderToQueue: importer.addFolderToQueue,
			removeTrack,
			clearTracks
		}),
		[player, preferences, tracks, currentTrack, importer, error, removeTrack, clearTracks]
	);

	return React.createElement(TracksContext.Provider, { value: contextValue }, children);
}

export function useTracks(): TracksContextValue {
	const context = React.useContext(TracksContext);
	if (!context) throw new Error("useTracks must be used within TracksProvider");
	return context;
}
