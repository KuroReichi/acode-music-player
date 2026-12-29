import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";
import { usePage, useTracks } from "src/context";

const WINDOW_MARGIN = 8;
const DEFAULT_POSITION = { x: 16, y: 16 };

const floatingPlayerButton = css({
	all: "unset !important",
	display: "grid !important",
	placeItems: "center !important",
	flex: "0 0 auto !important",
	width: "2rem !important",
	height: "2rem !important",
	boxSizing: "border-box !important",
	margin: "0 !important",
	padding: "0 !important",
	appearance: "none !important",
	WebkitAppearance: "none !important",
	background: "var(--button-background-color) !important",
	color: "var(--button-text-color) !important",
	border: "1px solid var(--border-color) !important",
	borderRadius: "0.5rem !important",
	boxShadow: "none !important",
	font: "inherit !important",
	lineHeight: "1 !important",
	cursor: "pointer !important",
	"&:hover:not(:disabled)": {
		filter: "brightness(1.08) !important"
	},
	"&:focus-visible": {
		outline: "2px solid var(--active-color) !important",
		outlineOffset: "2px !important"
	},
	"&:disabled": {
		opacity: "0.45 !important",
		cursor: "not-allowed !important"
	},
	"& > svg": {
		display: "block !important",
		width: "1.1rem !important",
		height: "1.1rem !important",
		color: "inherit !important"
	}
});

const floatingPlayerActionButton = css({
	width: "1.75rem !important",
	height: "1.75rem !important",
	"& > svg": {
		width: "0.95rem !important",
		height: "0.95rem !important"
	}
});

interface FloatingPlayerProps {
	open: boolean;
	onClose: () => void;
}

interface FloatingPosition {
	x: number;
	y: number;
}

