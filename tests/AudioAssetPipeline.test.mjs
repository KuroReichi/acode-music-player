import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function readProjectSource(path) {
	return readFile(new URL("../" + path, import.meta.url), "utf8");
}

test("Library scan progress publishes the tree before scheduling preload", async () => {
	const source = await readProjectSource("src/database/MusicLibrary.ts");
	const callbackStart = source.indexOf("onProgress: (progress) =>");
	assert.notEqual(callbackStart, -1);
	const callbackEnd = source.indexOf("\n\t\t\t}\n\t\t});", callbackStart);
	assert.notEqual(callbackEnd, -1);

	const callback = source.slice(callbackStart, callbackEnd);
	const publishIndex = callback.indexOf("onProgress?.(progressItem)");
	const preloadIndex = callback.indexOf("audioAssetCache.scheduleLibraryPreload(progress.files)");

	assert.ok(publishIndex >= 0);
	assert.ok(preloadIndex > publishIndex);
	assert.doesNotMatch(callback, /\bawait\b/);
	assert.doesNotMatch(source, /await mapWithConcurrency/);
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
