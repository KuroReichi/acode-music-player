import React from "react";
import { css } from "@kuro/css";
import LibraryTree from "components/LibraryTree";
import { useMusicLibrary, useTracks, useOrientation } from "src/context";
import Icon from "@kuro/icon";
import type { PageRegistration } from "src/types/PageDefinition";
import type { AudioFileReference } from "src/media/AudioFileReference";
import type { LibraryItem } from "src/types/LibraryItem";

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
				const measurementRef = React.useRef<HTMLDivElement>(null);
				const [compactActions, setCompactActions] = React.useState(false);

				React.useLayoutEffect(() => {
					const header = headerRef.current;
					const title = titleRef.current;
					const measurement = measurementRef.current;
					if (!header || !title || !measurement) return;

					const updateLayout = () => {
						const headerStyle = window.getComputedStyle(header);
						const titleStyle = window.getComputedStyle(title);
						const padding =
							parseFloat(headerStyle.paddingLeft) +
							parseFloat(headerStyle.paddingRight);
						const gap = parseFloat(headerStyle.columnGap) || 0;
						const minimumTitleWidth = parseFloat(titleStyle.minWidth) || 0;
						const fullActionsWidth = measurement.getBoundingClientRect().width;
						const requiredWidth =
							padding + gap + minimumTitleWidth + fullActionsWidth;
						const nextCompact =
							orientation === "portrait" && header.clientWidth < requiredWidth;
						setCompactActions((current) =>
							current === nextCompact ? current : nextCompact
						);
					};

					const resizeObserver = new ResizeObserver(updateLayout);
					resizeObserver.observe(header);
					resizeObserver.observe(title);
					resizeObserver.observe(measurement);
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
								gap: "0.4rem",
								justifyContent: "center",
								alignItems: "center",
								padding: "0.43rem",
								fontSize: "0.9rem",
								color: "var(--button-text-color)",
								background: "var(--active-color)",
								border: "none",
								borderRadius: "0.25rem",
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
								padding: "1rem",
								gap: "0.75rem",
								"> h2": {
									display: "flex",
									flex: "1 1 7rem",
									width: "auto",
									minWidth: "6.5rem",
									flexDirection: "row",
									alignItems: "center",
									justifyContent: "flex-start",
									gap: "0.5rem",
									overflow: "hidden",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis",
									"> svg": {
										flex: "0 0 auto",
										width: "1.25rem",
										height: "1.25rem"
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
									gap: "0.5rem",
									width: "max-content",
									minWidth: 0,
									overflow: "visible",
									overscrollBehaviorX: "contain",
									scrollbarWidth: "none",
									"&::-webkit-scrollbar": { display: "none" }
								})}>
								<button
									aria-label="Add Folder"
									onClick={() => void library.addLibraryItem("folder")}>
									<i className="icon folder-add" />
									{orientation === "portrait" && !compactActions && <span>Add Folder</span>}
								</button>
								<button
									aria-label="Add File"
									onClick={() => void library.addLibraryItem("file")}>
									<i className="icon document-add" />
									{orientation === "portrait" && !compactActions && <span>Add File</span>}
								</button>
							</div>
							<div
								ref={measurementRef}
								aria-hidden="true"
								className={css({
									position: "absolute",
									left: "-10000px",
									top: 0,
									display: "flex",
									flexDirection: "row",
									flexWrap: "nowrap",
									alignItems: "center",
									gap: "0.5rem",
									width: "max-content",
									visibility: "hidden",
									pointerEvents: "none"
								})}>
								<button type="button" tabIndex={-1}>
									<i className="icon folder-add" />
									<span>Add Folder</span>
								</button>
								<button type="button" tabIndex={-1}>
									<i className="icon document-add" />
									<span>Add File</span>
								</button>
							</div>
						</div>
						<div style={{ border: "0.1rem solid var(--border-color)" }} />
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
