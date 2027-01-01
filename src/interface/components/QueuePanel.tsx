import React from "react";
import { css } from "@kuro/css";
import Icon from "@kuro/icon";
import type { MusicTrack } from "src/types/MusicTrack";
import QueueList from "./QueueList";

interface QueuePanelProps {
	tracks: MusicTrack[];
	currentTrackId: string | null;
	onSelectTrack: (trackId: string, explicit?: boolean) => void;
	onMoveTrack: (trackId: string, direction: -1 | 1) => void;
	onReorderTrack: (trackId: string, targetTrackId: string, placement: "before" | "after") => void;
	onRemoveTrack: (trackId: string) => void;
	onToggleFavorite: (trackId: string, favorite: boolean) => void;
}

export function QueuePanel({
	tracks,
	currentTrackId,
	onSelectTrack,
	onMoveTrack,
	onReorderTrack,
	onRemoveTrack,
	onToggleFavorite
}: QueuePanelProps): React.JSX.Element {
	const [searchQuery, setSearchQuery] = React.useState("");
	const query = searchQuery.trim().toLocaleLowerCase();
	const visibleTracks = React.useMemo(
		() => tracks.filter((track) => track.title.toLocaleLowerCase().includes(query)),
		[tracks, query]
	);

	return (
		<div
			className={css({
				display: "flex",
				flexDirection: "column",
				flex: "1 1 0%",
				minWidth: 0,
				minHeight: "160px",
				overflow: "hidden",
				boxSizing: "border-box",
				padding: "0 7.2px"
			})}>
			<label
				className={css({
					display: "flex",
					flex: "0 0 auto",
					alignItems: "center",
					gap: "8px",
					padding: "8px 12px",
					borderBottom: "1px solid var(--border-color)",
					"input": {
						flex: "1 1 auto",
						minWidth: 0,
						margin: "0 !important",
						padding: "8px !important",
						border: "none",
						outline: "none",
						fontSize: "inherit",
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
				allTracks={tracks}
				currentTrackId={currentTrackId}
				emptyMessage={tracks.length === 0 ? "Queue is empty." : "No matches found."}
				onSelectTrack={onSelectTrack}
				onMoveTrack={onMoveTrack}
				onReorderTrack={onReorderTrack}
				onRemoveTrack={onRemoveTrack}
				onToggleFavorite={onToggleFavorite}
			/>
		</div>
	);
}
