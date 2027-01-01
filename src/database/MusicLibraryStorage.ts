import type { LibraryItem } from "src/types/LibraryItem";

const databaseName = "kuro-music-player";
const databaseVersion = 1;
const objectStoreName = "libraries";
const storageKey = "music-library";

let databasePromise: Promise<IDBDatabase> | null = null;

export async function readMusicLibrary(): Promise<unknown | null> {
	const database = await openDatabase();

	return new Promise((resolve, reject) => {
		const transaction = database.transaction(objectStoreName, "readonly");
		const request = transaction.objectStore(objectStoreName).get(storageKey);

		request.onsuccess = () => resolve(request.result ?? null);
		request.onerror = () =>
			reject(request.error ?? new Error("Unable to read the music library."));
		transaction.onabort = () =>
			reject(transaction.error ?? new Error("The music library read was aborted."));
	});
}

export async function writeMusicLibrary(items: LibraryItem[]): Promise<void> {
	const database = await openDatabase();

	return new Promise((resolve, reject) => {
		const transaction = database.transaction(objectStoreName, "readwrite");
		transaction.objectStore(objectStoreName).put(items, storageKey);
		transaction.oncomplete = () => resolve();
		transaction.onerror = () =>
			reject(transaction.error ?? new Error("Unable to save the music library."));
		transaction.onabort = () =>
			reject(transaction.error ?? new Error("The music library save was aborted."));
	});
}

function openDatabase(): Promise<IDBDatabase> {
	if (typeof indexedDB === "undefined") {
		return Promise.reject(new Error("IndexedDB is unavailable in this WebView."));
	}
	if (databasePromise) return databasePromise;

	const openingPromise = new Promise<IDBDatabase>((resolve, reject) => {
		const request = indexedDB.open(databaseName, databaseVersion);

		request.onupgradeneeded = () => {
			const database = request.result;
			if (!database.objectStoreNames.contains(objectStoreName)) {
				database.createObjectStore(objectStoreName);
			}
		};
		request.onsuccess = () => {
			request.result.onversionchange = () => request.result.close();
			resolve(request.result);
		};
		request.onerror = () =>
			reject(request.error ?? new Error("Unable to open the music library database."));
	});
	const resolvedPromise = openingPromise.catch((error: unknown) => {
		databasePromise = null;
		throw error;
	});
	databasePromise = resolvedPromise;
	return resolvedPromise;
}
