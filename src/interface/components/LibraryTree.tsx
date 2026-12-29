import React from "react";
import { css } from "@kuro/css";
import clsx from "clsx";
import Icon from "@kuro/icon";
import type { LibraryItem } from "src/types/LibraryItem";
import LibraryItemActions from "./LibraryItemActions";
import showLibraryItemActionMenu from "./LibraryItemActionMenu";

const ROW_HEIGHT = 48;
const OVERSCAN_ROWS = 8;
const INDENT_WIDTH = 18;
const fileIcon = acode.require("fileicons");

interface VisibleLibraryItem {
	item: LibraryItem;
	depth: number;
	key: string;
}

interface LibraryTreeProps {
	items: LibraryItem[];
	isRoot?: boolean;
	isRootChild?: boolean;
	onToggleFolder: (folderUrl: string) => void;
	onAddToQueue: (item: LibraryItem) => void;
	onRefreshFolder: (folderUrl: string) => void;
	onRemoveFromLibrary: (item: LibraryItem) => void;
}

export default function LibraryTree({
	items,
	isRoot = true,
	onToggleFolder,
	onAddToQueue,
	onRefreshFolder,
	onRemoveFromLibrary
}: LibraryTreeProps): React.JSX.Element {
	const viewportRef = React.useRef<HTMLDivElement>(null);
	const [scrollTop, setScrollTop] = React.useState(0);
	const [viewportHeight, setViewportHeight] = React.useState(0);
	const visibleItems = React.useMemo(() => flattenVisibleItems(items), [items]);
	const listScrollTop = Math.max(0, scrollTop - (isRoot ? 44 : 0));
	const startIndex = Math.max(0, Math.floor(listScrollTop / ROW_HEIGHT) - OVERSCAN_ROWS);
	const visibleCount = Math.ceil(viewportHeight / ROW_HEIGHT) + OVERSCAN_ROWS * 2;
	const endIndex = Math.min(visibleItems.length, startIndex + visibleCount);
	const renderedItems = visibleItems.slice(startIndex, endIndex);
	const totalHeight = visibleItems.length * ROW_HEIGHT;

	React.useEffect(() => {
		const viewport = viewportRef.current;
		if (!viewport) return;

		const updateViewport = () => {
			setViewportHeight(viewport.clientHeight);
			setScrollTop(viewport.scrollTop);
		};
		updateViewport();

		if (typeof ResizeObserver !== "function") {
			window.addEventListener("resize", updateViewport);
			return () => window.removeEventListener("resize", updateViewport);
		}

		const observer = new ResizeObserver(updateViewport);
		observer.observe(viewport);
		return () => observer.disconnect();
	}, []);

	const handleScroll = React.useCallback((event: React.UIEvent<HTMLDivElement>) => {
		setScrollTop(event.currentTarget.scrollTop);
	}, []);

	return (
		<div
			ref={viewportRef}
			onScroll={handleScroll}
			className={css({
				position: "relative",
				display: "flex",
				flex: "1 1 auto",
				flexDirection: "column",
				minHeight: 0,
				minWidth: 0,
				width: "100%",
				height: "100%",
				overflow: "auto",
				overscrollBehavior: "contain"
			}) + " scroll file-tree"}>
			{isRoot && (
				<div
					className="tile light"
					data-root=""
					style={{
						position: "sticky",
						top: 0,
						zIndex: 10,
						display: "flex",
						flex: "0 0 auto",
						minHeight: 44,
						alignItems: "center",
						padding: "0 0.75rem",
						background: "color-mix(in srgb, var(--primary-color) 90%, black)"
					}}>
					<span style={{ flex: 1 }}>Library</span>
				</div>
			)}
			{visibleItems.length === 0 ? (
				<div className="tile light" role="status" style={{ minHeight: ROW_HEIGHT }}>
					<span
						style={{
							display: "flex",
							width: 36,
							height: 36,
							justifyContent: "center",
							alignItems: "center"
						}}>
						<Icon name="help" size="1rem" color="var(--color-warning)" />
					</span>
					<span className="text" style={{ color: "var(--primary-text-color)" }}>
						{isRoot ? "No folders or files saved yet." : "Empty"}
					</span>
				</div>
			) : (
				<div style={{ position: "relative", height: totalHeight, minHeight: totalHeight }}>
					<div
						style={{
							position: "absolute",
							top: startIndex * ROW_HEIGHT,
							left: 0,
							right: 0
						}}>
						{renderedItems.map(({ item, depth, key }) => {
							const isFolder = item.type === "folder";
							const isOpen = isFolder && item.isOpen === true;
							const iconClass = fileIcon.icon({
								name: item.name,
								kind: item.type,
								expanded: isOpen,
								isRoot: depth === 0
							});
							const paddingLeft = 12 + depth * INDENT_WIDTH;
							const actions = depth === 0 ? (
								<LibraryItemActions
									item={item}
									onAddToQueue={onAddToQueue}
									onRefreshFolder={onRefreshFolder}
									onRemoveFromLibrary={onRemoveFromLibrary}
								/>
							) : null;
							const childAction = (event: React.MouseEvent<HTMLElement>) =>
								handleChildContextMenu(
									event,
									item,
									onAddToQueue,
									onRefreshFolder,
									onRemoveFromLibrary
								);

							return (
								<div
									key={key}
									className={clsx(
										"tile",
										"light",
										isFolder && "list",
										isFolder && "collapsible",
										isFolder && isOpen && "open"
									)}
									data-type={isFolder ? "dir" : "file"}
									data-url={item.url}
									data-name={item.name}
									data-root={depth === 0 ? "" : undefined}
									title={isFolder ? undefined : item.url}
									role={isFolder ? "button" : undefined}
									tabIndex={isFolder ? 0 : undefined}
									aria-expanded={isFolder ? isOpen : undefined}
									onClick={
										isFolder
											? () => onToggleFolder(item.url)
											: depth > 0
												? childAction
												: undefined
									}
									onContextMenu={depth > 0 ? childAction : undefined}
									onKeyDown={
										isFolder
											? (event) => {
													if (event.key !== "Enter" && event.key !== " ") return;
													event.preventDefault();
													onToggleFolder(item.url);
												}
											: undefined
									}
									style={{
										display: "flex",
										boxSizing: "border-box",
										width: "100%",
										height: ROW_HEIGHT,
										minHeight: ROW_HEIGHT,
										alignItems: "center",
										gap: "0.4rem",
										paddingLeft,
										paddingRight: 4,
										borderLeft:
											depth > 0 ? "1px solid var(--border-color)" : undefined
									}}>
									<span
										className={iconClass}
										style={{
											flex: "0 0 36px",
											width: 36,
											height: 36
										}}
									/>
									<span
										className="text"
										style={{
											flex: 1,
											minWidth: 0,
											overflow: "hidden",
											color: "var(--primary-text-color)",
											textOverflow: "ellipsis",
											whiteSpace: "nowrap"
										}}>
										{item.name}
									</span>
									{actions}
									{depth > 0 && <span className="tail" />}
								</div>
							);
						})}
					</div>
				</div>
			)}
		</div>
	);
}

