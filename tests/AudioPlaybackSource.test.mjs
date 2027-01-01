import assert from "node:assert/strict";
import test from "node:test";
import { createAudioPlaybackSource } from "../src/media/AudioPlaybackSource.ts";

test("local playback reads audio only when requested and creates a correctly typed Blob URL", async () => {
	const bytes = new Uint8Array([1, 2, 3, 4]);
	let reads = 0;
	let createdBlob;
	const revoked = [];
	const source = await createAudioPlaybackSource(
		{ name: "track.mp3", url: "/storage/music/track.mp3" },
		async (url) => {
			reads += 1;
			assert.equal(url, "/storage/music/track.mp3");
			return bytes;
		},
		(blob) => {
			createdBlob = blob;
			return "blob:local-track";
		},
		(url) => revoked.push(url)
	);

	assert.equal(reads, 1);
	assert.equal(createdBlob.type, "audio/mpeg");
	assert.equal(createdBlob.size, bytes.byteLength);
	assert.equal(source.url, "blob:local-track");
	assert.equal(source.isObjectUrl, true);
	assert.deepEqual([...new Uint8Array(await createdBlob.arrayBuffer())], [...bytes]);

	source.release();
	source.release();
	assert.deepEqual(revoked, ["blob:local-track"]);
});

test("remote audio URLs do not allocate local Blob URLs", async () => {
	let readCount = 0;
	let createCount = 0;
	const source = await createAudioPlaybackSource(
		{ name: "stream.mp3", url: "https://example.test/stream.mp3" },
		async () => {
			readCount += 1;
			return new Uint8Array([1]);
		},
		() => {
			createCount += 1;
			return "blob:unexpected";
		}
	);

	assert.equal(source.url, "https://example.test/stream.mp3");
	assert.equal(source.isObjectUrl, false);
	assert.equal(readCount, 0);
	assert.equal(createCount, 0);
});

test("unsupported file data fails before allocating an object URL", async () => {
	let createCount = 0;
	await assert.rejects(
		createAudioPlaybackSource(
			{ name: "track.mp3", url: "/storage/music/track.mp3" },
			async () => ({ invalid: true }),
			() => {
				createCount += 1;
				return "blob:unexpected";
			}
		),
		/unsupported audio file data format/
	);
	assert.equal(createCount, 0);
});

test("empty audio files are rejected before allocating an object URL", async () => {
	let createCount = 0;
	await assert.rejects(
		createAudioPlaybackSource(
			{ name: "empty.mp3", url: "/storage/music/empty.mp3" },
			async () => new Uint8Array(),
			() => {
				createCount += 1;
				return "blob:unexpected";
			}
		),
		/selected audio file is empty/
	);
	assert.equal(createCount, 0);
});
