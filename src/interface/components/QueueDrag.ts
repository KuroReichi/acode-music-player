import React from "react";
import interact from "interactjs";
import type { MusicTrack } from "src/types/MusicTrack";

const PREVIEW_EDGE_OVERFLOW = 18;
const AUTO_SCROLL_MAX_OUTSIDE = 64;
const MAX_AUTO_SCROLL_SPEED = 420;
const AUTO_SCROLL_MIN_EDGE = 48;
const AUTO_SCROLL_MAX_EDGE = 88;

export interface QueueDragState {
	sourceTrackId: string;
	targetTrackId: string | null;
	placement: "before" | "after";
	placeholderHeight: number;
}

export interface QueueDragController {
	containerRef: React.RefObject<HTMLDivElement | null>;
	dragState: QueueDragState | null;
}

interface DragPreview {
	element: HTMLButtonElement;
	left: number;
	height: number;
	grabOffsetY: number;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

function createDragPreview(
	sourceElement: HTMLElement,
	clientY: number
): DragPreview {
	const bounds = sourceElement.getBoundingClientRect();
	const element = sourceElement.cloneNode(true) as HTMLButtonElement;

	element.removeAttribute("data-queue-track-id");
	element.removeAttribute("data-queue-drag-handle");
	element.setAttribute("aria-hidden", "true");
	element.tabIndex = -1;
	Object.assign(element.style, {
		position: "fixed",
		left: `${bounds.left}px`,
		top: `${bounds.top}px`,
		width: `${bounds.width}px`,
		height: `${bounds.height}px`,
		margin: "0",
		boxSizing: "border-box",
		pointerEvents: "none",
		zIndex: "10000",
		opacity: "0.96",
		transform: "none",
		boxShadow: "0 8px 24px rgba(0, 0, 0, 0.28)"
	});

	document.body.appendChild(element);

	return {
		element,
		left: bounds.left,
		height: bounds.height,
		grabOffsetY: clientY - bounds.top
	};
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

		let isDragging = false;
		let pointerX = 0;
		let pointerY = 0;
		let preview: DragPreview | null = null;
		let autoScrollFrame: number | null = null;
		let lastFrameTime = 0;

		const setNextDragState = (
			current: QueueDragState,
			targetTrackId: string | null,
			placement: "before" | "after"
		): void => {
			if (
				current.targetTrackId === targetTrackId &&
				current.placement === placement
			) {
				return;
			}

			const next = { ...current, targetTrackId, placement };
			dragStateRef.current = next;
			setDragState(next);
		};

		const updateDropTarget = (): void => {
			const current = dragStateRef.current;
			if (!current) return;

			const rows = Array.from(
				container.querySelectorAll<HTMLElement>("[data-queue-track-id]")
			).filter(
				(row) => row.dataset.queueTrackId !== current.sourceTrackId
			);

			if (rows.length === 0) {
				setNextDragState(current, null, "before");
				return;
			}

			let targetIndex = rows.length;

			for (let index = 0; index < rows.length; index++) {
				const bounds = rows[index].getBoundingClientRect();
				if (pointerY < bounds.top + bounds.height / 2) {
					targetIndex = index;
					break;
				}
			}

			const target = rows[
				Math.min(targetIndex, rows.length - 1)
			];
			const placement: "before" | "after" =
				targetIndex === rows.length ? "after" : "before";

			setNextDragState(current, target.dataset.queueTrackId ?? null, placement);
		};

		const updatePreviewPosition = (): void => {
			if (!preview) return;

			const bounds = container.getBoundingClientRect();
			const minTop = bounds.top - PREVIEW_EDGE_OVERFLOW;
			const maxTop = Math.max(
				minTop,
				bounds.bottom - preview.height + PREVIEW_EDGE_OVERFLOW
			);
			const top = clamp(
				pointerY - preview.grabOffsetY,
				minTop,
				maxTop
			);

			preview.element.style.left = `${preview.left}px`;
			preview.element.style.top = `${top}px`;
		};

		const stopAutoScroll = (): void => {
			if (autoScrollFrame !== null) {
				cancelAnimationFrame(autoScrollFrame);
				autoScrollFrame = null;
			}
			lastFrameTime = 0;
		};

		const autoScroll = (time: number): void => {
			autoScrollFrame = null;
			if (!isDragging) return;

			const bounds = container.getBoundingClientRect();
			const outsideDistance =
				pointerY < bounds.top
					? bounds.top - pointerY
					: pointerY > bounds.bottom
						? pointerY - bounds.bottom
						: 0;

			if (
				pointerX < bounds.left ||
				pointerX > bounds.right ||
				outsideDistance > AUTO_SCROLL_MAX_OUTSIDE
			) {
				return;
			}

			const edgeSize = clamp(
				container.clientHeight * 0.2,
				AUTO_SCROLL_MIN_EDGE,
				AUTO_SCROLL_MAX_EDGE
			);
			let direction = 0;
			let proximity = 0;

			if (pointerY < bounds.top + edgeSize) {
				direction = -1;
				proximity =
					outsideDistance > 0
						? 1 - outsideDistance / AUTO_SCROLL_MAX_OUTSIDE
						: (edgeSize - Math.max(0, pointerY - bounds.top)) / edgeSize;
			} else if (pointerY > bounds.bottom - edgeSize) {
				direction = 1;
				proximity =
					outsideDistance > 0
						? 1 - outsideDistance / AUTO_SCROLL_MAX_OUTSIDE
						: (edgeSize - Math.max(0, bounds.bottom - pointerY)) / edgeSize;
			}

			if (direction === 0) return;

			const deltaTime = lastFrameTime
				? Math.min((time - lastFrameTime) / 1000, 0.05)
				: 1 / 60;
			lastFrameTime = time;

			const speed =
				MAX_AUTO_SCROLL_SPEED * Math.pow(clamp(proximity, 0, 1), 2);
			const maxScrollTop = Math.max(
				0,
				container.scrollHeight - container.clientHeight
			);
			const nextScrollTop = clamp(
				container.scrollTop + direction * speed * deltaTime,
				0,
				maxScrollTop
			);

			if (nextScrollTop === container.scrollTop) return;

			container.scrollTop = nextScrollTop;
			updateDropTarget();
			updatePreviewPosition();
			autoScrollFrame = requestAnimationFrame(autoScroll);
		};

		const scheduleAutoScroll = (): void => {
			if (autoScrollFrame === null && isDragging) {
				autoScrollFrame = requestAnimationFrame(autoScroll);
			}
		};

		const clearDragVisuals = (): void => {
			isDragging = false;
			stopAutoScroll();
			preview?.element.remove();
			preview = null;
		};

		const rowInteractions = Array.from(
			container.querySelectorAll<HTMLElement>("[data-queue-track-id]")
		).map((rowElement) =>
			interact(rowElement).draggable({
				allowFrom: "[data-queue-drag-handle]",
				inertia: false,
				listeners: {
					start: (event) => {
						const sourceTrackId = rowElement.dataset.queueTrackId;
						if (!sourceTrackId) return;

						const bounds = rowElement.getBoundingClientRect();
						pointerX = event.clientX;
						pointerY = event.clientY;
						isDragging = true;
						preview = createDragPreview(rowElement, pointerY);

						const nextDragState: QueueDragState = {
							sourceTrackId,
							targetTrackId: null,
							placement: "before",
							placeholderHeight: bounds.height
						};
						dragStateRef.current = nextDragState;
						setDragState(nextDragState);
						updatePreviewPosition();
						updateDropTarget();
						scheduleAutoScroll();
					},
					move: (event) => {
						if (!isDragging || !dragStateRef.current) return;

						pointerX = event.clientX;
						pointerY = event.clientY;
						updatePreviewPosition();
						updateDropTarget();
						scheduleAutoScroll();
					},
					end: () => {
						const completedDrag = dragStateRef.current;
						dragStateRef.current = null;
						setDragState(null);
						clearDragVisuals();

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

		return () => {
			clearDragVisuals();
			dragStateRef.current = null;
			rowInteractions.forEach((interaction) => interaction.unset());
		};
	}, [tracks, onReorderTrack]);

	return { containerRef, dragState };
}
