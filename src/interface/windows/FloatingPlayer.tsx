import React from "react";
import interact from "interactjs";
import Icon from "@kuro/icon";
import { useTracks } from "src/context";
import styles from "./FloatingPlayerStyles";

const WINDOW_MARGIN = 8;
const BUBBLE_SIZE = 54;
const DEFAULT_POSITION = { x: 16, y: 16 };

interface FloatingPlayerProps {
	open: boolean;
	onClose: () => void;
}

interface FloatingPosition {
	x: number;
	y: number;
}

interface FloatingPlayerStyle extends React.CSSProperties {
	"--floating-player-offset-x": string;
	"--floating-player-transform-origin": string;
}

interface FloatingPlayerSize {
	width: number;
	height: number;
}

type FloatingEdge = "left" | "right";
type FloatingMotion = "minimize" | "restore" | null;

export function FloatingPlayer({ open, onClose }: FloatingPlayerProps): React.JSX.Element | null {
	const windowRef = React.useRef<HTMLElement>(null);
	const [position, setPosition] = React.useState<FloatingPosition>(readPosition);
	const positionRef = React.useRef(position);
	const [bubblePosition, setBubblePosition] = React.useState<FloatingPosition>(DEFAULT_POSITION);
	const bubblePositionRef = React.useRef(bubblePosition);
	const normalSizeRef = React.useRef<FloatingPlayerSize | null>(null);
	const bubbleClickResetRef = React.useRef<number | null>(null);
	const suppressBubbleClickRef = React.useRef(false);
	const [dragging, setDragging] = React.useState(false);
	const [minimized, setMinimized] = React.useState(false);
	const [minimizedEdge, setMinimizedEdge] = React.useState<FloatingEdge>("left");
	const [motion, setMotion] = React.useState<FloatingMotion>(null);
	const [motionOffsetX, setMotionOffsetX] = React.useState(0);
	positionRef.current = position;
	bubblePositionRef.current = bubblePosition;

	const tracks = useTracks();
	const currentTrack = tracks.currentTrack;
	const progress =
		tracks.duration > 0
			? Math.min(100, Math.max(0, (tracks.currentTime / tracks.duration) * 100))
			: 0;

	React.useEffect(() => {
		const element = windowRef.current;
		if (!open || !element) return;

		const resize = () => {
			if (minimized) {
				const normalSize = normalSizeRef.current;
				if (normalSize) {
					normalSize.width = getExpandedWindowWidth();
				}
				const nextBubble = {
					x:
						minimizedEdge === "left"
							? WINDOW_MARGIN
							: window.innerWidth - BUBBLE_SIZE - WINDOW_MARGIN,
					y: clamp(
						bubblePositionRef.current.y,
						WINDOW_MARGIN,
						Math.max(WINDOW_MARGIN, window.innerHeight - BUBBLE_SIZE - WINDOW_MARGIN)
					)
				};
				bubblePositionRef.current = nextBubble;
				setBubblePosition(nextBubble);
				if (normalSize) {
					const nextNormalPosition = clampPosition(
						{
							x:
								minimizedEdge === "left"
									? WINDOW_MARGIN
									: window.innerWidth - normalSize.width - WINDOW_MARGIN,
							y: nextBubble.y
						},
						normalSize.width,
						normalSize.height
					);
					positionRef.current = nextNormalPosition;
					setPosition(nextNormalPosition);
					writePosition(nextNormalPosition);
				}
				return;
			}

			const bounds = element.getBoundingClientRect();
			const next = clampPosition(positionRef.current, bounds.width, bounds.height);
			if (next.x === positionRef.current.x && next.y === positionRef.current.y) return;
			positionRef.current = next;
			setPosition(next);
		};

		const windowResize = (() => {
			try {
				return acode.require("windowResize");
			} catch (error) {
				console.warn("Acode window resize API is unavailable", error);
				return null;
			}
		})();

		resize();
		window.addEventListener("resize", resize);
		windowResize?.on("resize", resize);
		return () => {
			window.removeEventListener("resize", resize);
			windowResize?.off("resize", resize);
		};
	}, [open, minimized, minimizedEdge]);

	React.useEffect(() => {
		if (open) writePosition(position);
	}, [open, position]);

	React.useEffect(() => {
		const element = windowRef.current;
		if (!open || !element) return;

		const handleSelector = minimized ? `.${styles.bubble}` : `.${styles.header}`;
		const draggable = interact(element).draggable({
			allowFrom: handleSelector,
			ignoreFrom: minimized ? `button:not(.${styles.bubble})` : "button",
			modifiers: [
				interact.modifiers.restrictRect({
					restriction: () => ({
						left: window.scrollX + WINDOW_MARGIN,
						top: window.scrollY + WINDOW_MARGIN,
						right: window.scrollX + window.innerWidth - WINDOW_MARGIN,
						bottom: window.scrollY + window.innerHeight - WINDOW_MARGIN
					})
				})
			],
			listeners: {
				start: () => {
					setDragging(true);
					const bounds = element.getBoundingClientRect();
					if (minimized) {
						const nextBubble = clampPosition(
							{ x: bounds.left, y: bounds.top },
							BUBBLE_SIZE,
							BUBBLE_SIZE
						);
						bubblePositionRef.current = nextBubble;
						setBubblePosition(nextBubble);
						return;
					}
					const next = clampPosition(
						{ x: bounds.left, y: bounds.top },
						bounds.width,
						bounds.height
					);
					positionRef.current = next;
					setPosition(next);
				},
				move: (event) => {
					if (minimized) {
						const nextBubble = clampPosition(
							{
								x: bubblePositionRef.current.x + event.dx,
								y: bubblePositionRef.current.y + event.dy
							},
							BUBBLE_SIZE,
							BUBBLE_SIZE
						);
						bubblePositionRef.current = nextBubble;
						setBubblePosition(nextBubble);
						return;
					}
					const next = clampPosition(
						{
							x: positionRef.current.x + event.dx,
							y: positionRef.current.y + event.dy
						},
						element.offsetWidth,
						element.offsetHeight
					);
					positionRef.current = next;
					setPosition(next);
				},
				end: () => {
					setDragging(false);
					if (minimized) {
						const bubble = clampPosition(
							bubblePositionRef.current,
							BUBBLE_SIZE,
							BUBBLE_SIZE
						);
						const edge: FloatingEdge =
							bubble.x + BUBBLE_SIZE / 2 < window.innerWidth / 2 ? "left" : "right";
						const dockedBubble = {
							x:
								edge === "left"
									? WINDOW_MARGIN
									: window.innerWidth - BUBBLE_SIZE - WINDOW_MARGIN,
							y: bubble.y
						};
						const normalSize = normalSizeRef.current;
						const nextNormalPosition = normalSize
							? clampPosition(
									{
										x:
											edge === "left"
												? WINDOW_MARGIN
												: window.innerWidth -
													normalSize.width -
													WINDOW_MARGIN,
										y: bubble.y
									},
									normalSize.width,
									normalSize.height
								)
							: positionRef.current;
						bubblePositionRef.current = dockedBubble;
						positionRef.current = nextNormalPosition;
						setBubblePosition(dockedBubble);
						setPosition(nextNormalPosition);
						setMinimizedEdge(edge);
						writePosition(nextNormalPosition);
						suppressBubbleClickRef.current = true;
						if (bubbleClickResetRef.current !== null) {
							window.clearTimeout(bubbleClickResetRef.current);
						}
						bubbleClickResetRef.current = window.setTimeout(() => {
							suppressBubbleClickRef.current = false;
							bubbleClickResetRef.current = null;
						}, 300);
						return;
					}
					const bounds = element.getBoundingClientRect();
					const next = clampPosition(
						{ x: bounds.left, y: bounds.top },
						bounds.width,
						bounds.height
					);
					positionRef.current = next;
					setPosition(next);
					writePosition(next);
				}
			}
		});

		return () => {
			draggable.unset();
			if (bubbleClickResetRef.current !== null) {
				window.clearTimeout(bubbleClickResetRef.current);
				bubbleClickResetRef.current = null;
			}
		};
	}, [open, minimized]);

	if (!open) return null;

	const minimize = () => {
		const bounds = windowRef.current?.getBoundingClientRect();
		if (bounds) {
			const edge = bounds.left + bounds.width / 2 < window.innerWidth / 2 ? "left" : "right";
			const bubbleLeft =
				edge === "left" ? WINDOW_MARGIN : window.innerWidth - BUBBLE_SIZE - WINDOW_MARGIN;
			const bubbleTop = clamp(
				bounds.top,
				WINDOW_MARGIN,
				Math.max(WINDOW_MARGIN, window.innerHeight - BUBBLE_SIZE - WINDOW_MARGIN)
			);
			const nextBubble = { x: bubbleLeft, y: bubbleTop };
			const nextNormalPosition = { ...positionRef.current, y: bubbleTop };
			normalSizeRef.current = { width: bounds.width, height: bounds.height };
			setMinimizedEdge(edge);
			setMotionOffsetX(bounds.left - bubbleLeft);
			bubblePositionRef.current = nextBubble;
			positionRef.current = nextNormalPosition;
			setBubblePosition(nextBubble);
			setPosition(nextNormalPosition);
		}
		setMotion("minimize");
		setMinimized(true);
	};

	const restore = () => {
		if (suppressBubbleClickRef.current) {
			suppressBubbleClickRef.current = false;
			return;
		}

		const bounds = windowRef.current?.getBoundingClientRect();
		const normalSize = normalSizeRef.current;
		if (bounds && normalSize) {
			const nextPosition = clampPosition(
				positionRef.current,
				normalSize.width,
				normalSize.height
			);
			const offsetX = bounds.left - nextPosition.x;
			positionRef.current = nextPosition;
			setPosition(nextPosition);
			setMotionOffsetX(offsetX);
		}
		setMotion("restore");
		setMinimized(false);
	};

	const close = () => {
		writePosition(positionRef.current);
		onClose();
	};

	const style: FloatingPlayerStyle = {
		...(minimized
			? {
					left: bubblePosition.x,
					right: "auto",
					top: bubblePosition.y,
					width: BUBBLE_SIZE,
					height: BUBBLE_SIZE
				}
			: {
					left: position.x,
					right: "auto",
					top: position.y
				}),
		"--floating-player-offset-x": `${motionOffsetX}px`,
		"--floating-player-transform-origin":
			minimizedEdge === "right" ? "right center" : "left center"
	};

	return (
		<section
			ref={windowRef}
			className={styles.window}
			data-minimized={minimized}
			data-motion={motion ?? undefined}
			data-edge={minimizedEdge}
			data-dragging={dragging}
			onAnimationEnd={(event) => {
				if (event.target === event.currentTarget) setMotion(null);
			}}
			role="dialog"
			aria-label={minimized ? "Minimized music player" : "Floating music player"}
			aria-modal="false"
			style={style}>
			<div
				className={styles.backdrop}
				data-minimized={minimized}
				data-has-artwork={Boolean(currentTrack?.artworkUrl)}>
				{currentTrack?.artworkUrl && (
					<img
						src={currentTrack.artworkUrl}
						alt=""
						draggable={false}
					/>
				)}
			</div>
			<div
				className={styles.shade}
				data-minimized={minimized}
			/>
			<div
				className={styles.content}
				data-minimized={minimized}>
				<header className={styles.header}>
					<div className={styles.brand}>
						<MusicWave playing={tracks.isPlaying} />
						<span>Music</span>
					</div>
					<div className={styles.actions}>
						<button
							className={styles.button}
							type="button"
							aria-label="Minimize floating player"
							onClick={minimize}>
							<Icon
								name="bubble"
								size="14.4px"
							/>
						</button>
						<button
							className={styles.button}
							type="button"
							aria-label="Close floating player"
							onClick={close}>
							<Icon
								name="close"
								size="14.4px"
							/>
						</button>
					</div>
				</header>
				<div className={styles.track}>
					<div className={styles.artwork}>
						{currentTrack?.artworkUrl ? (
							<img
								src={currentTrack.artworkUrl}
								alt=""
								draggable={false}
							/>
						) : (
							<Icon
								name="music_note_2"
								color="var(--active-color)"
								size="20px"
							/>
						)}
					</div>
					<div className={styles.metadata}>
						<span>{currentTrack?.title ?? "Nothing playing"}</span>
						<span>{currentTrack?.artist ?? "Choose a track from your library"}</span>
					</div>
					<div className={styles.transport}>
						<button
							className={styles.button}
							type="button"
							aria-label="Previous track"
							disabled={!currentTrack}
							onClick={tracks.playPrevious}>
							<Icon
								name="skip_previous"
								size="16px"
							/>
						</button>
						<button
							className={styles.button}
							type="button"
							aria-label={tracks.isPlaying ? "Pause playback" : "Start playback"}
							aria-pressed={tracks.isPlaying}
							disabled={!currentTrack}
							onClick={tracks.togglePlayback}>
							<Icon
								name={tracks.isPlaying ? "pause" : "play_arrow"}
								size="16px"
							/>
						</button>
						<button
							className={styles.button}
							type="button"
							aria-label="Next track"
							disabled={!currentTrack}
							onClick={tracks.playNext}>
							<Icon
								name="skip_next"
								size="16px"
							/>
						</button>
					</div>
				</div>
				<div
					className={styles.progress}
					aria-label="Playback progress">
					<span style={{ width: `${progress}%` }} />
				</div>
			</div>
			<button
				className={styles.bubble}
				data-minimized={minimized}
				type="button"
				aria-label="Restore floating player"
				onClick={restore}>
				<MusicWave playing={tracks.isPlaying} />
			</button>
		</section>
	);
}

