import React from "react";
import { css } from "@kuro/css";
import { usePage, useTracks } from "src/context";
import { Skeleton } from "components/Skeleton";
import { TrackProgress } from "components/TrackProgress";
import { PlayerControls } from "components/PlayerControls";
import { QueuePanel } from "components/QueuePanel";
import Icon from "@kuro/icon";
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
				const handleArtworkDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
					if (!tracks.artworkSeekEnabled || !tracks.currentTrack) return;
					const bounds = event.currentTarget.getBoundingClientRect();
					const direction = event.clientX - bounds.left < bounds.width / 2 ? -1 : 1;
					tracks.seekBy(direction * tracks.artworkSeekSeconds);
				};

				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							minHeight: 0,
							minWidth: 0,
							gap: "0.75rem",
							...(orientation === "landscape" && {
								justifyContent: "center"
							}),
							boxSizing: "border-box",
							padding: "1rem",
							"> *": { width: "100%" }
						})}>
						<div
							className={css({
								display: "flex",
								width: "100%",
								minWidth: 0,
								aspectRatio: 1,
								overflow: "hidden",
								touchAction: "manipulation",
								"> * ": {
									borderRadius: "1.5rem !important"
								}
							})}
							onDoubleClick={handleArtworkDoubleClick}
							aria-label={tracks.artworkSeekEnabled
								? `Double tap left or right side to seek ${tracks.artworkSeekSeconds} seconds`
								: "Track artwork"}>
							{tracks.currentTrack ? (
								tracks.currentTrack.artworkUrl ? (
									<img
										width="100%"
										src={tracks.currentTrack.artworkUrl}
										draggable={false}
										style={{ objectFit: "cover", userSelect: "none" }}
									/>
								) : (
									<div
										style={{
											display: "flex",
											justifyContent: "center",
											alignItems: "center",
											width: "100%",
											height: "100%",
											background: "rgba(0, 0, 0, 0.16)"
										}}>
										<Icon
											name="music_note_2"
											size="2rem"
											color="var(--primary-text-color)"
										/>
									</div>
								)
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
								marginTop: "0.5rem",
								gap: "0.5rem",
								color: "var(--primary-text-color)",
								"span": {
									display: "block",
									maxWidth: "80%",
									fontSize: "1rem",
									lineHeight: 1,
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
									? (tracks.currentTrack.artist ?? "Unknown Artist")
									: "Unknown Artist"}
							</span>
						</div>
						<div
							className={css({
								display: "flex",
								width: "100%",
								minWidth: 0,
								boxSizing: "border-box",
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
								onMoveTrack={tracks.moveTrack}
								onReorderTrack={tracks.reorderTrack}
								onRemoveTrack={tracks.removeTrack}
							/>
						)}
					</div>
				);
			}
		}
	};
};
