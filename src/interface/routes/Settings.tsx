import React from "react";
import { css } from "@kuro/css";
import { useTracks } from "src/context";
import Icon from "@kuro/icon";
import type { PageRegistration } from "src/types/PageDefinition";
import type { QueueOrdering, SaveQueueTracksMode } from "src/context/lib/PlayerControls";

type SettingsPageId = "playback" | "gestures" | "queue" | "general";

interface SelectOption {
	value: string;
	text: string;
	icon?: string;
}

interface SettingsCategory {
	id: SettingsPageId;
	title: string;
	description: string;
	icon: string;
}

const PLAYBACK_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const ARTWORK_SEEK_INTERVALS = [3, 5, 10, 15] as const;
const ARTWORK_HOLD_RATES = [1.25, 1.5, 1.75, 2, 2.5, 3, 4] as const;

const categories: Array<{ group: string; items: SettingsCategory[] }> = [
	{
		group: "Playback",
		items: [
			{
				id: "playback",
				title: "Playback",
				description: "Speed, shuffle, repeat and playback behaviour.",
				icon: "play_circle"
			}
		]
	},
	{
		group: "Interaction",
		items: [
			{
				id: "gestures",
				title: "Artwork gestures",
				description: "Configure seeking and press-and-hold actions.",
				icon: "gesture"
			}
		]
	},
	{
		group: "Queue",
		items: [
			{
				id: "queue",
				title: "Queue",
				description: "Ordering, selection and saved queue tracks.",
				icon: "queue_music"
			}
		]
	},
	{
		group: "App",
		items: [
			{
				id: "general",
				title: "General",
				description: "Reset plugin preferences.",
				icon: "settings"
			}
		]
	}
];

