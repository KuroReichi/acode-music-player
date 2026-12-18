import React from "react";
import { css } from "@kuro/css";
import clsx from "clsx";
import Icon from "@kuro/icon";
import type { LibraryItem } from "src/types/LibraryItem";
import LibraryItemActions from "./LibraryItemActions";
import showLibraryItemActionMenu from "./LibraryItemActionMenu";

const fileIcon = acode.require("fileicons");
const rowHeight = 56;
const overscan = 8;

interface LibraryTreeProps {
	items: LibraryItem[];
	onToggleFolder: (folderUrl: string) => void;
	onAddToQueue: (item: LibraryItem) => void;
	onRefreshFolder: (folderUrl: string) => void;
	onRemoveFromLibrary: (item: LibraryItem) => void;
}

interface LibraryTreeRow {
	key: string;
	item: LibraryItem | null;
	depth: number;
}

interface LibraryTreeActions {
	onToggleFolder: (folderUrl: string) => void;
	onAddToQueue: (item: LibraryItem) => void;
	onRefreshFolder: (folderUrl: string) => void;
	onRemoveFromLibrary: (item: LibraryItem) => void;
}

export default function LibraryTree({
	items,
	onToggleFolder,
	onAddToQueue,
	onRefreshFolder,
	onRemoveFromLibrary
}: LibraryTreeProps): React.JSX.Element {
	const scrollContainerRef = React.useRef<HTMLUListElement>(null);
	const [viewport, setViewport] = React.useState({ scrollTop: 0, height: 0 });
	const rows = React.useMemo(() => flattenLibraryItems(items), [items]);

	React.useEffect(() => {
		const container = scrollContainerRef.current;
		if (!container) return;

		const updateViewport = () => {
			setViewport((current) => {
				const nextViewport = {
					scrollTop: container.scrollTop,
					height: container.clientHeight
				};
				return current.scrollTop === nextViewport.scrollTop &&
					current.height === nextViewport.height
					? current
					: nextViewport;
			});
		};

		updateViewport();
		if (typeof ResizeObserver !== "undefined") {
			const observer = new ResizeObserver(updateViewport);
			observer.observe(container);
			return () => observer.disconnect();
		}

		window.addEventListener("resize", updateViewport);
		return () => window.removeEventListener("resize", updateViewport);
	}, []);

	const visibleRowCount = Math.max(1, Math.ceil(viewport.height / rowHeight));
	const firstVisibleIndex = Math.max(
		0,
		Math.min(rows.length, Math.floor(viewport.scrollTop / rowHeight) - overscan)
	);
	const lastVisibleIndex = Math.min(
		rows.length,
		firstVisibleIndex + visibleRowCount + overscan * 2
	);
	const visibleRows = rows.slice(firstVisibleIndex, lastVisibleIndex);
	const actions: LibraryTreeActions = {
		onToggleFolder,
		onAddToQueue,
		onRefreshFolder,
		onRemoveFromLibrary
	};

	return (
		<ul
			ref={scrollContainerRef}
			className={clsx(
				css({
					overflowX: "hidden",
					overflowY: "auto",
					width: "100%",
					height: "100%",
					minHeight: 0,
					position: "relative",
					".tile[data-root]": {
						display: "flex",
						width: "100%",
						background: "color-mix(in srgb, var(--primary-color) 90%, black)",
						".text": {
							minWidth: 0,
							overflow: "hidden !important",
							whiteSpace: "nowrap !important",
							textOverflow: "ellipsis!important"
						}
					},
					'.tile[data-type="file"]:not([data-root])': {
						"&:hover": { background: "rgba(0,0,0,0.1)" },
						".text": { paddingRight: "24px" }
					}
				}),
				"scroll file-tree"
			)}
			onScroll={(event) => {
				const container = event.currentTarget;
				setViewport((current) => ({
					scrollTop: container.scrollTop,
					height: container.clientHeight === current.height
						? current.height
						: container.clientHeight
				}));
			}}>
			<div
				style={{
					position: "relative",
					height: rows.length * rowHeight,
					minHeight: rows.length === 0 ? rowHeight : undefined
				}}>
				{visibleRows.map((row, index) =>
					renderLibraryTreeRow(row, firstVisibleIndex + index, actions)
				)}
			</div>
		</ul>
	);
}

