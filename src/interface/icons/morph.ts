import * as flubberModule from "flubber";

const flubber =
	(flubberModule as unknown as { default?: typeof flubberModule }).default ?? flubberModule;
const { combine, interpolate, interpolateAll, separate, splitPathString } = flubber;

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
	const options = { maxSegmentLength, single: true };

	if (fromShapes.length === 0 || targetShapes.length === 0) {
		return interpolate(fromPath, targetPath, { maxSegmentLength });
	}
	if (fromShapes.length === 1 && targetShapes.length === 1) {
		return interpolate(fromShapes[0], targetShapes[0], { maxSegmentLength });
	}
	if (fromShapes.length === 1) {
		return separate(fromShapes[0], targetShapes, options);
	}
	if (targetShapes.length === 1) {
		return combine(fromShapes, targetShapes[0], options);
	}
	if (fromShapes.length === targetShapes.length) {
		return interpolateAll(fromShapes, targetShapes, options);
	}

	return createGroupedMorph(fromShapes, targetShapes, maxSegmentLength);
}

function createGroupedMorph(
	fromShapes: string[],
	targetShapes: string[],
	maxSegmentLength: number
): IconMorph {
	const interpolators: IconMorph[] = [];
	const options = { maxSegmentLength, single: true };

	if (fromShapes.length < targetShapes.length) {
		let targetIndex = 0;

		for (let fromIndex = 0; fromIndex < fromShapes.length; fromIndex += 1) {
			const remainingSources = fromShapes.length - fromIndex;
			const remainingTargets = targetShapes.length - targetIndex;
			const groupSize = Math.ceil(remainingTargets / remainingSources);
			const targetGroup = targetShapes.slice(targetIndex, targetIndex + groupSize);

			interpolators.push(
				targetGroup.length === 1
					? interpolate(fromShapes[fromIndex], targetGroup[0], { maxSegmentLength })
					: separate(fromShapes[fromIndex], targetGroup, options)
			);
			targetIndex += groupSize;
		}
	} else {
		let fromIndex = 0;

		for (let targetIndex = 0; targetIndex < targetShapes.length; targetIndex += 1) {
			const remainingSources = fromShapes.length - fromIndex;
			const remainingTargets = targetShapes.length - targetIndex;
			const groupSize = Math.ceil(remainingSources / remainingTargets);
			const fromGroup = fromShapes.slice(fromIndex, fromIndex + groupSize);

			interpolators.push(
				fromGroup.length === 1
					? interpolate(fromGroup[0], targetShapes[targetIndex], { maxSegmentLength })
					: combine(fromGroup, targetShapes[targetIndex], options)
			);
			fromIndex += groupSize;
		}
	}

	return (progress) =>
		interpolators.map((interpolator) => interpolator(progress)).join(" ");
}
