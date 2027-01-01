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
	background: rgba(0, 0, 0, 0.34) !important;
`;

const artworkSeekFeedbackLayerClass = css`
	animation: artwork-seek-feedback-fade 750ms linear both;

	@keyframes artwork-seek-feedback-fade {
		0% {
			opacity: 0;
		}
		16% {
			opacity: 1;
		}
		72% {
			opacity: 1;
		}
		100% {
			opacity: 0;
		}
	}
`;

const artworkBoostFeedbackLayerClass = css`
	animation: artwork-feedback-fade-in 140ms ease-out both;

	@keyframes artwork-feedback-fade-in {
		from {
			opacity: 0;
		}
		to {
			opacity: 1;
		}
	}
`;

const artworkSeekRippleClass = css`
	position: absolute !important;
	top: 50% !important;
	width: 68% !important;
	aspect-ratio: 1 / 1 !important;
	box-sizing: border-box !important;
	border: 1.5px solid rgba(255, 255, 255, 0.52) !important;
	border-radius: 50% !important;
	background: radial-gradient(
		circle,
		rgba(255, 255, 255, 0.13) 0 42%,
		transparent 72%
	) !important;
	box-shadow: 0 0 0 7px rgba(255, 255, 255, 0.055) !important;
	transform: translate(-50%, -50%) scale(0.2);
	transform-origin: center;
	animation: artwork-seek-ripple 560ms cubic-bezier(0.18, 0.72, 0.24, 1) both;

	@keyframes artwork-seek-ripple {
		0% {
			opacity: 0.85;
			transform: translate(-50%, -50%) scale(0.2);
		}
		100% {
			opacity: 0;
			transform: translate(-50%, -50%) scale(1);
		}
	}
`;

const artworkSeekBadgeClass = css`
	position: absolute !important;
	top: 0 !important;
	display: flex !important;
	width: 50% !important;
	height: 100% !important;
	flex-direction: column !important;
	align-items: center !important;
	justify-content: center !important;
	gap: 6.4px !important;
	border: none !important;
	border-radius: 0 !important;
	background: transparent !important;

	& svg {
		width: 24.8px !important;
		height: 24.8px !important;
		color: #fff !important;
	}

	& strong {
		font-size: 9.36px !important;
		font-weight: 500 !important;
		line-height: 1 !important;
		color: #fff !important;
		text-shadow: 0 1px 3px rgba(0, 0, 0, 0.7) !important;
	}
