import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";
import { useTracks } from "src/context";

const WINDOW_MARGIN = 8;
const WINDOW_WIDTH = 292;
const WINDOW_HEIGHT = 112;
const BUBBLE_SIZE = 54;
const DEFAULT_POSITION = { x: 16, y: 16 };

const floatingPlayerWindowClass = css`
	position: fixed !important;
	z-index: 10000 !important;
	display: flex !important;
	flex-direction: column !important;
	width: min(292px, calc(100vw - 24px)) !important;
	min-height: 98px !important;
	padding: 0.55rem !important;
	gap: 0.45rem !important;
	box-sizing: border-box !important;
	overflow: hidden !important;
	isolation: isolate !important;
	border: 1px solid rgba(255, 255, 255, 0.13) !important;
	border-radius: 1rem !important;
	background: rgba(17, 20, 25, 0.94) !important;
	color: #f5f7fb !important;
	box-shadow: 0 12px 34px rgba(0, 0, 0, 0.38) !important;
	backdrop-filter: blur(12px) !important;
	-webkit-backdrop-filter: blur(12px) !important;
	user-select: none !important;
	-webkit-user-select: none !important;
	transform-origin: center center !important;
	transition:
		width 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		height 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		min-height 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		padding 340ms ease,
		border-radius 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15),
		box-shadow 260ms ease,
		transform 340ms cubic-bezier(0.2, 0.85, 0.25, 1.15) !important;

	&[data-minimized="true"] {
		width: 54px !important;
		height: 54px !important;
		min-height: 54px !important;
		padding: 0 !important;
		gap: 0 !important;
		border-radius: 44% 56% 39% 61% / 58% 42% 58% 42% !important;
		box-shadow:
			inset 0 2px 4px rgba(255, 255, 255, 0.2),
			inset 0 -5px 10px rgba(0, 0, 0, 0.32),
			0 9px 24px rgba(0, 0, 0, 0.42) !important;
	}

	&[data-motion="minimize"] {
		animation: floating-player-slime-minimize 380ms cubic-bezier(0.2, 0.85, 0.25, 1.2) both;
	}

	&[data-motion="restore"] {
		animation: floating-player-slime-restore 420ms cubic-bezier(0.2, 0.85, 0.25, 1.2) both;
	}

	&[data-minimized="true"]::after {
		position: absolute;
		z-index: 2;
		top: 8px;
		left: 12px;
		width: 19px;
		height: 10px;
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.25);
		filter: blur(2px);
		pointer-events: none;
		content: "";
	}

	@keyframes floating-player-slime-minimize {
		0% { transform: scale(1); }
		34% { transform: scale(0.82, 1.12); }
		63% { transform: scale(1.08, 0.9); }
		82% { transform: scale(0.96, 1.03); }
		100% { transform: scale(1); }
	}

	@keyframes floating-player-slime-restore {
		0% { transform: scale(0.78); }
		36% { transform: scale(1.06, 0.94); }
		62% { transform: scale(0.98, 1.03); }
		82% { transform: scale(1.01, 0.99); }
		100% { transform: scale(1); }
	}
`;

const floatingPlayerBackdropClass = css`
	position: absolute !important;
	z-index: 0 !important;
	inset: -10px !important;
	overflow: hidden !important;
	pointer-events: none !important;

	& img {
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		object-fit: cover !important;
		filter: blur(12px) brightness(0.32) saturate(0.86) !important;
		transform: scale(1.12) !important;
		transition: filter 320ms ease, transform 420ms ease !important;
	}

	&[data-has-artwork="false"] {
		background:
			radial-gradient(circle at 20% 0%, rgba(65, 112, 190, 0.17), transparent 55%),
			linear-gradient(145deg, #202630, #101317) !important;
	}

	&[data-minimized="true"] img {
		filter: blur(0) brightness(0.78) saturate(0.9) !important;
		transform: scale(1) !important;
	}
`;

const floatingPlayerShadeClass = css`
	position: absolute !important;
	z-index: 1 !important;
	inset: 0 !important;
	background: linear-gradient(135deg, rgba(5, 8, 13, 0.76), rgba(7, 10, 15, 0.62)) !important;
	pointer-events: none !important;

	&[data-minimized="true"] {
		background: linear-gradient(145deg, rgba(4, 7, 12, 0.2), rgba(4, 7, 12, 0.42)) !important;
	}
`;

