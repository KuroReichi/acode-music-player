import type { QueueOrdering } from "./PlayerControls";

export interface QueueOrderEntry<T> {
	value: T;
	title: string;
	artist?: string;
	modifiedDate?: number;
}

export function orderQueueEntries<T>(
	entries: readonly QueueOrderEntry<T>[],
	ordering: QueueOrdering
): T[] {
	const ordered = [...entries];

	if (ordering === "random") {
		for (let index = ordered.length - 1; index > 0; index -= 1) {
			const randomIndex = Math.floor(Math.random() * (index + 1));
			[ordered[index], ordered[randomIndex]] = [ordered[randomIndex], ordered[index]];
		}
		return ordered.map((entry) => entry.value);
	}

	const compareText = (first: string, second: string) =>
		first.localeCompare(second, undefined, { numeric: true, sensitivity: "base" });
	const compareTitle = (first: QueueOrderEntry<T>, second: QueueOrderEntry<T>) =>
		compareText(first.title, second.title) ||
		compareText(first.artist ?? "", second.artist ?? "");
	const compareArtist = (
		first: QueueOrderEntry<T>,
		second: QueueOrderEntry<T>,
		direction: 1 | -1
	) => {
		const firstUnknown = !first.artist?.trim();
		const secondUnknown = !second.artist?.trim();
		if (firstUnknown !== secondUnknown) return firstUnknown ? 1 : -1;
		return (
			compareText(first.artist ?? "", second.artist ?? "") * direction ||
			compareTitle(first, second)
		);
	};

	ordered.sort((first, second) => {
		switch (ordering) {
			case "title-desc":
				return compareTitle(second, first);
			case "artist-asc":
				return compareArtist(first, second, 1);
			case "artist-desc":
				return compareArtist(first, second, -1);
			case "newest":
				return (
					(second.modifiedDate ?? 0) - (first.modifiedDate ?? 0) ||
					compareTitle(first, second)
				);
			case "oldest":
				return (
					(first.modifiedDate ?? 0) - (second.modifiedDate ?? 0) ||
					compareTitle(first, second)
				);
			default:
				return compareTitle(first, second);
		}
	});

	return ordered.map((entry) => entry.value);
}
