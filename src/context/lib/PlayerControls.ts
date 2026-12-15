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
	const [repeat, setRepeatState] = React.useState(() => readBooleanPreference("repeat"));

	React.useEffect(() => {
		persistBooleanPreference("shuffle", shuffle);
	}, [shuffle]);

	React.useEffect(() => {
		persistBooleanPreference("repeat", repeat);
	}, [repeat]);

	React.useEffect(() => {
		try {
			database.delete("playing");
		} catch (error) {
			console.error("Unable to remove the legacy playback preference", error);
		}
	}, []);

	return React.useMemo(
		() => ({ shuffle, setShuffleState, repeat, setRepeatState }),
		[shuffle, repeat]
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
