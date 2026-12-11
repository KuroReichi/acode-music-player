import React from "react";

const sOrientation: ScreenOrientation = window.screen.orientation;
const getOrientation = () =>
	sOrientation.type.includes("portrait")
		? "portrait"
		: sOrientation.type === "landscape-primary"
			? "landscape"
			: "landscape-secondary";

export function useOrientation(): (
	| ReturnType<typeof getOrientation>
	| React.Dispatch<React.SetStateAction<ReturnType<typeof getOrientation>>>
)[] {
	const [orientation, setOrientation] =
		React.useState<ReturnType<typeof getOrientation>>(getOrientation());

	React.useEffect(() => {
		const orientationEvent = () => setOrientation(getOrientation());
		sOrientation.addEventListener("change", orientationEvent);
		return () => sOrientation.removeEventListener("change", orientationEvent);
	}, [setOrientation]);

	return [orientation, setOrientation];
}
