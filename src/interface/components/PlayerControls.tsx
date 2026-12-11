import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";

interface PlayerControlsProps {
	playing: boolean;
	onTogglePlay: () => void;
	onPrevious: () => void;
	onReplay: () => void;
	onForward: () => void;
	onNext: () => void;
}

export function PlayerControls({
	playing,
	onTogglePlay,
	onPrevious,
	onReplay,
	onForward,
	onNext
}: PlayerControlsProps): React.JSX.Element {
	return (
		<div
			className={css({
				display: "flex",
				flexDirection: "row",
				flexWrap: "nowrap",
				justifyContent: "space-around",
				alignItems: "center",
				"button": {
					WebkitAppearance: "none",
					appearance: "none",
					display: "flex",
					justifyContent: "center",
					alignItems: "center",
					padding: "0.48rem",
					background: "none",
					border: "none",
					borderRadius: "50%",
					outline: "none",
					color: "var(--primary-text-color)",
					fill: "var(--primary-text-color)",
					transitionProperty: "background",
					transitionDuration: "0.35s",
					transitionTimingFunction: "ease",
					"*": {
						display: "flex",
						flex: 1,
						width: "1.6rem ! important",
						height: "auto !important",
						aspectRatio: 1
					},
					"&:active": {
						background:
							"color-mix(in srgb, var(--secondary-color) 95%,	var(--primary-text-color))"
					}
				}
			})}>
			<button
				aria-label="Previous"
				onClick={onPrevious}>
				<Icon name="skip_previous" />
			</button>
			<button
				aria-label="Replay"
				onClick={onReplay}>
				<Icon name="replay_10" />
			</button>

			<button
				aria-label={playing ? "Playing" : "Paused"}
				onClick={onTogglePlay}
				style={{
					color: "var(--button-text-color)",
					background: "var(--active-color)",
					borderRadius: "50%"
				}}>
				<Icon name={playing ? "pause" : "play_arrow"} />
			</button>

			<button
				aria-label="Forward"
				onClick={onForward}>
				<Icon name="forward_10" />
			</button>
			<button
				aria-label="Next"
				onClick={onNext}>
				<Icon name="skip_next" />
			</button>
		</div>
	);
}