const styles = {
	screen: css({
		display: "flex",
		flex: "1 1 0%",
		flexDirection: "column",
		minHeight: 0,
		minWidth: 0,
		color: "var(--primary-text-color)",
		overflow: "hidden"
	}),
	header: css({
		display: "flex",
		flex: "0 0 auto",
		alignItems: "center",
		gap: "10px",
		minHeight: "52px",
		padding: "0 16px",
		borderBottom: "1px solid var(--border-color)",
		background: "var(--secondary-color)",
		"> button": {
			display: "grid",
			flex: "0 0 32px",
			width: "32px",
			height: "32px",
			placeItems: "center",
			padding: 0,
			border: 0,
			borderRadius: "8px",
			background: "transparent",
			color: "var(--primary-text-color)"
		},
		"> h1": {
			flex: "1 1 auto",
			minWidth: 0,
			margin: 0,
			fontSize: "15px",
			fontWeight: 650,
			lineHeight: 1.2
		}
	}),
	breadcrumb: css({
		display: "flex",
		flex: "0 0 auto",
		alignItems: "center",
		gap: "6px",
		minHeight: "34px",
		padding: "0 16px",
		borderBottom: "1px solid var(--border-color)",
		color: "var(--secondary-text-color)",
		fontSize: "10px",
		"> button": {
			padding: 0,
			border: 0,
			background: "transparent",
			color: "var(--secondary-text-color)",
			font: "inherit"
		},
		"> span:last-child": {
			overflow: "hidden",
			color: "var(--primary-text-color)",
			fontWeight: 600,
			textOverflow: "ellipsis",
			whiteSpace: "nowrap"
		}
	}),
	content: css({
		display: "flex",
		flex: "1 1 0%",
		flexDirection: "column",
		minHeight: 0,
		minWidth: 0,
		overflowX: "hidden",
		overflowY: "auto",
		overscrollBehavior: "contain",
		padding: "4px 16px 20px",
		boxSizing: "border-box"
	}),
	categoryGroup: css({
		display: "flex",
		flexDirection: "column",
		gap: "2px",
		paddingTop: "16px",
		"> h2": {
			margin: "0 0 5px",
			fontSize: "11px",
			fontWeight: 700,
			color: "var(--secondary-text-color)"
		}
	}),
	categoryRow: css({
		display: "grid",
		gridTemplateColumns: "28px minmax(0, 1fr) 16px",
		alignItems: "center",
		gap: "10px",
		width: "100%",
		minHeight: "60px",
		padding: "8px 4px",
		border: 0,
		borderBottom: "1px solid color-mix(in srgb, var(--primary-text-color) 8%, transparent)",
		background: "transparent",
		color: "var(--primary-text-color)",
		textAlign: "left",
		"&:active": { background: "var(--secondary-color)" },
		"> .category-icon": {
			display: "grid",
			width: "28px",
			height: "28px",
			placeItems: "center",
			color: "var(--active-color)"
		},
		"> .category-copy": {
			display: "flex",
			minWidth: 0,
			flexDirection: "column",
			gap: "3px",
			"> strong": { fontSize: "12px", fontWeight: 600 },
			"> span": {
				fontSize: "10px",
				lineHeight: 1.35,
				color: "var(--secondary-text-color)"
			}
		},
		"> svg:last-child": { color: "var(--secondary-text-color)" }
	}),
	section: css({
		display: "flex",
		flexDirection: "column",
		paddingTop: "6px",
		"> h2": {
			margin: "16px 0 4px",
			fontSize: "12px",
			fontWeight: 700,
			color: "var(--primary-text-color)"
		},
		"> p": {
			margin: "0 0 8px",
			color: "var(--secondary-text-color)",
			fontSize: "10px",
			lineHeight: 1.4
		}
	}),
	settingRow: css({
		display: "grid",
		gridTemplateColumns: "minmax(0, 1fr) auto",
		alignItems: "center",
		gap: "12px",
		minHeight: "58px",
		padding: "10px 0",
		borderBottom: "1px solid color-mix(in srgb, var(--primary-text-color) 8%, transparent)",
		"&[data-disabled=true]": { opacity: 0.42 },
		"> .setting-copy": {
			display: "flex",
			minWidth: 0,
			flexDirection: "column",
			gap: "3px",
			"> strong": {
				display: "block",
				fontSize: "12px",
				fontWeight: 600,
				lineHeight: 1.25
			},
			"> span": {
				display: "block",
				color: "var(--secondary-text-color)",
				fontSize: "10px",
				lineHeight: 1.35
			}
		}
	}),
	toggle: css({
		display: "flex",
		flex: "0 0 36px",
		alignItems: "center",
		width: "36px",
		height: "20px",
		padding: "2px",
		border: 0,
		borderRadius: "20px",
		background: "color-mix(in srgb, var(--primary-text-color) 28%, transparent)",
		transition: "background 140ms ease",
		"&::after": {
			content: '""',
			display: "block",
			width: "16px",
			height: "16px",
			borderRadius: "50%",
			background: "#fff",
			boxShadow: "0 1px 2px rgba(0,0,0,.22)",
			transition: "transform 140ms ease"
		},
		"&[aria-checked=true]": { background: "var(--active-color)" },
		"&[aria-checked=true]::after": { transform: "translateX(16px)" },
		"&:disabled": { cursor: "not-allowed", opacity: 0.6 }
	}),
	selectButton: css({
		display: "flex",
		flex: "0 0 auto",
		alignItems: "center",
		justifyContent: "flex-end",
		gap: "6px",
		maxWidth: "132px",
		minHeight: "32px",
		padding: "0 9px",
		border: "1px solid var(--border-color)",
		borderRadius: "7px",
		background: "var(--secondary-color)",
		color: "var(--primary-text-color)",
		fontSize: "11px",
		fontWeight: 600,
		whiteSpace: "nowrap",
		"> span": {
			overflow: "hidden",
			textOverflow: "ellipsis"
		},
		"> svg": { flex: "0 0 auto", color: "var(--secondary-text-color)" },
		"&:disabled": { opacity: 0.5 }
	}),
	sliderSetting: css({
		display: "flex",
		flexDirection: "column",
		gap: "10px",
		padding: "12px 0 14px",
		borderBottom: "1px solid color-mix(in srgb, var(--primary-text-color) 8%, transparent)",
		"&[data-disabled=true]": { opacity: 0.42 },
		"> .setting-copy": {
			display: "flex",
			minWidth: 0,
			flexDirection: "column",
			gap: "3px",
			"> strong": { fontSize: "12px", fontWeight: 600 },
			"> span": {
				fontSize: "10px",
				lineHeight: 1.35,
				color: "var(--secondary-text-color)"
			}
		},
		"> .slider-values": {
			display: "flex",
			width: "100%",
			alignItems: "center",
			justifyContent: "space-between",
			fontSize: "10px",
			fontVariantNumeric: "tabular-nums",
			"> span:first-child": { color: "var(--active-color)", fontWeight: 700 },
			"> span:last-child": { color: "var(--secondary-text-color)" }
		},
		"> input[type=range]": {
			display: "block !important",
			width: "100% !important",
			height: "20px !important",
			minWidth: 0,
			margin: "0 !important",
			padding: "0 !important",
			accentColor: "var(--active-color) !important",
			cursor: "pointer !important"
		}
	}),
	dangerButton: css({
		display: "flex",
		alignItems: "center",
		justifyContent: "center",
		gap: "8px",
		width: "100%",
		minHeight: "40px",
		marginTop: "18px",
		padding: "0 12px",
		border: "1px solid color-mix(in srgb, var(--error-color, #d9534f) 45%, transparent)",
		borderRadius: "8px",
		background: "color-mix(in srgb, var(--error-color, #d9534f) 10%, transparent)",
		color: "var(--error-color, #e06a66)",
		fontSize: "11px",
		fontWeight: 650
	})
};

