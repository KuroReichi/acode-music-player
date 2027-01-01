import assert from "node:assert/strict";
import test from "node:test";
import { createIconMorph } from "../src/interface/icons/morph.ts";
import { ICON_PATHS } from "../src/interface/icons/registry.ts";

test("every bundled Material Symbol can interpolate through Flubber", () => {
	const entries = Object.entries(ICON_PATHS);
	assert.ok(entries.length > 3500, "expected the full Material Symbols catalog");
	const target = ICON_PATHS.help ?? entries[0][1];

	for (const [name, path] of entries) {
		assert.match(path, /^[Mm]/, `invalid SVG path for ${name}`);
		let morph;
		try {
			morph = createIconMorph(path, target);
		} catch (error) {
			throw new Error(`Flubber failed for Material Symbol ${name}: ${error instanceof Error ? error.message : String(error)}; path=${path.slice(0, 260)}`);
		}
		for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
			const interpolated = morph(progress);
			assert.equal(typeof interpolated, "string", `invalid morph output for ${name}`);
			assert.ok(interpolated.length > 0, `empty morph output for ${name}`);
		}
	}
});

test("Flubber supports icons with different subpath counts in both directions", () => {
	const single = ICON_PATHS.play_arrow;
	const multiple = ICON_PATHS.settings;
	assert.ok(single);
	assert.ok(multiple);

	for (const [from, to] of [[single, multiple], [multiple, single]]) {
		const morph = createIconMorph(from, to);
		assert.equal(typeof morph(0.5), "string");
		assert.equal(morph(1), to);
	}
});
