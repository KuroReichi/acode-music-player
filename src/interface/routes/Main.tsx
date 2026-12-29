import React from "react";
import { css } from "@kuro/css";
import { usePage, useTracks } from "src/context";
import { Skeleton } from "components/Skeleton";
import { TrackProgress } from "components/TrackProgress";
import { PlayerControls } from "components/PlayerControls";
import { QueuePanel } from "components/QueuePanel";
import Icon from "@kuro/icon";
import type { PageRegistration } from "src/types/PageDefinition";

const artworkImageClass = css`
	display: block !important;
	width: 100% !important;
	height: 100% !important;
	min-width: 0 !important;
	min-height: 0 !important;
	object-fit: cover !important;
	user-select: none !important;
	-webkit-user-drag: none !important;
`;

const artworkFrameClass = css`
	display: flex !important;
	position: relative !important;
	flex: 0 0 auto !important;
	width: 100% !important;
	min-width: 0 !important;
	height: auto !important;
	aspect-ratio: 1 / 1 !important;
	overflow: hidden !important;
	border-radius: 1.5rem !important;
	touch-action: manipulation;
	user-select: none;
	-webkit-user-select: none;
	-webkit-touch-callout: none;

	& > * {
		width: 100% !important;
		height: 100% !important;
		min-width: 0 !important;
		min-height: 0 !important;
		flex: 1 1 auto !important;
	}

	& > img {
		display: block !important;
		object-fit: cover !important;
		-webkit-user-drag: none !important;
	}
`;
export default (): PageRegistration => {
	return {
		page: {
			index: 0,
			label: "Main",
			icon: "home_app_logo",
			component: (): React.JSX.Element => {
				const { orientation } = usePage();
				const tracks = useTracks();
				const artworkHoldTimerRef = React.useRef<number | null>(null);
				const artworkBoostActiveRef = React.useRef(false);
				const cancelArtworkHold = React.useCallback(() => {
					if (artworkHoldTimerRef.current !== null) {
						window.clearTimeout(artworkHoldTimerRef.current);
						artworkHoldTimerRef.current = null;
					}
					if (artworkBoostActiveRef.current) {
						artworkBoostActiveRef.current = false;
						tracks.setPlaybackRateOverride(null);
					}
				}, [tracks.setPlaybackRateOverride]);
				const handleArtworkPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
					if (
						!tracks.artworkHoldBoostEnabled ||
						!tracks.currentTrack ||
						event.button !== 0
					) return;

					cancelArtworkHold();
					try {
						event.currentTarget.setPointerCapture(event.pointerId);
					} catch (error) {
						console.warn("Unable to capture artwork pointer", error);
					}
					artworkHoldTimerRef.current = window.setTimeout(() => {
						artworkHoldTimerRef.current = null;
						artworkBoostActiveRef.current = true;
						tracks.setPlaybackRateOverride(tracks.artworkHoldPlaybackRate);
					}, tracks.artworkHoldDurationMs);
				};
				const handleArtworkDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
					if (!tracks.artworkSeekEnabled || !tracks.currentTrack) return;
					const bounds = event.currentTarget.getBoundingClientRect();
					const direction = event.clientX - bounds.left < bounds.width / 2 ? -1 : 1;
					tracks.seekBy(direction * tracks.artworkSeekSeconds);
				};

				React.useEffect(() => () => cancelArtworkHold(), [cancelArtworkHold]);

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
							className={artworkFrameClass}
							onPointerDown={handleArtworkPointerDown}
							onPointerUp={cancelArtworkHold}
							onPointerCancel={cancelArtworkHold}
							onLostPointerCapture={cancelArtworkHold}
							onContextMenu={(event) => event.preventDefault()}
							onDoubleClick={handleArtworkDoubleClick}
							aria-label={[
								tracks.artworkSeekEnabled
									? `Double tap left or right side to seek ${tracks.artworkSeekSeconds} seconds`
									: "",
								tracks.artworkHoldBoostEnabled
									? `Hold for ${tracks.artworkHoldDurationMs / 1000} seconds for ${tracks.artworkHoldPlaybackRate} times speed`
									: ""
							].filter(Boolean).join(". ") || "Track artwork"}>
							{tracks.currentTrack ? (
								tracks.currentTrack.artworkUrl ? (
									<img
										className={artworkImageClass}
										src={tracks.currentTrack.artworkUrl}
										alt=""
										draggable={false}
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
