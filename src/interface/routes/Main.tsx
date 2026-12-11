import React from "react";
import { css } from "@kuro/css";
import { useOrientation, useTracks } from "src/context";
import { Skeleton } from "components/Skeleton";
import { TrackProgress } from "src/interface/components/TrackProgress";
import { PlayerControls } from "src/interface/components/PlayerControls";
import type { PageRegistration } from "src/types/PageDefinition";
export default (): PageRegistration => {
	return {
		page: {
			index: 0,
			label: "Main",
			icon: "home_app_logo",
			component: (): React.JSX.Element => {
				const [orientation] = useOrientation();
				const tracks = useTracks();

				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							flex: "1 1 100%",
							minWidth: 0,
							minHeight: 0,
							overflowX: "hidden",
							overflowY: "scroll",
							overscrollBehavior: "contain",
							gap: "0.75rem",
							justifyContent: orientation === "portrait" ? undefined : "center",
							alignItems: "flex-start",
							boxSizing: "border-box",
							padding: "1rem",
							"> *": { width: "100%" }
						})}>
						<div style={{ aspectRatio: 1 }}>
							<Skeleton
								slope={25}
								variant="rectangle"
							/>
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
									? "Local audio track"
									: "Choose a track from Playlist"}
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
							<PlayerControls
								playing={tracks.isPlaying}
								onTogglePlay={tracks.togglePlayback}
								onPrevious={tracks.playPrevious}
								onReplay={() => tracks.seek(tracks.currentTime - 10)}
								onForward={() => tracks.seek(tracks.currentTime + 10)}
								onNext={tracks.playNext}
							/>
						</div>
					</div>
				);
			}
		}
	};
};
