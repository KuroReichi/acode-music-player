import React from "react";
import { css } from "@kuro/css";
import { useTracks } from "src/context";
import type { PageRegistration } from "src/types/PageDefinition";

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const ARTWORK_HOLD_RATES = [1.25, 1.5, 1.75, 2, 2.5, 3, 4] as const;

const styles = {
	screen: css({
		display: "flex",
		flex: "1 1 auto",
		flexDirection: "column",
		boxSizing: "border-box",
		minHeight: 0,
		minWidth: 0,
		padding: "1rem",
		color: "var(--primary-text-color)",
		overflowY: "auto",
		overscrollBehavior: "contain"
	}),
	content: css({
		display: "flex",
		width: "100%",
		maxWidth: "42rem",
		flexDirection: "column",
		gap: "1.1rem",
		margin: "0 auto",
		paddingBottom: "0.5rem"
	}),
	header: css({
		display: "flex",
		flexDirection: "column",
		gap: "0.35rem",
		marginBottom: "0.2rem",
		"h1": {
			margin: 0,
			fontSize: "1.75rem",
			letterSpacing: "-0.04em"
		},
		"p": {
			margin: 0,
			opacity: 0.65,
			fontSize: "0.9rem",
			lineHeight: 1.45
		}
	}),
	panel: css({
		display: "flex",
		flexDirection: "column",
		gap: "0.15rem",
		padding: "1rem",
		border: "1px solid var(--border-color)",
		borderRadius: "0.85rem",
		background: "var(--secondary-color)",
		"h2": {
			margin: 0,
			fontSize: "1rem"
		},
		"> p": {
			margin: "0.3rem 0 0.45rem",
			opacity: 0.65,
			fontSize: "0.8rem",
			lineHeight: 1.45
		}
	}),
	row: css({
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		flexWrap: "wrap",
		gap: "0.75rem 1rem",
		padding: "0.85rem 0",
		borderTop: "1px solid color-mix(in srgb, var(--primary-text-color) 9%, transparent)",
		"&:first-of-type": {
			borderTop: "none"
		}
	}),
	copy: css({
		display: "flex",
		flex: "1 1 13rem",
		minWidth: 0,
		flexDirection: "column",
		gap: "0.2rem",
		"strong": {
			fontSize: "0.9rem",
			fontWeight: 600
		},
		"span": {
			fontSize: "0.78rem",
			lineHeight: 1.4,
			opacity: 0.65
		}
	}),
	toggle: css({
		display: "flex",
		width: "3rem",
		height: "1.7rem",
		flex: "0 0 auto",
		alignItems: "center",
		padding: "0.2rem",
		border: "none",
		borderRadius: "2rem",
		background: "color-mix(in srgb, var(--primary-text-color) 25%, transparent)",
		cursor: "pointer",
		transition: "background 150ms ease",
		"&::after": {
			content: '""',
			display: "block",
			width: "1.3rem",
			height: "1.3rem",
			borderRadius: "50%",
			background: "white",
			transition: "transform 150ms ease"
		},
		"&[aria-pressed=true]": {
			background: "var(--active-color)"
		},
		"&[aria-pressed=true]::after": {
			transform: "translateX(1.3rem)"
		},
		"&:focus-visible": {
			outline: "2px solid var(--active-color)",
			outlineOffset: "2px"
		}
	}),
	choices: css({
		display: "flex",
		flex: "0 1 auto",
		flexWrap: "wrap",
		justifyContent: "flex-end",
		gap: "0.4rem",
		maxWidth: "100%"
	}),
	choice: css({
		minWidth: "2.8rem",
		padding: "0.55rem 0.7rem",
		border: "1px solid color-mix(in srgb, var(--primary-text-color) 12%, transparent)",
		borderRadius: "0.55rem",
		background: "color-mix(in srgb, var(--primary-text-color) 6%, transparent)",
		color: "var(--primary-text-color)",
		fontSize: "0.8rem",
		cursor: "pointer",
		"&[aria-pressed=true]": {
			borderColor: "var(--active-color)",
			background: "var(--active-color)",
			color: "var(--button-text-color)"
		},
		"&:focus-visible": {
			outline: "2px solid var(--active-color)",
			outlineOffset: "2px"
		}
	}),
	rangeControl: css({
		display: "flex",
		flex: "0 1 14rem",
		minWidth: "min(100%, 10rem)",
		alignItems: "center",
		gap: "0.75rem",
		"input": {
			width: "100%",
			minWidth: 0,
			margin: 0,
			accentColor: "var(--active-color)",
			cursor: "pointer"
		},
		"output": {
			minWidth: "3.6rem",
			fontSize: "0.8rem",
			fontVariantNumeric: "tabular-nums",
			textAlign: "right",
			whiteSpace: "nowrap"
		},
		"&[data-disabled=true]": {
			opacity: 0.4,
			"input": { cursor: "not-allowed" }
		}
	})
};

interface ToggleSettingProps {
	title: string;
	description: string;
	value: boolean;
	onChange: (value: boolean) => void;
}

