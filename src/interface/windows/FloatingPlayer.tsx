import React from "react";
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
			className={styles.window}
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
				className={styles.backdrop}
				data-minimized={minimized}
				data-has-artwork={Boolean(currentTrack?.artworkUrl)}>
				{currentTrack?.artworkUrl && (
					<img src={currentTrack.artworkUrl} alt="" draggable={false} />
				)}
			</div>
			<div className={styles.shade} data-minimized={minimized} />
			<div className={styles.content} data-minimized={minimized}>
				<header className={styles.header} onPointerDown={startDrag}>
					<div className={styles.brand}>
						<span>Music</span>
						<svg className={styles.wave} data-playing={tracks.isPlaying} viewBox="0 0 22 14" aria-hidden="true">
							<rect x="1" y="3" width="3" height="8" rx="1.5" />
							<rect x="6" y="1" width="3" height="12" rx="1.5" />
							<rect x="11" y="4" width="3" height="6" rx="1.5" />
							<rect x="16" y="2" width="3" height="10" rx="1.5" />
						</svg>
					</div>
					<div className={styles.actions}>
						<button
							className={styles.button}
							type="button"
							aria-label="Minimize floating player"
							onClick={minimize}>
							<Icon name="minimize" size="0.9rem" />
						</button>
						<button
							className={styles.button}
							type="button"
							aria-label="Close floating player"
							onClick={close}>
							<Icon name="close" size="0.9rem" />
						</button>
					</div>
				</header>
				<div className={styles.track}>
					<div className={styles.artwork}>
						{currentTrack?.artworkUrl ? (
							<img src={currentTrack.artworkUrl} alt="" draggable={false} />
						) : (
							<Icon name="music_note_2" color="var(--active-color)" size="1.25rem" />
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
							<Icon name="skip_previous" size="1rem" />
						</button>
						<button
							className={styles.button}
							type="button"
							aria-label={tracks.isPlaying ? "Pause playback" : "Start playback"}
							aria-pressed={tracks.isPlaying}
							disabled={!currentTrack}
							onClick={tracks.togglePlayback}>
							<Icon name={tracks.isPlaying ? "pause" : "play_arrow"} size="1rem" />
						</button>
						<button
							className={styles.button}
							type="button"
							aria-label="Next track"
							disabled={!currentTrack}
							onClick={tracks.playNext}>
							<Icon name="skip_next" size="1rem" />
						</button>
					</div>
				</div>
				<div className={styles.progress} aria-label="Playback progress">
					<span style={{ width: `${progress}%` }} />
				</div>
			</div>
			<button
				className={styles.bubble}
				type="button"
				aria-label="Restore floating player"
				onClick={restore}>
				<svg className={styles.wave} data-playing={tracks.isPlaying} viewBox="0 0 22 14" aria-hidden="true">
					<rect x="1" y="3" width="3" height="8" rx="1.5" />
					<rect x="6" y="1" width="3" height="12" rx="1.5" />
					<rect x="11" y="4" width="3" height="6" rx="1.5" />
					<rect x="16" y="2" width="3" height="10" rx="1.5" />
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
