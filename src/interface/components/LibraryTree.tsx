import React from "react";
import { css } from "@kuro/css";
import clsx from "clsx";
import Icon from "@kuro/icon";
import type { LibraryItem } from "src/types/LibraryItem";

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
}

export default function LibraryTree({
	items,
	isRoot = true,
	isRootChild = false,
	onToggleFolder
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
						'.tile[data-type="root"]': {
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
									data-type={isRoot ? "root" : "dir"}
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
									}}>
									<span className={iconClass} />
									<span
										className="text"
										style={{
											color: "var(--primary-text-color)"
										}}>
										{item.name}
									</span>
									{isRoot && (
										<span
											className={css({
												display: "flex",
												justifyContent: "center",
												alignItems: "center",
												width: "28px !important",
												height: "28px !important",
												marginRight: "4px",
												".icon": {
													borderRadius: "8px",
													fontSize: "1em",
													opacity: 0.55,
													width: "28px !important",
													height: "28px !important"
												}
											})}>
											<span
												className="icon more_vert more-actions"
												title="More"
												data-action="menu"
												onClick={(event) => {
													event.stopPropagation();
													const select = acode.require("select");
													select(item.name, [
														{
															"value": "refresh",
															"text": "Refresh",
															"icon": "autorenew"
														},
														{
															"value": "delete",
															"text": "Delete",
															"icon": "delete"
														}
													]);
												}}
											/>
										</span>
									)}
									{!isRoot && <span className="tail" />}
								</div>
								{isOpen && (
									<LibraryTree
										items={item.children ?? []}
										isRoot={false}
										isRootChild={isRoot}
										onToggleFolder={onToggleFolder}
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
							data-type={isRoot ? "root" : "file"}
							title={item.url}>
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
								<span
									className={css({
										display: "flex",
										justifyContent: "center",
										alignItems: "center",
										width: "28px !important",
										height: "28px !important",
										marginRight: "4px",
										".icon": {
											borderRadius: "8px",
											fontSize: "1em",
											opacity: 0.55,
											width: "28px !important",
											height: "28px !important"
										}
									})}>
									<span
										className="icon more_vert more-actions"
										title="More"
										data-action="menu"
										onClick={(event) => {
											event.stopPropagation();
											const select = acode.require("select");
											select(item.name, [
												{
													"value": "refresh",
													"text": "Refresh",
													"icon": "autorenew"
												},
												{
													"value": "delete",
													"text": "Delete",
													"icon": "delete"
												}
											]);
										}}
									/>
								</span>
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