export function flattenVisibleItems(items: LibraryItem[]): VisibleLibraryItem[] {
	const flattened: VisibleLibraryItem[] = [];
	const appendItems = (entries: LibraryItem[], depth: number, parentKey: string) => {
		for (const item of sortLibraryItems(entries)) {
			const key = parentKey ? parentKey + "/" + item.type + ":" + item.url : item.type + ":" + item.url;
			flattened.push({ item, depth, key });
			if (item.type === "folder" && item.isOpen === true) {
				appendItems(item.children ?? [], depth + 1, key);
			}
		}
	};
	appendItems(items, 0, "");
	return flattened;
}

function sortLibraryItems(items: LibraryItem[]): LibraryItem[] {
	return [...items].sort((firstItem, secondItem) => {
		if (firstItem.type !== secondItem.type) return firstItem.type === "folder" ? -1 : 1;
		return firstItem.name.localeCompare(secondItem.name, undefined, { sensitivity: "base" });
	});
}

function handleChildContextMenu(
	event: React.MouseEvent<HTMLElement>,
	item: LibraryItem,
	onAddToQueue: (item: LibraryItem) => void,
	onRefreshFolder: (folderUrl: string) => void,
	onRemoveFromLibrary: (item: LibraryItem) => void
): void {
	event.preventDefault();
	event.stopPropagation();
	void showLibraryItemActionMenu({
		item,
		isRoot: false,
		onAddToQueue,
		onRefreshFolder,
		onRemoveFromLibrary
	});
}
