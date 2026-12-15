import React from "react";
import MusicLibrary from "src/database/MusicLibrary";
import type { LibraryItem } from "src/types/LibraryItem";

interface MusicLibraryContextValue {
	libraryItems: LibraryItem[];
	addLibraryItem: (type: LibraryItem["type"]) => Promise<void>;
	toggleLibraryFolder: (folderUrl: string) => Promise<void>;
	refreshLibraryFolder: (folderUrl: string) => Promise<void>;
	removeLibraryItem: (item: LibraryItem) => void;
}

const musicLibrary = new MusicLibrary();
const MusicLibraryContext = React.createContext<MusicLibraryContextValue | null>(null);

export function MusicLibraryProvider({
	children
}: {
	children: React.ReactNode;
}): React.JSX.Element {
	const value = useMusicLibraryState();
	return React.createElement(MusicLibraryContext.Provider, { value }, children);
}

export function useMusicLibrary(): MusicLibraryContextValue {
	const context = React.useContext(MusicLibraryContext);
	if (!context) throw new Error("useMusicLibrary must be used within MusicLibraryProvider");
	return context;
}

function useMusicLibraryState(): MusicLibraryContextValue {
	const [libraryItems, setLibraryItems] = React.useState<LibraryItem[]>(() =>
		musicLibrary.load()
	);
	const libraryItemsRef = React.useRef(libraryItems);
	libraryItemsRef.current = libraryItems;

	const addLibraryItem = React.useCallback(async (type: LibraryItem["type"]) => {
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
			if (currentItems.some((item) => item.type === type && item.url === selectedItem.url)) {
				return;
			}

			persistLibraryItems([...currentItems, libraryItem], libraryItemsRef, setLibraryItems);
		} catch (error) {
			console.error("Unable to add an item to the music library", error);
		}
	}, []);

	const toggleLibraryFolder = React.useCallback(async (folderUrl: string) => {
		try {
			const currentItems = libraryItemsRef.current;
			const nextItems = await musicLibrary.toggleFolder(currentItems, folderUrl);
			if (nextItems === currentItems) return;

			persistLibraryItems(nextItems, libraryItemsRef, setLibraryItems);
		} catch (error) {
			console.error("Unable to open music folder", folderUrl, error);
		}
	}, []);

	const refreshLibraryFolder = React.useCallback(async (folderUrl: string) => {
		try {
			const currentItems = libraryItemsRef.current;
			const nextItems = await musicLibrary.refreshFolder(currentItems, folderUrl);
			if (nextItems === currentItems) return;

			persistLibraryItems(nextItems, libraryItemsRef, setLibraryItems);
		} catch (error) {
			console.error("Unable to refresh music folder", folderUrl, error);
		}
	}, []);

	const removeLibraryItem = React.useCallback((item: LibraryItem) => {
		const currentItems = libraryItemsRef.current;
		const nextItems = currentItems.filter(
			(savedItem) => savedItem.type !== item.type || savedItem.url !== item.url
		);
		if (nextItems.length === currentItems.length) return;

		persistLibraryItems(nextItems, libraryItemsRef, setLibraryItems);
	}, []);

	return React.useMemo(
		() => ({
			libraryItems,
			addLibraryItem,
			toggleLibraryFolder,
			refreshLibraryFolder,
			removeLibraryItem
		}),
		[libraryItems, addLibraryItem, toggleLibraryFolder, refreshLibraryFolder, removeLibraryItem]
	);
}

function persistLibraryItems(
	items: LibraryItem[],
	libraryItemsRef: React.RefObject<LibraryItem[]>,
	setLibraryItems: React.Dispatch<React.SetStateAction<LibraryItem[]>>
): void {
	try {
		musicLibrary.save(items);
		libraryItemsRef.current = items;
		setLibraryItems(items);
	} catch (error) {
		console.error("Unable to save the music library", error);
	}
}
