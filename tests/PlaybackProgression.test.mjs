import test from "node:test";
import assert from "node:assert/strict";
import {
	createShuffleCycle,
	getProgressionDecision
} from "../src/context/lib/PlaybackProgression.ts";

test("shuffle-only-unplayed visits each track once before starting a new cycle", () => {
	const trackIds = ["a", "b", "c", "d", "e"];
	let currentTrackId = "a";
	let cycle = createShuffleCycle(trackIds, currentTrackId);
	const played = [currentTrackId];

	for (let index = 0; index < trackIds.length - 1; index += 1) {
		const decision = getProgressionDecision(
			trackIds,
			currentTrackId,
			1,
			true,
			cycle,
			true,
			true
		);
		assert.ok(decision.trackId);
		assert.equal(played.includes(decision.trackId), false);
		played.push(decision.trackId);
		currentTrackId = decision.trackId;
		cycle = decision.shuffleCycle;
	}

	assert.deepEqual([...new Set(played)].sort(), [...trackIds].sort());
	const nextCycle = getProgressionDecision(
		trackIds,
		currentTrackId,
		1,
		true,
		cycle,
		true,
		true
	);
	assert.ok(nextCycle.trackId);
	assert.notEqual(nextCycle.trackId, currentTrackId);
});

test("shuffle can choose any track except the one currently playing when cycle restriction is disabled", () => {
	const trackIds = ["a", "b", "c"];
	let currentTrackId = "a";

	for (let index = 0; index < 40; index += 1) {
		const decision = getProgressionDecision(
			trackIds,
			currentTrackId,
			1,
			true,
			{ trackIds: [], currentIndex: -1 },
			true,
			false
		);
		assert.ok(decision.trackId);
		assert.notEqual(decision.trackId, currentTrackId);
		currentTrackId = decision.trackId;
	}

});

test("linear playback remains ordered when shuffle is disabled", () => {
	const decision = getProgressionDecision(
		["a", "b", "c"],
		"b",
		1,
		false,
		{ trackIds: [], currentIndex: -1 },
		false
	);
	assert.equal(decision.trackId, "c");
});
