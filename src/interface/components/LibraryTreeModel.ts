import type { LibraryItem } from "../../types/LibraryItem";

export interface VisibleLibraryItem {
	item: LibraryItem;
	depth: number;
	key: string;
}

export function flattenVisibleItems(items: LibraryItem[]): VisibleLibraryItem[] {
	const flattened: VisibleLibraryItem[] = [];
	const appendItems = (entries: LibraryItem[], depth: number, parentKey: string) => {
		for (const item of sortLibraryItems(entries)) {
			const key = parentKey
				? parentKey + "/" + item.type + ":" + item.url
				: item.type + ":" + item.url;
			flattened.push({ item, depth, key });
			if (item.type === "folder" && item.isOpen === true) {
				appendItems(item.children ?? [], depth + 1, key);
			}
		}
	};
	appendItems(items, 0, "");
	return flattened;
}

function sortLibraryItems(items: LibraryItem[]): LibraryItem[] {
	return [...items].sort((firstItem, secondItem) => {
		if (firstItem.type !== secondItem.type) return firstItem.type === "folder" ? -1 : 1;
		return firstItem.name.localeCompare(secondItem.name, undefined, { sensitivity: "base" });
	});
}
