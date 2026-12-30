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
	artworkHoldBoostEnabled: boolean;
	setArtworkHoldBoostEnabled: React.Dispatch<React.SetStateAction<boolean>>;
	artworkHoldDurationMs: number;
	setArtworkHoldDurationMs: React.Dispatch<React.SetStateAction<number>>;
	artworkHoldPlaybackRate: number;
	setArtworkHoldPlaybackRate: React.Dispatch<React.SetStateAction<number>>;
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
	const [playbackSpeed, setPlaybackSpeed] = React.useState(() => readPlaybackSpeedPreference());
	const [artworkHoldBoostEnabled, setArtworkHoldBoostEnabled] = React.useState(() =>
		readBooleanPreference("artworkHoldBoostEnabled", true)
	);
	const [artworkHoldDurationMs, setArtworkHoldDurationMs] = React.useState(() =>
		readBoundedNumberPreference("artworkHoldDurationMs", 500, 500, 5000)
	);
	const [artworkHoldPlaybackRate, setArtworkHoldPlaybackRate] = React.useState(() =>
		readArtworkHoldRatePreference()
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
		persistBooleanPreference("artworkHoldBoostEnabled", artworkHoldBoostEnabled);
	}, [artworkHoldBoostEnabled]);

	React.useEffect(() => {
		persistNumberPreference(
			"artworkHoldDurationMs",
			normalizeArtworkHoldDuration(artworkHoldDurationMs)
		);
	}, [artworkHoldDurationMs]);

	React.useEffect(() => {
		persistNumberPreference(
			"artworkHoldPlaybackRate",
			normalizeArtworkHoldRate(artworkHoldPlaybackRate)
		);
	}, [artworkHoldPlaybackRate]);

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
			setPlaybackSpeed,
			artworkHoldBoostEnabled,
			setArtworkHoldBoostEnabled,
			artworkHoldDurationMs,
			setArtworkHoldDurationMs,
			artworkHoldPlaybackRate,
			setArtworkHoldPlaybackRate
		}),
		[
			shuffle,
			repeatCurrentTrack,
			artworkSeekEnabled,
			artworkSeekSeconds,
			playbackSpeed,
			artworkHoldBoostEnabled,
			artworkHoldDurationMs,
			artworkHoldPlaybackRate
		]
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

const ARTWORK_SEEK_INTERVALS = [3, 5, 10, 15] as const;

function clampSeekSeconds(value: number): number {
	return ARTWORK_SEEK_INTERVALS.reduce((nearest, candidate) =>
		Math.abs(candidate - value) <= Math.abs(nearest - value) ? candidate : nearest
	);
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;

function readPlaybackSpeedPreference(): number {
	try {
		const value = database.get("playbackSpeed")?.data;
		return typeof value === "number" &&
			PLAYBACK_SPEEDS.includes(value as (typeof PLAYBACK_SPEEDS)[number])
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

function readBoundedNumberPreference(
	name: string,
	fallback: number,
	minimum: number,
	maximum: number
): number {
	try {
		const value = database.get(name)?.data;
		return typeof value === "number" && Number.isFinite(value)
			? Math.min(maximum, Math.max(minimum, value))
			: fallback;
	} catch (error) {
		console.error("Unable to read bounded player preference", error);
		return fallback;
	}
}

const ARTWORK_HOLD_RATES = [1.25, 1.5, 1.75, 2, 2.5, 3, 4] as const;

function readArtworkHoldRatePreference(): number {
	try {
		const value = database.get("artworkHoldPlaybackRate")?.data;
		return typeof value === "number" &&
			ARTWORK_HOLD_RATES.includes(value as (typeof ARTWORK_HOLD_RATES)[number])
			? value
			: 2;
	} catch (error) {
		console.error("Unable to read artwork hold playback rate", error);
		return 2;
	}
}

function normalizeArtworkHoldRate(value: number): number {
	return ARTWORK_HOLD_RATES.includes(value as (typeof ARTWORK_HOLD_RATES)[number]) ? value : 2;
}

function normalizeArtworkHoldDuration(value: number): number {
	return Math.min(5000, Math.max(500, Math.round(value)));
}
