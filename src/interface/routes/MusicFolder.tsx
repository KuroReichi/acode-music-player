import React from "react";
import { css } from "@kuro/css";
import LibraryTree from "components/LibraryTree";
import { useMusicLibrary, useTracks } from "src/context";
import Icon from "@kuro/icon";
import type { PageRegistration } from "src/types/PageDefinition";

export default (): PageRegistration => {
	return {
		page: {
			index: 2,
			label: "Library",
			icon: "library_music",
			component: (): React.JSX.Element => {
				const library = useMusicLibrary();
				const tracks = useTracks();
				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							minHeight: 0,
							boxSizing: "border-box",
							"> *": { width: "100%" },
							button: {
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
							className={css({
								display: "flex",
								flexDirection: "column",
								boxSizing: "border-box",
								justifyContent: "center",
								alignItems: "center",
								padding: "1rem",
								gap: "0.75rem",
								"> *": { width: "100%" }
							})}>
							<h2
								style={{
									display: "flex",
									flexDirection: "row",
									alignItems: "center",
									gap: "0.5rem"
								}}>
								<Icon name="library_add" />
								Library
							</h2>
							<div
								className={css({
									display: "flex",
									flexDirection: "row",
									justifyContent: "flex-start",
									alignItems: "center",
									gap: "0.5rem",
									color: "var(--button-text-color)"
								})}>
								<button onClick={() => void library.addLibraryItem("folder")}>
									<i className="icon folder-add" />
									Add Folder
								</button>
								<button onClick={() => void library.addLibraryItem("file")}>
									<i className="icon document-add" />
									Add File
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
										void tracks.addFolderToQueue(item.url);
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
