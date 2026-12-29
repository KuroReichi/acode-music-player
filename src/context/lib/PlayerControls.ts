import React from "react";
import Database from "src/database";

export interface PlayerPreferences {
	shuffle: boolean;
	setShuffleState: React.Dispatch<React.SetStateAction<boolean>>;
	repeat: boolean;
	setRepeatState: React.Dispatch<React.SetStateAction<boolean>>;
	artworkSeekEnabled: boolean;
	setArtworkSeekEnabled: React.Dispatch<React.SetStateAction<boolean>>;
	artworkSeekSeconds: number;
	setArtworkSeekSeconds: React.Dispatch<React.SetStateAction<number>>;
	playbackSpeed: number;
	setPlaybackSpeed: React.Dispatch<React.SetStateAction<number>>;
}

const database = new Database();

export function usePlayerPreferences(): PlayerPreferences {
	const [shuffle, setShuffleState] = React.useState(() => readBooleanPreference("shuffle"));
	const [repeatCurrentTrack, setRepeatState] = React.useState(() =>
		readBooleanPreference("repeatOne")
	);
	const [artworkSeekEnabled, setArtworkSeekEnabled] = React.useState(() =>
		readBooleanPreference("artworkSeekEnabled", true)
	);
	const [artworkSeekSeconds, setArtworkSeekSeconds] = React.useState(() =>
		readNumberPreference("artworkSeekSeconds", 10)
	);
	const [playbackSpeed, setPlaybackSpeed] = React.useState(() =>
		readPlaybackSpeedPreference()
	);

	React.useEffect(() => {
		persistBooleanPreference("shuffle", shuffle);
	}, [shuffle]);

	React.useEffect(() => {
		persistBooleanPreference("repeatOne", repeatCurrentTrack);
	}, [repeatCurrentTrack]);

	React.useEffect(() => {
		persistBooleanPreference("artworkSeekEnabled", artworkSeekEnabled);
	}, [artworkSeekEnabled]);

	React.useEffect(() => {
		persistNumberPreference("artworkSeekSeconds", clampSeekSeconds(artworkSeekSeconds));
	}, [artworkSeekSeconds]);

	React.useEffect(() => {
		persistNumberPreference("playbackSpeed", normalizePlaybackSpeed(playbackSpeed));
	}, [playbackSpeed]);

	React.useEffect(() => {
		try {
			if (database.has("repeat")) database.delete("repeat");
		} catch (error) {
			console.error("Unable to remove the legacy queue-repeat preference", error);
		}
	}, []);

	React.useEffect(() => {
		try {
			database.delete("playing");
		} catch (error) {
			console.error("Unable to remove the legacy playback preference", error);
		}
	}, []);

	return React.useMemo(
		() => ({
			shuffle,
			setShuffleState,
			repeat: repeatCurrentTrack,
			setRepeatState,
			artworkSeekEnabled,
			setArtworkSeekEnabled,
			artworkSeekSeconds,
			setArtworkSeekSeconds,
			playbackSpeed,
			setPlaybackSpeed
		}),
		[shuffle, repeatCurrentTrack, artworkSeekEnabled, artworkSeekSeconds, playbackSpeed]
	);
}

function readBooleanPreference(name: string, fallback = false): boolean {
	try {
		const value = database.get(name)?.data;
		return typeof value === "boolean" ? value : fallback;
	} catch (error) {
		console.error("Unable to read player preference", error);
		return fallback;
	}
}

function persistBooleanPreference(name: string, value: boolean): void {
	try {
		database.set(name, value);
	} catch (error) {
		console.error("Unable to save player preference", error);
	}
}

function readNumberPreference(name: string, fallback: number): number {
	try {
		const value = database.get(name)?.data;
		return typeof value === "number" && Number.isFinite(value)
			? clampSeekSeconds(value)
			: fallback;
	} catch (error) {
		console.error("Unable to read numeric player preference", error);
		return fallback;
	}
}

function persistNumberPreference(name: string, value: number): void {
	try {
		database.set(name, value);
	} catch (error) {
		console.error("Unable to save numeric player preference", error);
	}
}

function clampSeekSeconds(value: number): number {
	return Math.min(60, Math.max(1, Math.round(value)));
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

function readPlaybackSpeedPreference(): number {
	try {
		const value = database.get("playbackSpeed")?.data;
		return typeof value === "number" && PLAYBACK_SPEEDS.includes(value as (typeof PLAYBACK_SPEEDS)[number])
			? value
			: 1;
	} catch (error) {
		console.error("Unable to read playback speed preference", error);
		return 1;
	}
}

function normalizePlaybackSpeed(value: number): number {
	return PLAYBACK_SPEEDS.includes(value as (typeof PLAYBACK_SPEEDS)[number]) ? value : 1;
}
