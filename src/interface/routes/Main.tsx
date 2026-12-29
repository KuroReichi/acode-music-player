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


const artworkFeedbackLayerClass = css`
	position: absolute !important;
	inset: 0 !important;
	z-index: 3 !important;
	display: flex !important;
	align-items: center !important;
	justify-content: center !important;
	pointer-events: none !important;
	color: #fff !important;
	animation: artwork-feedback-in 160ms ease-out both;

	@keyframes artwork-feedback-in {
		from {
			opacity: 0;
			filter: blur(3px);
			scale: 0.9;
		}
		to {
			opacity: 1;
			filter: blur(0);
			scale: 1;
		}
	}
`;

const artworkSeekBadgeClass = css`
	position: absolute !important;
	top: 50% !important;
	display: flex !important;
	width: 34% !important;
	height: 42% !important;
	flex-direction: column !important;
	align-items: center !important;
	justify-content: center !important;
	gap: 0.35rem !important;
	border: 1px solid rgba(255, 255, 255, 0.16) !important;
	border-radius: 1rem !important;
	background: rgba(0, 0, 0, 0.62) !important;
	box-shadow: 0 4px 18px rgba(0, 0, 0, 0.24) !important;
	backdrop-filter: blur(8px) !important;
	-webkit-backdrop-filter: blur(8px) !important;
	transform: translateY(-50%) !important;

	& svg {
		width: 1.8rem !important;
		height: 1.8rem !important;
		color: #fff !important;
	}
`;

const artworkBoostBadgeClass = css`
	display: flex !important;
	min-width: 6.5rem !important;
	min-height: 5.5rem !important;
	flex-direction: column !important;
	align-items: center !important;
	justify-content: center !important;
	gap: 0.3rem !important;
	padding: 0.75rem 1rem !important;
	border: 1px solid rgba(255, 255, 255, 0.2) !important;
	border-radius: 1.25rem !important;
	background: rgba(0, 0, 0, 0.68) !important;
	box-shadow: 0 6px 24px rgba(0, 0, 0, 0.28) !important;
	backdrop-filter: blur(10px) !important;
	-webkit-backdrop-filter: blur(10px) !important;

	& svg {
		width: 1.35rem !important;
		height: 1.35rem !important;
		color: #fff !important;
	}

	& strong {
		font-size: 1.6rem !important;
		font-weight: 700 !important;
		line-height: 1 !important;
		color: #fff !important;
	}

	& span {
		font-size: 0.72rem !important;
		font-weight: 600 !important;
		color: rgba(255, 255, 255, 0.82) !important;
	}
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
				const artworkSeekFeedbackTimerRef = React.useRef<number | null>(null);
				const artworkSeekFeedbackSequenceRef = React.useRef(0);
				const artworkBoostActiveRef = React.useRef(false);
				const [artworkSeekFeedback, setArtworkSeekFeedback] = React.useState<{
					direction: "backward" | "forward";
					seconds: number;
					sequence: number;
				} | null>(null);
				const [artworkBoostActive, setArtworkBoostActive] = React.useState(false);
				const cancelArtworkHold = React.useCallback(() => {
					if (artworkHoldTimerRef.current !== null) {
						window.clearTimeout(artworkHoldTimerRef.current);
						artworkHoldTimerRef.current = null;
					}
					if (artworkBoostActiveRef.current) {
						artworkBoostActiveRef.current = false;
						setArtworkBoostActive(false);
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
						if (artworkSeekFeedbackTimerRef.current !== null) {
							window.clearTimeout(artworkSeekFeedbackTimerRef.current);
							artworkSeekFeedbackTimerRef.current = null;
						}
						setArtworkSeekFeedback(null);
						setArtworkBoostActive(true);
						tracks.setPlaybackRateOverride(tracks.artworkHoldPlaybackRate);
					}, tracks.artworkHoldDurationMs);
				};
				const handleArtworkDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
					if (!tracks.artworkSeekEnabled || !tracks.currentTrack) return;
					const bounds = event.currentTarget.getBoundingClientRect();
					const isBackward = event.clientX - bounds.left < bounds.width / 2;
					const direction = isBackward ? -1 : 1;
					const sequence = ++artworkSeekFeedbackSequenceRef.current;
					tracks.seekBy(direction * tracks.artworkSeekSeconds);
					if (artworkSeekFeedbackTimerRef.current !== null) {
						window.clearTimeout(artworkSeekFeedbackTimerRef.current);
					}
					setArtworkSeekFeedback({
						direction: isBackward ? "backward" : "forward",
						seconds: tracks.artworkSeekSeconds,
						sequence
					});
					artworkSeekFeedbackTimerRef.current = window.setTimeout(() => {
						artworkSeekFeedbackTimerRef.current = null;
						setArtworkSeekFeedback((current) =>
							current?.sequence === sequence ? null : current
						);
					}, 750);
				};

				React.useEffect(
					() => () => {
						cancelArtworkHold();
						if (artworkSeekFeedbackTimerRef.current !== null) {
							window.clearTimeout(artworkSeekFeedbackTimerRef.current);
						}
					},
					[cancelArtworkHold]
				);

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

							{artworkSeekFeedback && !artworkBoostActive && (
								<div
									key={artworkSeekFeedback.sequence}
									className={artworkFeedbackLayerClass}
									role="status"
									aria-live="polite">
									<div
										className={artworkSeekBadgeClass}
										style={{
											...(artworkSeekFeedback.direction === "backward"
												? { left: "0.75rem" }
												: { right: "0.75rem" })
										}}>
										<Icon
											name={
												artworkSeekFeedback.direction === "backward"
													? "fast_rewind"
													: "fast_forward"
											}
											size="1.8rem"
											color="#fff"
										/>
										<strong>
											{artworkSeekFeedback.direction === "backward" ? "−" : "+"}
											{artworkSeekFeedback.seconds}s
										</strong>
									</div>
								</div>
							)}
							{artworkBoostActive && (
								<div
									className={artworkFeedbackLayerClass}
									role="status"
									aria-live="assertive">
									<div className={artworkBoostBadgeClass}>
										<Icon name="speed" size="1.35rem" color="#fff" />
										<strong>{tracks.artworkHoldPlaybackRate}×</strong>
										<span>Speed boost</span>
									</div>
								</div>
							)}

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
