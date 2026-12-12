import React from "react";
import type { PageRegistration } from "src/types/PageDefinition";
import SettingsStyles from "./SettingsStyles";

export default (): PageRegistration => {
	return {
		page: {
			index: 2,
			label: "Settings",
			icon: "settings",
			component: (): React.JSX.Element => {
				const [section, setSection] = React.useState("home");
				const [theme, setTheme] = React.useState("Dark");
				const [accent, setAccent] = React.useState("#8B75E8");
				const [dynamicBackground, setDynamicBackground] = React.useState(false);
				const [compactMode, setCompactMode] = React.useState(false);
				const [animations, setAnimations] = React.useState(true);

				const categories = [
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

				const styles = SettingsStyles;

				const renderToggle = (
					title: string,
					description: string,
					value: boolean,
					onChange: () => void
				) => (
					<div className={styles.setting}>
						<div>
							<strong>{title}</strong>
							<span>{description}</span>
						</div>
						<button
							type="button"
							className={styles.toggle}
							aria-label={title}
							aria-pressed={value}
							onClick={onChange}
						/>
					</div>
				);

				return (
					<div className={styles.screen}>
						<div className={styles.content}>
							{section === "home" ? (
								<>
									<header className={styles.header}>
										<h1>Settings</h1>
										<p>Make your listening experience feel like yours.</p>
									</header>
									<nav
										className={styles.categoryList}
										aria-label="Settings categories">
										{categories.map((item) => (
											<button
												key={item.target}
												type="button"
												className={styles.category}
												onClick={() => setSection(item.target)}>
												<span className={styles.categoryIcon}>
													{item.icon}
												</span>
												<span className={styles.categoryText}>
													<strong>{item.title}</strong>
													<span>{item.description}</span>
												</span>
												<span
													className={styles.arrow}
													aria-hidden="true">
													›
												</span>
											</button>
										))}
									</nav>
								</>
							) : (
								<>
									<button
										className={styles.back}
										type="button"
										onClick={() => setSection("home")}>
										← Settings
									</button>
									<header className={styles.header}>
										<h1>
											{section === "appearance"
												? "Appearance"
												: section === "playback"
													? "Playback"
													: "Library"}
										</h1>
										<p>
											{section === "appearance"
												? "Tune the look and feel of your player."
												: "Preferences for your music player."}
										</p>
									</header>
									{section === "appearance" ? (
										<>
											<section className={styles.panel}>
												<h2>Theme</h2>
												<p>Choose how the app looks on this device.</p>
												<div className={styles.options}>
													{["System", "Dark", "Light"].map((item) => (
														<button
															key={item}
															type="button"
															className={styles.option}
															aria-pressed={theme === item}
															onClick={() => setTheme(item)}>
															{item}
														</button>
													))}
												</div>
											</section>
											<section className={styles.panel}>
												<h2>Accent color</h2>
												<p>Pick a color for highlights and controls.</p>
												<div className={styles.colors}>
													{[
														"#8B75E8",
														"#438EE8",
														"#36B98B",
														"#E47AB0",
														"#E5A34D"
													].map((color) => (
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
												{renderToggle(
													"Dynamic background",
													"Use artwork-inspired visual backgrounds.",
													dynamicBackground,
													() => setDynamicBackground(!dynamicBackground)
												)}
												{renderToggle(
													"Compact mode",
													"Reduce spacing throughout the interface.",
													compactMode,
													() => setCompactMode(!compactMode)
												)}
												{renderToggle(
													"Animations",
													"Enable interface motion and transitions.",
													animations,
													() => setAnimations(!animations)
												)}
											</section>
										</>
									) : (
										<section className={styles.panel}>
											<h2>Coming soon</h2>
											<p>
												This section will be available in a future update.
											</p>
										</section>
									)}
								</>
							)}
						</div>
					</div>
				);
			}
		}
	};
};
