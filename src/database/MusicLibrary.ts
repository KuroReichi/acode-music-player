import type { LibraryItem } from "src/types/LibraryItem";
import Database from "./index";

const libraryDatabaseKey = "music-library";
const legacyLibraryStorageKey = "music-player:library:v1";

export default class MusicLibrary {
	#database = new Database();

	load(): LibraryItem[] {
		try {
			const savedItems = this.#database.get(libraryDatabaseKey)?.data;
			if (Array.isArray(savedItems)) return this.#normalizeLibraryItems(savedItems);

			const legacyItems = localStorage.getItem(legacyLibraryStorageKey);
			if (!legacyItems) return [];

			const migratedItems = this.#normalizeLibraryItems(JSON.parse(legacyItems));
			this.save(migratedItems);
			return migratedItems;
		} catch (error) {
			console.error("Unable to load the saved music library", error);
			return [];
		}
	}

	save(items: LibraryItem[]): void {
		this.#database.set(libraryDatabaseKey, items);
	}

	async createFolder(url: string, name: string): Promise<LibraryItem> {
		return this.#readFolderTree(url, name, new Set<string>());
	}

	async toggleFolder(items: LibraryItem[], url: string): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		if (folder.isOpen !== true && folder.isLoaded !== true) {
			const loadedFolder = await this.#readFolderTree(
				folder.url,
				folder.name,
				new Set<string>()
			);
			return this.#replaceFolder(items, url, { ...loadedFolder, isOpen: true });
		}

		return this.#setFolderOpen(items, url, folder.isOpen !== true);
	}

	async refreshFolder(items: LibraryItem[], url: string): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		const refreshedFolder = await this.#readFolderTree(
			folder.url,
			folder.name,
			new Set<string>()
		);
		return this.#replaceFolder(items, url, {
			...refreshedFolder,
			isOpen: folder.isOpen === true
		});
	}

	#normalizeLibraryItems(value: unknown): LibraryItem[] {
		if (!Array.isArray(value)) return [];

		return value.flatMap((entry): LibraryItem[] => {
			if (typeof entry !== "object" || entry === null) return [];

			const item = entry as Partial<LibraryItem>;
			if (
				typeof item.name !== "string" ||
				typeof item.url !== "string" ||
				(item.type !== "file" && item.type !== "folder")
			) {
				return [];
			}

			if (item.type === "folder") {
				return [
					{
						name: item.name,
						type: "folder",
						url: item.url,
						children: this.#normalizeLibraryItems(item.children),
						isOpen: item.isOpen === true,
						isLoaded:
							typeof item.isLoaded === "boolean"
								? item.isLoaded
								: Array.isArray(item.children)
					}
				];
			}

			return [{ name: item.name, type: "file", url: item.url }];
		});
	}

	async #readFolderTree(
		url: string,
		name: string,
		visitedUrls: Set<string>
	): Promise<LibraryItem> {
		if (visitedUrls.has(url)) {
			return { name, type: "folder", url, children: [], isOpen: false, isLoaded: true };
		}

		visitedUrls.add(url);
		const children: LibraryItem[] = [];
		const entries = await acode.fsOperation(url).lsDir();

		for (const entry of entries) {
			if (entry.isLink) continue;

			if (entry.isDirectory) {
				try {
					children.push(await this.#readFolderTree(entry.url, entry.name, visitedUrls));
				} catch (error) {
					console.error("Unable to scan nested music folder", entry.url, error);
					children.push({
						name: entry.name,
						type: "folder",
						url: entry.url,
						children: [],
						isOpen: false,
						isLoaded: false
					});
				}
			} else if (entry.isFile) {
				children.push({ name: entry.name, type: "file", url: entry.url });
			}
		}

		return { name, type: "folder", url, children, isOpen: false, isLoaded: true };
	}

	#findFolder(items: LibraryItem[], url: string): LibraryItem | null {
		for (const item of items) {
			if (item.type !== "folder") continue;
			if (item.url === url) return item;

			const nestedFolder = this.#findFolder(item.children ?? [], url);
			if (nestedFolder) return nestedFolder;
		}

		return null;
	}

	#replaceFolder(items: LibraryItem[], url: string, replacement: LibraryItem): LibraryItem[] {
		return items.map((item) => {
			if (item.type !== "folder") return item;
			if (item.url === url) return replacement;

			return {
				...item,
				children: this.#replaceFolder(item.children ?? [], url, replacement)
			};
		});
	}

	#setFolderOpen(items: LibraryItem[], url: string, isOpen: boolean): LibraryItem[] {
		return items.map((item) => {
			if (item.type !== "folder") return item;
			if (item.url === url) return { ...item, isOpen };

			return {
				...item,
				children: this.#setFolderOpen(item.children ?? [], url, isOpen)
			};
		});
	}
}
