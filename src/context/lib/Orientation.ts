import React from "react";

export type Orientation = "portrait" | "landscape";

export function useOrientation(): readonly [Orientation] {
	const [orientation, setOrientation] = React.useState<Orientation>(getOrientation);

	React.useEffect(() => {
		if (typeof window === "undefined") return;

		const updateOrientation = () => setOrientation(getOrientation());
		const screenOrientation = window.screen?.orientation;
		const orientationQuery = window.matchMedia?.("(orientation: portrait)");
		const supportsMediaQueryEvents = typeof orientationQuery?.addEventListener === "function";

		screenOrientation?.addEventListener("change", updateOrientation);
		window.addEventListener("resize", updateOrientation);
		if (supportsMediaQueryEvents) {
			orientationQuery.addEventListener("change", updateOrientation);
		} else {
			orientationQuery?.addListener(updateOrientation);
		}

		return () => {
			screenOrientation?.removeEventListener("change", updateOrientation);
			window.removeEventListener("resize", updateOrientation);
			if (supportsMediaQueryEvents) {
				orientationQuery?.removeEventListener("change", updateOrientation);
			} else {
				orientationQuery?.removeListener(updateOrientation);
			}
		};
	}, []);

	return [orientation];
}

function getOrientation(): Orientation {
	if (typeof window === "undefined") return "portrait";

	const orientationType = window.screen?.orientation?.type;
	if (orientationType) return orientationType.includes("portrait") ? "portrait" : "landscape";

	const orientationQuery = window.matchMedia?.("(orientation: portrait)");
	if (orientationQuery) return orientationQuery.matches ? "portrait" : "landscape";

	return window.innerHeight >= window.innerWidth ? "portrait" : "landscape";
}