function SettingRow({
	title,
	description,
	children,
	disabled = false
}: {
	title: string;
	description: string;
	children: React.ReactNode;
	disabled?: boolean;
}): React.JSX.Element {
	return (
		<div className={styles.settingRow} data-disabled={disabled}>
			<div className="setting-copy">
				<strong>{title}</strong>
				<span>{description}</span>
			</div>
			{children}
		</div>
	);
}

function ToggleSetting({
	title,
	description,
	value,
	onChange,
	disabled = false
}: {
	title: string;
	description: string;
	value: boolean;
	onChange: (value: boolean) => void;
	disabled?: boolean;
}): React.JSX.Element {
	return (
		<SettingRow title={title} description={description} disabled={disabled}>
			<button
				type="button"
				role="switch"
				className={styles.toggle}
				aria-label={title}
				aria-checked={value}
				disabled={disabled}
				onClick={() => onChange(!value)}
			/>
		</SettingRow>
	);
}

function SelectSetting({
	title,
	description,
	value,
	valueLabel,
	options,
	onChange,
	disabled = false
}: {
	title: string;
	description: string;
	value: string;
	valueLabel: string;
	options: SelectOption[];
	onChange: (value: string) => void;
	disabled?: boolean;
}): React.JSX.Element {
	const openSelect = async () => {
		if (disabled) return;
		try {
			const selected = await acode.select(
				title,
				options,
				{ default: value, textTransform: false }
			);
			if (selected && options.some((option) => option.value === selected)) {
				onChange(selected);
			}
		} catch {
			// The native Acode selection dialog was dismissed.
		}
	};

	return (
		<SettingRow title={title} description={description} disabled={disabled}>
			<button
				type="button"
				className={styles.selectButton}
				disabled={disabled}
				aria-label={title + ": " + valueLabel}
				onClick={() => void openSelect()}>
				<span>{valueLabel}</span>
				<Icon name="keyboard_arrow_down" size="14px" />
			</button>
		</SettingRow>
	);
}

function SliderSetting({
	title,
	description,
	value,
	min,
	max,
	step,
	formatValue,
	onChange,
	disabled = false
}: {
	title: string;
	description: string;
	value: number;
	min: number;
	max: number;
	step: number;
	formatValue: (value: number) => string;
	onChange: (value: number) => void;
	disabled?: boolean;
}): React.JSX.Element {
	return (
		<div className={styles.sliderSetting} data-disabled={disabled}>
			<div className="setting-copy">
				<strong>{title}</strong>
				<span>{description}</span>
			</div>
			<div className="slider-values">
				<span>{formatValue(value)}</span>
				<span>{formatValue(max)}</span>
			</div>
			<input
				type="range"
				min={min}
				max={max}
				step={step}
				value={value}
				disabled={disabled}
				aria-label={title}
				onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
			/>
		</div>
	);
}

function CategoryRow({
	category,
	onClick
}: {
	category: SettingsCategory;
	onClick: () => void;
}): React.JSX.Element {
	return (
		<button type="button" className={styles.categoryRow} onClick={onClick}>
			<span className="category-icon">
				<Icon name={category.icon as never} size="20px" />
			</span>
			<span className="category-copy">
				<strong>{category.title}</strong>
				<span>{category.description}</span>
			</span>
			<Icon name="chevron_right" size="16px" />
		</button>
	);
}

function openCategorySelectValue(value: number, suffix = "×"): string {
	return value.toFixed(value % 1 === 0 ? 0 : 2).replace(/0+$/, "").replace(/\.$/, "") + suffix;
}

