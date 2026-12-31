import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
import { useAudioPlayer } from "./AudioPlayer";
import type { AudioPlayerState } from "./AudioPlayer";
import { usePlayerPreferences } from "./PlayerControls";
import type { PlayerPreferences } from "./PlayerControls";
import { useTrackImporter } from "./TrackImport";
import type { AudioFileReference } from "src/media/AudioFileReference";
import Database from "src/database";

interface TracksContextValue extends AudioPlayerState, PlayerPreferences {
	tracks: MusicTrack[];
	currentTrack: MusicTrack | null;
	isLoading: boolean;
	error: string | null;
	addFile: () => Promise<void>;
	addFolder: () => Promise<void>;
	addFileToQueue: (file: AudioFileReference) => Promise<void>;
	addFilesToQueue: (files: AudioFileReference[], preserveInputOrder?: boolean) => Promise<void>;
	addFolderToQueue: (folderUrl: string) => Promise<void>;
	moveTrack: (trackId: string, direction: -1 | 1) => void;
	reorderTrack: (trackId: string, targetTrackId: string, placement: "before" | "after") => void;
	setTrackFavorite: (trackId: string, favorite: boolean) => void;
	removeTrack: (trackId: string) => void;
	clearTracks: () => void;
}

interface PersistedQueueTrack {
	name: string;
	url: string;
	size?: number;
	modifiedDate?: number;
}

const TracksContext = React.createContext<TracksContextValue | null>(null);
const database = new Database();

export function TracksProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
	const [tracks, setTracks] = React.useState<MusicTrack[]>([]);
	const [currentTrackId, setCurrentTrackId] = React.useState<string | null>(null);
	const [error, setError] = React.useState<string | null>(null);
	const [queueReady, setQueueReady] = React.useState(false);
	const tracksRef = React.useRef(tracks);
	const currentTrackIdRef = React.useRef(currentTrackId);
	const previousTrackCountRef = React.useRef<number | null>(null);
	const favoriteTrackIdsRef = React.useRef(readFavoriteTrackIds());
	const preferences = usePlayerPreferences();

	tracksRef.current = tracks;
	currentTrackIdRef.current = currentTrackId;

	const importer = useTrackImporter(
		tracksRef,
		currentTrackIdRef,
		setTracks,
		setCurrentTrackId,
		setError,
		preferences.queueOrdering,
		favoriteTrackIdsRef
	);
	const player = useAudioPlayer(
		tracks,
		currentTrackId,
		currentTrackIdRef,
		setCurrentTrackId,
		setError,
		preferences.shuffle,
		preferences.repeat,
		preferences.playbackSpeed,
		preferences.shuffleOnlyUnplayedTracks,
		preferences.pauseWhenMuted,
		preferences.notifyNextSong
	);

	React.useEffect(() => {
		let active = true;
		const savedQueue =
			preferences.saveQueueTracks === "disabled" ? [] : readSavedQueue();

		void (async () => {
			try {
				if (savedQueue.length > 0) {
					await importer.addFilesToQueue(savedQueue, true);
				}
			} catch (restoreError) {
				console.error("Unable to restore the saved music queue", restoreError);
			} finally {
				if (active) setQueueReady(true);
			}
		})();

		return () => {
			active = false;
		};
	}, []);

	React.useEffect(() => {
		if (!queueReady) return;

		const previousCount = previousTrackCountRef.current;
		if (
			previousCount === 0 &&
			tracks.length > 0 &&
			preferences.autoPlayFirstTrackAdded
		) {
			const firstTrackId = currentTrackIdRef.current ?? tracks[0].id;
			void player.playTrack(firstTrackId);
		}
		previousTrackCountRef.current = tracks.length;
	}, [tracks, queueReady, preferences.autoPlayFirstTrackAdded, player.playTrack]);

	React.useEffect(() => {
		if (!queueReady) return;

		if (preferences.saveQueueTracks === "disabled") {
			try {
				database.delete("savedQueueTracks");
			} catch (saveError) {
				console.error("Unable to remove the saved queue", saveError);
			}
			return;
		}

		const tracksToSave = preferences.saveQueueTracks === "favorites"
			? tracks.filter((track) => track.isFavorite)
			: tracks;
		const savedQueue: PersistedQueueTrack[] = tracksToSave.map((track) => ({
			name: track.fileName || getFileName(track.url),
			url: track.url,
			...(Number.isFinite(track.size) ? { size: track.size } : {}),
			...(Number.isFinite(track.modifiedDate) ? { modifiedDate: track.modifiedDate } : {})
		}));

		try {
			database.set("savedQueueTracks", savedQueue);
		} catch (saveError) {
			console.error("Unable to save the music queue", saveError);
		}
	}, [queueReady, tracks, preferences.saveQueueTracks]);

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

	const setTrackFavorite = React.useCallback((trackId: string, favorite: boolean) => {
		const nextFavoriteIds = new Set(favoriteTrackIdsRef.current);
		if (favorite) nextFavoriteIds.add(trackId);
		else nextFavoriteIds.delete(trackId);
		favoriteTrackIdsRef.current = nextFavoriteIds;

		try {
			database.set("favoriteTrackIds", Array.from(nextFavoriteIds));
		} catch (favoriteError) {
			console.error("Unable to save favorite tracks", favoriteError);
		}

		const updatedTracks = tracksRef.current.map((track) =>
			track.id === trackId ? { ...track, isFavorite: favorite } : track
		);
		tracksRef.current = updatedTracks;
		setTracks(updatedTracks);
	}, []);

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
			setTrackFavorite,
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
			setTrackFavorite,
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

function readFavoriteTrackIds(): Set<string> {
	try {
		const value = database.get("favoriteTrackIds")?.data;
		return Array.isArray(value) && value.every((entry) => typeof entry === "string")
			? new Set(value)
			: new Set();
	} catch (error) {
		console.error("Unable to read favorite tracks", error);
		return new Set();
	}
}

function readSavedQueue(): AudioFileReference[] {
	try {
		const value = database.get("savedQueueTracks")?.data;
		if (!Array.isArray(value)) return [];
		return value.flatMap((entry): AudioFileReference[] => {
			if (
				typeof entry !== "object" ||
				entry === null ||
				!("url" in entry) ||
				!("name" in entry) ||
				typeof entry.url !== "string" ||
				typeof entry.name !== "string"
			) {
				return [];
			}
			return [{
				url: entry.url,
				name: entry.name,
				...(typeof entry.size === "number" ? { size: entry.size } : {}),
				...(typeof entry.modifiedDate === "number" ? { modifiedDate: entry.modifiedDate } : {}),
				statResolved:
					typeof entry.size === "number" && typeof entry.modifiedDate === "number"
			}];
		});
	} catch (error) {
		console.error("Unable to read the saved music queue", error);
		return [];
	}
}

function getFileName(url: string): string {
	try {
		const parsed = new URL(url);
		const name = parsed.pathname.split("/").filter(Boolean).pop();
		return name ? decodeURIComponent(name) : url;
	} catch {
		return url.split(/[\\/]/).filter(Boolean).pop() ?? url;
	}
}
