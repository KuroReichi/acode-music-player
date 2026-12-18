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
								},
								"&:disabled": {
									opacity: 0.5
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
								flexDirection: "row",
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
									justifyContent: "flex-start",
									gap: "0.5rem"
								}}>
								<Icon name="newsstand" />
								Library
							</h2>
							<div
								style={{
									display: "flex",
									flexDirection: "row",
									alignItems: "center",
									justifyContent: "flex-end",
									gap: "0.5rem"
								}}>
								<button
									aria-label="Add Folder"
									disabled={library.isLoading}
									onClick={() => void library.addLibraryItem("folder")}>
									<i className="icon folder-add" />
									{orientation === "portrait" && <span>Add Folder</span>}
								</button>
								<button
									aria-label="Add File"
									disabled={library.isLoading}
									onClick={() => void library.addLibraryItem("file")}>
									<i className="icon document-add" />
									{orientation === "portrait" && <span>Add File</span>}
								</button>
							</div>
						</div>
						<div style={{ border: "0.1rem solid var(--border-color)" }} />
						{(library.isLoading || library.scanningFolderCount > 0) && (
							<div
								role="status"
								aria-live="polite"
								style={{
									padding: "0.6rem 1rem",
									color: "var(--secondary-text-color)",
									fontSize: "0.85rem"
								}}>
								{library.isLoading
									? "Loading saved Library..."
									: "Scanning music folder(s)..."}
							</div>
						)}
						{library.libraryItems.length === 0 ? (
							<div
								className={css({
									display: "flex",
									flexDirection: "column",
									flex: "1 1 auto",
									justifyContent: "center",
									alignItems: "center"
								})}>
								<span>
									{library.isLoading
										? "Loading Library..."
										: library.scanningFolderCount > 0
											? "Scanning selected folder..."
											: "No folders or files saved yet."}
								</span>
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
		return [{
			name: item.name,
			url: item.url,
			size: item.size,
			modifiedDate: item.modifiedDate,
			statResolved: item.statResolved === true
		}];
	}
	return (item.children ?? []).flatMap(collectLibraryAudioFiles);
}
