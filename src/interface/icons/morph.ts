import * as flubberModule from "flubber";

const flubber =
	(flubberModule as unknown as { default?: typeof flubberModule }).default ?? flubberModule;
const { interpolate, separate, combine, interpolateAll, splitPathString } = flubber;

export type IconMorph = (progress: number) => string;

export function createIconMorph(
	fromPath: string,
	targetPath: string,
	maxSegmentLength = 4
): IconMorph {
	if (!fromPath || !targetPath) throw new TypeError("Icon paths must not be empty.");
	if (fromPath === targetPath) return () => targetPath;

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

	return withExactEndpoints(interpolator, fromPath, targetPath);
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
