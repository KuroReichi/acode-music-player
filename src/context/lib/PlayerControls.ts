import React from "react";
import Database from "src/database";

export type QueueOrdering =
	| "title-asc"
	| "title-desc"
	| "artist-asc"
	| "artist-desc"
	| "newest"
	| "oldest"
	| "random";

export type SaveQueueTracksMode = "all" | "favorites" | "disabled";

export interface PlayerPreferences {
	shuffle: boolean;
	setShuffleState: React.Dispatch<React.SetStateAction<boolean>>;
	repeat: boolean;
	setRepeatState: React.Dispatch<React.SetStateAction<boolean>>;
	rememberShuffle: boolean;
	setRememberShuffle: React.Dispatch<React.SetStateAction<boolean>>;
	rememberRepeatOne: boolean;
	setRememberRepeatOne: React.Dispatch<React.SetStateAction<boolean>>;
	pauseWhenMuted: boolean;
	setPauseWhenMuted: React.Dispatch<React.SetStateAction<boolean>>;
	playAudioWhenSelected: boolean;
	setPlayAudioWhenSelected: React.Dispatch<React.SetStateAction<boolean>>;
	shuffleOnlyUnplayedTracks: boolean;
	setShuffleOnlyUnplayedTracks: React.Dispatch<React.SetStateAction<boolean>>;
	autoPlayFirstTrackAdded: boolean;
	setAutoPlayFirstTrackAdded: React.Dispatch<React.SetStateAction<boolean>>;
	notifyNextSong: boolean;
	setNotifyNextSong: React.Dispatch<React.SetStateAction<boolean>>;
	queueOrdering: QueueOrdering;
	setQueueOrdering: React.Dispatch<React.SetStateAction<QueueOrdering>>;
	saveQueueTracks: SaveQueueTracksMode;
	setSaveQueueTracks: React.Dispatch<React.SetStateAction<SaveQueueTracksMode>>;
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
	resetAllSettings: () => void;
}

const database = new Database();

