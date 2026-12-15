import type { LibraryItem } from "src/types/LibraryItem";
import Database from "./index";

const libraryDatabaseKey = "music-library";
const legacyLibraryStorageKey = "music-player:library:v1";
const audioExtensions = new Set([
	".3ga",
	".aac",
	".aif",
	".aifc",
	".aiff",
	".alac",
	".amr",
	".ape",
	".au",
	".caf",
	".dff",
	".dsf",
	".flac",
	".m4a",
	".m4b",
	".m4p",
	".mid",
	".midi",
	".mka",
	".mp3",
	".mpc",
	".oga",
	".ogg",
	".opus",
	".mp1",
	".mp2",
	".mpga",
	".tta",
	".voc",
	".wav",
	".weba",
	".wma",
	".wv"
]);

interface FolderScanResult {
	item: LibraryItem | null;
	audioCount: number;
	errorCount: number;
	excluded: boolean;
}

interface FolderScanState {
	rootItem: LibraryItem;
	visitedUrls: Set<string>;
	excludedFolders: string[];
	audioCount: number;
	errorCount: number;
	onProgress?: (item: LibraryItem) => void;
}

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

	isAudioFile(name: string): boolean {
		const extensionIndex = name.lastIndexOf(".");
		return extensionIndex >= 0 && audioExtensions.has(name.slice(extensionIndex).toLowerCase());
	}

	async scanFolder(
		url: string,
		name: string,
		onProgress?: (item: LibraryItem) => void
	): Promise<FolderScanResult> {
		const excludedFolders = this.#getExcludedFolders();
		if (this.#isExcluded(url, excludedFolders)) {
			return { item: null, audioCount: 0, errorCount: 0, excluded: true };
		}

		const rootItem: LibraryItem = {
			name,
			type: "folder",
			url,
			children: [],
			isOpen: false,
			isLoaded: false
		};
		const state: FolderScanState = {
			rootItem,
			visitedUrls: new Set<string>(),
			excludedFolders,
			audioCount: 0,
			errorCount: 0,
			onProgress
		};

		await this.#scanFolderNode(rootItem, state);
		return {
			item: state.audioCount > 0 ? rootItem : null,
			audioCount: state.audioCount,
			errorCount: state.errorCount,
			excluded: false
		};
	}

	async toggleFolder(items: LibraryItem[], url: string): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		if (folder.isOpen !== true && folder.isLoaded !== true) {
			const result = await this.scanFolder(folder.url, folder.name);
			if (!result.item) return this.#removeFolder(items, url);

			const loadedFolder = this.#preserveFolderStates(result.item, folder);
			return this.#replaceFolder(items, url, { ...loadedFolder, isOpen: true });
		}

		return this.#setFolderOpen(items, url, folder.isOpen !== true);
	}

	async refreshFolder(items: LibraryItem[], url: string): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		const result = await this.scanFolder(folder.url, folder.name);
		if (!result.item) return this.#removeFolder(items, url);

		return this.#replaceFolder(items, url, this.#preserveFolderStates(result.item, folder));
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
				const children = this.#normalizeLibraryItems(item.children);
				const isLoaded =
					typeof item.isLoaded === "boolean" ? item.isLoaded : Array.isArray(item.children);
				if (isLoaded && children.length === 0) return [];

				return [
					{
						name: item.name,
						type: "folder",
						url: item.url,
						children,
						isOpen: item.isOpen === true,
						isLoaded
					}
				];
			}

			return this.isAudioFile(item.name)
				? [{ name: item.name, type: "file", url: item.url }]
				: [];
		});
	}

	async #scanFolderNode(item: LibraryItem, state: FolderScanState): Promise<void> {
		if (state.visitedUrls.has(item.url)) return;
		state.visitedUrls.add(item.url);
		const errorCountBefore = state.errorCount;

		let entries: Acode.File[];
		try {
			entries = await acode.fsOperation(item.url).lsDir();
		} catch (error) {
			state.errorCount++;
			item.isLoaded = false;
			console.error("Unable to scan music folder", item.url, error);
			return;
		}

		for (const entry of entries) {
			if (entry.isLink) continue;

			if (entry.isDirectory) {
				if (this.#isExcluded(entry.url, state.excludedFolders)) continue;

				const childFolder: LibraryItem = {
					name: entry.name,
					type: "folder",
					url: entry.url,
					children: [],
					isOpen: false,
					isLoaded: false
				};
				const audioCountBefore = state.audioCount;
				item.children?.push(childFolder);
				await this.#scanFolderNode(childFolder, state);
				if (state.audioCount === audioCountBefore) {
					item.children = item.children?.filter((child) => child.url !== childFolder.url);
				}
			} else if (entry.isFile && this.isAudioFile(entry.name)) {
				item.children?.push({ name: entry.name, type: "file", url: entry.url });
				state.audioCount++;
				state.onProgress?.(cloneLibraryItem(state.rootItem));
				await yieldToEventLoop();
			}
		}

		item.isLoaded = state.errorCount === errorCountBefore;
	}

	#getExcludedFolders(): string[] {
		try {
			const value: unknown = acode.require("settings").get("excludeFolders");
			if (typeof value === "string") {
				return value.split(/[\r\n,]+/).map(normalizePath).filter(Boolean);
			}
			if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) {
				return value.map(normalizePath).filter(Boolean);
			}
			console.warn("Acode folder exclusions have an unsupported format");
		} catch (error) {
			console.warn("Unable to read Acode folder exclusions", error);
		}

		return [];
	}

	#isExcluded(url: string, exclusions: string[]): boolean {
		const normalizedUrl = normalizePath(url);
		const path = normalizedUrl.replace(/^[a-z][a-z\d+.-]*:\/\//i, "");
		const finalSegment = path.split("/").filter(Boolean).pop() ?? "";
		const candidates = [normalizedUrl, path, finalSegment, normalizedUrl + "/", path + "/"];
		return exclusions.some((exclusion) =>
			candidates.some((candidate) => globMatches(exclusion, candidate))
		);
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

	#preserveFolderStates(item: LibraryItem, previous: LibraryItem): LibraryItem {
		if (item.type !== "folder" || previous.type !== "folder") return item;

		return {
			...item,
			isOpen: previous.isOpen === true,
			children: (item.children ?? []).map((child) => {
				if (child.type !== "folder") return child;
				const previousChild = this.#findFolder(previous.children ?? [], child.url);
				return previousChild ? this.#preserveFolderStates(child, previousChild) : child;
			})
		};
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

	#removeFolder(items: LibraryItem[], url: string): LibraryItem[] {
		return items.flatMap((item) => {
			if (item.type !== "folder") return [item];
			if (item.url === url) return [];

			const children = this.#removeFolder(item.children ?? [], url);
			if (item.isLoaded === true && children.length === 0) return [];
			return [{ ...item, children }];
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

function cloneLibraryItem(item: LibraryItem): LibraryItem {
	return item.type === "folder"
		? { ...item, children: (item.children ?? []).map(cloneLibraryItem) }
		: { ...item };
}

function normalizePath(path: string): string {
	return path.trim().replace(/\\/g, "/").replace(/\/+$/g, "");
}

function globMatches(pattern: string, value: string): boolean {
	let expression = "^";
	for (let index = 0; index < pattern.length; index++) {
		const character = pattern[index];
		if (character === "*" && pattern[index + 1] === "*") {
			if (pattern[index + 2] === "/") {
				expression += "(?:.*/)?";
				index += 2;
			} else {
				expression += ".*";
				index++;
			}
		} else if (character === "*") {
			expression += "[^/]*";
		} else if (character === "?") {
			expression += "[^/]";
		} else {
			expression += "\\^$+().|{}[]".includes(character) ? "\\" + character : character;
		}
	}
	return new RegExp(expression + "$").test(value);
}

function yieldToEventLoop(): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, 0));
}
