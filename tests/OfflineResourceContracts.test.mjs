import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function readProjectSource(path) {
	return readFile(new URL("../" + path, import.meta.url), "utf8");
}

test("Material Symbols metadata generates a complete offline SVG registry", async () => {
	const icon = await readProjectSource("src/interface/icons/index.tsx");
	const morph = await readProjectSource("src/interface/icons/morph.ts");
	const audioPlayer = await readProjectSource("src/context/lib/AudioPlayer.ts");
	const registry = await readProjectSource("src/interface/icons/registry.ts");
	const generator = await readProjectSource("scripts/generate-icons.mjs");
	assert.ok(icon.includes('import { ICON_PATHS } from "./registry"'));
	assert.ok(icon.includes("createIconMorph"));
	assert.ok(icon.includes('viewBox="0 -960 960 960"'));
	assert.ok(!icon.includes("@iconify/react"));
	assert.ok(!icon.includes("api.iconify.design"));
	assert.ok(!icon.includes("api2.iconify.design"));
	assert.ok(generator.includes("@material-symbols-svg/metadata"));
	const filledWeight600 = generator.indexOf("data.rounded?.fill?.w600");
	const outlinedWeight600 = generator.indexOf("data.rounded?.outline?.w600");
	assert.ok(filledWeight600 >= 0, "expected rounded filled weight-600 icon paths");
	assert.ok(outlinedWeight600 > filledWeight600, "filled weight-600 paths must take priority");
	assert.ok(icon.includes('setAttribute("fill-rule", "nonzero")'));
	assert.match(icon, /React\.useLayoutEffect/);
	assert.match(icon, /window\.requestAnimationFrame/);
	assert.match(icon, /svg\.style\.opacity/);
	assert.match(icon, /Icon morph fallback/);
	assert.match(icon, /if \(!morph\) element\.setAttribute\("d", targetPath\)/);
	assert.match(icon, /restoreStyles\(\)/);
	assert.match(icon, /<path ref=\{pathRef\} \/>/);
	assert.doesNotMatch(icon, /<path[^>]+\sd=\{/);
	assert.match(icon, /duration = 320/);
	assert.match(icon, /preloadIconMorph\(playPath, pausePath, maxSegmentLength\)/);
	assert.match(icon, /preloadIconMorph\(pausePath, playPath, maxSegmentLength\)/);
	assert.match(morph, /const morphCache = new Map/);
	assert.match(morph, /maxSegmentLength = 16/);
	assert.match(audioPlayer, /setIsPlaying\(false\);\n\s*audio\.pause\(\)/);
	assert.match(audioPlayer, /setIsPlaying\(true\);\n\s*void resumePlayback\(\)/);
	assert.ok(registry.includes("export const ICON_PATHS"));
	assert.ok(
		(registry.match(/": "/g) ?? []).length > 30,
		"expected the complete Material Symbols path registry"
	);
	for (const name of [
		"play_arrow",
		"pause",
		"skip_previous",
		"skip_next",
		"repeat_one",
		"music_note_2",
		"search",
		"settings",
		"folder",
		"folder_open",
		"audio_file",
		"favorite",
		"keyboard_arrow_up",
		"keyboard_arrow_down",
		"play_circle",
		"gesture",
		"queue_music",
		"arrow_back",
		"chevron_right",
		"restart_alt"
	]) {
		assert.ok(
			registry.includes(JSON.stringify(name) + ":"),
			"Expected bundled icon path: " + name
		);
	}
});

test("Settings uses breadcrumbs as the only page navigation header", async () => {
	const settings = await readProjectSource("src/interface/routes/Settings.tsx");
	assert.match(
		settings,
		/<nav\s+className=\{styles\.breadcrumb\}\s+aria-label="Settings navigation">/
	);
	assert.match(settings, /aria-current="page">Settings/);
	assert.match(
		settings,
		/<button[\s\S]*?onClick=\{\(\) => setActivePage\(null\)\}[\s\S]*?>\s*Settings\s*<\/button>/
	);
	assert.doesNotMatch(settings, /styles\.header|<header className=\{styles\.header\}>/);
	assert.doesNotMatch(settings, /Back to Settings/);
});

test("Library file-icons integration is guarded and has a local fallback", async () => {
	const library = await readProjectSource("src/interface/components/LibraryTree.tsx");
	assert.match(library, /function resolveFileIconsApi/);
	assert.match(library, /try \{/);
	assert.match(library, /catch \{/);
	assert.match(library, /getLibraryIconClass/);
	assert.match(library, /name="audio_file"/);
	assert.match(library, /name=\{isOpen \? "folder_open" : "folder"\}/);
});

test("manifest and package versions match the supported Acode API floor", async () => {
	const manifest = JSON.parse(await readProjectSource("plugin.json"));
	const packageData = JSON.parse(await readProjectSource("package.json"));
	assert.equal(manifest.version, "1.1.2");
	assert.equal(packageData.version, "1.1.2");
	assert.equal(manifest.minVersionCode, 1029);
	assert.equal("@iconify/react" in packageData.devDependencies, false);
});

test("plugin unmount releases the audio asset cache", async () => {
	const main = await readProjectSource("src/main.ts");
	const cache = await readProjectSource("src/media/AudioAssetCache.ts");
	assert.match(main, /audioAssetCache\.clear\(\)/);
	assert.match(cache, /clear\(\): void/);
	assert.match(cache, /this.#generation \+= 1/);
	assert.match(cache, /this.#libraryPreloadQueue\.clear\(\)/);
});

test("Floating Player stays below Acode modal layers", async () => {
	const styles = await readProjectSource("src/interface/windows/FloatingPlayerStyles.ts");
	assert.match(styles, /z-index: 200 !important/);
	assert.doesNotMatch(styles, /z-index: 10000/);
});

test("README and changelog document the offline and resource-management changes", async () => {
	const readme = await readProjectSource("readme.md");
	const changelog = await readProjectSource("changelogs.md");
	assert.match(readme, /Blob URL/);
	assert.match(readme, /Offline Material Symbols/);
	assert.match(readme, /Queue preparation stores only file references/);
	assert.match(readme, /Version 1\.1.2/);
	assert.match(changelog, /^# 1\.1.2/);
	assert.match(changelog, /1\.1\.1/);
	assert.match(changelog, /1\.1\.1/);
	assert.match(changelog, /1\.1\.1/);
});