const floatingPlayerContentClass = css`
	position: relative !important;
	z-index: 2 !important;
	display: flex !important;
	width: 100% !important;
	flex-direction: column !important;
	gap: 0.45rem !important;
	opacity: 1 !important;
	transform: scale(1) !important;
	transform-origin: center center !important;
	transition: opacity 150ms ease, transform 240ms ease, visibility 150ms ease !important;

	&[data-minimized="true"] {
		position: absolute !important;
		visibility: hidden !important;
		opacity: 0 !important;
		pointer-events: none !important;
		transform: scale(0.82) !important;
	}
`;

const floatingPlayerHeaderClass = css`
	display: flex !important;
	min-height: 1.45rem !important;
	align-items: center !important;
	justify-content: space-between !important;
	gap: 0.5rem !important;
	margin: -0.55rem -0.55rem 0 !important;
	padding: 0.35rem 0.42rem 0.35rem 0.58rem !important;
	border-bottom: 1px solid rgba(255, 255, 255, 0.09) !important;
	border-radius: 0.95rem 0.95rem 0 0 !important;
	background: rgba(0, 0, 0, 0.68) !important;
	cursor: grab !important;
	touch-action: none !important;
	backdrop-filter: blur(8px) !important;
	-webkit-backdrop-filter: blur(8px) !important;

	&:active {
		cursor: grabbing !important;
	}
`;

const floatingPlayerBrandClass = css`
	display: flex !important;
	min-width: 0 !important;
	align-items: center !important;
	gap: 0.42rem !important;
	color: rgba(255, 255, 255, 0.96) !important;
	font-size: 0.78rem !important;
	font-weight: 650 !important;
	letter-spacing: 0.025em !important;
`;

const floatingPlayerWaveClass = css`
	display: block !important;
	width: 1.2rem !important;
	height: 0.85rem !important;
	flex: 0 0 auto !important;
	overflow: visible !important;

	& rect {
		fill: currentColor !important;
		transform-box: fill-box !important;
		transform-origin: center !important;
		animation: floating-player-wave 720ms ease-in-out infinite alternate !important;
	}

	@keyframes floating-player-wave {
		from { transform: scaleY(0.35); opacity: 0.68; }
		to { transform: scaleY(1.1); opacity: 1; }
	}
`;

const floatingPlayerActionsClass = css`
	display: flex !important;
	flex: 0 0 auto !important;
	align-items: center !important;
	gap: 0.05rem !important;
`;

const floatingPlayerButtonClass = css`
	position: relative !important;
	display: grid !important;
	width: 1.85rem !important;
	height: 1.85rem !important;
	flex: 0 0 auto !important;
	place-items: center !important;
	overflow: hidden !important;
	margin: 0 !important;
	padding: 0 !important;
	appearance: none !important;
	-webkit-appearance: none !important;
	border: 0 !important;
	border-radius: 50% !important;
	outline: none !important;
	background: transparent !important;
	color: rgba(255, 255, 255, 0.94) !important;
	box-shadow: none !important;
	font: inherit !important;
	line-height: 1 !important;
	cursor: pointer !important;
	-webkit-tap-highlight-color: transparent !important;

	&::before {
		position: absolute;
		inset: 0;
		border-radius: inherit;
		background: rgba(255, 255, 255, 0.24);
		opacity: 0;
		transform: scale(0.18);
		pointer-events: none;
		content: "";
	}

	&:active::before {
		animation: floating-player-ripple 360ms ease-out;
	}

	&:hover:not(:disabled) {
		background: rgba(255, 255, 255, 0.08) !important;
	}

	&:focus-visible {
		outline: 2px solid rgba(135, 184, 255, 0.9) !important;
		outline-offset: -2px !important;
	}

	&:disabled {
		opacity: 0.35 !important;
		cursor: not-allowed !important;
	}

	& svg {
		position: relative !important;
		z-index: 1 !important;
		display: block !important;
		width: 1rem !important;
		height: 1rem !important;
		color: inherit !important;
		pointer-events: none !important;
	}

	@keyframes floating-player-ripple {
		0% { opacity: 0.3; transform: scale(0.18); }
		100% { opacity: 0; transform: scale(1.4); }
	}
`;

const floatingPlayerTrackClass = css`
	display: flex !important;
	min-width: 0 !important;
	align-items: center !important;
	gap: 0.45rem !important;
`;

