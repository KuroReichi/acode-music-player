import React from "react";
import { css } from "@kuro/css";
import { useTracks } from "src/context";
import Icon from "@kuro/icon";
import type { PageRegistration } from "src/types/PageDefinition";

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const ARTWORK_SEEK_INTERVALS = [3, 5, 10, 15] as const;
const ARTWORK_HOLD_RATES = [1.25, 1.5, 1.75, 2, 2.5, 3, 4] as const;

const styles = {
	screen: css({
		display: "flex",
		flex: "1 0 auto !important",
		flexDirection: "column",
		boxSizing: "border-box",
		minHeight: "max-content !important",
		minWidth: 0,
		color: "var(--primary-text-color)",
		overflow: "visible"
	}),
	header: css({
		display: "flex",
		flexDirection: "row",
		minWidth: 0,
		boxSizing: "border-box",
		justifyContent: "flex-start",
		alignItems: "center",
		padding: "16px",
		"h2": {
			display: "flex",
			flex: "1 1 auto",
			width: "auto",
			minWidth: 0,
			flexDirection: "row",
			alignItems: "center",
			justifyContent: "flex-start",
			gap: "8px",
			margin: 0,
			overflow: "hidden",
			fontSize: "13.8px",
			fontWeight: 600,
			whiteSpace: "nowrap",
			textOverflow: "ellipsis",
			"> svg": {
				flex: "0 0 auto",
				color: "var(--active-color)"
			}
		}
	}),
	divider: css({
		width: "100%",
		flex: "0 0 auto",
		borderBottom: "1.6px solid var(--border-color)"
	}),
	content: css({
		display: "flex",
		width: "100%",
		maxWidth: "672px",
		flex: "0 0 auto !important",
		flexDirection: "column",
		alignSelf: "stretch",
		minHeight: 0,
		height: "auto !important",
		gap: "16px",
		boxSizing: "border-box",
		margin: "0 auto",
		padding: "16px"
	}),
	intro: css({
		display: "flex",
		flexDirection: "column",
		gap: "4px",
		marginBottom: "1.6px",
		"strong": {
			fontSize: "11.4px",
			fontWeight: 600
		},
		"span": {
			fontSize: "9.6px",
			lineHeight: 1.4,
			color: "var(--text-color)",
			opacity: 0.75
		}
	}),
	panel: css({
		display: "flex",
		flex: "0 0 auto !important",
		flexDirection: "column",
		justifyContent: "flex-start",
		minHeight: "0 !important",
		height: "auto !important",
		gap: "5.6px",
		padding: "16px",
		border: "1px solid var(--border-color)",
		borderRadius: "12.8px",
		background: "var(--secondary-color)",
		"h2": {
			margin: 0,
			fontSize: "11.76px",
			fontWeight: 600
		},
		"> p": {
			margin: "1.6px 0 5.6px",
			color: "var(--text-color)",
			opacity: 0.7,
			fontSize: "9.36px",
			lineHeight: 1.45
		}
	}),
	row: css({
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr) auto",
		flex: "0 0 auto !important",
		minHeight: "0 !important",
		height: "auto !important",
		alignItems: "center",
		gap: "14px",
		padding: "12px 0",
		borderTop: "1px solid color-mix(in srgb, var(--primary-text-color) 9%, transparent)",
		"&:first-of-type": {
			borderTop: "none"
		}
	}),
	stackedRow: css({
		display: "flex",
		flex: "0 0 auto !important",
		minHeight: "0 !important",
		height: "auto !important",
		flexDirection: "column",
		justifyContent: "flex-start",
		alignItems: "stretch",
		gap: "8.8px",
		padding: "11.2px 0",
		borderTop: "1px solid color-mix(in srgb, var(--primary-text-color) 9%, transparent)",
		"&:first-of-type": {
			borderTop: "none"
		},
		"> .copy": {
			flex: "0 0 auto !important",
			height: "auto !important",
			minHeight: "0 !important"
		}
	}),
	copy: css({
		display: "flex",
		minWidth: 0,
		flexDirection: "column",
		gap: "3.2px",
		"strong": {
			fontSize: "10.56px",
			fontWeight: 600
		},
		"span": {
			fontSize: "9.12px",
			lineHeight: 1.4,
			color: "var(--text-color)",
			opacity: 0.72
		}
	}),
	toggle: css({
		display: "flex",
		width: "48px",
		height: "27.2px",
		flex: "0 0 auto",
		alignItems: "center",
		padding: "3.2px",
		border: "none",
		borderRadius: "32px",
		background: "color-mix(in srgb, var(--primary-text-color) 25%, transparent)",
		cursor: "pointer",
		transition: "background 150ms ease",
		"&::after": {
			content: '""',
			display: "block",
			width: "20.8px",
			height: "20.8px",
			borderRadius: "50%",
			background: "white",
			transition: "transform 150ms ease"
		},
		"&[aria-pressed=true]": {
			background: "var(--active-color)"
		},
		"&[aria-pressed=true]::after": {
			transform: "translateX(20.8px)"
		},
		"&:focus-visible": {
			outline: "2px solid var(--active-color)",
			outlineOffset: "2px"
		}
	}),
	choiceGroup: css({
		display: "grid",
		width: "max-content",
		maxWidth: "100%",
		minWidth: 0,
		gridAutoFlow: "column",
		gap: 0,
		overflowX: "auto",
		overflowY: "hidden",
		scrollbarWidth: "none",
		"&::-webkit-scrollbar": { display: "none" },
		border: "1px solid color-mix(in srgb, var(--primary-text-color) 14%, transparent)",
		borderRadius: "8px",
		background: "color-mix(in srgb, var(--primary-text-color) 5%, transparent)"
	}),
	choiceButton: css({
		display: "flex",
		width: "40px",
		minWidth: "40px",
		height: "40px",
		minHeight: "40px",
		aspectRatio: 1,
		boxSizing: "border-box",
		flex: "0 0 40px",
		justifyContent: "center",
		alignItems: "center",
		padding: 0,
		border: "none",
		borderRight: "1px solid color-mix(in srgb, var(--primary-text-color) 12%, transparent)",
		borderRadius: 0,
		background: "transparent",
		color: "var(--primary-text-color)",
		fontSize: "8.64px",
		fontWeight: 500,
		fontVariantNumeric: "tabular-nums",
		whiteSpace: "nowrap",
		cursor: "pointer",
		transition: "background 120ms ease, color 120ms ease",
		"&:last-child": {
			borderRight: "none"
		},
		"&[aria-pressed=true]": {
			background: "var(--active-color)",
			color: "var(--button-text-color)"
		},
		"&:focus-visible": {
			position: "relative",
			zIndex: 1,
			outline: "2px solid var(--active-color)",
			outlineOffset: "-2px"
		},
		"&:disabled": {
			opacity: 0.4,
			cursor: "not-allowed"
		}
	}),
	rangeControl: css({
		display: "flex",
		width: "100%",
		minWidth: 0,
		alignItems: "center",
		gap: "12.8px",
		"input[type=range]": {
			display: "block !important",
			width: "100% !important",
			height: "auto !important",
			minWidth: 0,
			margin: "0 !important",
			padding: "0 !important",
			accentColor: "var(--active-color) !important",
			cursor: "pointer !important"
		},
		"output": {
			minWidth: "57.6px",
			color: "var(--primary-text-color)",
			fontSize: "9.36px",
			fontVariantNumeric: "tabular-nums",
			textAlign: "center",
			whiteSpace: "nowrap"
		},
		"&[data-disabled=true]": {
			opacity: 0.4,
			"input": { cursor: "not-allowed !important" }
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

interface ChoiceSettingProps {
	title: string;
	description: string;
	value: number;
	options: readonly number[];
	disabled?: boolean;
	formatValue?: (value: number) => string;
	onChange: (value: number) => void;
}

interface ChoiceGroupProps {
	label: string;
	value: number;
	options: readonly number[];
	disabled?: boolean;
	formatValue?: (value: number) => string;
	onChange: (value: number) => void;
}

function ChoiceGroup({
	label,
	value,
	options,
	disabled = false,
	formatValue = (option) => String(option),
	onChange
}: ChoiceGroupProps): React.JSX.Element {
	return (
		<div
			className={styles.choiceGroup}
			role="group"
			aria-label={label}
			style={{ gridTemplateColumns: `repeat(${options.length}, 40px)` }}>
			{options.map((option) => (
				<button
					key={option}
					type="button"
					className={styles.choiceButton}
					aria-pressed={value === option}
					disabled={disabled}
					onClick={() => onChange(option)}>
					{formatValue(option)}
				</button>
			))}
		</div>
	);
}

function ChoiceSetting({
	title,
	description,
	value,
	options,
	disabled = false,
	formatValue = (option) => String(option),
	onChange
}: ChoiceSettingProps): React.JSX.Element {
	return (
		<div className={styles.stackedRow}>
			<div className={styles.copy}>
				<strong>{title}</strong>
				<span>{description}</span>
			</div>
			<ChoiceGroup
				label={title}
				value={value}
				options={options}
				disabled={disabled}
				formatValue={formatValue}
				onChange={onChange}
			/>
		</div>
	);
}

function SettingsPage(): React.JSX.Element {
	const tracks = useTracks();

	return (
		<div className={styles.screen}>
			<header className={styles.header}>
				<h2>
					<Icon name="settings" />
					Settings
				</h2>
			</header>
			<div className={styles.divider} />
			<div className={styles.content}>
				<div className={styles.intro}>
					<strong>Playback preferences</strong>
					<span>Adjust playback speed and artwork gestures to your liking.</span>
				</div>

				<section
					className={styles.panel}
					aria-labelledby="playback-speed-title">
					<h2 id="playback-speed-title">Playback speed</h2>
					<p>Choose the default speed used for normal playback.</p>
					<ChoiceGroup
						label="Playback speed"
						value={tracks.playbackSpeed}
						options={PLAYBACK_SPEEDS}
						formatValue={(speed) => `${speed}×`}
						onChange={tracks.setPlaybackSpeed}
					/>
				</section>

				<section
					className={styles.panel}
					aria-labelledby="artwork-seek-title">
					<h2 id="artwork-seek-title">Artwork seek</h2>
					<p>Double tap either side of the artwork to skip backward or forward.</p>
					<ToggleSetting
						title="Enable artwork seek"
						description="Allow double-tap and consecutive-tap seeking on the artwork."
						value={tracks.artworkSeekEnabled}
						onChange={tracks.setArtworkSeekEnabled}
					/>
					<ChoiceSetting
						title="Skip interval"
						description="Choose how many seconds each tap skips."
						value={tracks.artworkSeekSeconds}
						options={ARTWORK_SEEK_INTERVALS}
						disabled={!tracks.artworkSeekEnabled}
						formatValue={(seconds) => `${seconds}s`}
						onChange={tracks.setArtworkSeekSeconds}
					/>
				</section>

				<section
					className={styles.panel}
					aria-labelledby="artwork-hold-title">
					<h2 id="artwork-hold-title">Artwork hold boost</h2>
					<p>Press and hold the artwork temporarily to increase playback speed.</p>
					<ToggleSetting
						title="Enable hold to boost"
						description="Temporarily boost playback while the artwork is being held."
						value={tracks.artworkHoldBoostEnabled}
						onChange={tracks.setArtworkHoldBoostEnabled}
					/>
					<div className={styles.stackedRow}>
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
									tracks.setArtworkHoldDurationMs(
										event.currentTarget.valueAsNumber
									)
								}
							/>
							<output>{(tracks.artworkHoldDurationMs / 1000).toFixed(1)}s</output>
						</div>
					</div>
					<ChoiceSetting
						title="Boost speed"
						description="Playback rate while the artwork is held."
						value={tracks.artworkHoldPlaybackRate}
						options={ARTWORK_HOLD_RATES}
						disabled={!tracks.artworkHoldBoostEnabled}
						formatValue={(speed) => `${speed}×`}
						onChange={tracks.setArtworkHoldPlaybackRate}
					/>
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
