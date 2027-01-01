import React from "react";
import { css } from "@kuro/css";
import { useTracks } from "src/context";
import Icon from "@kuro/icon";
import type { MusicTrack } from "src/types/MusicTrack";
import useQueueDrag from "./QueueDrag";

interface QueueListProps {
	tracks: MusicTrack[];
	allTracks: MusicTrack[];
	currentTrackId: string | null;
	emptyMessage: string;
	onSelectTrack: (trackId: string, explicit?: boolean) => void;
	onMoveTrack: (trackId: string, direction: -1 | 1) => void;
	onReorderTrack: (trackId: string, targetTrackId: string, placement: "before" | "after") => void;
	onRemoveTrack: (trackId: string) => void;
	onToggleFavorite: (trackId: string, favorite: boolean) => void;
}

export default function QueueList({
	tracks,
	allTracks,
	currentTrackId,
	emptyMessage,
	onSelectTrack,
	onMoveTrack,
	onReorderTrack,
	onRemoveTrack,
	onToggleFavorite
}: QueueListProps): React.JSX.Element {
	const { togglePlayback } = useTracks();
	const { containerRef, dragState } = useQueueDrag(tracks, allTracks, onReorderTrack);
	const listClassName =
		css({
			display: "flex",
			flex: "1 1 0%",
			minWidth: 0,
			minHeight: 0,
			flexDirection: "column",
			gap: "5.6px",
			margin: 0,
			padding: "7.2px 2.4px",
			listStyle: "none",
			overflowX: "hidden",
			overflowY: "scroll",
			overscrollBehavior: "contain",
			"li": {
				flex: "0 0 auto",
				position: "relative",
				"&[data-active]": {
					zIndex: 20,
					position: "sticky",
					top: 0,
					bottom: 0
				},
				transition: "opacity 0.15s ease, transform 0.15s ease",
				"&[data-dragging=true]": {
					opacity: 0.4,
					transform: "scale(0.98)"
				}
			},
			"[data-queue-drop-slot]": {
				flex: "0 0 auto",
				boxSizing: "border-box",
				minHeight: "56px",
				border: "2px dashed var(--active-color)",
				borderRadius: "8px",
				background: "var(--secondary-color)",
				opacity: 0.8,
				pointerEvents: "none"
			},
			"[data-queue-drag-handle]": {
				display: "flex",
				alignItems: "center",
				justifyContent: "center",
				cursor: "grab",
				touchAction: "none",
				userSelect: "none",
				"&:active": { cursor: "grabbing" }
			},
			"button": {
				display: "flex",
				width: "100%",
				minWidth: 0,
				minHeight: "56px",
				alignItems: "center",
				gap: "10.4px",
				padding: "10.4px 12px",
				border: "none",
				borderRadius: "8px",
				fontSize: "inherit",
				color: "var(--primary-text-color)",
				background: "transparent",
				textAlign: "left",
				"&[aria-pressed=true]": {
					background: "var(--secondary-color)",
					color: "var(--active-color)"
				},
				"svg": { flexShrink: 0, width: "16px", height: "16px" },
				"span": {
					minWidth: 0,
					overflow: "hidden",
					whiteSpace: "nowrap",
					textOverflow: "ellipsis"
				}
			},
			"p": { margin: 0, padding: "16px 12px", color: "var(--secondary-text-color)" }
		}) + " scroll";

	return (
		<div
			ref={containerRef}
			className={listClassName}
			aria-label="Queue">
			{tracks.length === 0 ? (
				<li>
					<p role="status">{emptyMessage}</p>
				</li>
			) : (
				tracks.map((track) => {
					const selected = track.id === currentTrackId;
					const row = (
						<li
							{...(selected && { "data-active": "" })}
							data-dragging={
								dragState?.sourceTrackId === track.id ? "true" : undefined
							}>
							<button
								data-queue-track-id={track.id}
								type="button"
								aria-pressed={selected}
								aria-label={track.title}
								onClick={() =>
									selected ? togglePlayback() : onSelectTrack(track.id)
								}>
								<span
									data-queue-drag-handle=""
									aria-hidden="true">
									<Icon
										name="drag_indicator"
										color="var(--primary-text-color)"
									/>
								</span>
								<div
									style={{
										display: "flex",
										boxSizing: "border-box",
										flexDirection: "row",
										gap: "12px",
										alignItems: "center",
										flex: "1 1 0%",
										minWidth: 0,
										overflow: "hidden"
									}}>
									{track.artworkUrl ? (
										<img
											src={track.artworkUrl}
											style={{
												minWidth: "36px",
												maxHeight: "36px",
												aspectRatio: 1,
												borderRadius: "8px"
											}}
										/>
									) : (
										<div
											style={{
												display: "flex",
												justifyContent: "center",
												alignItems: "center",
												width: "36px",
												aspectRatio: 1,
												background: "rgba(0, 0, 0, 0.16)",
												borderRadius: "8px"
											}}>
											<Icon
												name="music_note_2"
												color="var(--primary-text-color)"
											/>
										</div>
									)}
									<span
										className={css({
											display: "flex",
											flex: "1 1 0%",
											minWidth: 0,
											overflow: "hidden",
											flexDirection: "column",
											justifyContent: "space-around",
											alignItems: "flex-start",
											"span": {
												display: "block",
												width: "100%",
												minWidth: 0,
												overflow: "hidden",
												whiteSpace: "nowrap",
												textOverflow: "ellipsis",
												fontSize: "inherit",
												"&:last-child:not([title])": {
													fontSize: "9.6px",
													opacity: 0.7
												}
											}
										})}>
										<span title={track.title}>{track.title}</span>
										{track.artist && <span children={track.artist} />}
									</span>
								</div>
								<Icon
									name="more_vert"
									color="var(--primary-text-color)"
									onClick={(event) => {
										event.stopPropagation();
										const select = acode.require("select");
										select(track.title, [
											{
												text: "Play",
												value: "play",
												icon: "play_arrow"
											},
											{
												text: track.isFavorite
													? "Remove Favorite"
													: "Add to Favorites",
												value: "favorite",
												icon: "favorite"
											},
											{
												text: "Move Up",
												value: "move-up",
												icon: "keyboard_arrow_up"
											},
											{
												text: "Move Down",
												value: "move-down",
												icon: "keyboard_arrow_down"
											},
											{
												text: "Delete from Queue",
												value: "delete",
												icon: "delete"
											}
										])
											.then((value) => {
												switch (
													value as
														| "play"
														| "favorite"
														| "move-up"
														| "move-down"
														| "delete"
												) {
													default:
														break;
													case "play":
														onSelectTrack(track.id, true);
														break;
													case "favorite":
														onToggleFavorite(
															track.id,
															!track.isFavorite
														);
														break;
													case "move-up":
														onMoveTrack(track.id, -1);
														break;
													case "move-down":
														onMoveTrack(track.id, 1);
														break;
													case "delete":
														onRemoveTrack(track.id);
														break;
												}
											})
											.catch((e) => e);
									}}
								/>
							</button>
						</li>
					);

					return (
						<React.Fragment key={track.id}>
							{dragState?.targetTrackId === track.id &&
								dragState.placement === "before" && (
									<li
										data-queue-drop-slot=""
										aria-hidden="true"
										style={{ height: `${dragState.placeholderHeight}px` }}
									/>
								)}
							{row}
							{dragState?.targetTrackId === track.id &&
								dragState.placement === "after" && (
									<li
										data-queue-drop-slot=""
										aria-hidden="true"
										style={{ height: `${dragState.placeholderHeight}px` }}
									/>
								)}
						</React.Fragment>
					);
				})
			)}
		</div>
	);
}
