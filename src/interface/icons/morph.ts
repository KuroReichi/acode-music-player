import * as flubberModule from "flubber";

const flubber =
	(flubberModule as unknown as { default?: typeof flubberModule }).default ?? flubberModule;
const { interpolate, separate, combine, interpolateAll, splitPathString } = flubber;

export type IconMorph = (progress: number) => string;

const morphCache = new Map<string, IconMorph>();
const MORPH_CACHE_LIMIT = 96;

export function createIconMorph(
	fromPath: string,
	targetPath: string,
	maxSegmentLength = 16
): IconMorph {
	if (!fromPath || !targetPath) throw new TypeError("Icon paths must not be empty.");

	const cacheKey = `${maxSegmentLength}\0${fromPath}\0${targetPath}`;
	const cachedMorph = morphCache.get(cacheKey);
	if (cachedMorph) return cachedMorph;
	if (fromPath === targetPath) {
		const samePathMorph = () => targetPath;
		cacheMorph(cacheKey, samePathMorph);
		return samePathMorph;
	}

	const fromShapes = getDrawableShapes(fromPath);
	const targetShapes = getDrawableShapes(targetPath);
	if (fromShapes.length === 0 || targetShapes.length === 0) {
		return withExactEndpoints(
			createInterpolator(fromPath, targetPath, maxSegmentLength),
			fromPath,
			targetPath
		);
	}

	const options = { maxSegmentLength, single: true };
	let interpolator: IconMorph;

	if (fromShapes.length === targetShapes.length) {
		interpolator =
			fromShapes.length === 1
				? createInterpolator(fromShapes[0], targetShapes[0], maxSegmentLength)
				: interpolateAll(fromShapes, targetShapes, options);
	} else if (fromShapes.length === 1) {
		interpolator = separate(fromShapes[0], targetShapes, options);
	} else if (targetShapes.length === 1) {
		interpolator = combine(fromShapes, targetShapes[0], options);
	} else {
		const pairedCount = Math.min(fromShapes.length, targetShapes.length) - 1;
		const pairedInterpolators = Array.from({ length: pairedCount }, (_, index) =>
			createInterpolator(fromShapes[index], targetShapes[index], maxSegmentLength)
		);
		const remainingFrom = fromShapes.slice(pairedCount);
		const remainingTo = targetShapes.slice(pairedCount);
		const remainingInterpolator =
			remainingFrom.length === 1
				? separate(remainingFrom[0], remainingTo, options)
				: combine(remainingFrom, remainingTo[0], options);

		interpolator = (progress) =>
			[
				...pairedInterpolators.map((item) => item(progress)),
				remainingInterpolator(progress)
			].join(" ");
	}

	const morph = withExactEndpoints(interpolator, fromPath, targetPath);
	cacheMorph(cacheKey, morph);
	return morph;
}

export function preloadIconMorph(
	fromPath: string,
	targetPath: string,
	maxSegmentLength = 16
): IconMorph {
	return createIconMorph(fromPath, targetPath, maxSegmentLength);
}

function cacheMorph(key: string, morph: IconMorph): void {
	if (morphCache.size >= MORPH_CACHE_LIMIT) {
		const oldestKey = morphCache.keys().next().value;
		if (oldestKey !== undefined) morphCache.delete(oldestKey);
	}
	morphCache.set(key, morph);
}

function getDrawableShapes(path: string): string[] {
	return splitPathString(path).filter((shape) => /[LHVCSQTA]/i.test(shape));
}

function createInterpolator(
	fromPath: string,
	targetPath: string,
	maxSegmentLength: number
): IconMorph {
	return interpolate(fromPath, targetPath, { maxSegmentLength });
}

function withExactEndpoints(
	interpolator: IconMorph,
	fromPath: string,
	targetPath: string
): IconMorph {
	return (progress) => {
		if (progress <= 0) return fromPath;
		if (progress >= 1) return targetPath;
		return interpolator(progress);
	};
}
