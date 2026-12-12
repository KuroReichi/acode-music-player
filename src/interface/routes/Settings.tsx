import React from "react";
import Icons from "src/interface/icons";
export default () => {
	return {
		page: {
			index: 2,
			label: "Settings",
			icon: <Icons name="settings" />,
			component: () => {
				const [section, setSection] = React.useState("home");

				const [theme, setTheme] = React.useState("Dark");
				const [accent, setAccent] = React.useState("#8B75E8");

				const [dynamicBackground, setDynamicBackground] = React.useState(false);
				const [compactMode, setCompactMode] = React.useState(false);
				const [animations, setAnimations] = React.useState(true);

				const cardStyle: React.CSSProperties = {
					display: "flex",
					alignItems: "center",
					gap: "15px",
					width: "100%",
					padding: "16px",
					borderRadius: "14px",
					border: "1px solid var(--border-color, #444)",
					background: "var(--secondary-color, #252525)",
					color: "var(--primary-text-color, white)",
					textAlign: "left",
					cursor: "pointer",
					boxSizing: "border-box",
					marginBottom: "12px"
				};

				const panelStyle = {
					padding: "16px",
					borderRadius: "14px",
					border: "1px solid var(--border-color, #444)",
					background: "var(--secondary-color, #252525)",
					color: "var(--primary-text-color, white)",
					marginBottom: "14px"
				};

				const buttonStyle = {
					padding: "10px",
					borderRadius: "8px",
					border: "1px solid var(--border-color, #555)",
					background: "transparent",
					color: "var(--primary-text-color, white)",
					cursor: "pointer"
				};

				const categories = [
					{
						title: "Appearance",
						description: "Customize themes and visual styles",
						icon: "◐",
						target: "appearance"
					},
					{
						title: "Playback",
						description: "Manage your music playback",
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

				const renderToggle = (
					title: string,
					description: string,
					value: boolean,
					onChange: () => void
				) => (
					<div
						style={{
							display: "flex",
							alignItems: "center",
							justifyContent: "space-between",
							gap: "12px",
							marginTop: "18px"
						}}>
						<div>
							<strong>{title}</strong>
							<p style={{ opacity: 0.65, fontSize: "12px", margin: "4px 0 0" }}>
								{description}
							</p>
						</div>

						<button
							type="button"
							onClick={onChange}
							style={{
								padding: "7px 12px",
								borderRadius: "20px",
								border: "none",
								background: value ? "#8B75E8" : "#555",
								color: "white",
								cursor: "pointer"
							}}>
							{value ? "ON" : "OFF"}
						</button>
					</div>
				);

				return (
					<div
						style={{
							padding: "16px",
							boxSizing: "border-box",
							width: "100%",
							height: "100%",
							overflowY: "auto",
							color: "var(--primary-text-color, white)"
						}}>
						{section === "home" && (
							<React.Fragment>
								<h1>Settings</h1>
								<p style={{ opacity: 0.65, marginBottom: "24px" }}>
									Customize your music player experience.
								</p>

								{categories.map((item) => (
									<button
										key={item.target}
										type="button"
										onClick={() => setSection(item.target)}
										style={cardStyle}>
										<span
											style={{
												width: "48px",
												height: "48px",
												borderRadius: "12px",
												background: "#8B75E8",
												color: "white",
												display: "grid",
												placeItems: "center",
												fontSize: "23px",
												flexShrink: 0
											}}>
											{item.icon}
										</span>

										<span style={{ flex: 1 }}>
											<strong>{item.title}</strong>
											<span
												style={{
													display: "block",
													fontSize: "12px",
													opacity: 0.65,
													marginTop: "5px"
												}}>
												{item.description}
											</span>
										</span>

										<span style={{ fontSize: "24px" }}>›</span>
									</button>
								))}
							</React.Fragment>
						)}
						{section === "appearance" && (
							<React.Fragment>
								<button
									onClick={() => setSection("home")}
									style={buttonStyle}>
									← Back
								</button>

								<h1>Appearance</h1>
								<p style={{ opacity: 0.65 }}>Customize your visual experience.</p>

								<div style={panelStyle}>
									<strong>Theme</strong>
									<p style={{ opacity: 0.65, fontSize: "12px" }}>
										Choose your application theme.
									</p>

									<div
										style={{
											display: "flex",
											gap: "8px"
										}}>
										{["System", "Dark", "Light"].map((item) => (
											<button
												key={item}
												onClick={() => setTheme(item)}
												style={{
													...buttonStyle,
													flex: 1,
													background:
														theme === item ? accent : "transparent",
													color:
														theme === item
															? "white"
															: "var(--primary-text-color, white)"
												}}>
												{item}
											</button>
										))}
									</div>
								</div>

								<div style={panelStyle}>
									<strong>Accent Color</strong>
									<p style={{ opacity: 0.65, fontSize: "12px" }}>
										Choose your interface color.
									</p>

									<div
										style={{
											display: "flex",
											gap: "12px",
											marginTop: "12px"
										}}>
										{[
											"#8B75E8",
											"#438EE8",
											"#36B98B",
											"#E47AB0",
											"#E5A34D"
										].map((color) => (
											<button
												key={color}
												onClick={() => setAccent(color)}
												style={{
													width: "32px",
													height: "32px",
													borderRadius: "50%",
													background: color,
													border:
														accent === color
															? "3px solid white"
															: "2px solid transparent",
													cursor: "pointer"
												}}
											/>
										))}
									</div>
								</div>

								<div style={panelStyle}>
									<strong>Display</strong>

									{renderToggle(
										"Dynamic Background",
										"Use dynamic visual backgrounds.",
										dynamicBackground,
										() => setDynamicBackground(!dynamicBackground)
									)}

									{renderToggle(
										"Compact Mode",
										"Reduce spacing between elements.",
										compactMode,
										() => setCompactMode(!compactMode)
									)}

									{renderToggle(
										"Animation Effects",
										"Enable interface animations.",
										animations,
										() => setAnimations(!animations)
									)}
								</div>
							</React.Fragment>
						)}

						{(section === "playback" || section === "library") && (
							<React.Fragment>
								<button
									onClick={() => setSection("home")}
									style={buttonStyle}>
									← Back
								</button>

								<h1>{section === "playback" ? "Playback" : "Library"}</h1>

								<p style={{ opacity: 0.65 }}>
									This section will be implemented next.
								</p>
							</React.Fragment>
						)}
					</div>
				);
			}
		}
	};
};
