import React from "react";
import { ICON_PATHS } from "./registry";
import { createIconMorph, preloadIconMorph } from "./morph";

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
	duration = 320,
	maxSegmentLength = 16,
	onError,
	...svgProps
}: IconProps) {
	const svgRef = React.useRef<SVGSVGElement>(null);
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
		const playPath = ICON_PATHS.play_arrow;
		const pausePath = ICON_PATHS.pause;
		if (!playPath || !pausePath) return;

		try {
			preloadIconMorph(playPath, pausePath, maxSegmentLength);
			preloadIconMorph(pausePath, playPath, maxSegmentLength);
		} catch (error) {
			console.warn("[Kuro Music] Unable to preload playback icon morphs", error);
		}
	}, [maxSegmentLength]);

	React.useLayoutEffect(() => {
		const svg = svgRef.current;
		const element = pathRef.current;
		if (!targetPath || !svg || !element) return;

		const from = element.getAttribute("d") || currentPath.current;
		if (!from) {
			element.setAttribute("d", targetPath);
			currentPath.current = targetPath;
			return;
		}
		if (from === targetPath) {
			currentPath.current = targetPath;
			return;
		}

		const reportError = (error: unknown) => {
			const normalized = error instanceof Error ? error : new Error(String(error));
			if (onErrorRef.current) onErrorRef.current(normalized);
			else console.warn("[Kuro Music] Icon morph fallback:", name, normalized);
		};

		let morph: ((progress: number) => string) | null = null;
		try {
			morph = createIconMorph(from, targetPath, maxSegmentLength);
		} catch (error) {
			reportError(error);
			try {
				morph = createIconMorph(from, targetPath, Math.max(1, maxSegmentLength * 2));
			} catch (fallbackError) {
				reportError(fallbackError);
			}
		}

		const animationDuration = Math.max(0, duration);
		if (animationDuration === 0) {
			element.setAttribute("d", morph ? morph(1) : targetPath);
			currentPath.current = targetPath;
			return;
		}
		if (!morph) element.setAttribute("d", targetPath);

		const previousStyles = {
			opacity: svg.style.opacity,
			transform: svg.style.transform,
			transformOrigin: svg.style.transformOrigin,
			transformBox: svg.style.transformBox,
			willChange: svg.style.willChange
		};
		const restoreStyles = () => {
			svg.style.opacity = previousStyles.opacity;
			svg.style.transform = previousStyles.transform;
			svg.style.transformOrigin = previousStyles.transformOrigin;
			svg.style.transformBox = previousStyles.transformBox;
			svg.style.willChange = previousStyles.willChange;
		};

		element.setAttribute("fill-rule", "nonzero");
		svg.style.transformOrigin = "50% 50%";
		svg.style.transformBox = "fill-box";
		svg.style.willChange = "transform, opacity";

		const startTime = window.performance?.now?.() ?? Date.now();
		let frame = 0;
		let cancelled = false;

		const scheduleFrame = (callback: FrameRequestCallback): number => {
			if (typeof window.requestAnimationFrame === "function") {
				return window.requestAnimationFrame(callback);
			}
			return window.setTimeout(() => callback(window.performance?.now?.() ?? Date.now()), 16);
		};

		const cancelFrame = (frameId: number) => {
			if (typeof window.cancelAnimationFrame === "function") {
				window.cancelAnimationFrame(frameId);
			} else {
				window.clearTimeout(frameId);
			}
		};

		const animate = () => {
			if (cancelled) return;
			const now = window.performance?.now?.() ?? Date.now();
			const progress = Math.min((now - startTime) / animationDuration, 1);
			const eased = progress * progress * (3 - 2 * progress);

			if (morph) {
				try {
					element.setAttribute("d", morph(eased));
				} catch (error) {
					reportError(error);
					morph = null;
					element.setAttribute("d", targetPath);
				}
			}

			const scale = 0.88 + 0.12 * eased;
			svg.style.opacity = String(0.72 + 0.28 * eased);
			svg.style.transform = `scale(${scale})`;

			if (progress < 1) {
				frame = scheduleFrame(animate);
			} else {
				element.setAttribute("d", targetPath);
				element.removeAttribute("fill-rule");
				restoreStyles();
				currentPath.current = targetPath;
			}
		};

		frame = scheduleFrame(animate);
		return () => {
			cancelled = true;
			cancelFrame(frame);
			restoreStyles();
		};
	}, [targetPath, duration, maxSegmentLength, name]);

	return (
		<svg
			{...svgProps}
			ref={svgRef}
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