function MusicWave({ playing }: { playing: boolean }): React.JSX.Element {
	return (
		<svg
			className={styles.wave}
			data-playing={playing}
			viewBox="0 0 22 14"
			aria-hidden="true">
			<rect
				x="1"
				y="3"
				width="3"
				height="8"
				rx="1.5"
			/>
			<rect
				x="6"
				y="1"
				width="3"
				height="12"
				rx="1.5"
			/>
			<rect
				x="11"
				y="4"
				width="3"
				height="6"
				rx="1.5"
			/>
			<rect
				x="16"
				y="2"
				width="3"
				height="10"
				rx="1.5"
			/>
		</svg>
	);
}

function getExpandedWindowWidth(): number {
	const maximumWidth = window.matchMedia("(orientation: landscape)").matches ? 360 : 292;
	return Math.min(maximumWidth, Math.max(0, window.innerWidth - 24));
}

function readPosition(): FloatingPosition {
	try {
		const value = sessionStorage.getItem("kuro-music-floating-position");
		if (value) {
			const parsed = JSON.parse(value) as Partial<FloatingPosition>;
			if (Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
				return { x: parsed.x as number, y: parsed.y as number };
			}
		}
	} catch (error) {
		console.warn("Unable to read floating player position", error);
	}
	return { ...DEFAULT_POSITION };
}

function writePosition(position: FloatingPosition): void {
	try {
		sessionStorage.setItem("kuro-music-floating-position", JSON.stringify(position));
	} catch (error) {
		console.warn("Unable to save floating player position", error);
	}
}

function clampPosition(
	position: FloatingPosition,
	width: number,
	height: number
): FloatingPosition {
	return {
		x: clamp(
			position.x,
			WINDOW_MARGIN,
			Math.max(WINDOW_MARGIN, window.innerWidth - width - WINDOW_MARGIN)
		),
		y: clamp(
			position.y,
			WINDOW_MARGIN,
			Math.max(WINDOW_MARGIN, window.innerHeight - height - WINDOW_MARGIN)
		)
	};
}

function clamp(value: number, minimum: number, maximum: number): number {
	return Math.min(maximum, Math.max(minimum, value));
}
