import React from "react";
import { css } from "@kuro/css";
import { useTracks } from "src/context";
import Icon from "@kuro/icon";
import type { MusicTrack } from "src/types/MusicTrack";
import useQueueDrag from "./QueueDrag";

interface QueueListProps {
	tracks: MusicTrack[];
	currentTrackId: string | null;
	emptyMessage: string;
	onSelectTrack: (trackId: string) => void;
	onMoveTrack: (trackId: string, direction: -1 | 1) => void;
	onReorderTrack: (trackId: string, targetTrackId: string, placement: "before" | "after") => void;
	onRemoveTrack: (trackId: string) => void;
}

export default function QueueList({
	tracks,
	currentTrackId,
	emptyMessage,
	onSelectTrack,
	onMoveTrack,
	onReorderTrack,
	onRemoveTrack
}: QueueListProps): React.JSX.Element {
	const { togglePlayback } = useTracks();
	const { containerRef, dragState } = useQueueDrag(tracks, onReorderTrack);
	const listClassName =
		css({
			display: "flex",
			flex: "1 1 0%",
			minWidth: 0,
			minHeight: 0,
			flexDirection: "column",
			gap: "0.35rem",
			margin: 0,
			padding: "0.45rem 0.15rem",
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
				},
				"&[data-drop-position=before]::before": {
					content: '""',
					position: "absolute",
					top: "-0.2rem",
					left: "0.75rem",
					right: "0.75rem",
					height: "3px",
					borderRadius: "3px",
					background: "var(--active-color)",
					boxShadow: "0 0 0.65rem var(--active-color)",
					zIndex: 2,
					pointerEvents: "none"
				},
				"&[data-drop-position=after]::after": {
					content: '""',
					position: "absolute",
					bottom: "-0.2rem",
					left: "0.75rem",
					right: "0.75rem",
					height: "3px",
					borderRadius: "3px",
					background: "var(--active-color)",
					boxShadow: "0 0 0.65rem var(--active-color)",
					zIndex: 2,
					pointerEvents: "none"
				}
			},
			"[data-queue-drop-slot]": {
				flex: "0 0 auto",
				position: "relative",
				boxSizing: "border-box",
				minHeight: "3.5rem",
				borderTop: "1px dashed var(--active-color)",
				borderBottom: "1px dashed var(--active-color)",
				background: "transparent",
				opacity: 0.75,
				pointerEvents: "none",
				"&::after": {
					content: '""',
					position: "absolute",
					left: "18%",
					right: "18%",
					top: "50%",
					height: "2px",
					transform: "translateY(-50%)",
					borderRadius: "2px",
					background: "var(--active-color)",
					boxShadow: "0 0 0.5rem var(--active-color)",
					opacity: 0.45
				}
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
							}
							data-drop-position={
								dragState?.targetTrackId === track.id
									? dragState.placement
									: undefined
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
										gap: "0.75rem",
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
												borderRadius: "0.5rem"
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
												borderRadius: "0.5rem"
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
												fontSize: "1rem",
												"&:last-child:not([title])": {
													fontSize: "0.8rem",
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
														"play" | "move-up" | "move-down" | "delete"
												) {
													default:
														break;
													case "play":
														onSelectTrack(track.id);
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