const floatingPlayerArtworkClass = css`
	display: grid !important;
	width: 2.4rem !important;
	height: 2.4rem !important;
	flex: 0 0 2.4rem !important;
	place-items: center !important;
	overflow: hidden !important;
	border: 1px solid rgba(255, 255, 255, 0.12) !important;
	border-radius: 0.62rem !important;
	background: rgba(78, 119, 184, 0.25) !important;

	& img {
		display: block !important;
		width: 100% !important;
		height: 100% !important;
		object-fit: cover !important;
	}
`;

const floatingPlayerMetadataClass = css`
	display: flex !important;
	min-width: 0 !important;
	flex: 1 1 auto !important;
	flex-direction: column !important;
	gap: 0.16rem !important;

	& span {
		display: block !important;
		width: 100% !important;
		overflow: hidden !important;
		white-space: nowrap !important;
		text-overflow: ellipsis !important;
	}

	& span:first-child {
		font-size: 0.73rem !important;
		font-weight: 650 !important;
		color: rgba(255, 255, 255, 0.96) !important;
	}

	& span:last-child {
		font-size: 0.64rem !important;
		color: rgba(255, 255, 255, 0.68) !important;
	}
`;

const floatingPlayerTransportClass = css`
	display: flex !important;
	flex: 0 0 auto !important;
	align-items: center !important;
	gap: 0 !important;
`;

const floatingPlayerProgressClass = css`
	display: block !important;
	width: 100% !important;
	height: 2px !important;
	flex: 0 0 2px !important;
	overflow: hidden !important;
	border-radius: 99px !important;
	background: rgba(255, 255, 255, 0.2) !important;

	& span {
		display: block !important;
		height: 100% !important;
		border-radius: inherit !important;
		background: var(--active-color) !important;
		box-shadow: 0 0 7px rgba(79, 146, 245, 0.46) !important;
		transition: width 120ms linear !important;
	}
`;

const floatingPlayerBubbleClass = css`
	position: absolute !important;
	z-index: 3 !important;
	inset: 0 !important;
	display: grid !important;
	width: 100% !important;
	height: 100% !important;
	place-items: center !important;
	margin: 0 !important;
	padding: 0 !important;
	appearance: none !important;
	-webkit-appearance: none !important;
	border: 0 !important;
	border-radius: inherit !important;
	background: transparent !important;
	color: #fff !important;
	opacity: 0 !important;
	transform: scale(0.52) !important;
	pointer-events: none !important;
	transition: opacity 180ms ease, transform 320ms cubic-bezier(0.2, 0.85, 0.25, 1.2) !important;
	-webkit-tap-highlight-color: transparent !important;

	& svg {
		display: block !important;
		width: 1.45rem !important;
		height: 1.1rem !important;
		filter: drop-shadow(0 1px 3px rgba(0, 0, 0, 0.65)) !important;
	}

	&:focus-visible {
		outline: 2px solid #fff !important;
		outline-offset: -5px !important;
	}
`;

interface FloatingPlayerProps {
	open: boolean;
	onClose: () => void;
}

interface FloatingPosition {
	x: number;
	y: number;
}

type FloatingEdge = "left" | "right";
type FloatingMotion = "minimize" | "restore" | null;

