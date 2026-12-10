import React from "react";
import Database from "src/database";

const database = new Database();
type MediaStates = "shuffle" | "play" | "repeat";

export function useMusicMedia() {
	const [isShuffle, setShuffleState] = React.useState(
		() => (database.get("shuffle")?.data as boolean) ?? false
	);
	const [isPlaying, setPlayState] = React.useState(
		() => (database.get("play")?.data as boolean) ?? false
	);
	const [isRepeat, setRepeatState] = React.useState(
		() => (database.get("repeat")?.data as boolean) ?? false
	);
	const [trackIndex, setTrackIndex] = React.useState(
		() => (database.get("track")?.data as string) ?? ""
	);

	const setState = (media: MediaStates, value: boolean): void => {
		switch (media) {
			case "shuffle":
				setShuffleState(value);
				break;
			case "play":
				setPlayState(value);
				break;
			case "repeat":
				setRepeatState(value);
				break;
			default:
				return;
		}

		database.set(media, value);
	};

	return {
		setState,
		isShuffle,
		isPlaying,
		isRepeat,
		trackIndex,
		setTrackIndex
	};
}
