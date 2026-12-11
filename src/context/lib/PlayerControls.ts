import React from "react";
import Database from "src/database";
const database = new Database();

export function usePlayerControls() {
	const [playing, setPlayState] = React.useState<boolean>(
		() => (database.get("playing")?.data as boolean) ?? false
	);
	const [shuffle, setShuffleState] = React.useState<boolean>(
		() => (database.get("shuffle")?.data as boolean) ?? false
	);
	const [repeat, setRepeatState] = React.useState<boolean>(
		() => (database.get("repeat")?.data as boolean) ?? false
	);

	React.useEffect(() => database.set("playing", playing), [playing]);
	React.useEffect(() => database.set("shuffle", shuffle), [shuffle]);
	React.useEffect(() => database.set("repeat", repeat), [repeat]);

	return {
		playing,
		setPlayState,
		shuffle,
		setShuffleState,
		repeat,
		setRepeatState
	};
}
