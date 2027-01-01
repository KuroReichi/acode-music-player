import React from "react";
import { ICON_PATHS } from "./registry";
import { combine, interpolate, interpolateAll, separate, splitPathString } from "flubber";

interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, "name" | "viewBox" | "onError"> {
	name?: IconTypes;
	size?: number | string;
	duration?: number;
	maxSegmentLength?: number;
	onError?: (error: Error) => void;
}

export default function Icon({
	name = "warning",
	size = "1.5rem",
	duration = 200,
	maxSegmentLength = 4,
	onError,
	...svgProps
}: IconProps) {
	const pathRef = React.useRef<SVGPathElement>(null);
	const currentPath = React.useRef<string | null>(null);
	const onErrorRef = React.useRef(onError);
	const targetPath = ICON_PATHS[name] ?? ICON_PATHS.help;

	React.useEffect(() => {
		onErrorRef.current = onError;
	}, [onError]);

	React.useEffect(() => {
		if (!ICON_PATHS[name]) {
			onErrorRef.current?.(new Error(`Unknown local icon: ${name}`));
		}
	}, [name]);

	React.useEffect(() => {
		if (!targetPath || !pathRef.current) return;
		const element = pathRef.current;
		const from = currentPath.current;

		if (!from) {
			currentPath.current = targetPath;
			element.setAttribute("d", targetPath);
			return;
		}

		if (from === targetPath) return;
		let morph: (value: number) => string;

		try {
			morph = createMorph(from, targetPath, maxSegmentLength);
		} catch (error) {
			onErrorRef.current?.(error instanceof Error ? error : new Error(String(error)));
			currentPath.current = targetPath;
			element.setAttribute("d", targetPath);
			return;
		}

		let frame = 0;
		let startTime: number | undefined;

		const animate = (now: number) => {
			if (startTime === undefined) startTime = now;
			const progress = duration <= 0 ? 1 : Math.min((now - startTime) / duration, 1);
			const eased = progress * progress * (3 - 2 * progress);
			const d = morph(eased);
			element.setAttribute("d", d);
			currentPath.current = d;

			if (progress < 1) {
				frame = requestAnimationFrame(animate);
			} else {
				element.setAttribute("d", targetPath);
				currentPath.current = targetPath;
			}
		};

		frame = requestAnimationFrame(animate);
		return () => cancelAnimationFrame(frame);
	}, [targetPath, duration, maxSegmentLength]);

	return (
		<svg
			{...svgProps}
			width={svgProps.width ?? size}
			height={svgProps.height ?? size}
			viewBox="0 0 24 24"
			fill="currentColor"
			role={svgProps.role ?? "img"}
			focusable="false">
			<path ref={pathRef} />
		</svg>
	);
}

function createMorph(fromPath: string, targetPath: string, maxSegmentLength: number) {
	const fromShapes = splitPathString(fromPath);
	const targetShapes = splitPathString(targetPath);
	const options = { maxSegmentLength, single: true };

	if (fromShapes.length === 1 && targetShapes.length === 1) {
		return interpolate(fromShapes[0], targetShapes[0], { maxSegmentLength });
	}
	if (fromShapes.length === 1) return separate(fromShapes[0], targetShapes, options);
	if (targetShapes.length === 1) return combine(fromShapes, targetShapes[0], options);
	if (fromShapes.length === targetShapes.length) {
		return interpolateAll(fromShapes, targetShapes, options);
	}

	return createGroupedMorph(fromShapes, targetShapes, maxSegmentLength);
}

function createGroupedMorph(
	fromShapes: string[],
	targetShapes: string[],
	maxSegmentLength: number
) {
	const interpolators: Array<(progress: number) => string> = [];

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
					: separate(fromShapes[fromIndex], targetGroup, {
							maxSegmentLength,
							single: true
						})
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
					: combine(fromGroup, targetShapes[targetIndex], {
							maxSegmentLength,
							single: true
						})
			);
			fromIndex += groupSize;
		}
	}

	return (progress: number) => interpolators.map((interpolator) => interpolator(progress)).join(" ");
}
