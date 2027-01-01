import React from "react";
import type { AudioSource } from "src/media/AudioAssetCache";

export interface AudioPlayerLifecycleOptions {
	currentTrackIdRef: React.RefObject<string | null>;
	loadedTrackIdRef: React.RefObject<string | null>;
	loadedRequestIdRef: React.RefObject<number | null>;
	activeSourceRef: React.RefObject<AudioSource | null>;
	loadRequestRef: React.RefObject<number>;
	navigateTrackRef: React.RefObject<(direction: -1 | 1, automatic?: boolean) => void>;
	pauseWhenMutedRef: React.RefObject<boolean>;
	setCurrentTime: React.Dispatch<React.SetStateAction<number>>;
	setDuration: React.Dispatch<React.SetStateAction<number>>;
	setIsPlaying: React.Dispatch<React.SetStateAction<boolean>>;
	setError: React.Dispatch<React.SetStateAction<string | null>>;
}

export function useAudioPlayerLifecycle(
	options: AudioPlayerLifecycleOptions
): React.RefObject<HTMLAudioElement | null> {
	const audioRef = React.useRef<HTMLAudioElement | null>(null);
	const {
		currentTrackIdRef,
		loadedTrackIdRef,
		loadedRequestIdRef,
		activeSourceRef,
		loadRequestRef,
		navigateTrackRef,
		pauseWhenMutedRef,
		setCurrentTime,
		setDuration,
		setIsPlaying,
		setError
	} = options;

	React.useEffect(() => {
		const audio = new Audio();
		audio.preload = "metadata";
		audioRef.current = audio;

		const isCurrentSource = () =>
			loadedRequestIdRef.current === loadRequestRef.current &&
			loadedTrackIdRef.current === currentTrackIdRef.current;
		const updateTime = () => {
			if (isCurrentSource()) {
				setCurrentTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
			}
		};
		const updateDuration = () => {
			if (isCurrentSource()) {
				setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
			}
		};
		// HTMLMediaElement volume is separate from Android's system media-stream volume.
		const updatePlaying = () => {
			setIsPlaying(!audio.paused);
			if (pauseWhenMutedRef.current && !audio.paused && (audio.muted || audio.volume <= 0)) {
				audio.pause();
			}
		};
		const handleVolumeChange = () => {
			if (pauseWhenMutedRef.current && (audio.muted || audio.volume <= 0)) audio.pause();
		};
		const handleEnded = () => {
			if (!audio.ended || !isCurrentSource()) return;
			setIsPlaying(false);
			navigateTrackRef.current(1, true);
		};
		const handleError = () => {
			if (!audio.error || !isCurrentSource()) return;
			setIsPlaying(false);
			detachActiveSource(audio, activeSourceRef, loadedTrackIdRef, loadedRequestIdRef);
			setCurrentTime(0);
			setDuration(0);
			setError(
				"The selected audio source could not be loaded. Choose another file or retry."
			);
		};

		audio.addEventListener("timeupdate", updateTime);
		audio.addEventListener("loadedmetadata", updateDuration);
		audio.addEventListener("durationchange", updateDuration);
		audio.addEventListener("play", updatePlaying);
		audio.addEventListener("pause", updatePlaying);
		audio.addEventListener("volumechange", handleVolumeChange);
		audio.addEventListener("ended", handleEnded);
		audio.addEventListener("error", handleError);

		return () => {
			loadRequestRef.current += 1;
			audio.removeEventListener("timeupdate", updateTime);
			audio.removeEventListener("loadedmetadata", updateDuration);
			audio.removeEventListener("durationchange", updateDuration);
			audio.removeEventListener("play", updatePlaying);
			audio.removeEventListener("pause", updatePlaying);
			audio.removeEventListener("volumechange", handleVolumeChange);
			audio.removeEventListener("ended", handleEnded);
			audio.removeEventListener("error", handleError);
			detachActiveSource(audio, activeSourceRef, loadedTrackIdRef, loadedRequestIdRef);
			audioRef.current = null;
		};
	}, [
		activeSourceRef,
		currentTrackIdRef,
		loadRequestRef,
		loadedRequestIdRef,
		loadedTrackIdRef,
		navigateTrackRef,
		setCurrentTime,
		setDuration,
		setError,
		setIsPlaying
	]);

	return audioRef;
}

export function detachActiveSource(
	audio: HTMLAudioElement | null,
	activeSourceRef: React.RefObject<AudioSource | null>,
	loadedTrackIdRef: React.RefObject<string | null>,
	loadedRequestIdRef: React.RefObject<number | null>
): void {
	const activeSource = activeSourceRef.current;

	if (audio) {
		audio.pause();
		audio.removeAttribute("src");
		audio.load();
	}

	activeSourceRef.current = null;
	loadedTrackIdRef.current = null;
	loadedRequestIdRef.current = null;
	if (activeSource) activeSource.release();
}

export function getPlaybackStartError(error: unknown): string {
	if (isNamedError(error, "NotAllowedError")) {
		return "Playback was blocked by browser policy. Try again after a user gesture.";
	}
	return "Unable to start playback. Check the audio file and try again.";
}

export function isNamedError(error: unknown, name: string): boolean {
	return typeof error === "object" && error !== null && "name" in error && error.name === name;
}
