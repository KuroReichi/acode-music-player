import React from "react";
import interact from "interactjs";
import type { MusicTrack } from "src/types/MusicTrack";

export interface QueueDragState {
	sourceTrackId: string;
	targetTrackId: string | null;
	placement: "before" | "after";
}

export interface QueueDragController {
	containerRef: React.RefObject<HTMLDivElement | null>;
	dragState: QueueDragState | null;
}

export default function useQueueDrag(
	tracks: MusicTrack[],
	onReorderTrack: (trackId: string, targetTrackId: string, placement: "before" | "after") => void
): QueueDragController {
	const containerRef = React.useRef<HTMLDivElement>(null);
	const [dragState, setDragState] = React.useState<QueueDragState | null>(null);
	const dragStateRef = React.useRef<QueueDragState | null>(null);

	React.useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		const rowInteractions = Array.from(
			container.querySelectorAll<HTMLElement>("[data-queue-track-id]")
		).map((rowElement) =>
			interact(rowElement).draggable({
				allowFrom: "[data-queue-drag-handle]",
				inertia: false,
				listeners: {
					start: () => {
						const sourceTrackId = rowElement.dataset.queueTrackId;
						if (!sourceTrackId) return;

						const nextDragState: QueueDragState = {
							sourceTrackId,
							targetTrackId: null,
							placement: "before"
						};
						dragStateRef.current = nextDragState;
						setDragState(nextDragState);
					},
					move: (event) => {
						const currentDragState = dragStateRef.current;
						if (!currentDragState) return;

						const targetElement = document
							.elementFromPoint(event.clientX, event.clientY)
							?.closest<HTMLElement>("[data-queue-track-id]");
						const targetTrackId = targetElement?.dataset.queueTrackId;
						if (
							!targetElement ||
							!container.contains(targetElement) ||
						!targetTrackId ||
							targetTrackId === currentDragState.sourceTrackId
						) {
							if (currentDragState.targetTrackId) {
								const nextDragState = { ...currentDragState, targetTrackId: null };
								dragStateRef.current = nextDragState;
								setDragState(nextDragState);
							}
							return;
						}

						const targetBounds = targetElement.getBoundingClientRect();
						const placement: "before" | "after" =
							event.clientY < targetBounds.top + targetBounds.height / 2
								? "before"
								: "after";
						if (
							currentDragState.targetTrackId === targetTrackId &&
							currentDragState.placement === placement
						) {
							return;
						}

						const nextDragState = { ...currentDragState, targetTrackId, placement };
						dragStateRef.current = nextDragState;
						setDragState(nextDragState);
					},
					end: () => {
						const completedDrag = dragStateRef.current;
						dragStateRef.current = null;
						setDragState(null);
						if (completedDrag?.targetTrackId) {
							onReorderTrack(
								completedDrag.sourceTrackId,
								completedDrag.targetTrackId,
								completedDrag.placement
							);
						}
					}
				}
			})
		);

		return () => rowInteractions.forEach((interaction) => interaction.unset());
	}, [tracks, onReorderTrack]);

	return { containerRef, dragState };
}
