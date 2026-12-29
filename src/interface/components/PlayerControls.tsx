import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";
import { useTracks } from "src/context";

export function PlayerControls(): React.JSX.Element {
	const tracks = useTracks();

	return (
		<div
			className={css({
				display: "flex",
				width: "100%",
				minWidth: 0,
				boxSizing: "border-box",
				flexDirection: "row",
				flexWrap: "nowrap",
				justifyContent: "space-around",
				alignItems: "center",
				gap: "0.2rem",
				overflowX: "auto",
				overflowY: "hidden",
				overscrollBehaviorX: "contain",
				scrollbarWidth: "none",
				"&::-webkit-scrollbar": { display: "none" },
				"> button": {
					display: "flex",
					flex: "0 0 2.65rem",
					width: "2.65rem",
					minWidth: "2.65rem",
					height: "2.65rem",
					boxSizing: "border-box",
					padding: 0,
					scrollSnapAlign: "center"
				},
				'> button[data-primary="true"]': {
					flex: "0 0 3rem",
					width: "3rem",
					minWidth: "3rem",
					height: "3rem"
				},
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
						flex: "0 0 auto !important",
						width: "1.25rem !important",
						height: "1.25rem !important",
						aspectRatio: 1
					},
					"&:active": {
						background:
							"color-mix(in srgb, var(--secondary-color) 95%,	var(--primary-text-color))"
					},
					'&[data-primary="true"] > *': {
						width: "1.6rem !important",
						height: "1.6rem !important"
					}
				}
			})}>
			<button
				aria-label="Shuffle"
				style={{
					borderRadius: "0.1rem",
					borderBottomWidth: "0.15rem",
					borderBottomStyle: "solid",
					borderBottomColor: "transparent",
					...(tracks.shuffle && {
						borderBottomColor: "var(--active-color)"
					})
				}}
				onClick={() => tracks.setShuffleState(!tracks.shuffle)}>
				<svg
					width="1.5rem"
					height="1.5rem"
					viewBox="0 0 24 24"
					fill="none"
					xmlns="http://www.w3.org/2000/svg">
					<path
						d="M18 15L21 18M21 18L18 21M21 18H18.5689C17.6297 18 17.1601 18 16.7338 17.8705C16.3564 17.7559 16.0054 17.5681 15.7007 17.3176C15.3565 17.0348 15.096 16.644 14.575 15.8626L14.3333 15.5M18 3L21 6M21 6L18 9M21 6H18.5689C17.6297 6 17.1601 6 16.7338 6.12945C16.3564 6.24406 16.0054 6.43194 15.7007 6.68236C15.3565 6.96523 15.096 7.35597 14.575 8.13744L9.42496 15.8626C8.90398 16.644 8.64349 17.0348 8.29933 17.3176C7.99464 17.5681 7.64357 17.7559 7.2662 17.8705C6.83994 18 6.37033 18 5.43112 18H3M3 6H5.43112C6.37033 6 6.83994 6 7.2662 6.12945C7.64357 6.24406 7.99464 6.43194 8.29933 6.68236C8.64349 6.96523 8.90398 7.35597 9.42496 8.13744L9.66667 8.5"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					/>
				</svg>
			</button>

			<button
				aria-label="Previous"
				onClick={tracks.playPrevious}>
				<Icon name="skip_previous" />
			</button>

			<button
				data-primary="true"
				aria-label={tracks.isPlaying ? "Playing" : "Paused"}
				onClick={tracks.togglePlayback}
				style={{
					color: "var(--button-text-color)",
					background: "var(--active-color)",
					borderRadius: "50%"
				}}>
				<Icon name={tracks.isPlaying ? "pause" : "play_arrow"} />
			</button>

			<button
				aria-label="Next"
				onClick={tracks.playNext}>
				<Icon name="skip_next" />
			</button>

			<button
				aria-label="Repeat current track"
				aria-pressed={tracks.repeat}
				title="Repeat current track"
				style={{
					borderRadius: "0.1rem",
					borderBottomWidth: "0.15rem",
					borderBottomStyle: "solid",
					borderBottomColor: "transparent",
					...(tracks.repeat && {
						borderBottomColor: "var(--active-color)"
					})
				}}
				onClick={() => tracks.setRepeatState((enabled) => !enabled)}>
				<Icon
					name="repeat_one"
					duration={0}
				/>
			</button>
		</div>
	);
}
