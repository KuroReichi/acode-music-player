import assert from "node:assert/strict";
import test from "node:test";
import { createIconMorph, preloadIconMorph } from "../src/interface/icons/morph.ts";
import { ICON_PATHS } from "../src/interface/icons/registry.ts";

test("every bundled Material Symbol can interpolate through Flubber", () => {
	const entries = Object.entries(ICON_PATHS);
	assert.ok(entries.length > 30, "expected the full Material Symbols catalog");
	const target = ICON_PATHS.help ?? entries[0][1];

	for (const [name, path] of entries) {
		assert.match(path, /^[Mm]/, `invalid SVG path for ${name}`);
		let morph;
		try {
			morph = createIconMorph(path, target);
		} catch (error) {
			throw new Error(
				`Flubber failed for Material Symbol ${name}: ${error instanceof Error ? error.message : String(error)}; path=${path.slice(0, 260)}`
			);
		}
		assert.equal(morph(0), path, `invalid source endpoint for ${name}`);
		assert.equal(morph(1), target, `invalid target endpoint for ${name}`);

		const quarter = morph(0.25);
		const middle = morph(0.5);
		const threeQuarter = morph(0.75);
		for (const [progress, interpolated] of [
			[0.25, quarter],
			[0.5, middle],
			[0.75, threeQuarter]
		]) {
			assert.equal(
				typeof interpolated,
				"string",
				`invalid morph output at ${progress} for ${name}`
			);
			assert.ok(interpolated.length > 0, `empty morph output at ${progress} for ${name}`);
		}
		if (path !== target) {
			assert.notEqual(quarter, path, `morph did not leave the source shape for ${name}`);
			assert.notEqual(threeQuarter, target, `morph reached the target too early for ${name}`);
			assert.notEqual(quarter, threeQuarter, `morph did not progress for ${name}`);
		}
	}
});

test("Flubber supports icons with different subpath counts in both directions", () => {
	const single = ICON_PATHS.play_arrow;
	const multiple = ICON_PATHS.settings;
	assert.ok(single);
	assert.ok(multiple);

	for (const [from, to] of [
		[single, multiple],
		[multiple, single]
	]) {
		const morph = createIconMorph(from, to);
		assert.equal(typeof morph(0.5), "string");
		assert.equal(morph(0), from);
		assert.equal(morph(1), to);
		assert.notEqual(morph(0.25), from);
		assert.notEqual(morph(0.75), to);
	}
});

test("play and pause icons morph across their compound SVG paths", () => {
	const play = ICON_PATHS.play_arrow;
	const pause = ICON_PATHS.pause;
	assert.ok(play);
	assert.ok(pause);

	for (const [from, to] of [
		[play, pause],
		[pause, play]
	]) {
		const morph = createIconMorph(from, to);
		assert.equal(morph(0), from);
		assert.equal(morph(1), to);

		const quarter = morph(0.25);
		const middle = morph(0.5);
		const threeQuarter = morph(0.75);
		assert.notEqual(quarter, from);
		assert.notEqual(threeQuarter, to);
		assert.notEqual(quarter, threeQuarter);
		assert.ok((middle.match(/M/g) ?? []).length > 1, "expected compound paths during morph");
	}
});

test("preloaded play and pause morphs are reused on interaction", () => {
	const play = ICON_PATHS.play_arrow;
	const pause = ICON_PATHS.pause;
	assert.ok(play);
	assert.ok(pause);

	const preparedForward = preloadIconMorph(play, pause, 16);
	const preparedReverse = preloadIconMorph(pause, play, 16);
	assert.strictEqual(createIconMorph(play, pause, 16), preparedForward);
	assert.strictEqual(createIconMorph(pause, play, 16), preparedReverse);
});
