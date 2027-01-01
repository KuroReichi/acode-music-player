import assert from "node:assert/strict";
import test from "node:test";
import { orderQueueEntries } from "../src/context/lib/QueueOrdering.ts";

const entries = [
	{ value: "b", title: "Track 10", artist: "Beta", modifiedDate: 100 },
	{ value: "a", title: "Track 2", artist: "Alpha", modifiedDate: 300 },
	{ value: "d", title: "Another", artist: "Alpha", modifiedDate: 200 },
	{ value: "c", title: "Unknown artist", artist: "", modifiedDate: 400 }
];

test("title ordering uses natural A-Z comparison", () => {
	assert.deepEqual(orderQueueEntries(entries, "title-asc"), ["d", "a", "b", "c"]);
});

test("title ordering supports reverse Z-A comparison", () => {
	assert.deepEqual(orderQueueEntries(entries, "title-desc"), ["c", "b", "a", "d"]);
});

test("artist ordering keeps unknown artists last in both directions", () => {
	assert.deepEqual(orderQueueEntries(entries, "artist-asc"), ["d", "a", "b", "c"]);
	assert.deepEqual(orderQueueEntries(entries, "artist-desc"), ["b", "d", "a", "c"]);
});

test("date ordering uses file modification time", () => {
	assert.deepEqual(orderQueueEntries(entries, "newest"), ["c", "a", "d", "b"]);
	assert.deepEqual(orderQueueEntries(entries, "oldest"), ["b", "d", "a", "c"]);
});

test("random ordering retains every unique entry", () => {
	const ordered = orderQueueEntries(entries, "random");
	assert.equal(ordered.length, entries.length);
	assert.deepEqual([...ordered].sort(), ["a", "b", "c", "d"]);
});
