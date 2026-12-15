import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";
import type { MusicTrack } from "src/types/MusicTrack";
import QueueList from "./QueueList";

interface QueuePanelProps {
	tracks: MusicTrack[];
	currentTrackId: string | null;
	onSelectTrack: (trackId: string) => void;
}

export function QueuePanel({
	tracks,
	currentTrackId,
	onSelectTrack
}: QueuePanelProps): React.JSX.Element {
	const [searchQuery, setSearchQuery] = React.useState("");
	const query = searchQuery.trim().toLocaleLowerCase();
	const visibleTracks = tracks.filter((track) => track.title.toLocaleLowerCase().includes(query));

	return (
		<div
			className={css({
				display: "flex",
				flexDirection: "column",
				height: "100%",
				minHeight: 0,
				minWidth: 0,
				padding: "0 0.45rem"
			})}>
			<label
				className={css({
					display: "flex",
					flex: "0 0 auto",
					alignItems: "center",
					gap: "0.5rem",
					padding: "0.5rem 0.75rem",
					borderBottom: "1px solid var(--border-color)",
					"input": {
						flex: "1 1 auto",
						minWidth: 0,
						margin: "0 !important",
						padding: "0.5rem !important",
						border: "none",
						outline: "none",
						fontSize: "1rem",
						color: "var(--primary-text-color)",
						background: "transparent"
					}
				})}>
				<Icon name="search" />
				<input
					aria-label="Search in queue"
					placeholder="Search in queue"
					value={searchQuery}
					onChange={(event) => setSearchQuery(event.currentTarget.value)}
				/>
			</label>
			<QueueList
				tracks={visibleTracks}
				currentTrackId={currentTrackId}
				emptyMessage={tracks.length === 0 ? "Queue is empty." : "No matches found."}
				onSelectTrack={onSelectTrack}
			/>
		</div>
	);
}