export function FloatingPlayer({ open, onClose }: FloatingPlayerProps): React.JSX.Element | null {
	const windowRef = React.useRef<HTMLElement>(null);
	const dragOrigin = React.useRef({ x: 0, y: 0, pointerX: 0, pointerY: 0 });
	const dragFrameRef = React.useRef<number | null>(null);
	const pendingPositionRef = React.useRef<FloatingPosition | null>(null);
	const [position, setPosition] = React.useState<FloatingPosition>(readPosition);
	const positionRef = React.useRef(position);
	const [dragging, setDragging] = React.useState(false);
	const [minimized, setMinimized] = React.useState(false);
	const [minimizedEdge, setMinimizedEdge] = React.useState<FloatingEdge>("left");
	const [motion, setMotion] = React.useState<FloatingMotion>(null);
	positionRef.current = position;

	const tracks = useTracks();
	const currentTrack = tracks.currentTrack;
	const progress = tracks.duration > 0
		? Math.min(100, Math.max(0, (tracks.currentTime / tracks.duration) * 100))
		: 0;

	React.useEffect(() => {
		const element = windowRef.current;
		if (!open || !element) return;

		const resize = () => {
			if (minimized) {
				const y = clamp(
					positionRef.current.y,
					WINDOW_MARGIN,
					Math.max(WINDOW_MARGIN, window.innerHeight - BUBBLE_SIZE - WINDOW_MARGIN)
				);
				if (y !== positionRef.current.y) {
					const next = { ...positionRef.current, y };
					positionRef.current = next;
					setPosition(next);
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
			if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current);
			dragFrameRef.current = null;
		};
	}, [open, minimized]);

	React.useEffect(() => {
		if (open) writePosition(position);
	}, [open, position]);

	React.useEffect(() => {
		const element = windowRef.current;
		if (!open || !element || minimized) return;

		const handleMove = (event: PointerEvent) => {
			if (!dragging) return;
			pendingPositionRef.current = {
				x: dragOrigin.current.x + event.clientX - dragOrigin.current.pointerX,
				y: dragOrigin.current.y + event.clientY - dragOrigin.current.pointerY
			};
			if (dragFrameRef.current !== null) return;
			dragFrameRef.current = requestAnimationFrame(() => {
				dragFrameRef.current = null;
				const requested = pendingPositionRef.current;
				pendingPositionRef.current = null;
				if (!requested) return;
				const next = clampPosition(requested, element.offsetWidth, element.offsetHeight);
				element.style.left = `${next.x}px`;
				element.style.top = `${next.y}px`;
			});
		};
		const handleEnd = () => {
			if (!dragging) return;
			setDragging(false);
			if (dragFrameRef.current !== null) cancelAnimationFrame(dragFrameRef.current);
			dragFrameRef.current = null;
			const bounds = element.getBoundingClientRect();
			const next = clampPosition(
				{ x: bounds.left, y: bounds.top },
				bounds.width,
				bounds.height
			);
			positionRef.current = next;
			setPosition(next);
			writePosition(next);
		};

		window.addEventListener("pointermove", handleMove);
		window.addEventListener("pointerup", handleEnd);
		window.addEventListener("pointercancel", handleEnd);
		return () => {
			window.removeEventListener("pointermove", handleMove);
			window.removeEventListener("pointerup", handleEnd);
			window.removeEventListener("pointercancel", handleEnd);
		};
	}, [dragging, open, minimized]);

	if (!open) return null;

	const startDrag = (event: React.PointerEvent<HTMLElement>) => {
		if (event.button !== 0 || (event.target as HTMLElement).closest("button")) return;
		const element = windowRef.current;
		if (!element) return;
		const bounds = element.getBoundingClientRect();
		dragOrigin.current = {
			x: bounds.left,
			y: bounds.top,
			pointerX: event.clientX,
			pointerY: event.clientY
		};
		setDragging(true);
	};

	const minimize = () => {
		const bounds = windowRef.current?.getBoundingClientRect();
		if (bounds) {
			setMinimizedEdge(
				bounds.left + bounds.width / 2 < window.innerWidth / 2 ? "left" : "right"
			);
			setPosition((current) => ({
				...current,
				y: clamp(
					bounds.top,
					WINDOW_MARGIN,
					Math.max(WINDOW_MARGIN, window.innerHeight - BUBBLE_SIZE - WINDOW_MARGIN)
				)
			}));
		}
		setMotion("minimize");
		setMinimized(true);
	};

	const restore = () => {
		setMotion("restore");
		setMinimized(false);
	};

	const close = () => {
		writePosition(positionRef.current);
		onClose();
	};

	const style: React.CSSProperties = minimized
		? {
				left: minimizedEdge === "left" ? WINDOW_MARGIN : "auto",
				right: minimizedEdge === "right" ? WINDOW_MARGIN : "auto",
				top: position.y,
				width: BUBBLE_SIZE,
				height: BUBBLE_SIZE
			}
		: {
				left: position.x,
				right: "auto",
				top: position.y
			};

	return (
		<section
			ref={windowRef}
			className={floatingPlayerWindowClass}
			data-minimized={minimized}
			data-motion={motion ?? undefined}
			onAnimationEnd={(event) => {
				if (event.target === event.currentTarget) setMotion(null);
			}}
			role="dialog"
			aria-label={minimized ? "Minimized music player" : "Floating music player"}
			aria-modal="false"
			style={style}>
			<div
				className={floatingPlayerBackdropClass}
				data-minimized={minimized}
				data-has-artwork={Boolean(currentTrack?.artworkUrl)}>
				{currentTrack?.artworkUrl && (
					<img src={currentTrack.artworkUrl} alt="" draggable={false} />
				)}
			</div>
			<div className={floatingPlayerShadeClass} data-minimized={minimized} />
			<div className={floatingPlayerContentClass} data-minimized={minimized}>
				<header className={floatingPlayerHeaderClass} onPointerDown={startDrag}>
					<div className={floatingPlayerBrandClass}>
						<span>Music</span>
						<svg className={floatingPlayerWaveClass} viewBox="0 0 22 14" aria-hidden="true">
							<rect x="1" y="3" width="3" height="8" rx="1.5"
								style={{ animationDelay: "-0.14s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
							<rect x="6" y="1" width="3" height="12" rx="1.5"
								style={{ animationDelay: "-0.42s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
							<rect x="11" y="4" width="3" height="6" rx="1.5"
								style={{ animationDelay: "-0.27s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
							<rect x="16" y="2" width="3" height="10" rx="1.5"
								style={{ animationDelay: "-0.56s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
						</svg>
					</div>
					<div className={floatingPlayerActionsClass}>
						<button
							className={floatingPlayerButtonClass}
							type="button"
							aria-label="Minimize floating player"
							onClick={minimize}>
							<Icon name="minimize" size="0.9rem" />
						</button>
						<button
							className={floatingPlayerButtonClass}
							type="button"
							aria-label="Close floating player"
							onClick={close}>
							<Icon name="close" size="0.9rem" />
						</button>
					</div>
				</header>
				<div className={floatingPlayerTrackClass}>
					<div className={floatingPlayerArtworkClass}>
						{currentTrack?.artworkUrl ? (
							<img src={currentTrack.artworkUrl} alt="" draggable={false} />
						) : (
							<Icon name="music_note_2" color="var(--active-color)" size="1.25rem" />
						)}
					</div>
					<div className={floatingPlayerMetadataClass}>
						<span>{currentTrack?.title ?? "Nothing playing"}</span>
						<span>{currentTrack?.artist ?? "Choose a track from your library"}</span>
					</div>
					<div className={floatingPlayerTransportClass}>
						<button
							className={floatingPlayerButtonClass}
							type="button"
							aria-label="Previous track"
							disabled={!currentTrack}
							onClick={tracks.playPrevious}>
							<Icon name="skip_previous" size="1rem" />
						</button>
						<button
							className={floatingPlayerButtonClass}
							type="button"
							aria-label={tracks.isPlaying ? "Pause playback" : "Start playback"}
							aria-pressed={tracks.isPlaying}
							disabled={!currentTrack}
							onClick={tracks.togglePlayback}>
							<Icon name={tracks.isPlaying ? "pause" : "play_arrow"} size="1rem" />
						</button>
						<button
							className={floatingPlayerButtonClass}
							type="button"
							aria-label="Next track"
							disabled={!currentTrack}
							onClick={tracks.playNext}>
							<Icon name="skip_next" size="1rem" />
						</button>
					</div>
				</div>
				<div className={floatingPlayerProgressClass} aria-label="Playback progress">
					<span style={{ width: `${progress}%` }} />
				</div>
			</div>
			<button
				className={floatingPlayerBubbleClass}
				type="button"
				aria-label="Restore floating player"
				onClick={restore}>
				<svg viewBox="0 0 22 14" aria-hidden="true">
					<rect x="1" y="3" width="3" height="8" rx="1.5"
						style={{ animation: "floating-player-wave 720ms ease-in-out infinite alternate", animationDelay: "-0.14s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
					<rect x="6" y="1" width="3" height="12" rx="1.5"
						style={{ animation: "floating-player-wave 720ms ease-in-out infinite alternate", animationDelay: "-0.42s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
					<rect x="11" y="4" width="3" height="6" rx="1.5"
						style={{ animation: "floating-player-wave 720ms ease-in-out infinite alternate", animationDelay: "-0.27s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
					<rect x="16" y="2" width="3" height="10" rx="1.5"
						style={{ animation: "floating-player-wave 720ms ease-in-out infinite alternate", animationDelay: "-0.56s", animationPlayState: tracks.isPlaying ? "running" : "paused" }} />
				</svg>
			</button>
		</section>
	);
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
		x: clamp(position.x, WINDOW_MARGIN, Math.max(WINDOW_MARGIN, window.innerWidth - width - WINDOW_MARGIN)),
		y: clamp(position.y, WINDOW_MARGIN, Math.max(WINDOW_MARGIN, window.innerHeight - height - WINDOW_MARGIN))
	};
}

function clamp(value: number, minimum: number, maximum: number): number {
	return Math.min(maximum, Math.max(minimum, value));
}
