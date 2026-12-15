import React from "react";
import Database from "src/database";

export interface PlayerPreferences {
	shuffle: boolean;
	setShuffleState: React.Dispatch<React.SetStateAction<boolean>>;
	repeat: boolean;
	setRepeatState: React.Dispatch<React.SetStateAction<boolean>>;
}

const database = new Database();

export function usePlayerPreferences(): PlayerPreferences {
	const [shuffle, setShuffleState] = React.useState(() => readBooleanPreference("shuffle"));
	const [repeatCurrentTrack, setRepeatState] = React.useState(() =>
		readBooleanPreference("repeatOne")
	);

	React.useEffect(() => {
		persistBooleanPreference("shuffle", shuffle);
	}, [shuffle]);

	React.useEffect(() => {
		persistBooleanPreference("repeatOne", repeatCurrentTrack);
	}, [repeatCurrentTrack]);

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
		() => ({ shuffle, setShuffleState, repeat: repeatCurrentTrack, setRepeatState }),
		[shuffle, repeatCurrentTrack]
	);
}

function readBooleanPreference(name: string): boolean {
	try {
		const value = database.get(name)?.data;
		return typeof value === "boolean" ? value : false;
	} catch (error) {
		console.error("Unable to read player preference", error);
		return false;
	}
}

function persistBooleanPreference(name: string, value: boolean): void {
	try {
		database.set(name, value);
	} catch (error) {
		console.error("Unable to save player preference", error);
	}
}
