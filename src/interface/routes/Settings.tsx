import React from "react";
import { css } from "@kuro/css";
import type { PageRegistration } from "src/types/PageDefinition";

type SettingsSection = "home" | "appearance" | "playback" | "library";

const categories: {
	title: string;
	description: string;
	icon: string;
	target: Exclude<SettingsSection, "home">;
}[] = [
	{
		title: "Appearance",
		description: "Themes, colors, and display",
		icon: "◐",
		target: "appearance"
	},
	{
		title: "Playback",
		description: "Audio and playback preferences",
		icon: "♫",
		target: "playback"
	},
	{
		title: "Library",
		description: "Manage your music collection",
		icon: "▤",
		target: "library"
	}
];

const themeOptions = ["System", "Dark", "Light"] as const;
const accentColors = ["#8B75E8", "#438EE8", "#36B98B", "#E47AB0", "#E5A34D"] as const;

const initialDisplayOptions = {
	dynamicBackground: false,
	compactMode: false,
	animations: true
};

const displaySettings: {
	key: keyof typeof initialDisplayOptions;
	title: string;
	description: string;
}[] = [
	{
		key: "dynamicBackground",
		title: "Dynamic background",
		description: "Use artwork-inspired visual backgrounds."
	},
	{
		key: "compactMode",
		title: "Compact mode",
		description: "Reduce spacing throughout the interface."
	},
	{
		key: "animations",
		title: "Animations",
		description: "Enable interface motion and transitions."
	}
];

const sectionInfo: Record<SettingsSection, { title: string; description: string }> = {
	home: {
		title: "Settings",
		description: "Make your listening experience feel like yours."
	},
	appearance: {
		title: "Appearance",
		description: "Tune the look and feel of your player."
	},
	playback: {
		title: "Playback",
		description: "Preferences for your music player."
	},
	library: {
		title: "Library",
		description: "Preferences for your music player."
	}
};

const styles = {
	screen: css({
		display: "flex",
		flexDirection: "column",
		boxSizing: "border-box",
		minHeight: 0,
		gap: "1.25rem",
		padding: "1rem",
		color: "var(--primary-text-color)",
		overflowY: "auto",
		overscrollBehavior: "contain"
	}),
	content: css({
		width: "100%",
		maxWidth: "42rem",
		margin: "0 auto",
		display: "flex",
		flexDirection: "column",
		gap: "1.25rem"
	}),
	header: css({
		display: "flex",
		flexDirection: "column",
		gap: "0.35rem",
		"h1": {
			margin: 0,
			fontSize: "1.75rem",
			letterSpacing: "-0.04em"
		},
		"p": {
			margin: 0,
			opacity: 0.65,
			fontSize: "0.9rem"
		}
	}),
	categoryList: css({
		display: "flex",
		flexDirection: "column",
		gap: "0.65rem"
	}),
	category: css({
		display: "flex",
		alignItems: "center",
		gap: "1rem",
		width: "100%",
		padding: "0.9rem 1rem",
		border: "1px solid var(--secondary-color)",
		borderRadius: "0.85rem",
		background: "var(--secondary-color)",
		color: "var(--primary-text-color)",
		textAlign: "left",
		cursor: "pointer",
		transition: "transform 150ms ease, border-color 150ms ease",
		"&:hover": {
			transform: "translateY(-1px)",
			borderColor: "var(--active-color)"
		},
		"&:focus-visible": {
			outline: "2px solid var(--active-color)",
			outlineOffset: "2px"
		}
	}),
	categoryIcon: css({
		width: "2.75rem",
		height: "2.75rem",
		flexShrink: 0,
		display: "grid",
		placeItems: "center",
		borderRadius: "0.75rem",
		background: "var(--active-color)",
		color: "var(--button-text-color)",
		fontSize: "1.25rem"
	}),
	categoryText: css({
		flex: 1,
		minWidth: 0,
		"strong": {
			display: "block",
			fontSize: "0.95rem"
		},
		"span": {
			display: "block",
			marginTop: "0.25rem",
			opacity: 0.65,
			fontSize: "0.8rem"
		}
	}),
	arrow: css({
		opacity: 0.55,
		fontSize: "1.5rem"
	}),
	back: css({
		alignSelf: "flex-start",
		padding: "0.45rem 0.7rem",
		border: "1px solid var(--secondary-color)",
		borderRadius: "0.55rem",
		background: "transparent",
		color: "var(--primary-text-color)",
		cursor: "pointer",
		"&:focus-visible": {
			outline: "2px solid var(--active-color)",
			outlineOffset: "2px"
		}
	}),
	panel: css({
		padding: "1rem",
		border: "1px solid var(--secondary-color)",
		borderRadius: "0.85rem",
		background: "var(--secondary-color)",
		"h2": {
			margin: 0,
			fontSize: "1rem"
		},
		"p": {
			margin: "0.35rem 0 0",
			opacity: 0.65,
			fontSize: "0.8rem"
		}
	}),
	options: css({
		display: "flex",
		gap: "0.5rem",
		marginTop: "1rem"
	}),
	option: css({
		flex: 1,
		padding: "0.65rem 0.5rem",
		border: "1px solid transparent",
		borderRadius: "0.55rem",
		background: "color-mix(in srgb, var(--primary-text-color) 7%, transparent)",
		color: "var(--primary-text-color)",
		cursor: "pointer",
		"&[aria-pressed=true]": {
			background: "var(--active-color)",
			color: "var(--button-text-color)"
		},
		"&:focus-visible": {
			outline: "2px solid var(--active-color)",
			outlineOffset: "2px"
		}
	}),
	colors: css({
		display: "flex",
		flexWrap: "wrap",
		gap: "0.75rem",
		marginTop: "1rem"
	}),
	color: css({
		width: "2rem",
		height: "2rem",
		border: "3px solid transparent",
		borderRadius: "50%",
		cursor: "pointer",
		"&[aria-pressed=true]": {
			borderColor: "var(--primary-text-color)"
		},
		"&:focus-visible": {
			outline: "2px solid var(--active-color)",
			outlineOffset: "2px"
		}
	}),
	setting: css({
		display: "flex",
		alignItems: "center",
		justifyContent: "space-between",
		gap: "1rem",
		marginTop: "1rem",
		"strong": {
			fontSize: "0.9rem"
		},
		"span": {
			display: "block",
			marginTop: "0.2rem",
			opacity: 0.65,
			fontSize: "0.78rem"
		}
	}),
	toggle: css({
		width: "3rem",
		height: "1.7rem",
		flexShrink: 0,
		padding: "0.2rem",
		border: "none",
		borderRadius: "2rem",
		background: "color-mix(in srgb, var(--primary-text-color) 25%, transparent)",
		cursor: "pointer",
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
	})
};