function flattenLibraryItems(items: LibraryItem[]): LibraryTreeRow[] {
	const rows: LibraryTreeRow[] = [];

	const appendItems = (entries: LibraryItem[], depth: number) => {
		const sortedItems = [...entries].sort((firstItem, secondItem) => {
			if (firstItem.type !== secondItem.type) return firstItem.type === "folder" ? -1 : 1;

			return firstItem.name.localeCompare(secondItem.name, undefined, {
				sensitivity: "base"
			});
		});

		for (const item of sortedItems) {
			rows.push({
				key: item.type + ":" + item.url,
				item,
				depth
			});

			if (item.type !== "folder" || item.isOpen !== true) continue;

			const children = item.children ?? [];
			if (children.length === 0) {
				rows.push({
					key: "empty:" + item.url,
					item: null,
					depth: depth + 1
				});
				continue;
			}

			appendItems(children, depth + 1);
		}
	};

	appendItems(items, 0);
	return rows;
}

function renderLibraryTreeRow(
	row: LibraryTreeRow,
	index: number,
	actions: LibraryTreeActions
): React.JSX.Element {
	const style: React.CSSProperties = {
		position: "absolute",
		top: index * rowHeight,
		left: 0,
		right: 0,
		height: rowHeight,
		minHeight: rowHeight,
		boxSizing: "border-box",
		paddingLeft: row.depth * 20,
		overflow: "hidden"
	};

	if (!row.item) {
		return (
			<li key={row.key} className="tile light" style={style}>
				<span
					style={{
						display: "flex",
						justifyContent: "center",
						alignItems: "center",
						width: "36px",
						height: "36px"
					}}>
					<Icon name="help" size="1rem" color="var(--color-warning)" />
				</span>
				<span className="text" style={{ color: "var(--primary-text-color)" }}>
					Empty
				</span>
			</li>
		);
	}

	const item = row.item;
	const isRoot = row.depth === 0;
	const isFolder = item.type === "folder";
	const isOpen = isFolder && item.isOpen === true;
	const iconClass = fileIcon.icon({
		name: item.name,
		kind: item.type,
		expanded: isOpen,
		isRoot
	});

	if (isFolder) {
		return (
			<div
				key={row.key}
				className="tile light"
				style={style}
				data-type="dir"
				{...(isRoot ? { "data-root": "" } : {})}
				data-url={item.url}
				data-name={item.name}
				role="button"
				tabIndex={0}
				aria-expanded={isOpen}
				onClick={() => actions.onToggleFolder(item.url)}
				onKeyDown={(event) => {
					if (event.key !== "Enter" && event.key !== " ") return;
					event.preventDefault();
					actions.onToggleFolder(item.url);
				}}
				onContextMenu={
					isRoot
						? undefined
						: (event) => handleChildContextMenu(event, item, actions)
				}>
				<span className={iconClass} />
				<span className="text" style={{ color: "var(--primary-text-color)" }}>
					{item.name}
				</span>
				{isRoot && (
					<LibraryItemActions
						item={item}
						onAddToQueue={actions.onAddToQueue}
						onRefreshFolder={actions.onRefreshFolder}
						onRemoveFromLibrary={actions.onRemoveFromLibrary}
					/>
				)}
				{!isRoot && <span className="tail" />}
			</div>
		);
	}

	return (
		<li
			key={row.key}
			className="tile light"
			style={style}
			data-url={item.url}
			data-name={item.name}
			data-type="file"
			{...(isRoot ? { "data-root": "" } : {})}
			title={item.url}
			onClick={
				isRoot
					? undefined
					: (event) => handleChildContextMenu(event, item, actions)
			}
			onContextMenu={
				isRoot
					? undefined
					: (event) => handleChildContextMenu(event, item, actions)
			}>
			<span className={iconClass} style={{ width: "36px", height: "36px" }} />
			<span className="text" style={{ color: "var(--primary-text-color)" }}>
				{item.name}
			</span>
			{isRoot && (
				<LibraryItemActions
					item={item}
					onAddToQueue={actions.onAddToQueue}
					onRefreshFolder={actions.onRefreshFolder}
					onRemoveFromLibrary={actions.onRemoveFromLibrary}
				/>
			)}
			{!isRoot && <span className="tail" />}
		</li>
	);
}

function handleChildContextMenu(
	event: React.MouseEvent<HTMLElement>,
	item: LibraryItem,
	actions: LibraryTreeActions
): void {
	event.preventDefault();
	event.stopPropagation();
	void showLibraryItemActionMenu({
		item,
		isRoot: false,
		onAddToQueue: actions.onAddToQueue,
		onRefreshFolder: actions.onRefreshFolder,
		onRemoveFromLibrary: actions.onRemoveFromLibrary
	});
}
