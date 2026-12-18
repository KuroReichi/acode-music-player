import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function readProjectSource(path) {
	return readFile(new URL("../" + path, import.meta.url), "utf8");
}

test("folder discovery does not stat or preload every audio file", async () => {
	const scanner = await readProjectSource("src/media/AudioScanner.ts");
	const library = await readProjectSource("src/database/MusicLibrary.ts");
	assert.doesNotMatch(scanner, /fileStatConcurrency|readFileFingerprint|\.stat\(\)/);
	assert.doesNotMatch(library, /scheduleLibraryPreload\(scanResult\.files\)/);
	assert.match(library, /buildLibraryTree\(url, scanResult\.directories, scanResult\.files\)/);
	assert.doesNotMatch(library, /countAudioFiles/);
});

test("Library tree preserves the original nested collapsible presentation", async () => {
	const source = await readProjectSource("src/interface/components/LibraryTree.tsx");
	assert.match(source, /className={clsx\("list collapsible", isOpen && "open"\)}/);
	assert.match(source, /const indentGuideClass = css/);
	assert.match(source, /isRootChild/);
	assert.match(source, /"scroll folder-content file-tree"/);
	assert.match(source, /position: "sticky"/);
	assert.match(source, /<LibraryTree\s+items={item\.children \?\? \[\]}/);
	assert.doesNotMatch(source, /rowHeight|flattenLibraryItems|ResizeObserver/);

	const route = await readProjectSource("src/interface/routes/MusicFolder.tsx");
	assert.doesNotMatch(route, /scanningFolderCount|Scanning music folder/);
	assert.doesNotMatch(route, /disabled={library\.isLoading}/);
});

test("Library persistence uses IndexedDB and migrates the previous local storage value", async () => {
	const storage = await readProjectSource("src/database/MusicLibraryStorage.ts");
	const library = await readProjectSource("src/database/MusicLibrary.ts");
	const context = await readProjectSource("src/context/lib/MusicLibraryContext.ts");
	assert.match(storage, /indexedDB\.open/);
	assert.match(storage, /objectStore\(objectStoreName\)\.put/);
	assert.match(library, /readMusicLibrary\(\)/);
	assert.match(library, /legacyLibraryStorageKey/);
	assert.match(context, /musicLibrary\.load\(\)/);
	assert.match(context, /publishLibraryItems\(items, libraryItemsRef, setLibraryItems\)/);
});

test("Queue promotes pending Library preload work and pins the asset before waiting", async () => {
	const source = await readProjectSource("src/media/AudioAssetCache.ts");
	const scheduleStart = source.indexOf("scheduleLibraryPreload(files");
	const queueStart = source.indexOf("async prepareQueueAsset");
	const queueEnd = source.indexOf("async acquireQueueAsset", queueStart);
	assert.ok(scheduleStart >= 0);
	assert.ok(queueStart > scheduleStart);
	assert.ok(queueEnd > queueStart);

	const scheduleMethod = source.slice(scheduleStart, queueStart);
	const queueMethod = source.slice(queueStart, queueEnd);
	const promotionIndex = queueMethod.indexOf("this.#libraryPreloadQueue.delete(cacheKey)");
	const leaseIndex = queueMethod.indexOf("entry.queueLeaseCount += 1");

	assert.ok(scheduleMethod.includes("this.#libraryPreloadQueue.has(cacheKey)"));
	assert.ok(scheduleMethod.includes("entry?.preparationPromise"));
	assert.ok(promotionIndex >= 0);
	assert.ok(leaseIndex > promotionIndex);
	assert.ok(queueMethod.includes("this.#playbackInFlightJoins += 1"));
	assert.ok(source.includes("await entry.preparationPromise"));
	assert.ok(source.includes("audioFileReads: this.#audioFileReads"));
	assert.ok(source.includes("playbackEvictions: this.#playbackEvictions"));
});

test("concurrent folder requests share one scan and late listeners receive a snapshot", async () => {
	const source = await readProjectSource("src/media/AudioScanner.ts");
	const wrapperStart = source.indexOf("export default function scanAudioFolder");
	const internalStart = source.indexOf("async function scanAudioFolderInternal", wrapperStart);
	assert.ok(wrapperStart >= 0);
	assert.ok(internalStart > wrapperStart);

	const wrapper = source.slice(wrapperStart, internalStart);
	assert.ok(wrapper.includes("activeFolderScans.get(scanKey)"));
	assert.ok(wrapper.includes("return existingScan.promise"));
	assert.ok(wrapper.includes("activeFolderScans.set(scanKey, sharedScan)"));
	assert.ok(wrapper.includes("createScanProgressSnapshot(existingScan)"));
	assert.ok(wrapper.includes("queueScanProgressListener"));
});

test("expanding a folder preserves warm cache while explicit refresh invalidates it", async () => {
	const source = await readProjectSource("src/database/MusicLibrary.ts");
	const toggleStart = source.indexOf("async toggleFolder");
	const refreshStart = source.indexOf("async refreshFolder", toggleStart);
	assert.ok(toggleStart >= 0);
	assert.ok(refreshStart > toggleStart);

	const toggleMethod = source.slice(toggleStart, refreshStart);
	const refreshMethod = source.slice(refreshStart);

	assert.doesNotMatch(toggleMethod, /invalidateMetadataForFolder/);
	assert.match(refreshMethod, /invalidateMetadataForFolder/);
});
