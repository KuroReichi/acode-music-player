import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import AudioAssetCache from "../src/media/AudioAssetCache.ts";
import scanAudioFolder from "../src/media/AudioScanner.ts";

function createWavBytes() {
	const buffer = new ArrayBuffer(44);
	const view = new DataView(buffer);
	const writeText = (offset, value) => {
		for (let index = 0; index < value.length; index += 1) {
			view.setUint8(offset + index, value.charCodeAt(index));
		}
	};

	writeText(0, "RIFF");
	view.setUint32(4, 36, true);
	writeText(8, "WAVE");
	writeText(12, "fmt ");
	view.setUint32(16, 16, true);
	view.setUint16(20, 1, true);
	view.setUint16(22, 1, true);
	view.setUint32(24, 44100, true);
	view.setUint32(28, 88200, true);
	view.setUint16(32, 2, true);
	view.setUint16(34, 16, true);
	writeText(36, "data");
	view.setUint32(40, 0, true);
	return new Uint8Array(buffer);
}

function installAcode(readFileHandler, listDirectory = async () => [], statHandler = async () => ({
	size: 44,
	modifiedDate: 1
})) {
	const previousAcode = globalThis.acode;
	globalThis.acode = {
		require: (name) => {
			if (name === "settings") return { get: () => [] };
			throw new Error("Unexpected Acode module: " + name);
		},
		fsOperation: (url) => ({
			stat: async () => statHandler(url),
			lsDir: async () => listDirectory(url),
			readFile: async () => readFileHandler(url)
		})
	};

	return () => {
		if (previousAcode === undefined) delete globalThis.acode;
		else globalThis.acode = previousAcode;
	};
}

function createFile(name, url) {
	return {
		name,
		url,
		size: 44,
		modifiedDate: 1,
		statResolved: true
	};
}

test("Queue joins active Library preload and promotes a queued preload", async () => {
	let releaseFirstRead;
	let markFirstReadStarted;
	const firstReadGate = new Promise((resolve) => {
		releaseFirstRead = resolve;
	});
	const firstReadStarted = new Promise((resolve) => {
		markFirstReadStarted = resolve;
	});
	const readCounts = new Map();
	const firstFile = createFile("first.wav", "file:///music/first.wav");
	const secondFile = createFile("second.wav", "file:///music/second.wav");
	const restoreAcode = installAcode(async (url) => {
		readCounts.set(url, (readCounts.get(url) ?? 0) + 1);
		if (url === firstFile.url) {
			markFirstReadStarted();
			await firstReadGate;
		}
		return createWavBytes();
	});

	try {
		const cache = new AudioAssetCache({
			maxPlaybackBytes: 1024,
			maxPlaybackEntries: 16,
			metadataConcurrency: 1,
			sourcePreparationConcurrency: 1
		});

		cache.scheduleLibraryPreload([firstFile, secondFile]);
		await firstReadStarted;
		assert.equal(cache.getStats().libraryPreloadPending, 1);

		cache.scheduleLibraryPreload([firstFile, secondFile]);
		const secondQueuePromise = cache.prepareQueueAsset(secondFile);
		const firstQueuePromise = cache.prepareQueueAsset(firstFile);
		releaseFirstRead();

		const [secondAsset, firstAsset] = await Promise.all([
			secondQueuePromise,
			firstQueuePromise
		]);

		assert.equal(readCounts.get(firstFile.url), 1);
		assert.equal(readCounts.get(secondFile.url), 1);
		assert.equal(cache.getStats().audioFileReads, 2);
		assert.equal(cache.getStats().playbackInFlightJoins, 1);
		assert.equal(cache.getStats().libraryPreloadPending, 0);

		firstAsset.lease.release();
		secondAsset.lease.release();
	} finally {
		releaseFirstRead?.();
		restoreAcode();
	}
});

test("an evicted Library Blob is read again when Queue needs it", async () => {
	const readCounts = new Map();
	const fileA = createFile("a.wav", "file:///music/a.wav");
	const fileB = createFile("b.wav", "file:///music/b.wav");
	const restoreAcode = installAcode(async (url) => {
		readCounts.set(url, (readCounts.get(url) ?? 0) + 1);
		return createWavBytes();
	});

	try {
		const cache = new AudioAssetCache({
			maxPlaybackBytes: 44,
			maxPlaybackEntries: 16
		});

		await cache.preloadLibraryAsset(fileA);
		await cache.preloadLibraryAsset(fileB);
		assert.equal(cache.getStats().playbackEvictions, 1);

		const preparedAsset = await cache.prepareQueueAsset(fileA);
		assert.equal(readCounts.get(fileA.url), 2);
		assert.equal(cache.getStats().queuePinnedBlobBytes, 44);
		preparedAsset.lease.release();
	} finally {
		restoreAcode();
	}
});

test("concurrent requests for one folder share the active directory scan", async () => {
	let releaseStat;
	let markStatStarted;
	const statGate = new Promise((resolve) => {
		releaseStat = resolve;
	});
	const statStarted = new Promise((resolve) => {
		markStatStarted = resolve;
	});
	let directoryReadCount = 0;
	const rootUrl = "file:///music";
	const audioFile = {
		name: "track.wav",
		url: "file:///music/track.wav",
		isFile: true,
		isDirectory: false,
		isLink: false
	};
	const restoreAcode = installAcode(
		async () => createWavBytes(),
		async () => {
			directoryReadCount += 1;
			return [audioFile];
		},
		async () => {
			markStatStarted();
			await statGate;
			return { size: 44, modifiedDate: 1 };
		}
	);

	try {
		const firstScan = scanAudioFolder(rootUrl);
		await statStarted;
		const lateProgress = [];
		const secondScan = scanAudioFolder(rootUrl, {
			onProgress: (progress) => {
				lateProgress.push(progress);
			}
		});
		releaseStat();

		const [firstResult, secondResult] = await Promise.all([firstScan, secondScan]);
		assert.equal(directoryReadCount, 1);
		assert.equal(firstResult.files.length, 1);
		assert.equal(secondResult.files.length, 1);
		assert.ok(lateProgress.some((progress) => progress.files.length === 1));
	} finally {
		releaseStat?.();
		restoreAcode();
	}
});

test("Library scan progress publishes the tree before scheduling preload", async () => {
	const source = await readFile(
		new URL("../src/database/MusicLibrary.ts", import.meta.url),
		"utf8"
	);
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
