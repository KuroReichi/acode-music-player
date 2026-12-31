import React from "react";
import { css } from "@kuro/css";
import LibraryTree from "components/LibraryTree";
import { useMusicLibrary, useTracks, useOrientation } from "src/context";
import Icon from "@kuro/icon";
import type { PageRegistration } from "src/types/PageDefinition";
import type { AudioFileReference } from "src/media/AudioFileReference";
import type { LibraryItem } from "src/types/LibraryItem";

type LibraryActionsMode = "full" | "icons" | "menu";

export default (): PageRegistration => {
	return {
		page: {
			index: 2,
			label: "Library",
			icon: "library_music",
			component: (): React.JSX.Element => {
				const library = useMusicLibrary();
				const tracks = useTracks();
				const [orientation] = useOrientation();
				const headerRef = React.useRef<HTMLDivElement>(null);
				const titleRef = React.useRef<HTMLHeadingElement>(null);
				const fullActionsMeasurementRef = React.useRef<HTMLDivElement>(null);
				const iconActionsMeasurementRef = React.useRef<HTMLDivElement>(null);
				const [actionsMode, setActionsMode] = React.useState<LibraryActionsMode>("full");

				React.useLayoutEffect(() => {
					const header = headerRef.current;
					const title = titleRef.current;
					const fullActionsMeasurement = fullActionsMeasurementRef.current;
					const iconActionsMeasurement = iconActionsMeasurementRef.current;
					if (!header || !title || !fullActionsMeasurement || !iconActionsMeasurement)
						return;

					const updateLayout = () => {
						const headerStyle = window.getComputedStyle(header);
						const titleStyle = window.getComputedStyle(title);
						const padding =
							parseFloat(headerStyle.paddingLeft) +
							parseFloat(headerStyle.paddingRight);
						const gap = parseFloat(headerStyle.columnGap) || 0;
						const minimumTitleWidth = parseFloat(titleStyle.minWidth) || 0;
						const availableActionsWidth =
							header.clientWidth - padding - gap - minimumTitleWidth;
						const fullActionsWidth =
							fullActionsMeasurement.getBoundingClientRect().width;
						const iconActionsWidth =
							iconActionsMeasurement.getBoundingClientRect().width;

						const nextMode: LibraryActionsMode =
							fullActionsWidth <= availableActionsWidth
								? "full"
								: iconActionsWidth <= availableActionsWidth
									? "icons"
									: "menu";

						setActionsMode((current) => (current === nextMode ? current : nextMode));
					};

					const resizeObserver = new ResizeObserver(updateLayout);
					resizeObserver.observe(header);
					resizeObserver.observe(title);
					resizeObserver.observe(fullActionsMeasurement);
					resizeObserver.observe(iconActionsMeasurement);
					updateLayout();

					return () => resizeObserver.disconnect();
				}, [orientation]);

				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							minHeight: 0,
							boxSizing: "border-box",
							"> *": { minWidth: 0 },
							button: {
								flex: "0 0 auto",
								minWidth: "max-content",
								whiteSpace: "nowrap",
								appearance: "none",
								WebkitAppearance: "none",
								display: "flex",
								flexDirection: "row",
								gap: "5.75px",
								justifyContent: "center",
								alignItems: "center",
								padding: "4px 6px",
								fontSize: "10.8px",
								"> i.icon": {
									width: "16px",
									height: "16px",
									fontSize: "16px",
									lineHeight: 1
								},
								color: "var(--button-text-color)",
								background: "var(--active-color)",
								border: "none",
								borderRadius: "4px",
								outline: "none",
								transitionProperty: "background",
								transitionDuration: "0.35s",
								transitionTimingFunction: "ease",
								"&:active": {
									background:
										"color-mix(in srgb, var(--secondary-color) 95%, var(--primary-text-color))"
								}
							},
							"*": {
								scrollbarWidth: "none",
								msOverflowStyle: "none"
							},
							"*::-webkit-scrollbar": {
								display: "none"
							},
							"*::-webkit-scrollbar-corner": {
								display: "none"
							}
						})}>
						<div
							ref={headerRef}
							className={css({
								display: "flex",
								flexDirection: "row",
								flexWrap: "nowrap",
								minWidth: 0,
								boxSizing: "border-box",
								justifyContent: "space-between",
								alignItems: "center",
								padding: "12px",
								gap: "12px",
								"> h2": {
									display: "flex",
									flex: "1 1 112px",
									width: "auto",
									minWidth: "104px",
									flexDirection: "row",
									alignItems: "center",
									justifyContent: "flex-start",
									gap: "8px",
									overflow: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis",
									"> svg": {
										flex: "0 0 auto",
										width: "20px",
										height: "20px"
									},
									"> span": {
										minWidth: 0,
										overflow: "hidden",
										textOverflow: "ellipsis"
									}
								}
							})}>
							<h2 ref={titleRef}>
								<Icon name="newsstand" />
								<span>Library</span>
							</h2>
							<div
								className={css({
									display: "flex",
									flex: "0 0 auto",
									flexDirection: "row",
									flexWrap: "nowrap",
									alignItems: "center",
									justifyContent: "flex-end",
									gap: "4px",
									width: "max-content",
									minWidth: 0
								})}>
								{actionsMode === "menu" ? (
									<button
										type="button"
										aria-label="Add to Library"
										title="Add to Library"
										onClick={() =>
											void showLibraryAddMenu(library.addLibraryItem)
										}>
										<i className="icon add" />
									</button>
								) : (
									<>
										<button
											aria-label="Add Folder"
											onClick={() => void library.addLibraryItem("folder")}>
											<i className="icon folder-add" />
											{actionsMode === "full" && <span>Add Folder</span>}
										</button>
										<button
											aria-label="Add File"
											onClick={() => void library.addLibraryItem("file")}>
											<i className="icon document-add" />
											{actionsMode === "full" && <span>Add File</span>}
										</button>
									</>
								)}
							</div>
							<div
								aria-hidden="true"
								className={css({
									position: "absolute",
									left: "-10000px",
									top: 0,
									display: "flex",
									flexDirection: "column",
									gap: "8px",
									visibility: "hidden",
									pointerEvents: "none"
								})}>
								<div
									ref={fullActionsMeasurementRef}
									className={css({
										display: "flex",
										flexDirection: "row",
										flexWrap: "nowrap",
										alignItems: "center",
										gap: "8px",
										width: "max-content"
									})}>
									<button
										type="button"
										tabIndex={-1}>
										<i className="icon folder-add" />
										<span>Add Folder</span>
									</button>
									<button
										type="button"
										tabIndex={-1}>
										<i className="icon document-add" />
										<span>Add File</span>
									</button>
								</div>
								<div
									ref={iconActionsMeasurementRef}
									className={css({
										display: "flex",
										flexDirection: "row",
										flexWrap: "nowrap",
										alignItems: "center",
										gap: "8px",
										width: "max-content"
									})}>
									<button
										type="button"
										tabIndex={-1}>
										<i className="icon folder-add" />
									</button>
									<button
										type="button"
										tabIndex={-1}>
										<i className="icon document-add" />
									</button>
								</div>
							</div>
						</div>
						<div style={{ border: "1px solid var(--border-color)" }} />
						{library.libraryItems.length === 0 ? (
							<div
								className={css({
									display: "flex",
									flexDirection: "column",
									flex: "1 1 auto",
									justifyContent: "center",
									alignItems: "center"
								})}>
								<span>No folders or files saved yet.</span>
							</div>
						) : (
							<LibraryTree
								items={library.libraryItems}
								onToggleFolder={(folderUrl) =>
									void library.toggleLibraryFolder(folderUrl)
								}
								onAddToQueue={(item) => {
									if (item.type === "folder") {
										const files = collectLibraryAudioFiles(item);
										if (item.isLoaded === true && files.length > 0) {
											void tracks.addFilesToQueue(files);
										} else {
											void tracks.addFolderToQueue(item.url);
										}
									} else {
										void tracks.addFileToQueue(item);
									}
								}}
								onRefreshFolder={(folderUrl) =>
									void library.refreshLibraryFolder(folderUrl)
								}
								onRemoveFromLibrary={library.removeLibraryItem}
							/>
						)}
					</div>
				);
			}
		}
	};
};

function collectLibraryAudioFiles(item: LibraryItem): AudioFileReference[] {
	if (item.type === "file") {
		return [
			{
				name: item.name,
				url: item.url,
				size: item.size,
				modifiedDate: item.modifiedDate,
				statResolved: item.statResolved === true
			}
		];
	}
	return (item.children ?? []).flatMap(collectLibraryAudioFiles);
}

async function showLibraryAddMenu(
	addLibraryItem: (type: "folder" | "file") => Promise<void>
): Promise<void> {
	try {
		const selectedAction = await acode.require("select")("Add to Library", [
			{ value: "folder", text: "Add Folder", icon: "folder-add" },
			{ value: "file", text: "Add File", icon: "document-add" }
		]);

		if (selectedAction === "folder" || selectedAction === "file") {
			await addLibraryItem(selectedAction);
		}
	} catch {
		// The selection dialog was dismissed.
	}
}
