import { useEffect, useRef } from "react";
import interact from "interactjs";
import Icon from "src/react-components/Icon";
import getTrackArtStyle from "src/react-components/GetTrackArtStyle";
import type { FloatingPlayerWindowProps } from "src/types/MusicPlayer";

export default function FloatingPlayerWindow({
	open,
	track,
	isPlaying,
	onTogglePlayback,
	onClose
}: FloatingPlayerWindowProps) {
	const windowRef = useRef<HTMLElement>(null);
	const dragOrigin = useRef({ x: 0, y: 0 });

	useEffect(() => {
		const element = windowRef.current;
		if (!open || !element) return;

		const interaction = interact(element).draggable({
			allowFrom: ".music-floating__header",
			ignoreFrom: "button",
			inertia: false,
			listeners: {
				start: () => {
					const rect = element.getBoundingClientRect();
					dragOrigin.current = { x: rect.left, y: rect.top };
				},
				move: (event) => {
					const maxLeft = Math.max(8, window.innerWidth - element.offsetWidth - 8);
					const maxTop = Math.max(8, window.innerHeight - element.offsetHeight - 8);
					const left = Math.min(maxLeft, Math.max(8, dragOrigin.current.x + event.dx));
					const top = Math.min(maxTop, Math.max(8, dragOrigin.current.y + event.dy));
					dragOrigin.current = { x: left, y: top };
					element.style.left = left + "px";
					element.style.top = top + "px";
					element.style.right = "auto";
					element.style.bottom = "auto";
				}
			}
		});

		return () => interaction.unset();
	}, [open]);

	if (!open) return null;

	return (
		<section
			ref={windowRef}
			className={"music-floating" + (isPlaying ? " music-floating--playing" : "")}
			style={getTrackArtStyle(track)}
			role="dialog"
			aria-label="Floating music player">
			<header className="music-floating__header">
				<p className="music-floating__eyebrow">
					<span className="music-floating__live-dot" />
					Floating player · drag to move
				</p>
				<button
					className="music-floating__close"
					type="button"
					onClick={onClose}
					aria-label="Close floating player">
					<Icon
						name="close"
						size={15}
					/>
				</button>
			</header>
			<div className="music-floating__body">
				<div
					className="music-floating__art"
					aria-hidden="true">
					<Icon
						name="music"
						size={19}
					/>
				</div>
				<div className="music-floating__track-copy">
					<span className="music-floating__title">{track.title}</span>
					<span className="music-floating__artist">{track.artist}</span>
				</div>
				<div className="music-floating__actions">
					<span
						className="music-floating__equalizer"
						aria-hidden="true">
						<span />
						<span />
						<span />
					</span>
					<button
						className="music-floating__play"
						type="button"
						onClick={onTogglePlayback}
						aria-label={isPlaying ? "Pause playback" : "Start playback"}
						aria-pressed={isPlaying}>
						<Icon
							name={isPlaying ? "pause" : "play"}
							size={16}
						/>
					</button>
				</div>
			</div>
		</section>
	);
}
