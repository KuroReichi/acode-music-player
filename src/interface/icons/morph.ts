import * as flubberModule from "flubber";

const flubber =
	(flubberModule as unknown as { default?: typeof flubberModule }).default ?? flubberModule;
const { interpolate, splitPathString } = flubber;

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
			createSafeInterpolator(fromPath, targetPath, maxSegmentLength),
			fromPath,
			targetPath
		);
	}

	const shapeCount = Math.max(fromShapes.length, targetShapes.length);
	const interpolators = Array.from({ length: shapeCount }, (_, index) => {
		const fromShape = fromShapes[index % fromShapes.length];
		const targetShape = targetShapes[index % targetShapes.length];
		return createSafeInterpolator(fromShape, targetShape, maxSegmentLength);
	});

	return withExactEndpoints(
		(progress) => interpolators.map((interpolator) => interpolator(progress)).join(" "),
		fromPath,
		targetPath
	);
}

function getDrawableShapes(path: string): string[] {
	return splitPathString(path).filter((shape) => /[LHVCSQTA]/i.test(shape));
}

function createSafeInterpolator(
	fromPath: string,
	targetPath: string,
	maxSegmentLength: number
): IconMorph {
	try {
		return interpolate(fromPath, targetPath, { maxSegmentLength });
	} catch {
		return (progress) => (progress < 0.5 ? fromPath : targetPath);
	}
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
