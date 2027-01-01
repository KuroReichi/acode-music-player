import React from "react";
import { ICON_PATHS } from "./registry";
import { createIconMorph } from "./morph";

interface IconProps extends Omit<React.SVGProps<SVGSVGElement>, "name" | "viewBox" | "onError"> {
	name?: IconTypes;
	size?: number | string;
	duration?: number;
	maxSegmentLength?: number;
	onError?: (error: Error) => void;
}

export default function Icon({
	name = "warning",
	size = "16px",
	duration = 360,
	maxSegmentLength = 4,
	onError,
	...svgProps
}: IconProps) {
	const pathRef = React.useRef<SVGPathElement>(null);
	const currentPath = React.useRef<string | null>(null);
	const onErrorRef = React.useRef(onError);
	const targetPath = ICON_PATHS[name] ?? ICON_PATHS.help ?? "";

	React.useEffect(() => {
		onErrorRef.current = onError;
	}, [onError]);

	React.useEffect(() => {
		if (!ICON_PATHS[name]) {
			onErrorRef.current?.(new Error(`Unknown local Material Symbol: ${name}`));
		}
	}, [name]);

	React.useEffect(() => {
		if (!targetPath || !pathRef.current) return;
		const element = pathRef.current;
		const from = currentPath.current;

		if (!from) {
			currentPath.current = targetPath;
			element.setAttribute("d", targetPath);
			element.removeAttribute("fill-rule");
			return;
		}
		if (from === targetPath) {
			element.removeAttribute("fill-rule");
			return;
		}

		let morph: (value: number) => string;
		try {
			morph = createIconMorph(from, targetPath, maxSegmentLength);
		} catch (error) {
			onErrorRef.current?.(error instanceof Error ? error : new Error(String(error)));
			try {
				morph = createIconMorph(from, targetPath, Math.max(1, maxSegmentLength * 2));
			} catch (fallbackError) {
				onErrorRef.current?.(
					fallbackError instanceof Error ? fallbackError : new Error(String(fallbackError))
				);
				element.setAttribute("d", targetPath);
				element.removeAttribute("fill-rule");
				currentPath.current = targetPath;
				return;
			}
		}

		element.setAttribute("fill-rule", "evenodd");

		let frame = 0;
		let startTime: number | undefined;
		let cancelled = false;

		const animate = (now: number) => {
			if (cancelled) return;
			if (startTime === undefined) startTime = now;
			const progress = duration <= 0 ? 1 : Math.min((now - startTime) / duration, 1);
			const eased = progress * progress * (3 - 2 * progress);

			try {
				const path = morph(eased);
				element.setAttribute("d", path);
				currentPath.current = path;
			} catch (error) {
				onErrorRef.current?.(error instanceof Error ? error : new Error(String(error)));
				element.setAttribute("d", targetPath);
				element.removeAttribute("fill-rule");
				currentPath.current = targetPath;
				return;
			}

			if (progress < 1) {
				frame = requestAnimationFrame(animate);
			} else {
				element.setAttribute("d", targetPath);
				element.removeAttribute("fill-rule");
				currentPath.current = targetPath;
			}
		};

		frame = requestAnimationFrame(animate);
		return () => {
			cancelled = true;
			cancelAnimationFrame(frame);
		};
	}, [targetPath, duration, maxSegmentLength]);

	return (
		<svg
			{...svgProps}
			width={svgProps.width ?? size}
			height={svgProps.height ?? size}
			viewBox="0 -960 960 960"
			fill="currentColor"
			role={svgProps.role ?? "img"}
			focusable="false">
			<path ref={pathRef} />
		</svg>
	);
}
