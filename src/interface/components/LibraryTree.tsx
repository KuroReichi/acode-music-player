import React from "react";
import { css } from "@kuro/css";
import clsx from "clsx";
import Icon from "@kuro/icon";
import type { LibraryItem } from "src/types/LibraryItem";
import LibraryItemActions from "./LibraryItemActions";
import showLibraryItemActionMenu from "./LibraryItemActionMenu";

const fileIcon = acode.require("fileicons");
const indentGuideClass = css({
	position: "relative",
	"&::before": {
		content: '""',
		position: "absolute",
		top: 0,
		bottom: 0,
		left: "1.5rem",
		borderLeft: "1.5px solid var(--border-color)",
		pointerEvents: "none"
	}
});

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
	isRootChild = false,
	onToggleFolder,
	onAddToQueue,
	onRefreshFolder,
	onRemoveFromLibrary
}: LibraryTreeProps): React.JSX.Element {
	const sortedItems = sortLibraryItems(items);

	return (
		<ul
			className={clsx(
				isRoot &&
					css({
						overflowX: "hidden",
						overflowY: "scroll",
						width: "100%",
						height: "100%",
						".tile[data-root]": {
							zIndex: 100,
							display: "flex",
							position: "sticky",
							top: 0,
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
				isRootChild &&
					css({
						overflowX: "scroll",
						overflowY: "hidden",
						width: "100%"
					}),
				isRoot || isRootChild ? false : indentGuideClass,
				isRoot || isRootChild ? "scroll file-tree" : "scroll folder-content file-tree"
			)}>
			{items.length === 0 && !isRoot ? (
				<li className="tile light">
					<span
						style={{
							display: "flex",
							justifyContent: "center",
							alignItems: "center",
							width: "36px",
							height: "36px"
						}}>
						<Icon
							name="help"
							size="1rem"
							color="var(--color-warning)"
						/>
					</span>
					<span
						className="text"
						style={{
							color: "var(--primary-text-color)"
						}}>
						Empty
					</span>
				</li>
			) : (
				sortedItems.map((item) => {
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
								key={`${item.type}:${item.url}`}
								className={clsx("list collapsible", isOpen && "open")}>
								<div
									className="tile light"
									data-type="dir"
									{...(isRoot ? { "data-root": "" } : {})}
									data-url={item.url}
									data-name={item.name}
									role="button"
									tabIndex={0}
									aria-expanded={isOpen}
									onClick={() => onToggleFolder(item.url)}
									onKeyDown={(event) => {
										if (event.key !== "Enter" && event.key !== " ") return;
										event.preventDefault();
										onToggleFolder(item.url);
									}}
									onContextMenu={
										isRoot
											? undefined
											: (event) =>
													handleChildContextMenu(
														event,
														item,
														onAddToQueue,
														onRefreshFolder,
														onRemoveFromLibrary
													)
									}>
									<span className={iconClass} />
									<span
										className="text"
										style={{
											color: "var(--primary-text-color)"
										}}>
										{item.name}
									</span>
									{isRoot && (
										<LibraryItemActions
											item={item}
											onAddToQueue={onAddToQueue}
											onRefreshFolder={onRefreshFolder}
											onRemoveFromLibrary={onRemoveFromLibrary}
										/>
									)}
									{!isRoot && <span className="tail" />}
								</div>
								{isOpen && (
									<LibraryTree
										items={item.children ?? []}
										isRoot={false}
										isRootChild={isRoot}
										onToggleFolder={onToggleFolder}
										onAddToQueue={onAddToQueue}
										onRefreshFolder={onRefreshFolder}
										onRemoveFromLibrary={onRemoveFromLibrary}
									/>
								)}
							</div>
						);
					}

					return (
						<li
							key={`${item.type}:${item.url}`}
							className={clsx("tile", "light")}
							data-url={item.url}
							data-name={item.name}
							data-type="file"
							{...(isRoot ? { "data-root": "" } : {})}
							title={item.url}
							onClick={
								isRoot
									? undefined
									: (event) =>
											handleChildContextMenu(
												event,
												item,
												onAddToQueue,
												onRefreshFolder,
												onRemoveFromLibrary
											)
							}
							onContextMenu={
								isRoot
									? undefined
									: (event) =>
											handleChildContextMenu(
												event,
												item,
												onAddToQueue,
												onRefreshFolder,
												onRemoveFromLibrary
											)
							}>
							<span
								className={iconClass}
								style={{
									width: "36px",
									height: "36px"
								}}
							/>
							<span
								className="text"
								style={{
									color: "var(--primary-text-color)"
								}}>
								{item.name}
							</span>
							{isRoot && (
								<LibraryItemActions
									item={item}
									onAddToQueue={onAddToQueue}
									onRefreshFolder={onRefreshFolder}
									onRemoveFromLibrary={onRemoveFromLibrary}
								/>
							)}
							{!isRoot && <span className="tail" />}
						</li>
					);
				})
			)}
		</ul>
	);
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
