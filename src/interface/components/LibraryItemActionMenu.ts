import type { LibraryItem } from "src/types/LibraryItem";

interface LibraryItemActionMenuOptions {
	item: LibraryItem;
	isRoot: boolean;
	onAddToQueue: (item: LibraryItem) => void;
	onRefreshFolder: (folderUrl: string) => void;
	onRemoveFromLibrary: (item: LibraryItem) => void;
}

export default async function showLibraryItemActionMenu({
	item,
	isRoot,
	onAddToQueue,
	onRefreshFolder,
	onRemoveFromLibrary
}: LibraryItemActionMenuOptions): Promise<void> {
	const actions = [{ value: "queue", text: "Add to Queue", icon: "add" }];
	if (isRoot && item.type === "folder") {
		actions.push({ value: "refresh", text: "Refresh", icon: "autorenew" });
	}
	if (isRoot) {
		actions.push({ value: "delete", text: "Delete from Library", icon: "delete" });
	}

	try {
		const select = acode.require("select");
		const selectedAction = await select(item.name, actions);
		if (selectedAction === "queue") onAddToQueue(item);
		if (selectedAction === "refresh" && item.type === "folder") {
			onRefreshFolder(item.url);
		}
		if (selectedAction === "delete") onRemoveFromLibrary(item);
	} catch (error) {
		console.error("Unable to open music library item actions", error);
	}
}
