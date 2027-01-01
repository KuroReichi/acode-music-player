import React from "react";
import { audioAssetCache } from "src/media/AudioAssetCache";
import MusicLibrary from "src/database/MusicLibrary";
import type { LibraryItem } from "src/types/LibraryItem";

interface MusicLibraryContextValue {
	libraryItems: LibraryItem[];
	isLoading: boolean;
	scanningFolderCount: number;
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
	const [libraryItems, setLibraryItems] = React.useState<LibraryItem[]>([]);
	const [isLoading, setIsLoading] = React.useState(true);
	const [scanningFolders, setScanningFolders] = React.useState<Set<string>>(() => new Set());
	const libraryItemsRef = React.useRef(libraryItems);
	const isLoadingRef = React.useRef(true);
	const folderMutationQueueRef = React.useRef(new Map<string, Promise<void>>());
	libraryItemsRef.current = libraryItems;

	React.useEffect(() => {
		let isActive = true;

		void musicLibrary
			.load()
			.then((items) => {
				if (!isActive) return;
				libraryItemsRef.current = items;
				setLibraryItems(items);
			})
			.catch((error) => {
				console.error("Unable to initialize the music library", error);
			})
			.finally(() => {
				if (!isActive) return;
				isLoadingRef.current = false;
				setIsLoading(false);
			});

		return () => {
			isActive = false;
		};
	}, []);

	const addLibraryItem = React.useCallback(async (type: LibraryItem["type"]) => {
		if (isLoadingRef.current) return;

		try {
			const selectedItem = await acode.fileBrowser(
				type,
				type === "folder" ? "Select a music folder" : "Select an audio file"
			);
			if (selectedItem.type !== type) return;

			const currentItems = libraryItemsRef.current;
			if (currentItems.some((item) => item.type === type && item.url === selectedItem.url)) {
				return;
			}

			if (selectedItem.type === "file") {
				if (!musicLibrary.isAudioFile(selectedItem.name)) {
					acode.pushNotification(
						"Unsupported file",
						"Only supported audio files can be added to the library.",
						{ type: "warning" }
					);
					return;
				}

				const fileReference = await audioAssetCache.getFileReference(selectedItem);
				const latestItems = libraryItemsRef.current;
				if (
					latestItems.some(
						(item) => item.type === "file" && item.url === selectedItem.url
					)
				) {
					return;
				}

				audioAssetCache.scheduleLibraryPreload([fileReference]);
				commitLibraryItems(
					[
						...latestItems,
						{
							...selectedItem,
							size: fileReference.size,
							modifiedDate: fileReference.modifiedDate,
							statResolved: true
						}
					],
					libraryItemsRef,
					setLibraryItems
				);
				return;
			}

			setScanningFolders((current) => {
				const nextFolders = new Set(current);
				nextFolders.add(selectedItem.url);
				return nextFolders;
			});

			try {
				const scanResult = await musicLibrary.scanFolder(
					selectedItem.url,
					selectedItem.name
				);
				const latestItems = libraryItemsRef.current;
				const nextItems = scanResult.item
					? replaceLibraryRoot(latestItems, scanResult.item)
					: removeLibraryRoot(latestItems, "folder", selectedItem.url);
				commitLibraryItems(nextItems, libraryItemsRef, setLibraryItems);

				if (scanResult.excluded) {
					acode.pushNotification(
						"Folder excluded",
						"Acode's folder-exclusion setting excludes this folder.",
						{ type: "warning" }
					);
				} else if (scanResult.errorCount > 0) {
					const directoryLabel =
						scanResult.errorCount === 1 ? "directory" : "directories";
					const audioMessage =
						scanResult.audioCount > 0
							? " " +
								scanResult.audioCount +
								" audio " +
								(scanResult.audioCount === 1 ? "file was" : "files were") +
								" found."
							: "";
					acode.pushNotification(
						"Folder scan incomplete",
						scanResult.errorCount +
							" " +
							directoryLabel +
							" could not be read." +
							audioMessage,
						{ type: "warning" }
					);
				} else if (scanResult.audioCount === 0) {
					acode.pushNotification(
						"No audio files found",
						"No audio files were found in " + selectedItem.name + ".",
						{ type: "info" }
					);
				} else {
					acode.pushNotification(
						"Folder added",
						"Added " +
							scanResult.audioCount +
							" audio " +
							(scanResult.audioCount === 1 ? "file" : "files") +
							" from " +
							selectedItem.name +
							".",
						{ type: "success" }
					);
				}
			} catch (error) {
				console.error("Unable to scan selected music folder", selectedItem.url, error);
				publishLibraryItems(
					removeLibraryRoot(libraryItemsRef.current, "folder", selectedItem.url),
					libraryItemsRef,
					setLibraryItems
				);
				acode.pushNotification(
					"Unable to scan folder",
					"Check folder access and try again.",
					{ type: "error" }
				);
			} finally {
				setScanningFolders((current) => {
					const nextFolders = new Set(current);
					nextFolders.delete(selectedItem.url);
					return nextFolders;
				});
			}
		} catch (error) {
			console.error("Unable to add an item to the music library", error);
		}
	}, []);

