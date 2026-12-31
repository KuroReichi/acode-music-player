export interface ShuffleCycle {
	trackIds: string[];
	currentIndex: number;
}

export interface ProgressionDecision {
	trackId: string | null;
	shuffleCycle: ShuffleCycle;
}

export function createShuffleCycle(
	trackIds: string[],
	currentTrackId: string | null
): ShuffleCycle {
	const uniqueTrackIds = Array.from(new Set(trackIds));
	const remainingTrackIds = uniqueTrackIds.filter((trackId) => trackId !== currentTrackId);
	const shuffledTrackIds = shuffleTrackIds(remainingTrackIds);
	const orderedTrackIds =
		currentTrackId && uniqueTrackIds.includes(currentTrackId)
			? [currentTrackId, ...shuffledTrackIds]
			: shuffleTrackIds(uniqueTrackIds);

	return {
		trackIds: orderedTrackIds,
		currentIndex: currentTrackId ? orderedTrackIds.indexOf(currentTrackId) : -1
	};
}

export function getProgressionDecision(
	trackIds: string[],
	currentTrackId: string | null,
	direction: -1 | 1,
	shuffle: boolean,
	shuffleCycle: ShuffleCycle,
	wasShuffleEnabled: boolean,
	shuffleOnlyUnplayedTracks = true
): ProgressionDecision {
	const uniqueTrackIds = Array.from(new Set(trackIds));
	if (uniqueTrackIds.length === 0) {
		return { trackId: null, shuffleCycle: { trackIds: [], currentIndex: -1 } };
	}

	if (shuffle && !shuffleOnlyUnplayedTracks) {
		const candidates = uniqueTrackIds.filter((trackId) => trackId !== currentTrackId);
		if (candidates.length === 0) {
			return {
				trackId: uniqueTrackIds[0],
				shuffleCycle: { trackIds: [], currentIndex: -1 }
			};
		}
		const trackId = candidates[Math.floor(Math.random() * candidates.length)];
		return {
			trackId,
			shuffleCycle: { trackIds: [], currentIndex: -1 }
		};
	}

	if (!shuffle) {
		const currentIndex = uniqueTrackIds.indexOf(currentTrackId ?? "");
		let nextIndex =
			currentIndex < 0
				? direction > 0
					? 0
					: uniqueTrackIds.length - 1
				: currentIndex + direction;

		if (nextIndex < 0 || nextIndex >= uniqueTrackIds.length) {
			nextIndex = nextIndex < 0 ? uniqueTrackIds.length - 1 : 0;
		}

		return {
			trackId: uniqueTrackIds[nextIndex],
			shuffleCycle: { trackIds: [], currentIndex: -1 }
		};
	}

	let currentCycle = wasShuffleEnabled
		? reconcileShuffleCycle(shuffleCycle, uniqueTrackIds, currentTrackId)
		: createShuffleCycle(uniqueTrackIds, currentTrackId);
	let currentIndex = currentTrackId
		? currentCycle.trackIds.indexOf(currentTrackId)
		: direction > 0
			? -1
			: currentCycle.trackIds.length;

	if (currentIndex < 0 && currentTrackId) {
		currentIndex = direction > 0 ? -1 : currentCycle.trackIds.length;
	}

	let nextIndex = currentIndex + direction;
	if (nextIndex < 0 || nextIndex >= currentCycle.trackIds.length) {
		if (uniqueTrackIds.length === 1 && currentTrackId) {
			return {
				trackId: currentTrackId,
				shuffleCycle: { trackIds: [currentTrackId], currentIndex: 0 }
			};
		}

		currentCycle = createShuffleCycle(uniqueTrackIds, currentTrackId);
		nextIndex = currentTrackId
			? direction > 0
				? 1
				: currentCycle.trackIds.length - 1
			: direction > 0
				? 0
				: currentCycle.trackIds.length - 1;
	}

	const nextTrackId = currentCycle.trackIds[nextIndex] ?? null;
	return {
		trackId: nextTrackId,
		shuffleCycle: {
			trackIds: currentCycle.trackIds,
			currentIndex: nextTrackId ? nextIndex : currentCycle.currentIndex
		}
	};
}

function reconcileShuffleCycle(
	shuffleCycle: ShuffleCycle,
	trackIds: string[],
	currentTrackId: string | null
): ShuffleCycle {
	if (shuffleCycle.trackIds.length === 0) {
		return createShuffleCycle(trackIds, currentTrackId);
	}

	const availableTrackIds = new Set(trackIds);
	const retainedTrackIds = shuffleCycle.trackIds.filter((trackId) =>
		availableTrackIds.has(trackId)
	);
	const retainedTrackIdSet = new Set(retainedTrackIds);
	const addedTrackIds = trackIds.filter((trackId) => !retainedTrackIdSet.has(trackId));
	const orderedTrackIds = [...retainedTrackIds, ...shuffleTrackIds(addedTrackIds)];

	if (
		currentTrackId &&
		availableTrackIds.has(currentTrackId) &&
		!orderedTrackIds.includes(currentTrackId)
	) {
		orderedTrackIds.unshift(currentTrackId);
	}

	return {
		trackIds: orderedTrackIds,
		currentIndex: currentTrackId
			? orderedTrackIds.indexOf(currentTrackId)
			: Math.min(shuffleCycle.currentIndex, orderedTrackIds.length - 1)
	};
}

function shuffleTrackIds(trackIds: string[]): string[] {
	const shuffledTrackIds = [...trackIds];

	for (let index = shuffledTrackIds.length - 1; index > 0; index -= 1) {
		const randomIndex = Math.floor(Math.random() * (index + 1));
		[shuffledTrackIds[index], shuffledTrackIds[randomIndex]] = [
			shuffledTrackIds[randomIndex],
			shuffledTrackIds[index]
		];
	}

	return shuffledTrackIds;
}
