import React from "react";
import { css } from "@kuro/css";
import LibraryTree from "components/LibraryTree";
import MusicLibrary from "src/database/MusicLibrary";
import type { LibraryItem } from "src/types/LibraryItem";
import type { PageRegistration } from "src/types/PageDefinition";

const musicLibrary = new MusicLibrary();

export default (): PageRegistration => {
	return {
		page: {
			index: 2,
			label: "Library",
			icon: "library_music",
			component: (): React.JSX.Element => {
				const [libraryItems, setLibraryItems] = React.useState<LibraryItem[]>(() =>
					musicLibrary.load()
				);
				const libraryItemsRef = React.useRef(libraryItems);
				return (
					<div
						className={css({
							display: "flex",
							flexDirection: "column",
							minWidth: 0,
							boxSizing: "border-box",
							"> *": { width: "100%" },
							button: {
								appearance: "none",
								WebkitAppearance: "none",
								display: "flex",
								flexDirection: "row",
								gap: "0.5rem",
								justifyContent: "center",
								alignItems: "center",
								padding: "0.5rem",
								fontSize: "1rem",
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
							<h2>Library</h2>
							<div style={{ border: "0.1rem solid var(--border-color)" }} />
							<div
								className={css({
									display: "flex",
									flexDirection: "row",
									justifyContent: "space-between",
									alignItems: "center",
									color: "var(--button-text-color)"
								})}>
								<button
									onClick={() =>
										void addLibraryItem(
											"folder",
											libraryItemsRef,
											setLibraryItems
										)
									}>
									<i className="icon folder-add" />
									Add Folder
								</button>
								<button
									onClick={() =>
										void addLibraryItem(
											"file",
											libraryItemsRef,
											setLibraryItems
										)
									}>
									<i className="icon document-add" />
									Add File
								</button>
							</div>
						</div>
						{libraryItems.length === 0 ? (
							<ul className="scroll file-tree">
								<li className="tile light">No folders or files saved yet.</li>
							</ul>
						) : (
							<LibraryTree
								items={libraryItems}
								onToggleFolder={(folderUrl) =>
									toggleLibraryFolder(folderUrl, libraryItemsRef, setLibraryItems)
								}
							/>
						)}
					</div>
				);
			}
		}
	};
};

async function addLibraryItem(
	type: LibraryItem["type"],
	libraryItemsRef: React.RefObject<LibraryItem[]>,
	setLibraryItems: React.Dispatch<React.SetStateAction<LibraryItem[]>>
): Promise<void> {
	try {
		const selectedItem = await acode.fileBrowser(
			type,
			type === "folder" ? "Select a music folder" : "Select an audio file"
		);
		if (selectedItem.type !== type) return;

		const libraryItem =
			selectedItem.type === "folder"
				? await musicLibrary.createFolder(selectedItem.url, selectedItem.name)
				: selectedItem;
		const currentItems = libraryItemsRef.current;
		if (currentItems.some((item) => item.type === type && item.url === selectedItem.url))
			return;

		const nextItems = [...currentItems, libraryItem];
		musicLibrary.save(nextItems);
		libraryItemsRef.current = nextItems;
		setLibraryItems(nextItems);
	} catch (error) {
		console.error("Unable to add an item to the music library", error);
	}
}

function toggleLibraryFolder(
	folderUrl: string,
	libraryItemsRef: React.RefObject<LibraryItem[]>,
	setLibraryItems: React.Dispatch<React.SetStateAction<LibraryItem[]>>
): void {
	void musicLibrary
		.toggleFolder(libraryItemsRef.current, folderUrl)
		.then((nextItems) => {
			if (nextItems === libraryItemsRef.current) return;

			musicLibrary.save(nextItems);
			libraryItemsRef.current = nextItems;
			setLibraryItems(nextItems);
		})
		.catch((error) => {
			console.error("Unable to open music folder", folderUrl, error);
		});
}
