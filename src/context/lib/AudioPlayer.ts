import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
import {
	detachActiveSource,
	getPlaybackStartError,
	isNamedError,
	useAudioPlayerLifecycle
} from "./AudioPlayerLifecycle";
import { clearAudioBlobCache, createAudioBlobCache, pruneAudioBlobCache } from "./AudioBlobCache";
import type { AudioBlobCache } from "./AudioBlobCache";
import { createShuffleCycle, getProgressionDecision } from "./PlaybackProgression";
import type { ShuffleCycle } from "./PlaybackProgression";
import { createAudioSource, releaseAudioSource } from "./TrackFiles";
import type { AudioSource } from "./TrackFiles";

export interface AudioPlayerState {
	currentTime: number;
	duration: number;
	isPlaying: boolean;
	playTrack: (trackId: string) => Promise<void>;
	togglePlayback: () => void;
	seek: (time: number) => void;
	playPrevious: () => void;
	playNext: () => void;
	stopPlayback: () => void;
}

export function useAudioPlayer(
	tracks: MusicTrack[],
	currentTrackId: string | null,
	currentTrackIdRef: React.RefObject<string | null>,
	setCurrentTrackId: React.Dispatch<React.SetStateAction<string | null>>,
	setError: React.Dispatch<React.SetStateAction<string | null>>,
	shuffle: boolean,
	repeatCurrentTrack: boolean
): AudioPlayerState {
	const [currentTime, setCurrentTime] = React.useState(0);
	const [duration, setDuration] = React.useState(0);
	const [isPlaying, setIsPlaying] = React.useState(false);

	const audioBlobCacheRef = React.useRef<AudioBlobCache | null>(null);
	const audioBlobCache = audioBlobCacheRef.current ?? createAudioBlobCache();
	audioBlobCacheRef.current = audioBlobCache;
	const tracksRef = React.useRef(tracks);
	const shuffleRef = React.useRef(shuffle);
	const repeatCurrentTrackRef = React.useRef(repeatCurrentTrack);
	const shuffleModeRef = React.useRef(shuffle);
	const shuffleCycleRef = React.useRef<ShuffleCycle>({ trackIds: [], currentIndex: -1 });
	const loadedTrackIdRef = React.useRef<string | null>(null);
	const loadedRequestIdRef = React.useRef<number | null>(null);
	const activeSourceRef = React.useRef<AudioSource | null>(null);
	const loadRequestRef = React.useRef(0);
	const navigateTrackRef = React.useRef<(direction: -1 | 1, automatic?: boolean) => void>(
		() => undefined
	);

	tracksRef.current = tracks;
	currentTrackIdRef.current = currentTrackId;
	shuffleRef.current = shuffle;
	repeatCurrentTrackRef.current = repeatCurrentTrack;

	const audioRef = useAudioPlayerLifecycle({
		currentTrackIdRef,
		loadedTrackIdRef,
		loadedRequestIdRef,
		activeSourceRef,
		loadRequestRef,
		navigateTrackRef,
		setCurrentTime,
		setDuration,
		setIsPlaying,
		setError
	});

	React.useEffect(() => {
		pruneAudioBlobCache(audioBlobCache, new Set(tracks.map((track) => track.url)));
	}, [tracks, audioBlobCache]);

	React.useEffect(() => {
		return () => clearAudioBlobCache(audioBlobCache);
	}, [audioBlobCache]);

	const loadTrack = React.useCallback(
		async (trackId: string) => {
			const track = tracksRef.current.find((item) => item.id === trackId);
			const audio = audioRef.current;
			if (!track || !audio) return;

			const requestId = loadRequestRef.current + 1;
			loadRequestRef.current = requestId;
			currentTrackIdRef.current = trackId;
			setCurrentTrackId(trackId);
			setCurrentTime(0);
			setDuration(0);
			setError(null);
			detachActiveSource(audio, activeSourceRef, loadedTrackIdRef, loadedRequestIdRef);

			let source: AudioSource;
			try {
				source = await createAudioSource(track.url, audioBlobCache);
			} catch (sourceError) {
				if (requestId !== loadRequestRef.current) return;
				console.error("Unable to create selected audio source", sourceError);
				setError("Unable to load the selected audio file. Choose another file or retry.");
				return;
			}

			if (requestId !== loadRequestRef.current) {
				releaseAudioSource(source);
				return;
			}

			activeSourceRef.current = source;
			loadedTrackIdRef.current = trackId;
			loadedRequestIdRef.current = requestId;
			try {
				audio.src = source.url;
				audio.load();
			} catch (sourceError) {
				if (requestId !== loadRequestRef.current) return;
				console.error("Unable to attach selected audio source", sourceError);
				detachActiveSource(audio, activeSourceRef, loadedTrackIdRef, loadedRequestIdRef);
				setError("Unable to load the selected audio file. Choose another file or retry.");
				return;
			}

			try {
				await audio.play();
			} catch (playError) {
				if (requestId !== loadRequestRef.current) return;
				console.error("Unable to start selected audio track", playError);
				if (audio.error) {
					detachActiveSource(
						audio,
						activeSourceRef,
						loadedTrackIdRef,
						loadedRequestIdRef
					);
					setCurrentTime(0);
					setDuration(0);
					setError(
						"The selected audio source could not be loaded. Choose another file or retry."
					);
				} else if (audio.paused && isNamedError(playError, "AbortError")) {
					return;
				} else {
					setError(getPlaybackStartError(playError));
				}
			}
		},
		[audioBlobCache, setCurrentTrackId, setError]
	);

	const playTrack = React.useCallback(
		(trackId: string) => {
			if (!tracksRef.current.some((track) => track.id === trackId)) return Promise.resolve();
			shuffleModeRef.current = shuffleRef.current;
			shuffleCycleRef.current = shuffleRef.current
				? createShuffleCycle(
						tracksRef.current.map((track) => track.id),
						trackId
					)
				: { trackIds: [], currentIndex: -1 };
			return loadTrack(trackId);
		},
		[loadTrack]
	);

	const stopPlayback = React.useCallback(() => {
		loadRequestRef.current += 1;
		detachActiveSource(audioRef.current, activeSourceRef, loadedTrackIdRef, loadedRequestIdRef);
		setCurrentTime(0);
		setDuration(0);
	}, []);

	const resumePlayback = React.useCallback(async () => {
		const audio = audioRef.current;
		const trackId = currentTrackIdRef.current;
		const requestId = loadRequestRef.current;
		if (!audio || !trackId || loadedTrackIdRef.current !== trackId) return;

		try {
			await audio.play();
			if (requestId === loadRequestRef.current && loadedTrackIdRef.current === trackId) {
				setError(null);
			}
		} catch (playError) {
			if (requestId !== loadRequestRef.current || loadedTrackIdRef.current !== trackId) {
				return;
			}
			console.error("Unable to resume audio playback", playError);
			if (audio.error) {
				detachActiveSource(audio, activeSourceRef, loadedTrackIdRef, loadedRequestIdRef);
				setCurrentTime(0);
				setDuration(0);
				setError("The selected audio source could not be loaded.");
			} else if (audio.paused && isNamedError(playError, "AbortError")) {
				return;
			} else {
				setError(getPlaybackStartError(playError));
			}
		}
	}, [setError]);

	const restartCurrentTrack = React.useCallback(() => {
		const audio = audioRef.current;
		const trackId = currentTrackIdRef.current;
		if (
			!audio ||
			!trackId ||
			loadedTrackIdRef.current !== trackId ||
			!activeSourceRef.current
		) {
			return;
		}

		audio.currentTime = 0;
		setCurrentTime(0);
		void resumePlayback();
	}, [resumePlayback]);

	const togglePlayback = React.useCallback(() => {
		const audio = audioRef.current;
		const trackId = currentTrackIdRef.current;
		if (!audio || !trackId) return;

		if (!audio.paused) {
			audio.pause();
			return;
		}

		if (loadedTrackIdRef.current !== trackId) {
			void playTrack(trackId);
			return;
		}

		void resumePlayback();
	}, [playTrack, resumePlayback]);

	const seek = React.useCallback((time: number) => {
		const audio = audioRef.current;
		if (!audio || !Number.isFinite(time) || !Number.isFinite(audio.duration)) return;

		const nextTime = Math.max(0, Math.min(time, audio.duration));
		audio.currentTime = nextTime;
		setCurrentTime(nextTime);
	}, []);

	const navigateTrack = React.useCallback(
		(direction: -1 | 1, automatic = false) => {
			if (automatic && repeatCurrentTrackRef.current) {
				restartCurrentTrack();
				return;
			}

			const decision = getProgressionDecision(
				tracksRef.current.map((track) => track.id),
				currentTrackIdRef.current,
				direction,
				shuffleRef.current,
				shuffleCycleRef.current,
				shuffleModeRef.current
			);
			shuffleCycleRef.current = decision.shuffleCycle;
			shuffleModeRef.current = shuffleRef.current;

			if (!decision.trackId) {
				if (!automatic) stopPlayback();
				return;
			}

			if (
				decision.trackId === currentTrackIdRef.current &&
				loadedTrackIdRef.current === decision.trackId &&
				activeSourceRef.current
			) {
				restartCurrentTrack();
				return;
			}

			void loadTrack(decision.trackId);
		},
		[loadTrack, restartCurrentTrack, stopPlayback]
	);

	const playPrevious = React.useCallback(() => navigateTrack(-1), [navigateTrack]);
	const playNext = React.useCallback(() => navigateTrack(1), [navigateTrack]);
	navigateTrackRef.current = navigateTrack;

	return React.useMemo(
		() => ({
			currentTime,
			duration,
			isPlaying,
			playTrack,
			togglePlayback,
			seek,
			playPrevious,
			playNext,
			stopPlayback
		}),
		[
			currentTime,
			duration,
			isPlaying,
			playTrack,
			togglePlayback,
			seek,
			playPrevious,
			playNext,
			stopPlayback
		]
	);
}
