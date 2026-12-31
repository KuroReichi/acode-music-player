import React from "react";
import { css } from "@kuro/css";
import { useTracks } from "src/context";

export function TrackProgress(): React.JSX.Element {
	const { currentTrack, currentTime, duration, seek } = useTracks();
	const canSeek = currentTrack !== null && duration > 0;

	return (
		<div
			className={css({
				display: "flex",
				width: "100%",
				minWidth: 0,
				boxSizing: "border-box",
				flexDirection: "column",
				justifyContent: "center",
				alignItems: "center",
				gap: "2.4px",
				"input": {
					width: "100% !important",
					height: "auto !important",
					margin: "0 !important",
					padding: "0 !important",
					accentColor: "var(--active-color)",
					cursor: "pointer"
				},
				">:last-child": {
					display: "flex",
					width: "100%",
					flexDirection: "row",
					justifyContent: "space-between",
					alignItems: "center",
					fontSize: "inherit",
					fontVariant: "contextual"
				}
			})}>
			<input
				aria-label="Track position"
				type="range"
				min={0}
				max={Math.max(duration, 1)}
				step={0.1}
				value={canSeek ? Math.min(currentTime, duration) : 0}
				disabled={!canSeek}
				onChange={(event) => seek(Number(event.currentTarget.value))}
			/>
			<div>
				<span>{formatTime(currentTime)}</span>
				<span>{formatTime(duration)}</span>
			</div>
		</div>
	);
}

function formatTime(time: number): string {
	const totalSeconds = Math.max(0, Math.floor(time));
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;
	return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
