import * as flubberModule from "flubber";

const flubber =
	(flubberModule as unknown as { default?: typeof flubberModule }).default ?? flubberModule;
const { interpolate, interpolateAll, splitPathString } = flubber;

export type IconMorph = (progress: number) => string;

export function createIconMorph(
	fromPath: string,
	targetPath: string,
	maxSegmentLength = 4
): IconMorph {
	if (!fromPath || !targetPath) throw new TypeError("Icon paths must not be empty.");
	if (fromPath === targetPath) return () => targetPath;

	const fromShapes = splitPathString(fromPath);
	const targetShapes = splitPathString(targetPath);
	if (fromShapes.length === 0 || targetShapes.length === 0) {
		return withExactEndpoints(
			interpolate(fromPath, targetPath, { maxSegmentLength }),
			fromPath,
			targetPath
		);
	}

	if (fromShapes.length === 1 && targetShapes.length === 1) {
		return withExactEndpoints(
			interpolate(fromShapes[0], targetShapes[0], { maxSegmentLength }),
			fromPath,
			targetPath
		);
	}

	const shapeCount = Math.max(fromShapes.length, targetShapes.length);
	const normalizedFrom = Array.from(
		{ length: shapeCount },
		(_, index) => fromShapes[index % fromShapes.length]
	);
	const normalizedTarget = Array.from(
		{ length: shapeCount },
		(_, index) => targetShapes[index % targetShapes.length]
	);

	return withExactEndpoints(
		interpolateAll(normalizedFrom, normalizedTarget, {
			maxSegmentLength,
			single: true
		}),
		fromPath,
		targetPath
	);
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
