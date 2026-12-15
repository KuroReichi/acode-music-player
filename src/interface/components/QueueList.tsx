import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";
import type { MusicTrack } from "src/types/MusicTrack";

interface QueueListProps {
	tracks: MusicTrack[];
	currentTrackId: string | null;
	emptyMessage: string;
	onSelectTrack: (trackId: string) => void;
}

export default function QueueList({
	tracks,
	currentTrackId,
	emptyMessage,
	onSelectTrack
}: QueueListProps): React.JSX.Element {
	const listClassName =
		css({
			display: "flex",
			flex: "1 1 0%",
			minHeight: 0,
			maxHeight: "100%",
			flexDirection: "column",
			gap: "0.35rem",
			margin: 0,
			padding: "0.45rem 0.15rem",
			listStyle: "none",
			overflowY: "auto",
			overflowX: "hidden",
			overscrollBehavior: "contain",
			"li": { flex: "0 0 auto" },
			"button": {
				display: "flex",
				width: "100%",
				minWidth: 0,
				minHeight: "3.5rem",
				alignItems: "center",
				gap: "0.65rem",
				padding: "0.65rem 0.75rem",
				border: "none",
				borderRadius: "0.5rem",
				fontSize: "1rem",
				color: "var(--primary-text-color)",
				background: "transparent",
				textAlign: "left",
				"&[aria-pressed=true]": {
					background: "var(--secondary-color)",
					color: "var(--active-color)"
				},
				"svg": { flexShrink: 0, width: "1.25rem", height: "1.25rem" },
				"span": {
					minWidth: 0,
					overflow: "hidden",
					whiteSpace: "nowrap",
					textOverflow: "ellipsis"
				}
			},
			"p": { margin: 0, padding: "1rem 0.75rem", color: "var(--secondary-text-color)" }
		}) + " scroll";

	return (
		<ol
			className={listClassName}
			aria-label="Queue">
			{tracks.length === 0 ? (
				<li>
					<p role="status">{emptyMessage}</p>
				</li>
			) : (
				tracks.map((track) => {
					const selected = track.id === currentTrackId;
					return (
						<li key={track.id}>
							<button
								type="button"
								aria-pressed={selected}
								aria-label={"Play " + track.title}
								onClick={() => onSelectTrack(track.id)}>
								<Icon name="play_arrow" />
								<span>{track.title}</span>
							</button>
						</li>
					);
				})
			)}
		</ol>
	);
}
