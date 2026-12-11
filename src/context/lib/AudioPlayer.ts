import React from "react";
import type { MusicTrack } from "src/types/MusicTrack";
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
}

export function useAudioPlayer(
	tracks: MusicTrack[],
	currentTrackId: string | null,
	setCurrentTrackId: React.Dispatch<React.SetStateAction<string | null>>,
	setError: React.Dispatch<React.SetStateAction<string | null>>
): AudioPlayerState {
	const [currentTime, setCurrentTime] = React.useState(0);
	const [duration, setDuration] = React.useState(0);
	const [isPlaying, setIsPlaying] = React.useState(false);

	const audioRef = React.useRef<HTMLAudioElement | null>(null);
	const tracksRef = React.useRef(tracks);
	const currentTrackIdRef = React.useRef(currentTrackId);
	const loadedTrackIdRef = React.useRef<string | null>(null);
	const activeSourceRef = React.useRef<AudioSource | null>(null);
	const loadRequestRef = React.useRef(0);
	const playTrackRef = React.useRef<(trackId: string) => Promise<void>>(async () => undefined);

	tracksRef.current = tracks;
	currentTrackIdRef.current = currentTrackId;

	const playTrack = React.useCallback(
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
			audio.pause();

			let source: AudioSource | null = null;

			try {
				source = await createAudioSource(track.url);
				if (requestId !== loadRequestRef.current) {
					releaseAudioSource(source);
					return;
				}

				if (activeSourceRef.current) releaseAudioSource(activeSourceRef.current);
				activeSourceRef.current = source;
				loadedTrackIdRef.current = trackId;
				audio.src = source.url;
				audio.load();
				await audio.play();
			} catch (playError) {
				if (requestId !== loadRequestRef.current) {
					if (source && source !== activeSourceRef.current) releaseAudioSource(source);
					return;
				}
				console.error("Unable to play selected track", playError);
				setIsPlaying(false);
				setError("Unable to play the selected audio file.");
			}
		},
		[setCurrentTrackId, setError]
	);

	playTrackRef.current = playTrack;

	const togglePlayback = React.useCallback(() => {
		const audio = audioRef.current;
		const trackId = currentTrackIdRef.current;
		if (!audio || !trackId) return;

		if (audio.paused) {
			if (loadedTrackIdRef.current !== trackId) {
				void playTrack(trackId);
				return;
			}
			audio.play().catch((playError) => {
				console.error("Unable to resume playback", playError);
				setError("Unable to resume playback.");
			});
		} else {
			audio.pause();
		}
	}, [playTrack, setError]);

	const seek = React.useCallback((time: number) => {
		const audio = audioRef.current;
		if (!audio || !Number.isFinite(audio.duration)) return;

		const nextTime = Math.max(0, Math.min(time, audio.duration));
		audio.currentTime = nextTime;
		setCurrentTime(nextTime);
	}, []);

	const skipTrack = React.useCallback(
		(offset: number) => {
			const trackList = tracksRef.current;
			if (trackList.length === 0) return;

			const currentIndex = trackList.findIndex(
				(track) => track.id === currentTrackIdRef.current
			);
			const targetIndex =
				currentIndex < 0
					? offset > 0
						? 0
						: trackList.length - 1
					: (currentIndex + offset + trackList.length) % trackList.length;
			void playTrack(trackList[targetIndex].id);
		},
		[playTrack]
	);

	React.useEffect(() => {
		const audio = new Audio();
		audio.preload = "metadata";
		audioRef.current = audio;

		const updateTime = () =>
			setCurrentTime(Number.isFinite(audio.currentTime) ? audio.currentTime : 0);
		const updateDuration = () =>
			setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
		const updatePlaying = () => setIsPlaying(!audio.paused);
		const handleError = () => {
			setIsPlaying(false);
			setError("Unable to play the selected audio file.");
		};
		const playFollowingTrack = () => {
			const currentIndex = tracksRef.current.findIndex(
				(track) => track.id === currentTrackIdRef.current
			);
			const followingTrack = tracksRef.current[currentIndex + 1];
			if (followingTrack) void playTrackRef.current(followingTrack.id);
			else setIsPlaying(false);
		};

		audio.addEventListener("timeupdate", updateTime);
		audio.addEventListener("loadedmetadata", updateDuration);
		audio.addEventListener("durationchange", updateDuration);
		audio.addEventListener("play", updatePlaying);
		audio.addEventListener("pause", updatePlaying);
		audio.addEventListener("ended", playFollowingTrack);
		audio.addEventListener("error", handleError);

		return () => {
			loadRequestRef.current += 1;
			audio.removeEventListener("timeupdate", updateTime);
			audio.removeEventListener("loadedmetadata", updateDuration);
			audio.removeEventListener("durationchange", updateDuration);
			audio.removeEventListener("play", updatePlaying);
			audio.removeEventListener("pause", updatePlaying);
			audio.removeEventListener("ended", playFollowingTrack);
			audio.removeEventListener("error", handleError);
			audio.pause();
			audio.removeAttribute("src");
			audio.load();
			if (activeSourceRef.current) {
				releaseAudioSource(activeSourceRef.current);
				activeSourceRef.current = null;
			}
			audioRef.current = null;
		};
	}, []);

	return {
		currentTime,
		duration,
		isPlaying,
		playTrack,
		togglePlayback,
		seek,
		playPrevious: () => skipTrack(-1),
		playNext: () => skipTrack(1)
	};
}
