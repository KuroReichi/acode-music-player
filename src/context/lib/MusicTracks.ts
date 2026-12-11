import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
import { useAudioPlayer } from "./AudioPlayer";
import type { AudioPlayerState } from "./AudioPlayer";
import { isAudioFile, scanAudioFolder } from "./TrackFiles";
import type { AudioFileReference } from "./TrackFiles";

interface TracksContextValue extends AudioPlayerState {
	tracks: MusicTrack[];
	currentTrack: MusicTrack | null;
	isLoading: boolean;
	error: string | null;
	addFile: () => Promise<void>;
	addFolder: () => Promise<void>;
}

const TracksContext = React.createContext<TracksContextValue | null>(null);

export function TracksProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
	const [tracks, setTracks] = React.useState<MusicTrack[]>([]);
	const [currentTrackId, setCurrentTrackId] = React.useState<string | null>(null);
	const [isLoading, setIsLoading] = React.useState(false);
	const [error, setError] = React.useState<string | null>(null);
	const tracksRef = React.useRef(tracks);
	const currentTrackIdRef = React.useRef(currentTrackId);

	tracksRef.current = tracks;
	currentTrackIdRef.current = currentTrackId;

	const addTracks = React.useCallback((files: AudioFileReference[]) => {
		const existingUrls = new Set(tracksRef.current.map((track) => track.url));
		const additions: MusicTrack[] = [];

		for (const file of files) {
			if (!isAudioFile(file.name) || existingUrls.has(file.url)) continue;
			existingUrls.add(file.url);
			additions.push({
				id: file.url,
				title: getTrackTitle(file.name),
				url: file.url
			});
		}

		if (additions.length === 0) {
			setError("No new supported audio files were found.");
			return;
		}

		const updatedTracks = [...tracksRef.current, ...additions];
		tracksRef.current = updatedTracks;
		setTracks(updatedTracks);
		setError(null);

		if (!currentTrackIdRef.current) {
			currentTrackIdRef.current = additions[0].id;
			setCurrentTrackId(additions[0].id);
		}
	}, []);

	const addFile = React.useCallback(async () => {
		setIsLoading(true);
		setError(null);

		try {
			const fileBrowser = acode.require("fileBrowser");
			const selectedFile = await fileBrowser("file", "Select an audio track").catch(
				(selectionError) => {
					console.error("Unable to open audio file selector", selectionError);
					return null;
				}
			);
			if (!selectedFile) return;
			if (selectedFile.type !== "file" || !isAudioFile(selectedFile.name)) {
				setError("Select a supported audio file.");
				return;
			}
			addTracks([{ name: selectedFile.name, url: selectedFile.url }]);
		} catch (fileError) {
			console.error("Unable to add audio file", fileError);
			setError("Unable to add the selected audio file.");
		} finally {
			setIsLoading(false);
		}
	}, [addTracks]);

	const addFolder = React.useCallback(async () => {
		setIsLoading(true);
		setError(null);

		try {
			const fileBrowser = acode.require("fileBrowser");
			const selectedFolder = await fileBrowser("folder", "Select a music folder").catch(
				(selectionError) => {
					console.error("Unable to open music folder selector", selectionError);
					return null;
				}
			);
			if (!selectedFolder || selectedFolder.type !== "folder") return;
			addTracks(await scanAudioFolder(selectedFolder.url));
		} catch (folderError) {
			console.error("Unable to scan music folder", folderError);
			setError("Unable to load audio files from the selected folder.");
		} finally {
			setIsLoading(false);
		}
	}, [addTracks]);

	const player = useAudioPlayer(tracks, currentTrackId, setCurrentTrackId, setError);
	const currentTrack = tracks.find((track) => track.id === currentTrackId) ?? null;
	const contextValue: TracksContextValue = {
		...player,
		tracks,
		currentTrack,
		isLoading,
		error,
		addFile,
		addFolder
	};

	return React.createElement(TracksContext.Provider, { value: contextValue }, children);
}

export function useTracks(): TracksContextValue {
	const context = React.useContext(TracksContext);
	if (!context) throw new Error("useTracks must be used within TracksProvider");
	return context;
}

function getTrackTitle(fileName: string): string {
	const extensionIndex = fileName.lastIndexOf(".");
	return extensionIndex < 0 ? fileName : fileName.slice(0, extensionIndex);
}
