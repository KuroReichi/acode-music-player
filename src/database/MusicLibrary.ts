import { audioAssetCache } from "src/media/AudioAssetCache";
import type { AudioFileReference } from "src/media/AudioFileReference";
import { normalizeAudioFileUrl } from "src/media/AudioFileReference";
import { isSupportedAudioFile } from "src/media/AudioFormatRegistry";
import scanAudioFolder from "src/media/AudioScanner";
import type { AudioScanDirectory } from "src/media/AudioScanner";
import type { LibraryItem } from "src/types/LibraryItem";
import Database from "./index";
import { readMusicLibrary, writeMusicLibrary } from "./MusicLibraryStorage";

const libraryDatabaseKey = "music-library";
const legacyLibraryStorageKey = "music-player:library:v1";

interface FolderScanResult {
	item: LibraryItem | null;
	audioCount: number;
	errorCount: number;
	excluded: boolean;
}

export default class MusicLibrary {
	#database = new Database();
	#saveQueue: Promise<void> = Promise.resolve();

	async load(): Promise<LibraryItem[]> {
		try {
			const storedItems = await readMusicLibrary();
			if (Array.isArray(storedItems)) return this.#normalizeLibraryItems(storedItems);
		} catch (error) {
			console.warn("Unable to read the IndexedDB music library; using legacy storage", error);
		}

		try {
			const savedItems = this.#database.get(libraryDatabaseKey)?.data;
			if (Array.isArray(savedItems)) {
				const migratedItems = this.#normalizeLibraryItems(savedItems);
				await this.save(migratedItems);
				return migratedItems;
			}

			const legacyItems = localStorage.getItem(legacyLibraryStorageKey);
			if (!legacyItems) return [];

			const migratedItems = this.#normalizeLibraryItems(JSON.parse(legacyItems));
			await this.save(migratedItems);
			return migratedItems;
		} catch (error) {
			console.error("Unable to load the saved music library", error);
			return [];
		}
	}

	save(items: LibraryItem[]): Promise<void> {
		const saveTask = this.#saveQueue
			.catch(() => undefined)
			.then(async () => {
				try {
					await writeMusicLibrary(items);
				} catch (error) {
					console.warn(
						"Unable to write the IndexedDB music library; using legacy storage",
						error
					);
					this.#database.set(libraryDatabaseKey, items);
				}
			});
		this.#saveQueue = saveTask;
		return saveTask;
	}

	isAudioFile(name: string): boolean {
		return isSupportedAudioFile(name);
	}

	async scanFolder(url: string, name: string): Promise<FolderScanResult> {
		const scanResult = await scanAudioFolder(url, { folderName: name });
		if (scanResult.excluded) {
			return { item: null, audioCount: 0, errorCount: 0, excluded: true };
		}

		return {
			item: buildLibraryTree(url, scanResult.directories, scanResult.files),
			audioCount: scanResult.files.length,
			errorCount: scanResult.scanErrorCount,
			excluded: false
		};
	}

	async toggleFolder(
		items: LibraryItem[],
		url: string,
		getLatestItems: () => LibraryItem[] = () => items
	): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		if (folder.isOpen !== true && folder.isLoaded !== true) {
			const result = await this.scanFolder(folder.url, folder.name);
			const latestItems = getLatestItems();
			const latestFolder = this.#findFolder(latestItems, url);
			if (!latestFolder) return latestItems;
			if (!result.item) return this.#removeFolder(latestItems, url);

			const loadedFolder = this.#preserveFolderStates(result.item, latestFolder);
			return this.#replaceFolder(latestItems, url, { ...loadedFolder, isOpen: true });
		}

		const latestItems = getLatestItems();
		const latestFolder = this.#findFolder(latestItems, url);
		if (!latestFolder) return latestItems;
		return this.#setFolderOpen(latestItems, url, latestFolder.isOpen !== true);
	}

	async refreshFolder(
		items: LibraryItem[],
		url: string,
		getLatestItems: () => LibraryItem[] = () => items
	): Promise<LibraryItem[]> {
		const folder = this.#findFolder(items, url);
		if (!folder) return items;

		audioAssetCache.invalidateMetadataForFolder(folder.url);
		const result = await this.scanFolder(folder.url, folder.name);
		const latestItems = getLatestItems();
		const latestFolder = this.#findFolder(latestItems, url);
		if (!latestFolder) return latestItems;
		if (!result.item) return this.#removeFolder(latestItems, url);

		return this.#replaceFolder(
			latestItems,
			url,
			this.#preserveFolderStates(result.item, latestFolder)
		);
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
					typeof item.isLoaded === "boolean"
						? item.isLoaded
						: Array.isArray(item.children);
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
				? [
						{
							name: item.name,
							type: "file",
							url: item.url,
							size: Number.isFinite(item.size) ? item.size : undefined,
							modifiedDate: Number.isFinite(item.modifiedDate)
								? item.modifiedDate
								: undefined,
							statResolved: item.statResolved === true || Number.isFinite(item.size)
						}
					]
				: [];
		});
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

function buildLibraryTree(
	rootUrl: string,
	directories: Iterable<AudioScanDirectory>,
	files: Iterable<AudioFileReference>
): LibraryItem | null {
	const foldersByUrl = new Map<string, LibraryItem>();
	const directoryList = Array.from(directories);
	const foldersWithAudio = new Set<string>();

	for (const directory of directoryList) {
		foldersByUrl.set(normalizeAudioFileUrl(directory.url), {
			name: directory.name,
			type: "folder",
			url: directory.url,
			children: [],
			isOpen: false,
			isLoaded: directory.isLoaded
		});
	}

	for (const file of files) {
		const parentKey = normalizeAudioFileUrl(file.parentUrl ?? rootUrl);
		const parentFolder = foldersByUrl.get(parentKey);
		if (!parentFolder) continue;

		parentFolder.children?.push({
			name: file.name,
			type: "file",
			url: file.url,
			size: file.size,
			modifiedDate: file.modifiedDate,
			statResolved: file.statResolved === true
		});
		foldersWithAudio.add(parentKey);
	}

	for (const directory of directoryList.slice(1).reverse()) {
		const directoryKey = normalizeAudioFileUrl(directory.url);
		if (!foldersWithAudio.has(directoryKey)) continue;

		const childFolder = foldersByUrl.get(directoryKey);
		const parentKey = directory.parentUrl ? normalizeAudioFileUrl(directory.parentUrl) : null;
		const parentFolder = parentKey ? foldersByUrl.get(parentKey) : undefined;
		if (!childFolder || !parentFolder || !parentKey) continue;

		parentFolder.children?.push(childFolder);
		foldersWithAudio.add(parentKey);
	}

	const rootKey = normalizeAudioFileUrl(rootUrl);
	const rootFolder = foldersByUrl.get(rootKey);
	return rootFolder && foldersWithAudio.has(rootKey) ? rootFolder : null;
}