function SettingsPage(): React.JSX.Element {
	const tracks = useTracks();
	const [activePage, setActivePage] = React.useState<SettingsPageId | null>(null);
	const selectedCategory = categories.flatMap((group) => group.items).find(
		(category) => category.id === activePage
	);

	const resetAllSettings = async () => {
		try {
			const confirmed = await acode.confirm(
				"Reset all settings?",
				"All Music Player preferences will return to their default values. Your Library and favorite tracks will not be deleted."
			);
			if (confirmed) tracks.resetAllSettings();
		} catch (error) {
			console.error("Unable to confirm settings reset", error);
		}
	};

	return (
		<div className={styles.screen}>
			<header className={styles.header}>
				{activePage && (
					<button
						type="button"
						aria-label="Back to Settings"
						onClick={() => setActivePage(null)}>
						<Icon name="arrow_back" size="18px" />
					</button>
				)}
				<h1>{selectedCategory?.title ?? "Settings"}</h1>
			</header>
			<div className={styles.breadcrumb}>
				<button type="button" onClick={() => setActivePage(null)}>Settings</button>
				{selectedCategory && (
					<>
						<Icon name="chevron_right" size="12px" />
						<span>{selectedCategory.title}</span>
					</>
				)}
			</div>

			<div className={styles.content}>
				{activePage === null && categories.map((group) => (
					<section className={styles.categoryGroup} key={group.group}>
						<h2>{group.group}</h2>
						{group.items.map((category) => (
							<CategoryRow
								key={category.id}
								category={category}
								onClick={() => setActivePage(category.id)}
							/>
						))}
					</section>
				))}

				{activePage === "playback" && (
					<>
						<section className={styles.section}>
							<h2>Playback</h2>
							<p>Control how tracks are selected and played.</p>
							<SelectSetting
								title="Default Playback Speed"
								description="Playback speed used when a new track starts."
								value={String(tracks.playbackSpeed)}
								valueLabel={openCategorySelectValue(tracks.playbackSpeed)}
								options={PLAYBACK_SPEEDS.map((speed) => ({
									value: String(speed),
									text: openCategorySelectValue(speed)
								}))}
								onChange={(value) => tracks.setPlaybackSpeed(Number(value))}
							/>
							<ToggleSetting
								title="Remember Shuffle"
								description="Restore the shuffle state the next time Music Player opens."
								value={tracks.rememberShuffle}
								onChange={tracks.setRememberShuffle}
							/>
							<ToggleSetting
								title="Remember Repeat One"
								description="Restore Repeat One when Music Player opens again."
								value={tracks.rememberRepeatOne}
								onChange={tracks.setRememberRepeatOne}
							/>
							<ToggleSetting
								title="Pause when muted"
								description="Pause when the player audio is muted or set to zero. Android system media volume is not exposed by Acode yet."
								value={tracks.pauseWhenMuted}
								onChange={tracks.setPauseWhenMuted}
							/>
							<ToggleSetting
								title="Notify next song"
								description="Show a notification when the current track finishes and the next one starts."
								value={tracks.notifyNextSong}
								onChange={tracks.setNotifyNextSong}
							/>
						</section>
					</>
				)}

				{activePage === "gestures" && (
					<section className={styles.section}>
						<h2>Artwork gestures</h2>
						<p>Configure the actions available directly on track artwork.</p>
						<ToggleSetting
							title="Artwork seek"
							description="Double tap the left or right half of the artwork to seek."
							value={tracks.artworkSeekEnabled}
							onChange={tracks.setArtworkSeekEnabled}
						/>
						<SelectSetting
							title="Skip interval"
							description="Distance skipped by each artwork double tap."
							value={String(tracks.artworkSeekSeconds)}
							valueLabel={tracks.artworkSeekSeconds + "s"}
							options={ARTWORK_SEEK_INTERVALS.map((seconds) => ({
								value: String(seconds),
								text: seconds + " seconds"
							}))}
							onChange={(value) => tracks.setArtworkSeekSeconds(Number(value))}
							disabled={!tracks.artworkSeekEnabled}
						/>
						<ToggleSetting
							title="Artwork hold boost"
							description="Hold the artwork to temporarily increase playback speed."
							value={tracks.artworkHoldBoostEnabled}
							onChange={tracks.setArtworkHoldBoostEnabled}
						/>
						<SliderSetting
							title="Hold duration"
							description="Time required before the speed boost activates."
							value={tracks.artworkHoldDurationMs}
							min={500}
							max={5000}
							step={100}
							formatValue={(value) => (value / 1000).toFixed(1) + "s"}
							onChange={tracks.setArtworkHoldDurationMs}
							disabled={!tracks.artworkHoldBoostEnabled}
						/>
						<SelectSetting
							title="Boost speed"
							description="Playback rate while artwork is held."
							value={String(tracks.artworkHoldPlaybackRate)}
							valueLabel={openCategorySelectValue(tracks.artworkHoldPlaybackRate)}
							options={ARTWORK_HOLD_RATES.map((rate) => ({
								value: String(rate),
								text: openCategorySelectValue(rate)
							}))}
							onChange={(value) => tracks.setArtworkHoldPlaybackRate(Number(value))}
							disabled={!tracks.artworkHoldBoostEnabled}
						/>
					</section>
				)}

				{activePage === "queue" && (
					<section className={styles.section}>
						<h2>Queue behaviour</h2>
						<p>Choose how imported tracks are ordered and which tracks are restored.</p>
						<SelectSetting
							title="Queue Ordering"
							description="Sort each newly added folder or batch before it enters the queue."
							value={tracks.queueOrdering}
							valueLabel={queueOrderingLabel(tracks.queueOrdering)}
							options={queueOrderingOptions}
							onChange={(value) => tracks.setQueueOrdering(value as QueueOrdering)}
						/>
						<SelectSetting
							title="Save Queue Tracks"
							description="Restore these tracks when Music Player is opened again."
							value={tracks.saveQueueTracks}
							valueLabel={saveQueueModeLabel(tracks.saveQueueTracks)}
							options={[
								{ value: "all", text: "All tracks", icon: "queue_music" },
								{ value: "favorites", text: "Only favorite tracks", icon: "favorite" },
								{ value: "disabled", text: "Disable", icon: "block" }
							]}
							onChange={(value) => tracks.setSaveQueueTracks(value as SaveQueueTracksMode)}
						/>
						<ToggleSetting
							title="Play audio when selected"
							description="Start playback immediately when selecting a different track in the Queue."
							value={tracks.playAudioWhenSelected}
							onChange={tracks.setPlayAudioWhenSelected}
						/>
						<ToggleSetting
							title="Shuffle only unplayed tracks"
							description="When Shuffle is enabled, do not repeat a track until every track in the cycle has played."
							value={tracks.shuffleOnlyUnplayedTracks}
							onChange={tracks.setShuffleOnlyUnplayedTracks}
						/>
						<ToggleSetting
							title="Auto play first track added"
							description="Automatically start the first track when an empty queue receives new audio."
							value={tracks.autoPlayFirstTrackAdded}
							onChange={tracks.setAutoPlayFirstTrackAdded}
						/>
					</section>
				)}

				{activePage === "general" && (
					<section className={styles.section}>
						<h2>General</h2>
						<p>Restore Music Player preferences to their default values.</p>
						<button
							type="button"
							className={styles.dangerButton}
							onClick={() => void resetAllSettings()}>
							<Icon name="restart_alt" size="16px" />
							Reset all settings
						</button>
					</section>
				)}
			</div>
		</div>
	);
}

function queueOrderingLabel(value: QueueOrdering): string {
	switch (value) {
		case "title-desc": return "Title (Z–A)";
		case "artist-asc": return "Artist (A–Z)";
		case "artist-desc": return "Artist (Z–A)";
		case "newest": return "Newest";
		case "oldest": return "Oldest";
		case "random": return "Randomize";
		default: return "Title (A–Z)";
	}
}

const queueOrderingOptions: SelectOption[] = [
	{ value: "title-asc", text: "Title (A–Z)", icon: "sort_by_alpha" },
	{ value: "title-desc", text: "Title (Z–A)", icon: "sort_by_alpha" },
	{ value: "artist-asc", text: "Artist (A–Z)", icon: "person" },
	{ value: "artist-desc", text: "Artist (Z–A)", icon: "person" },
	{ value: "newest", text: "Newest", icon: "schedule" },
	{ value: "oldest", text: "Oldest", icon: "history" },
	{ value: "random", text: "Randomize", icon: "shuffle" }
];

function saveQueueModeLabel(value: SaveQueueTracksMode): string {
	switch (value) {
		case "all": return "All";
		case "favorites": return "Only favorite tracks";
		default: return "Disabled";
	}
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