	const runFolderMutation = React.useCallback(
		async (
			folderUrl: string,
			mutation: (
				items: LibraryItem[],
				getLatestItems: () => LibraryItem[]
			) => Promise<LibraryItem[]>
		): Promise<void> => {
			const mutationQueue = folderMutationQueueRef.current;
			const previousMutation = mutationQueue.get(folderUrl) ?? Promise.resolve();
			const currentMutation = previousMutation
				.catch(() => undefined)
				.then(async () => {
					const currentItems = libraryItemsRef.current;
					const nextItems = await mutation(currentItems, () => libraryItemsRef.current);
					const latestItems = libraryItemsRef.current;
					if (nextItems !== latestItems) {
						commitLibraryItems(nextItems, libraryItemsRef, setLibraryItems);
					}
				});

			mutationQueue.set(folderUrl, currentMutation);
			try {
				await currentMutation;
			} finally {
				if (mutationQueue.get(folderUrl) === currentMutation) {
					mutationQueue.delete(folderUrl);
				}
			}
		},
		[]
	);

	const toggleLibraryFolder = React.useCallback(
		async (folderUrl: string) => {
			try {
				await runFolderMutation(folderUrl, (items, getLatestItems) =>
					musicLibrary.toggleFolder(items, folderUrl, getLatestItems)
				);
			} catch (error) {
				console.error("Unable to open music folder", folderUrl, error);
			}
		},
		[runFolderMutation]
	);

	const refreshLibraryFolder = React.useCallback(
		async (folderUrl: string) => {
			try {
				await runFolderMutation(folderUrl, (items, getLatestItems) =>
					musicLibrary.refreshFolder(items, folderUrl, getLatestItems)
				);
			} catch (error) {
				console.error("Unable to refresh music folder", folderUrl, error);
			}
		},
		[runFolderMutation]
	);

	const removeLibraryItem = React.useCallback((item: LibraryItem) => {
		const currentItems = libraryItemsRef.current;
		const nextItems = currentItems.filter(
			(savedItem) => savedItem.type !== item.type || savedItem.url !== item.url
		);
		if (nextItems.length === currentItems.length) return;

		commitLibraryItems(nextItems, libraryItemsRef, setLibraryItems);
	}, []);

	const scanningFolderCount = scanningFolders.size;

	return React.useMemo(
		() => ({
			libraryItems,
			isLoading,
			scanningFolderCount,
			addLibraryItem,
			toggleLibraryFolder,
			refreshLibraryFolder,
			removeLibraryItem
		}),
		[
			libraryItems,
			isLoading,
			scanningFolderCount,
			addLibraryItem,
			toggleLibraryFolder,
			refreshLibraryFolder,
			removeLibraryItem
		]
	);
}

function commitLibraryItems(
	items: LibraryItem[],
	libraryItemsRef: React.RefObject<LibraryItem[]>,
	setLibraryItems: React.Dispatch<React.SetStateAction<LibraryItem[]>>
): void {
	publishLibraryItems(items, libraryItemsRef, setLibraryItems);
	void musicLibrary.save(items).catch((error) => {
		console.error("Unable to save the music library", error);
	});
}

function publishLibraryItems(
	items: LibraryItem[],
	libraryItemsRef: React.RefObject<LibraryItem[]>,
	setLibraryItems: React.Dispatch<React.SetStateAction<LibraryItem[]>>
): void {
	libraryItemsRef.current = items;
	setLibraryItems(items);
}

function replaceLibraryRoot(items: LibraryItem[], replacement: LibraryItem): LibraryItem[] {
	const matchingIndex = items.findIndex(
		(item) => item.type === replacement.type && item.url === replacement.url
	);
	if (matchingIndex < 0) return [...items, replacement];
	return items.map((item, index) => (index === matchingIndex ? replacement : item));
}

function removeLibraryRoot(
	items: LibraryItem[],
	type: LibraryItem["type"],
	url: string
): LibraryItem[] {
	return items.filter((item) => item.type !== type || item.url !== url);
}
