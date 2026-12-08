import React from "react";
import clsx from "clsx";
import { css } from "@emotion/css";
import { loremIpsum } from "lorem-ipsum";
import Database from "src/database";

const database = new Database();

export default function SidebarApp(): React.JSX.Element {
	const [orientation, setOrientation] = React.useState<"portrait" | "landscape">(
		window.screen.orientation.type.includes("portrait") ? "portrait" : "landscape"
	);
	const [isPlaying, setPlayingStatus] = React.useState(() =>
		getBooleanFromDatabase("recentPlayState")
	);
	const [isShuffle, setShuffleState] = React.useState(() =>
		getBooleanFromDatabase("recentShuffleState")
	);
	const [isRepeat, setRepeatState] = React.useState(() =>
		getBooleanFromDatabase("recentRepeatState")
	);

	React.useEffect(() => {
		const orientationEvent = () => {
			setOrientation(
				window.screen.orientation.type.includes("portrait") ? "portrait" : "landscape"
			);
		};
		window.screen.orientation.addEventListener("change", orientationEvent);

		return () => window.screen.orientation.removeEventListener("change", orientationEvent);
	}, [setOrientation]);

	React.useEffect(() => {
		database.set("recentPlayState", isPlaying);
		database.set("recentShuffleState", isShuffle);
		database.set("recentRepeatState", isRepeat);
	}, [isPlaying, isShuffle, isRepeat]);

	return (
		<div
			className={clsx(
				"kuro-music-sidebar",
				css({
					"&, > *, div": { display: "flex" },
					flex: 1,
					minHeight: 0,
					minWidth: 0,
					overflow: "hidden",
					flexDirection: "column",
					"button": {
						display: "flex",
						justifyContent: "center",
						alignItems: "center",
						background: "transparent",
						border: "none",
						outline: "none"
					},
					"> header": {
						padding: "0.75rem",
						flexDirection: "row",
						gap: "1rem",
						justifyContent: "space-between",
						alignItems: "center",
						background: "var(--secondary-color)",
						borderBottom: "0.1rem solid var(--border-color)",
						overflow: "scroll",
						"> div": {
							flexDirection: "row",
							justifyContent: "center",
							alignItems: "center",
							gap: "0.5rem",
							"> div": {
								flexDirection: "column",
								justifyContent: "space-between",
								flexWrap: "nowrap",
								"span": {
									overflow: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis"
								},
								"> :last-child": {
									fontSize: "0.8rem",
									color: "var(--text-color)",
									opacity: 0.6
								}
							},
							"> button": {
								WebkitTapHighlightColor: "transparent",
								display: "flex",
								background: "var(--button-background-color)",
								flexDirection: "row",
								flexWrap: "nowrap",
								justifyContent: "center",
								alignItems: "center",
								gap: "0.5rem",
								color: "var(--button-text-color)",
								padding: "0.25rem 0.5rem",
								border: "0.1rem solid var(--border-color)",
								borderRadius: "0.5rem",
								transitionProperty: "background, color, scale",
								transitionDuration: "0.1s",
								transitionTimingFunction: "ease-in-out",
								"&:active": {
									background: "var(--button-active-color)",
									scale: 0.98
								},
								"span": {
									width: "90%",
									overflow: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis"
								}
							}
						}
					},
					"> main": {
						flex: "1 1 0%",
						minHeight: 0,
						minWidth: 0,
						overflow: "hidden",
						".track-contents": {
							display: "flex",
							flex: "1 1 0%",
							minHeight: 0,
							minWidth: 0,
							flexDirection: "column",
							justifyContent: "flex-start",
							alignItems: "center",
							gap: "1rem",
							padding: "1rem",
							overflowX: "hidden",
							overflowY: "auto",
							overscrollBehaviorY: "contain",
							"&::-webkit-scrollbar-thumb": {
								background: "var(--active-color)",
								borderRadius: "50px"
							},
							".track-cover": {
								width: "100%",
								aspectRatio: 1,
								border: "0.15rem solid var(--border-color)",
								borderRadius: "0.5rem"
							},
							".track-info": {
								width: "100%",
								flexDirection: "column",
								justifyContent: "flex-start",
								gap: "0.25rem",
								">:last-child": {
									fontSize: "0.8rem",
									opacity: 0.8
								}
							},
							".track-controls": {
								width: "100%",
								flexDirection: "column",
								gap: "1rem",
								justifyContent: "center",
								alignItems: "center",
								padding: "0 0.25rem",
								marginBottom: "1.5rem !important",
								"button": {
									display: "flex",
									justifyContent: "center",
									alignItems: "center",
									padding: "0.5rem",
									"svg": {
										width: "1.5rem",
										aspectRatio: 1
									},
									WebkitAppearance: "none",
									appearance: "none",
									background: "transparent",
									outline: "none",
									border: "none"
								},
								".track-slider": {
									width: "100% !important",
									margin: "0 !important",
									padding: "0 !important",
									accentColor: "var(--active-color)",
									cursor: "pointer"
								},
								".player-control": {
									width: "100%",
									flex: "1 1 auto",
									flexDirection: "row",
									justifyContent: "space-around",
									alignItems: "center",
									gap: "0.25rem",
									".action-shuffle": {
										borderWidth: "0.2rem",
										borderStyle: "solid",
										borderColor: "transparent",
										...(isShuffle && {
											borderBottomColor: "var(--active-color)"
										})
									},
									".action-state": {
										background: "var(--active-color)",
										borderRadius: "50%"
									},
									".action-repeat": {
										borderWidth: "0.2rem",
										borderStyle: "solid",
										borderColor: "transparent",
										...(isRepeat && {
											borderBottomColor: "var(--active-color)"
										})
									}
								}
							},
							".tracks-list": {
								display: "flex",
								width: "100%",
								...((orientation === "portrait" && {
									flex: "1 1 0%"
								}) || {
									minHeight: "100%"
								}),
								minWidth: 0,
								overflow: "hidden",
								flexDirection: "column",
								border: "0.15rem solid var(--border-color)",
								"> header": {
									display: "flex",
									justifyContent: "space-between",
									"&, div": {
										alignItems: "center",
										gap: "0.5rem"
									},
									flexDirection: "row",
									padding: "0.5rem",
									background: "var(--secondary-color)",
									borderBottom: "0.15rem solid var(--border-color)"
								},
								"> main": {
									display: "flex",
									flex: "1 1 0%",
									minHeight: 0,
									minWidth: 0,
									flexDirection: "column",
									backdropFilter: "brightness(0.9)",
									overflow: "hidden",
									".upnext-list": {
										display: "flex",
										flex: "1 1 0%",
										minHeight: 0,
										minWidth: 0,
										flexDirection: "column",
										justifyContent: "flex-start",
										alignItems: "center",
										gap: "0.5rem",
										padding: "0.5rem",
										overflowX: "hidden",
										overflowY: "auto",
										overscrollBehaviorY: "contain",
										touchAction: "pan-y",
										".track-song": {
											width: "100%",
											minWidth: 0,
											flexShrink: 0,
											display: "flex",
											flexDirection: "row",
											justifyContent: "space-between",
											alignItems: "stretch",
											".song-info": {
												display: "flex",
												flex: "1 1 0%",
												minWidth: 0,
												flexDirection: "row",
												justifyContent: "flex-start",
												alignItems: "stretch",
												gap: "0.5rem",
												".song-cover": {
													height: "auto",
													aspectRatio: "1",
													flexShrink: 0,
													border: "0.1rem solid var(--border-color)"
												},
												".song-metadata": {
													display: "flex",
													flex: "1 1 0%",
													minWidth: 0,
													flexDirection: "column",
													justifyContent: "center",
													overflow: "hidden",
													gap: "0.25rem",
													"span": {
														display: "block",
														minWidth: 0,
														maxWidth: "100%",
														overflow: "hidden",
														whiteSpace: "nowrap",
														textOverflow: "ellipsis"
													},
													...((orientation === "portrait" && {
														fontSize: "1rem",
														".song-artist": {
															fontSize: "0.8rem",
															opacity: 0.8
														}
													}) || {
														fontSize: "0.8rem",
														".song-artist": {
															fontSize: "0.6rem",
															opacity: 0.8
														}
													})
												}
											},
											".tile-actions": {
												display: "flex",
												flexShrink: 0,
												flexDirection: "row",
												justifyContent: "flex-end",
												alignItems: "center"
											}
										}
									}
								}
							}
						}
					},
					"> footer": {
						padding: "1.25rem",
						flexDirection: "row",
						justifyContent: "center",
						alignItems: "center",
						background: "var(--secondary-color)"
					}
				})
			)}>
			<header>
				<div>
					<svg
						xmlns="http://www.w3.org/2000/svg"
						width="2rem"
						fill="var(--active-color)"
						viewBox="0 0 256 256">
						<path
							d="M208,96v64H48V96Z"
							opacity="0.2"></path>
						<path d="M56,96v64a8,8,0,0,1-16,0V96a8,8,0,0,1,16,0ZM88,24a8,8,0,0,0-8,8V224a8,8,0,0,0,16,0V32A8,8,0,0,0,88,24Zm40,32a8,8,0,0,0-8,8V192a8,8,0,0,0,16,0V64A8,8,0,0,0,128,56Zm40,32a8,8,0,0,0-8,8v64a8,8,0,0,0,16,0V96A8,8,0,0,0,168,88Zm40-16a8,8,0,0,0-8,8v96a8,8,0,0,0,16,0V80A8,8,0,0,0,208,72Z"></path>
					</svg>
					<div>
						<span>Music Player</span>
						<span>Your comfortable workspace.</span>
					</div>
				</div>
				<div>
					<button aria-label="Open Floating Player">
						<svg
							xmlns="http://www.w3.org/2000/svg"
							width="1.5rem"
							fill="var(--button-text-color)"
							viewBox="0 0 256 256">
							<path
								d="M192,88V200a8,8,0,0,1-8,8H40a8,8,0,0,1-8-8V88a8,8,0,0,1,8-8H184A8,8,0,0,1,192,88Z"
								opacity="0.2"></path>
							<path d="M184,72H40A16,16,0,0,0,24,88V200a16,16,0,0,0,16,16H184a16,16,0,0,0,16-16V88A16,16,0,0,0,184,72Zm0,128H40V88H184V200ZM232,56V176a8,8,0,0,1-16,0V56H64a8,8,0,0,1,0-16H216A16,16,0,0,1,232,56Z"></path>
						</svg>
					</button>
				</div>
			</header>
			<main>
				<div className="scroll track-contents">
					<div className="track-cover"></div>
					<div className="track-info">
						<span>Untitled</span>
						<span>Unknown Artist</span>
					</div>
					<div className="track-controls">
						<input
							className="track-slider"
							type="range"
							min={0}
							max={100}
						/>
						<div className="player-control">
							<button
								className="action-shuffle"
								onClick={() => setShuffleState(!isShuffle)}>
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="1.5rem"
									fill="var(--primary-text-color)"
									viewBox="0 0 256 256">
									<path d="M237.66,178.34a8,8,0,0,1,0,11.32l-24,24A8,8,0,0,1,200,208V192a72.15,72.15,0,0,1-57.65-30.14l-41.72-58.4A56.1,56.1,0,0,0,55.06,80H32a8,8,0,0,1,0-16H55.06a72.12,72.12,0,0,1,58.59,30.15l41.72,58.4A56.08,56.08,0,0,0,200,176V160a8,8,0,0,1,13.66-5.66ZM143,107a8,8,0,0,0,11.16-1.86l1.2-1.67A56.08,56.08,0,0,1,200,80V96a8,8,0,0,0,13.66,5.66l24-24a8,8,0,0,0,0-11.32l-24-24A8,8,0,0,0,200,48V64a72.15,72.15,0,0,0-57.65,30.14l-1.2,1.67A8,8,0,0,0,143,107Zm-30,42a8,8,0,0,0-11.16,1.86l-1.2,1.67A56.1,56.1,0,0,1,55.06,176H32a8,8,0,0,0,0,16H55.06a72.12,72.12,0,0,0,58.59-30.15l1.2-1.67A8,8,0,0,0,113,149Z"></path>
								</svg>
							</button>
							<button
								aria-label="Rewind 10s"
								className="action-rewind">
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="1.5rem"
									fill="var(--primary-text-color)"
									viewBox="0 0 256 256">
									<path d="M208,47.88V208.12a16,16,0,0,1-24.43,13.43L64,146.77V216a8,8,0,0,1-16,0V40a8,8,0,0,1,16,0v69.23L183.57,34.45A15.95,15.95,0,0,1,208,47.88Z"></path>
								</svg>
							</button>
							<button
								aria-label={isPlaying ? "Playing" : "Pause"}
								className="action-state"
								onClick={() => setPlayingStatus(!isPlaying)}>
								{isPlaying ? (
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="1.5rem"
										fill="var(--primary-text-color)"
										viewBox="0 0 256 256">
										<path d="M216,48V208a16,16,0,0,1-16,16H160a16,16,0,0,1-16-16V48a16,16,0,0,1,16-16h40A16,16,0,0,1,216,48ZM96,32H56A16,16,0,0,0,40,48V208a16,16,0,0,0,16,16H96a16,16,0,0,0,16-16V48A16,16,0,0,0,96,32Z"></path>
									</svg>
								) : (
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="1.5rem"
										fill="var(--primary-text-color)"
										viewBox="0 0 256 256">
										<path d="M240,128a15.74,15.74,0,0,1-7.6,13.51L88.32,229.65a16,16,0,0,1-16.2.3A15.86,15.86,0,0,1,64,216.13V39.87a15.86,15.86,0,0,1,8.12-13.82,16,16,0,0,1,16.2.3L232.4,114.49A15.74,15.74,0,0,1,240,128Z"></path>
									</svg>
								)}
							</button>
							<button
								aria-label="Fast Forward 10s"
								className="action-fast-forward">
								<svg
									xmlns="http://www.w3.org/2000/svg"
									width="1.5rem"
									fill="var(--primary-text-color)"
									viewBox="0 0 256 256">
									<path d="M208,40V216a8,8,0,0,1-16,0V146.77L72.43,221.55A15.95,15.95,0,0,1,48,208.12V47.88A15.95,15.95,0,0,1,72.43,34.45L192,109.23V40a8,8,0,0,1,16,0Z"></path>
								</svg>
							</button>
							<button
								aria-label="Repeat Track"
								className="action-repeat"
								onClick={() => setRepeatState(!isRepeat)}>
								{isRepeat ? (
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="1.5rem"
										fill="var(--primary-text-color)"
										viewBox="0 0 256 256">
										<path d="M24,128A72.08,72.08,0,0,1,96,56h96V40a8,8,0,0,1,13.66-5.66l24,24a8,8,0,0,1,0,11.32l-24,24A8,8,0,0,1,192,88V72H96a56.06,56.06,0,0,0-56,56,8,8,0,0,1-16,0Zm200-8a8,8,0,0,0-8,8,56.06,56.06,0,0,1-56,56H64V168a8,8,0,0,0-13.66-5.66l-24,24a8,8,0,0,0,0,11.32l24,24A8,8,0,0,0,64,216V200h96a72.08,72.08,0,0,0,72-72A8,8,0,0,0,224,120Zm-88,40a8,8,0,0,0,8-8V104a8,8,0,0,0-11.58-7.16l-16,8a8,8,0,1,0,7.16,14.31l4.42-2.21V152A8,8,0,0,0,136,160Z"></path>
									</svg>
								) : (
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="1.5rem"
										fill="var(--primary-text-color)"
										viewBox="0 0 256 256">
										<path d="M24,128A72.08,72.08,0,0,1,96,56h96V40a8,8,0,0,1,13.66-5.66l24,24a8,8,0,0,1,0,11.32l-24,24A8,8,0,0,1,192,88V72H96a56.06,56.06,0,0,0-56,56,8,8,0,0,1-16,0Zm200-8a8,8,0,0,0-8,8,56.06,56.06,0,0,1-56,56H64V168a8,8,0,0,0-13.66-5.66l-24,24a8,8,0,0,0,0,11.32l24,24A8,8,0,0,0,64,216V200h96a72.08,72.08,0,0,0,72-72A8,8,0,0,0,224,120Z"></path>
									</svg>
								)}
							</button>
						</div>
					</div>
					{orientation === "portrait" && (
						<div className="tracks-list">
							<header>
								<div>
									<svg
										xmlns="http://www.w3.org/2000/svg"
										width="1.5rem"
										fill="var(--primary-text-color)"
										viewBox="0 0 256 256">
										<path
											d="M240,160l-64,40V120Z"
											opacity="0.2"></path>
										<path d="M32,64a8,8,0,0,1,8-8H216a8,8,0,0,1,0,16H40A8,8,0,0,1,32,64Zm104,56H40a8,8,0,0,0,0,16h96a8,8,0,0,0,0-16Zm0,64H40a8,8,0,0,0,0,16h96a8,8,0,0,0,0-16Zm112-24a8,8,0,0,1-3.76,6.78l-64,40A8,8,0,0,1,168,200V120a8,8,0,0,1,12.24-6.78l64,40A8,8,0,0,1,248,160Zm-23.09,0L184,134.43v51.14Z"></path>
									</svg>
									<span>Up Next</span>
								</div>
							</header>
							<div className="actions">
								<button
									aria-label="Add Folder"
									onClick={async () => {
										const fileBrowser = acode.require("filebrowser");
										fileBrowser("folder", "Select Folder contain Audio/Music");
									}}>
									<span>Add Folder</span>
								</button>
								<button
									aria-label="Add File"
									onClick={async () => {
										const fileBrowser = acode.require("filebrowser");
										fileBrowser("file", "Select Audio").then((result) => {
											acode.alert(result.name, `${result.url}`);
										});
									}}>
									<span>Add File</span>
								</button>
							</div>
							<main>
								<div className="upnext-list">
									{/* DEMO */}
									{Array.from({ length: 7 }, (_, index) => (
										<div
											className="track-song"
											key={index}>
											<div className="song-info">
												<div className="song-cover"></div>
												<div className="song-metadata">
													<span className="song-title">Untitled</span>
													<span className="song-artist">
														{loremIpsum({ "count": 2 })}
													</span>
												</div>
											</div>
											<div className="tile-actions">
												<button className="drag-item">
													<svg
														xmlns="http://www.w3.org/2000/svg"
														width="1.5rem"
														fill="var(--primary-text-color)"
														viewBox="0 0 256 256">
														<path d="M104,60A12,12,0,1,1,92,48,12,12,0,0,1,104,60Zm60,12a12,12,0,1,0-12-12A12,12,0,0,0,164,72ZM92,116a12,12,0,1,0,12,12A12,12,0,0,0,92,116Zm72,0a12,12,0,1,0,12,12A12,12,0,0,0,164,116ZM92,184a12,12,0,1,0,12,12A12,12,0,0,0,92,184Zm72,0a12,12,0,1,0,12,12A12,12,0,0,0,164,184Z"></path>
													</svg>
												</button>
											</div>
										</div>
									))}
								</div>
							</main>
						</div>
					)}
				</div>
			</main>
			<footer></footer>
		</div>
	);
}

function getBooleanFromDatabase(key: string): boolean {
	const value = database.get(key)?.data;
	return typeof value === "boolean" ? value : value === "true";
}
