import React from "react";
import { css } from "@kuro/css";
import { useTracks } from "src/context";
import type { PageRegistration } from "src/types/PageDefinition";

export default (): PageRegistration => {
	return {
		page: {
			index: 1,
			label: "Playlist",
			icon: "library_music",
			component: (): React.JSX.Element => {
				const tracks = useTracks();

				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							flex: "1 1 auto",
							minHeight: 0,
							gap: "1rem",
							padding: "1rem",
							color: "var(--primary-text-color)"
						})}>
						<header
							className={css({
								display: "flex",
								flexDirection: "row",
								justifyContent: "space-between",
								alignItems: "center",
								gap: "0.75rem",
								"h2": { margin: 0, fontSize: "1.25rem" },
								"button": {
									padding: "0.5rem 0.75rem",
									border: "1px solid var(--secondary-color)",
									borderRadius: "0.5rem",
									background: "var(--secondary-color)",
									color: "var(--primary-text-color)"
								}
							})}>
							<h2>Playlist</h2>
							<div
								className={css({
									display: "flex",
									gap: "0.5rem"
								})}>
								<button
									disabled={tracks.isLoading}
									onClick={() => void tracks.addFile()}>
									Add track
								</button>
								<button
									disabled={tracks.isLoading}
									onClick={() => void tracks.addFolder()}>
									Add folder
								</button>
							</div>
						</header>

						{tracks.error && <p role="alert">{tracks.error}</p>}
						{tracks.isLoading && <p>Loading audio files…</p>}
						{tracks.tracks.length === 0 ? (
							<p>Select audio files or a folder to build your playlist.</p>
						) : (
							<ol
								className={css({
									display: "flex",
									flexDirection: "column",
									gap: "0.4rem",
									margin: 0,
									padding: 0,
									listStyle: "none",
									overflowY: "auto",
									"button": {
										width: "100%",
										display: "flex",
										justifyContent: "flex-start",
										alignItems: "center",
										gap: "0.75rem",
										padding: "0.75rem",
										border: "none",
										borderRadius: "0.5rem",
										background: "var(--secondary-color)",
										color: "var(--primary-text-color)",
										textAlign: "left",
										"&[aria-pressed=true]": {
											background: "var(--active-color)",
											color: "var(--button-text-color)"
										}
									}
								})}>
								{tracks.tracks.map((track, index) => {
									const selected = tracks.currentTrack?.id === track.id;
									return (
										<li key={track.id}>
											<button
												aria-pressed={selected}
												onClick={() => void tracks.playTrack(track.id)}>
												<span>{index + 1}</span>
												<span>{track.title}</span>
												{selected && (
													<span>
														{tracks.isPlaying ? "Playing" : "Selected"}
													</span>
												)}
											</button>
										</li>
									);
								})}
							</ol>
						)}
					</div>
				);
			}
		}
	};
};