export function usePlayerPreferences(): PlayerPreferences {
	const [rememberShuffle, setRememberShuffle] = React.useState(() =>
		readBooleanPreference("rememberShuffle", true)
	);
	const [rememberRepeatOne, setRememberRepeatOne] = React.useState(() =>
		readBooleanPreference("rememberRepeatOne", true)
	);
	const [shuffle, setShuffleState] = React.useState(() =>
		readBooleanPreference("rememberShuffle", true) &&
		readBooleanPreference("shuffle", false)
	);
	const [repeatCurrentTrack, setRepeatState] = React.useState(() =>
		readBooleanPreference("rememberRepeatOne", true) &&
		readBooleanPreference("repeatOne", false)
	);
	const [pauseWhenMuted, setPauseWhenMuted] = React.useState(() =>
		readBooleanPreference("pauseWhenMuted", false)
	);
	const [playAudioWhenSelected, setPlayAudioWhenSelected] = React.useState(() =>
		readBooleanPreference("playAudioWhenSelected", true)
	);
	const [shuffleOnlyUnplayedTracks, setShuffleOnlyUnplayedTracks] = React.useState(() =>
		readBooleanPreference("shuffleOnlyUnplayedTracks", true)
	);
	const [autoPlayFirstTrackAdded, setAutoPlayFirstTrackAdded] = React.useState(() =>
		readBooleanPreference("autoPlayFirstTrackAdded", false)
	);
	const [notifyNextSong, setNotifyNextSong] = React.useState(() =>
		readBooleanPreference("notifyNextSong", false)
	);
	const [queueOrdering, setQueueOrdering] = React.useState<QueueOrdering>(() =>
		readQueueOrderingPreference()
	);
	const [saveQueueTracks, setSaveQueueTracks] = React.useState<SaveQueueTracksMode>(() =>
		readSaveQueueTracksPreference()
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
		persistBooleanPreference("rememberShuffle", rememberShuffle);
		if (rememberShuffle) persistBooleanPreference("shuffle", shuffle);
		else deletePreference("shuffle");
	}, [rememberShuffle, shuffle]);

	React.useEffect(() => {
		persistBooleanPreference("rememberRepeatOne", rememberRepeatOne);
		if (rememberRepeatOne) persistBooleanPreference("repeatOne", repeatCurrentTrack);
		else deletePreference("repeatOne");
	}, [rememberRepeatOne, repeatCurrentTrack]);

	React.useEffect(() => persistBooleanPreference("pauseWhenMuted", pauseWhenMuted), [pauseWhenMuted]);
	React.useEffect(() => persistBooleanPreference("playAudioWhenSelected", playAudioWhenSelected), [playAudioWhenSelected]);
	React.useEffect(() => persistBooleanPreference("shuffleOnlyUnplayedTracks", shuffleOnlyUnplayedTracks), [shuffleOnlyUnplayedTracks]);
	React.useEffect(() => persistBooleanPreference("autoPlayFirstTrackAdded", autoPlayFirstTrackAdded), [autoPlayFirstTrackAdded]);
	React.useEffect(() => persistBooleanPreference("notifyNextSong", notifyNextSong), [notifyNextSong]);

	React.useEffect(() => {
		persistStringPreference("queueOrdering", queueOrdering);
	}, [queueOrdering]);

	React.useEffect(() => {
		persistStringPreference("saveQueueTracks", saveQueueTracks);
	}, [saveQueueTracks]);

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

	const resetAllSettings = React.useCallback(() => {
		setRememberShuffle(true);
		setRememberRepeatOne(true);
		setShuffleState(false);
		setRepeatState(false);
		setPauseWhenMuted(false);
		setPlayAudioWhenSelected(true);
		setShuffleOnlyUnplayedTracks(true);
		setAutoPlayFirstTrackAdded(false);
		setNotifyNextSong(false);
		setQueueOrdering("title-asc");
		setSaveQueueTracks("disabled");
		setArtworkSeekEnabled(true);
		setArtworkSeekSeconds(10);
		setPlaybackSpeed(1);
		setArtworkHoldBoostEnabled(true);
		setArtworkHoldDurationMs(500);
		setArtworkHoldPlaybackRate(2);
	}, []);

	return React.useMemo(
		() => ({
			shuffle,
			setShuffleState,
			repeat: repeatCurrentTrack,
			setRepeatState,
			rememberShuffle,
			setRememberShuffle,
			rememberRepeatOne,
			setRememberRepeatOne,
			pauseWhenMuted,
			setPauseWhenMuted,
			playAudioWhenSelected,
			setPlayAudioWhenSelected,
			shuffleOnlyUnplayedTracks,
			setShuffleOnlyUnplayedTracks,
			autoPlayFirstTrackAdded,
			setAutoPlayFirstTrackAdded,
			notifyNextSong,
			setNotifyNextSong,
			queueOrdering,
			setQueueOrdering,
			saveQueueTracks,
			setSaveQueueTracks,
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
			setArtworkHoldPlaybackRate,
			resetAllSettings
		}),
		[
			shuffle,
			repeatCurrentTrack,
			rememberShuffle,
			rememberRepeatOne,
			pauseWhenMuted,
			playAudioWhenSelected,
			shuffleOnlyUnplayedTracks,
			autoPlayFirstTrackAdded,
			notifyNextSong,
			queueOrdering,
			saveQueueTracks,
			artworkSeekEnabled,
			artworkSeekSeconds,
			playbackSpeed,
			artworkHoldBoostEnabled,
			artworkHoldDurationMs,
			artworkHoldPlaybackRate,
			resetAllSettings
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

function persistNumberPreference(name: string, value: number): void {
	try {
		database.set(name, value);
	} catch (error) {
		console.error("Unable to save numeric player preference", error);
	}
}

function persistStringPreference(name: string, value: string): void {
	try {
		database.set(name, value);
	} catch (error) {
		console.error("Unable to save player preference", error);
	}
}

function deletePreference(name: string): void {
	try {
		database.delete(name);
	} catch (error) {
		console.error("Unable to remove player preference", error);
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

const QUEUE_ORDERINGS: readonly QueueOrdering[] = [
	"title-asc",
	"title-desc",
	"artist-asc",
	"artist-desc",
	"newest",
	"oldest",
	"random"
];

function readQueueOrderingPreference(): QueueOrdering {
	try {
		const value = database.get("queueOrdering")?.data;
		return typeof value === "string" && QUEUE_ORDERINGS.includes(value as QueueOrdering)
			? value as QueueOrdering
			: "title-asc";
	} catch (error) {
		console.error("Unable to read queue ordering preference", error);
		return "title-asc";
	}
}

function readSaveQueueTracksPreference(): SaveQueueTracksMode {
	try {
		const value = database.get("saveQueueTracks")?.data;
		return value === "all" || value === "favorites" || value === "disabled"
			? value
			: "disabled";
	} catch (error) {
		console.error("Unable to read queue save preference", error);
		return "disabled";
	}
}