function SettingsPage(): React.JSX.Element {
	const [section, setSection] = React.useState<SettingsSection>("home");
	const [theme, setTheme] = React.useState<(typeof themeOptions)[number]>("Dark");
	const [accent, setAccent] = React.useState<(typeof accentColors)[number]>("#8B75E8");
	const [displayOptions, setDisplayOptions] = React.useState(initialDisplayOptions);

	return (
		<div className={styles.screen}>
			<div className={styles.content}>
				{section !== "home" && (
					<button
						className={styles.back}
						type="button"
						onClick={() => setSection("home")}>
						← Settings
					</button>
				)}
				<header className={styles.header}>
					<h1>{sectionInfo[section].title}</h1>
					<p>{sectionInfo[section].description}</p>
				</header>

				{section === "home" ? (
					<nav className={styles.categoryList} aria-label="Settings categories">
						{categories.map((category) => (
							<button
								key={category.target}
								type="button"
								className={styles.category}
								onClick={() => setSection(category.target)}>
								<span className={styles.categoryIcon}>{category.icon}</span>
								<span className={styles.categoryText}>
									<strong>{category.title}</strong>
									<span>{category.description}</span>
								</span>
								<span className={styles.arrow} aria-hidden="true">
									›
								</span>
							</button>
						))}
					</nav>
				) : section === "appearance" ? (
					<>
						<section className={styles.panel}>
							<h2>Theme</h2>
							<p>Choose how the app looks on this device.</p>
							<div className={styles.options}>
								{themeOptions.map((option) => (
									<button
										key={option}
										type="button"
										className={styles.option}
										aria-pressed={theme === option}
										onClick={() => setTheme(option)}>
										{option}
									</button>
								))}
							</div>
						</section>

						<section className={styles.panel}>
							<h2>Accent color</h2>
							<p>Pick a color for highlights and controls.</p>
							<div className={styles.colors}>
								{accentColors.map((color) => (
									<button
										key={color}
										type="button"
										className={styles.color}
										style={{ background: color }}
										aria-label={`Set accent color to ${color}`}
										aria-pressed={accent === color}
										onClick={() => setAccent(color)}
									/>
								))}
							</div>
						</section>

						<section className={styles.panel}>
							<h2>Display</h2>
							{displaySettings.map((setting) => (
								<div className={styles.setting} key={setting.key}>
									<div>
										<strong>{setting.title}</strong>
										<span>{setting.description}</span>
									</div>
									<button
										type="button"
										className={styles.toggle}
										aria-label={setting.title}
										aria-pressed={displayOptions[setting.key]}
										onClick={() =>
											setDisplayOptions((current) => ({
												...current,
												[setting.key]: !current[setting.key]
											}))
										}
									/>
								</div>
							))}
						</section>
					</>
				) : (
					<section className={styles.panel}>
						<h2>Coming soon</h2>
						<p>This section will be available in a future update.</p>
					</section>
				)}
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