function ToggleSetting({
	title,
	description,
	value,
	onChange
}: ToggleSettingProps): React.JSX.Element {
	return (
		<div className={styles.row}>
			<div className={styles.copy}>
				<strong>{title}</strong>
				<span>{description}</span>
			</div>
			<button
				type="button"
				role="switch"
				className={styles.toggle}
				aria-label={title}
				aria-checked={value}
				aria-pressed={value}
				onClick={() => onChange(!value)}
			/>
		</div>
	);
}

function SettingsPage(): React.JSX.Element {
	const tracks = useTracks();

	return (
		<div className={styles.screen}>
			<div className={styles.content}>
				<header className={styles.header}>
					<h1>Settings</h1>
					<p>Configure playback behavior and artwork interactions.</p>
				</header>

				<section className={styles.panel} aria-labelledby="playback-mode-title">
					<h2 id="playback-mode-title">Playback mode</h2>
					<p>Choose how tracks are played and the default playback speed.</p>
					<ToggleSetting
						title="Shuffle"
						description="Play queued tracks in a shuffled order."
						value={tracks.shuffle}
						onChange={tracks.setShuffleState}
					/>
					<ToggleSetting
						title="Repeat one"
						description="Restart the current track when it reaches the end."
						value={tracks.repeat}
						onChange={tracks.setRepeatState}
					/>
					<div className={styles.row}>
						<div className={styles.copy}>
							<strong>Playback speed</strong>
							<span>Default speed used for normal playback.</span>
						</div>
						<div className={styles.choices} aria-label="Playback speed">
							{PLAYBACK_SPEEDS.map((speed) => (
								<button
									key={speed}
									type="button"
									className={styles.choice}
									aria-pressed={tracks.playbackSpeed === speed}
									onClick={() => tracks.setPlaybackSpeed(speed)}>
									{speed}×
								</button>
							))}
						</div>
					</div>
				</section>

				<section className={styles.panel} aria-labelledby="artwork-seek-title">
					<h2 id="artwork-seek-title">Artwork seek</h2>
					<p>Double tap either side of the artwork to skip backward or forward.</p>
					<ToggleSetting
						title="Enable artwork seek"
						description="Allow double-tap and consecutive-tap seeking on the artwork."
						value={tracks.artworkSeekEnabled}
						onChange={tracks.setArtworkSeekEnabled}
					/>
					<div className={styles.row}>
						<div className={styles.copy}>
							<strong>Skip interval</strong>
							<span>Seconds to skip with each tap.</span>
						</div>
						<div
							className={styles.rangeControl}
							data-disabled={!tracks.artworkSeekEnabled}>
							<input
								type="range"
								min={1}
								max={60}
								step={1}
								value={tracks.artworkSeekSeconds}
								disabled={!tracks.artworkSeekEnabled}
								aria-label="Artwork seek interval"
								onChange={(event) =>
									tracks.setArtworkSeekSeconds(event.currentTarget.valueAsNumber)
								}
							/>
							<output>{tracks.artworkSeekSeconds}s</output>
						</div>
					</div>
				</section>

				<section className={styles.panel} aria-labelledby="artwork-hold-title">
					<h2 id="artwork-hold-title">Artwork hold boost</h2>
					<p>Press and hold the artwork temporarily to increase playback speed.</p>
					<ToggleSetting
						title="Enable hold to boost"
						description="Temporarily boost playback while the artwork is being held."
						value={tracks.artworkHoldBoostEnabled}
						onChange={tracks.setArtworkHoldBoostEnabled}
					/>
					<div className={styles.row}>
						<div className={styles.copy}>
							<strong>Hold duration</strong>
							<span>How long to hold before the boost activates.</span>
						</div>
						<div
							className={styles.rangeControl}
							data-disabled={!tracks.artworkHoldBoostEnabled}>
							<input
								type="range"
								min={500}
								max={5000}
								step={100}
								value={tracks.artworkHoldDurationMs}
								disabled={!tracks.artworkHoldBoostEnabled}
								aria-label="Artwork hold duration"
								onChange={(event) =>
									tracks.setArtworkHoldDurationMs(event.currentTarget.valueAsNumber)
								}
							/>
							<output>{(tracks.artworkHoldDurationMs / 1000).toFixed(1)}s</output>
						</div>
					</div>
					<div className={styles.row}>
						<div className={styles.copy}>
							<strong>Boost speed</strong>
							<span>Playback rate while the artwork is held.</span>
						</div>
						<div
							className={styles.choices}
							aria-label="Artwork hold boost speed"
							data-disabled={!tracks.artworkHoldBoostEnabled}>
							{ARTWORK_HOLD_RATES.map((speed) => (
								<button
									key={speed}
									type="button"
									className={styles.choice}
									aria-pressed={tracks.artworkHoldPlaybackRate === speed}
									disabled={!tracks.artworkHoldBoostEnabled}
									onClick={() => tracks.setArtworkHoldPlaybackRate(speed)}>
									{speed}×
								</button>
							))}
						</div>
					</div>
				</section>
			</div>
		</div>
	);
}

export default function registerSettings(): PageRegistration {
	return {
		page: {
			index: 3,
			label: "Settings",
			icon: "settings",
			component: SettingsPage
		}
	};
}
