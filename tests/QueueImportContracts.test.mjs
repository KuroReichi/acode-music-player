import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const importBatchUrl = new URL("../src/context/lib/TrackImportBatch.ts", import.meta.url);

test("Queue ordering is resolved before the incremental import loop", async () => {
	const source = await readFile(importBatchUrl, "utf8");
	const orderingIndex = source.indexOf("await sortImportFiles(importableFiles");
	const importLoopIndex = source.indexOf("for (const file of filesInQueueOrder)");
	assert.ok(orderingIndex >= 0, "expected ordering phase");
	assert.ok(importLoopIndex > orderingIndex, "sorting must happen before audio preparation");
});

test("each prepared track is committed before the next import yields", async () => {
	const source = await readFile(importBatchUrl, "utf8");
	const loopStart = source.indexOf("for (const file of filesInQueueOrder)");
	const loopEnd = source.indexOf("if (!isImportActive(generation, state)) return;", loopStart);
	const importLoop = source.slice(loopStart, loopEnd);
	const appendIndex = importLoop.indexOf("state.setTracks(updatedTracks)");
	const yieldIndex = importLoop.indexOf("await yieldToEventLoop()");
	assert.ok(appendIndex >= 0, "each track should update Queue state");
	assert.ok(yieldIndex > appendIndex, "the loop must yield after committing the track");
	assert.ok(
		!source.includes("preparedTracks"),
		"the full batch must not be buffered for one render"
	);
});

test("Queue metadata ordering does not preload playback assets", async () => {
	const source = await readFile(
		new URL("../src/media/AudioAssetCache.ts", import.meta.url),
		"utf8"
	);
	const start = source.indexOf("async getFileMetadata");
	const end = source.indexOf("async preloadLibraryAsset", start);
	assert.ok(start >= 0);
	assert.ok(end > start);
	const method = source.slice(start, end);
	assert.match(method, /readAudioBytes\(resolvedFile\)/);
	assert.match(method, /parseAudioMetadata\(resolvedFile, audioBytes\)/);
	assert.doesNotMatch(method, /#getOrCreatePlaybackEntry|#ensureMetadataAndPlayback/);
});

test("Queue favorite actions use a supported icon for both states", async () => {
	const source = await readFile(
		new URL("../src/interface/components/QueueList.tsx", import.meta.url),
		"utf8"
	);
	assert.match(source, /value: "favorite",[\s\S]*?icon: "favorite"/);
	assert.doesNotMatch(source, /favorite_border/);
});

test("artwork seek fades instead of zooming and keeps its ripple across the full artwork", async () => {
	const source = await readFile(
		new URL("../src/interface/routes/Main.tsx", import.meta.url),
		"utf8"
	);
	assert.match(source, /artwork-seek-feedback-fade/);
	assert.match(source, /artwork-seek-ripple/);
	assert.match(source, /width: 68% !important/);
	assert.match(
		source,
		/left:\s*artworkSeekFeedback\.direction === "backward"\s*\?\s*"34%"\s*:\s*"66%"/
	);
	assert.doesNotMatch(source, /filter: blur\(3px\)|scale: 0\.9/);
});
