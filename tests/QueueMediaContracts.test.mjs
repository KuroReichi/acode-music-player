import assert from "node:assert/strict";
import test from "node:test";
import {
	getAudioFormat,
	isPlayableAudioFile,
	isSupportedAudioFile
} from "../src/media/AudioFormatRegistry.ts";
import mapWithConcurrency from "../src/media/AudioWork.ts";

test("recognizes the union of previously supported Library and Queue extensions", () => {
	for (const extension of [
		"3ga",
		"3gp",
		"aac",
		"aif",
		"aifc",
		"aiff",
		"alac",
		"amr",
		"ape",
		"au",
		"caf",
		"dff",
		"dsf",
		"flac",
		"m4a",
		"m4b",
		"m4p",
		"mid",
		"midi",
		"mka",
		"mp1",
		"mp2",
		"mp3",
		"mpc",
		"mpga",
		"oga",
		"ogg",
		"opus",
		"tta",
		"voc",
		"wav",
		"weba",
		"webm",
		"wma",
		"wv"
	]) {
		assert.equal(isSupportedAudioFile("track." + extension), true, extension);
	}
});

test("format matching is case-insensitive", () => {
	assert.equal(isSupportedAudioFile("TRACK.MP3"), true);
	assert.equal(isPlayableAudioFile("TRACK.MP3"), true);
});

test("metadata-only formats remain recognized but are excluded from playback Queue", () => {
	assert.equal(isSupportedAudioFile("track.ape"), true);
	assert.equal(isPlayableAudioFile("track.ape"), false);
	assert.equal(getAudioFormat("track.ape")?.playback, "metadata-only");
});

test("unsupported file types are rejected", () => {
	assert.equal(isSupportedAudioFile("cover.png"), false);
	assert.equal(isPlayableAudioFile("notes.txt"), false);
});

test("mapWithConcurrency preserves input order", async () => {
	const result = await mapWithConcurrency([30, 10, 20], 3, async (value) => {
		await new Promise((resolve) => setTimeout(resolve, value));
		return value * 2;
	});
	assert.deepEqual(result, [60, 20, 40]);
});

test("mapWithConcurrency respects its concurrency bound", async () => {
	let activeCount = 0;
	let maximumActiveCount = 0;
	await mapWithConcurrency(
		Array.from({ length: 12 }, (_, index) => index),
		3,
		async () => {
			activeCount += 1;
			maximumActiveCount = Math.max(maximumActiveCount, activeCount);
			await new Promise((resolve) => setTimeout(resolve, 2));
			activeCount -= 1;
		}
	);
	assert.equal(maximumActiveCount, 3);
});