export function FloatingPlayer({ open, onClose }: FloatingPlayerProps): React.JSX.Element | null {
	const windowRef = React.useRef<HTMLElement>(null);
	const dragOrigin = React.useRef({ x: 0, y: 0, pointerX: 0, pointerY: 0 });
	const dragFrameRef = React.useRef<number | null>(null);
	const pendingPositionRef = React.useRef<FloatingPosition | null>(null);
	const [position, setPosition] = React.useState<FloatingPosition>(readPosition);
	const positionRef = React.useRef(position);
	const [dragging, setDragging] = React.useState(false);
	positionRef.current = position;
	const tracks = useTracks();
	const page = usePage();
	const currentTrack = tracks.currentTrack;
	const progress = tracks.duration > 0
		? Math.min(100, Math.max(0, (tracks.currentTime / tracks.duration) * 100))
		: 0;

	React.useEffect(() => {
		const element = windowRef.current;
		if (!open || !element) return;

		const resize = () => {
			const bounds = element.getBoundingClientRect();
			const next = clampPosition(positionRef.current, bounds.width, bounds.height);
			if (next.x === positionRef.current.x && next.y === positionRef.current.y) return;
			positionRef.current = next;
			element.style.left = `${next.x}px`;
			element.style.top = `${next.y}px`;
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
	}, [open]);

	React.useEffect(() => {
		if (open) writePosition(position);
	}, [open, position]);

	React.useEffect(() => {
		const element = windowRef.current;
		if (!open || !element) return;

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
			const clamped = clampPosition(
				{ x: bounds.left, y: bounds.top },
				bounds.width,
				bounds.height
			);
			const maxX = Math.max(
				WINDOW_MARGIN,
				window.innerWidth - bounds.width - WINDOW_MARGIN
			);
			const next = {
				x: clamped.x + bounds.width / 2 < window.innerWidth / 2
					? WINDOW_MARGIN
					: maxX,
				y: clamped.y
			};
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
	}, [dragging, open]);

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

	const expand = () => page.setActivePageIndex(0);

	return (
		<section
			ref={windowRef}
			className={css({
				position: "fixed",
				zIndex: 10000,
				display: "flex",
				flexDirection: "column",
				width: "min(320px, calc(100vw - 16px))",
				minHeight: "112px",
				padding: "0.75rem",
				gap: "0.65rem",
				boxSizing: "border-box",
				border: "1px solid var(--border-color)",
				borderRadius: "1rem",
				background: "color-mix(in srgb, var(--secondary-color) 94%, black)",
				color: "var(--primary-text-color)",
				boxShadow: "0 12px 36px rgba(0, 0, 0, 0.32)",
				userSelect: "none"
			})}
			role="dialog"
			aria-label="Floating music player"
			style={{ left: position.x, top: position.y }}>
			<header
				onPointerDown={startDrag}
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					minHeight: "1.25rem",
					cursor: dragging ? "grabbing" : "grab",
					touchAction: "none"
				}}>
				<p style={{ margin: 0, fontSize: "0.68rem", letterSpacing: "0.08em", opacity: 0.58 }}>
					Kuro Music · Floating Player
				</p>
				<div style={{ display: "flex", gap: "0.25rem" }}>
					<button className={floatingPlayerButton} type="button" aria-label="Open main player" onClick={expand}>
						<Icon name="open_in_full" size="1rem" />
					</button>
					<button className={floatingPlayerButton} type="button" aria-label="Close floating player" onClick={onClose}>
						<Icon name="close" size="1rem" />
					</button>
				</div>
			</header>
			<div style={{ display: "flex", alignItems: "center", gap: "0.7rem", minWidth: 0 }}>
				<div style={{
					display: "grid",
					flex: "0 0 3.25rem",
					width: "3.25rem",
					height: "3.25rem",
					placeItems: "center",
					overflow: "hidden",
					borderRadius: "0.65rem",
					background: "color-mix(in srgb, var(--active-color) 22%, var(--secondary-color))"
				}}>
					{currentTrack?.artworkUrl ? (
						<img src={currentTrack.artworkUrl} alt="" draggable={false}
							style={{ width: "100%", height: "100%", objectFit: "cover" }} />
					) : (
						<Icon name="music_note_2" color="var(--active-color)" size="1.5rem" />
					)}
				</div>
				<div style={{
					display: "flex",
					flex: "1 1 auto",
					flexDirection: "column",
					minWidth: 0,
					gap: "0.25rem"
				}}>
					<span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.86rem", fontWeight: 600 }}>
						{currentTrack?.title ?? "Nothing playing"}
					</span>
					<span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontSize: "0.72rem", opacity: 0.62 }}>
						{currentTrack?.artist ?? "Choose a track from your library"}
					</span>
				</div>
				<div style={{ display: "flex", flex: "0 0 auto", alignItems: "center", gap: "0.1rem" }}>
					<button className={floatingPlayerButton} type="button" aria-label="Previous track" disabled={!currentTrack}
						onClick={tracks.playPrevious}>
						<Icon name="skip_previous" size="1.2rem" />
					</button>
					<button className={floatingPlayerButton} type="button" aria-label={tracks.isPlaying ? "Pause playback" : "Start playback"}
						aria-pressed={tracks.isPlaying} disabled={!currentTrack} onClick={tracks.togglePlayback}>
						<Icon name={tracks.isPlaying ? "pause" : "play_arrow"} size="1.2rem" />
					</button>
					<button className={floatingPlayerButton} type="button" aria-label="Next track" disabled={!currentTrack}
						onClick={tracks.playNext}>
						<Icon name="skip_next" size="1.2rem" />
					</button>
				</div>
			</div>
			<div style={{
				width: "100%",
				height: 3,
				overflow: "hidden",
				borderRadius: 4,
				background: "color-mix(in srgb, var(--primary-text-color) 14%, transparent)"
			}} aria-label="Playback progress">
				<span style={{
					display: "block",
					width: `${progress}%`,
					height: "100%",
					background: "var(--active-color)"
				}} />
			</div>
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