`;

const artworkBoostBadgeClass = css`
	display: flex !important;
	min-width: 104px !important;
	min-height: 88px !important;
	flex-direction: column !important;
	align-items: center !important;
	justify-content: center !important;
	gap: 4.8px !important;
	padding: 12px 16px !important;
	border: 1px solid rgba(255, 255, 255, 0.2) !important;
	border-radius: 20px !important;
	background: rgba(0, 0, 0, 0.68) !important;
	box-shadow: 0 6px 24px rgba(0, 0, 0, 0.28) !important;
	backdrop-filter: blur(10px) !important;
	-webkit-backdrop-filter: blur(10px) !important;

	& svg {
		width: 21.6px !important;
		height: 21.6px !important;
		color: #fff !important;
	}

	& strong {
		font-size: 19.2px !important;
		font-weight: 700 !important;
		line-height: 1 !important;
		color: #fff !important;
	}

	& span {
		font-size: 8.64px !important;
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
	border-radius: 24px !important;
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
				const artworkSeekFeedbackRef = React.useRef<{
					direction: "backward" | "forward";
					seconds: number;
					sequence: number;
				} | null>(null);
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
						!tracks.isPlaying ||
						!tracks.currentTrack ||
						event.button !== 0
					)
						return;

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
						artworkSeekFeedbackRef.current = null;
						setArtworkSeekFeedback(null);
						setArtworkBoostActive(true);
						tracks.setPlaybackRateOverride(tracks.artworkHoldPlaybackRate);
					}, tracks.artworkHoldDurationMs);
				};
				const applyArtworkSeek = (event: React.MouseEvent<HTMLDivElement>) => {
					if (!tracks.artworkSeekEnabled || !tracks.currentTrack) return;
					const bounds = event.currentTarget.getBoundingClientRect();
					const isBackward = event.clientX - bounds.left < bounds.width / 2;
					const direction = isBackward ? -1 : 1;
					const visualDirection: "backward" | "forward" = isBackward
						? "backward"
						: "forward";
					const sequence = ++artworkSeekFeedbackSequenceRef.current;
					tracks.seekBy(direction * tracks.artworkSeekSeconds);
					if (artworkSeekFeedbackTimerRef.current !== null) {
						window.clearTimeout(artworkSeekFeedbackTimerRef.current);
					}
					const previous = artworkSeekFeedbackRef.current;
					const feedback = {
						direction: visualDirection,
						seconds:
							previous?.direction === visualDirection
								? previous.seconds + tracks.artworkSeekSeconds
								: tracks.artworkSeekSeconds,
						sequence
					};
					artworkSeekFeedbackRef.current = feedback;
					setArtworkSeekFeedback(feedback);
					artworkSeekFeedbackTimerRef.current = window.setTimeout(() => {
						artworkSeekFeedbackTimerRef.current = null;
						if (artworkSeekFeedbackRef.current?.sequence === sequence) {
							artworkSeekFeedbackRef.current = null;
							setArtworkSeekFeedback(null);
						}
					}, 750);
				};
				const handleArtworkClick = (event: React.MouseEvent<HTMLDivElement>) => {
					if (!artworkSeekFeedbackRef.current) return;
					applyArtworkSeek(event);
				};
				const handleArtworkDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
					if (artworkSeekFeedbackRef.current) return;
					applyArtworkSeek(event);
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
				React.useEffect(() => {
					if (!tracks.isPlaying) cancelArtworkHold();
				}, [tracks.isPlaying, cancelArtworkHold]);

				return (
					<div
						className={css({
							display: "flex",
							flex: "1 1 0% !important",
							flexDirection: "column",
							minHeight: "0 !important",
							minWidth: 0,
							overflow: "hidden",
							gap: "12px",
							boxSizing: "border-box"
						})}>
						<div
							className={css({
								display: "flex",
								flex: "0 1 auto",
								flexDirection: "column",
								minHeight: 0,
								minWidth: 0,
								overflowX: "hidden",
								overflowY: "auto",
								overscrollBehavior: "contain",
								gap: "12px",
								boxSizing: "border-box",
								padding: "16px",
								...(orientation === "landscape" && {
									justifyContent: "center"
								}),
								"> *": { width: "100%" }
							})}>
							<div
								className={artworkFrameClass}
								onPointerDown={handleArtworkPointerDown}
								onPointerUp={cancelArtworkHold}
								onPointerCancel={cancelArtworkHold}
								onLostPointerCapture={cancelArtworkHold}
								onContextMenu={(event) => event.preventDefault()}
								onClick={handleArtworkClick}
								onDoubleClick={handleArtworkDoubleClick}
								aria-label={
									[
										tracks.artworkSeekEnabled
											? `Double tap left or right side to seek ${tracks.artworkSeekSeconds} seconds`
											: "",
										tracks.artworkHoldBoostEnabled
											? `Hold for ${tracks.artworkHoldDurationMs / 1000} seconds for ${tracks.artworkHoldPlaybackRate} times speed`
											: ""
									]
										.filter(Boolean)
										.join(". ") || "Track artwork"
								}>
								{artworkSeekFeedback && !artworkBoostActive && (
									<div
										key={artworkSeekFeedback.sequence}
										className={
											artworkFeedbackLayerClass +
											" " +
											artworkSeekFeedbackLayerClass
										}
										role="status"
										aria-live="polite">
										<div
											className={artworkSeekRippleClass}
											aria-hidden="true"
											style={{
												left:
													artworkSeekFeedback.direction === "backward"
														? "34%"
														: "66%"
											}}
										/>
										<div
											className={artworkSeekBadgeClass}
											style={{
												...(artworkSeekFeedback.direction === "backward"
													? { left: 0 }
													: { right: 0 })
											}}>
											<Icon
												name={
													artworkSeekFeedback.direction === "backward"
														? "fast_rewind"
														: "fast_forward"
												}
												size="28.8px"
												color="#fff"
											/>
											<strong>
												{artworkSeekFeedback.direction === "backward"
													? "−"
													: "+"}
												{artworkSeekFeedback.seconds} seconds
											</strong>
										</div>
									</div>
								)}
								{artworkBoostActive && tracks.isPlaying && (
									<div
										className={
											artworkFeedbackLayerClass +
											" " +
											artworkBoostFeedbackLayerClass
										}
										role="status"
										aria-live="assertive">
										<div className={artworkBoostBadgeClass}>
											<Icon
												name="speed"
												size="21.6px"
												color="#fff"
											/>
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
												size="32px"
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
									marginTop: "8px",
									gap: "8px",
									color: "var(--primary-text-color)",
									"span": {
										display: "block",
										maxWidth: "80%",
										fontSize: "inherit",
										lineHeight: 1,
										overflow: "hidden",
										whiteSpace: "nowrap",
										textOverflow: "ellipsis",
										"&:last-child": {
											fontSize: "9.6px",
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
									gap: "12px"
								})}>
								<TrackProgress />
								<PlayerControls />
							</div>
						</div>
						{orientation === "portrait" && (
							<QueuePanel
								tracks={tracks.tracks}
								currentTrackId={tracks.currentTrack?.id ?? null}
								onSelectTrack={(trackId: string, explicit = false) => {
									if (
										!explicit &&
										tracks.isPlaying &&
										tracks.preventQueueTrackSwitch
									)
										return;
									void tracks.playTrack(trackId);
								}}
								onMoveTrack={tracks.moveTrack}
								onReorderTrack={tracks.reorderTrack}
								onRemoveTrack={tracks.removeTrack}
								onToggleFavorite={tracks.setTrackFavorite}
							/>
						)}
					</div>
				);
			}
		}
	};
};
