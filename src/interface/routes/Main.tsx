import React from "react";
import { css } from "@kuro/css";
import { usePage, useTracks } from "src/context";
import { Skeleton } from "components/Skeleton";
import { TrackProgress } from "components/TrackProgress";
import { PlayerControls } from "components/PlayerControls";
import { QueuePanel } from "components/QueuePanel";
import type { PageRegistration } from "src/types/PageDefinition";
export default (): PageRegistration => {
	return {
		page: {
			index: 0,
			label: "Main",
			icon: "home_app_logo",
			component: (): React.JSX.Element => {
				const { orientation } = usePage();
				const tracks = useTracks();

				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
<<<<<<< HEAD
=======
							minHeight: 0,
>>>>>>> 5e2bc45 (test(interface): Testing interface)
							gap: "0.75rem",
							...((orientation === "landscape" && {
								justifyContent: "center",
								alignItems: "center"
							}) || {
								alignItems: "flex-start"
							}),
							boxSizing: "border-box",
							padding: "1rem",
							"> *": { width: "100%" }
						})}>
						<div style={{ aspectRatio: 1 }}>
							{tracks.currentTrack ? (
								<img
									width="100%"
									src={tracks.currentTrack.artworkUrl}
								/>
							) : (
								<Skeleton
									slope={25}
									variant="rectangle"
								/>
							)}
						</div>
						<div
							className={css({
								display: "flex",
								flexDirection: "column",
								flexWrap: "nowrap",
								justifyContent: "center",
								alignItems: "flex-start",
								color: "var(--primary-text-color)",
								"span": {
									display: "block",
									maxWidth: "80%",
									fontSize: "1rem",
									overflow: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis",
									"&:last-child": {
										fontSize: "0.8rem",
										opacity: 0.7
									}
								}
							})}>
							<span>{tracks.currentTrack?.title ?? "Untitled"}</span>
							<span>
								{tracks.currentTrack
									? tracks.currentTrack.artist
									: "Unknown Artist"}
							</span>
						</div>
						<div
							className={css({
								display: "flex",
								flexDirection: "column",
								flexWrap: "nowrap",
								gap: "0.75rem"
							})}>
							<TrackProgress />
							<PlayerControls />
						</div>
						{orientation === "portrait" && (
							<QueuePanel
								tracks={tracks.tracks}
								currentTrackId={tracks.currentTrack?.id ?? null}
								onSelectTrack={(trackId) => void tracks.playTrack(trackId)}
							/>
						)}
					</div>
				);
			}
		}
	};
};
