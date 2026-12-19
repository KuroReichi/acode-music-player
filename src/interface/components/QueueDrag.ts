import React from "react";
import interact from "interactjs";
import type { MusicTrack } from "src/types/MusicTrack";

const PREVIEW_EDGE_OVERFLOW = 18;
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
	height: number;
	grabOffsetY: number;
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(Math.max(value, min), max);
}

function copyComputedStyles(source: Element, target: Element): void {
	const computed = window.getComputedStyle(source);

	for (let index = 0; index < computed.length; index++) {
		const property = computed.item(index);
		target instanceof HTMLElement &&
			target.style.setProperty(
				property,
				computed.getPropertyValue(property),
				computed.getPropertyPriority(property)
			);
	}

	const sourceChildren = Array.from(source.children);
	const targetChildren = Array.from(target.children);

	sourceChildren.forEach((child, index) => {
		const targetChild = targetChildren[index];
		if (targetChild) copyComputedStyles(child, targetChild);
	});
}

function createDragPreview(
	sourceElement: HTMLElement,
	clientY: number
): DragPreview {
	const bounds = sourceElement.getBoundingClientRect();
	const element = sourceElement.cloneNode(true) as HTMLButtonElement;

	copyComputedStyles(sourceElement, element);
	element.removeAttribute("data-queue-track-id");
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
		height: bounds.height,
		grabOffsetY: clientY - bounds.top
	};
}

export default function useQueueDrag(
	tracks: MusicTrack[],
	allTracks: MusicTrack[],
	onReorderTrack: (trackId: string, targetTrackId: string, placement: "before" | "after") => void
): QueueDragController {
	const containerRef = React.useRef<HTMLDivElement>(null);
	const [dragState, setDragState] = React.useState<QueueDragState | null>(null);
	const dragStateRef = React.useRef<QueueDragState | null>(null);

	React.useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		let isDragging = false;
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

		const getLogicalRowBounds = (
			row: HTMLElement
		): { top: number; bottom: number } => {
			const bounds = row.getBoundingClientRect();
			const slot = container.querySelector<HTMLElement>("[data-queue-drop-slot]");
			if (!slot || !row.parentElement) {
				return { top: bounds.top, bottom: bounds.bottom };
			}

			const children = Array.from(container.children);
			const slotIndex = children.indexOf(slot);
			const rowIndex = children.indexOf(row.parentElement);
			if (slotIndex < 0 || rowIndex <= slotIndex) {
				return { top: bounds.top, bottom: bounds.bottom };
			}

			const slotHeight = slot.getBoundingClientRect().height;
			const rowGap = parseFloat(
				window.getComputedStyle(container).rowGap
			) || 0;
			const offset = slotHeight + rowGap;

			return {
				top: bounds.top - offset,
				bottom: bounds.bottom - offset
			};
		};

		const updateDropTarget = (): void => {
			const current = dragStateRef.current;
			if (!current || !preview) return;

			const sourceIndex = allTracks.findIndex(
				(track) => track.id === current.sourceTrackId
			);
			if (sourceIndex < 0) {
				setNextDragState(current, null, "before");
				return;
			}

			const remainingTracks = allTracks.filter(
				(track) => track.id !== current.sourceTrackId
			);
			const targetRows = Array.from(
				container.querySelectorAll<HTMLElement>("[data-queue-track-id]")
			).filter(
				(row) => row.dataset.queueTrackId !== current.sourceTrackId
			);

			if (targetRows.length === 0) {
				setNextDragState(current, null, "before");
				return;
			}

			const previewBounds = preview.element.getBoundingClientRect();
			const dropY = previewBounds.top + previewBounds.height / 2;
			let targetRow: HTMLElement | null = null;
			let placement: "before" | "after" = "after";

			for (const row of targetRows) {
				const bounds = getLogicalRowBounds(row);
				const midpoint = bounds.top + (bounds.bottom - bounds.top) / 2;

				if (dropY < midpoint) {
					targetRow = row;
					placement = "before";
					break;
				}

				targetRow = row;
				placement = "after";
			}

			const targetTrackId = targetRow?.dataset.queueTrackId;
			if (!targetTrackId) {
				setNextDragState(current, null, "before");
				return;
			}

			const targetIndex = remainingTracks.findIndex(
				(track) => track.id === targetTrackId
			);
			if (targetIndex < 0) {
				setNextDragState(current, null, "before");
				return;
			}

			const insertionIndex =
				targetIndex + (placement === "after" ? 1 : 0);

			// The source's original insertion index is not a move.
			if (insertionIndex === sourceIndex) {
				setNextDragState(current, null, "before");
				return;
			}

			setNextDragState(current, targetTrackId, placement);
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
			if (!isDragging || !preview) return;

			const bounds = container.getBoundingClientRect();
			const previewBounds = preview.element.getBoundingClientRect();
			const overlapsQueue =
				previewBounds.right > bounds.left &&
				previewBounds.left < bounds.right;

			if (!overlapsQueue) {
				lastFrameTime = 0;
				return;
			}

			const edgeSize = clamp(
				container.clientHeight * 0.2,
				AUTO_SCROLL_MIN_EDGE,
				AUTO_SCROLL_MAX_EDGE
			);
			const topProximity =
				(bounds.top + edgeSize - previewBounds.top) / edgeSize;
			const bottomProximity =
				(previewBounds.bottom - (bounds.bottom - edgeSize)) / edgeSize;

			let direction = 0;
			let proximity = 0;

			if (topProximity > 0 || bottomProximity > 0) {
				if (topProximity >= bottomProximity) {
					direction = -1;
					proximity = topProximity;
				} else {
					direction = 1;
					proximity = bottomProximity;
				}
			}

			if (direction === 0) {
				lastFrameTime = 0;
				return;
			}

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

			if (nextScrollTop === container.scrollTop) {
				lastFrameTime = 0;
				return;
			}

			container.scrollTop = nextScrollTop;
			updateDropTarget();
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
					},
					move: (event) => {
						if (!isDragging || !dragStateRef.current) return;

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
	}, [tracks, allTracks, onReorderTrack]);

	return { containerRef, dragState };
}
