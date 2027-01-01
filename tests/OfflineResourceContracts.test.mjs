import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function readProjectSource(path) {
	return readFile(new URL("../" + path, import.meta.url), "utf8");
}

test("icons are bundled locally and do not load Iconify resources at runtime", async () => {
	const icon = await readProjectSource("src/interface/icons/index.tsx");
	const registry = await readProjectSource("src/interface/icons/registry.ts");
	assert.match(icon, /import \{ ICON_PATHS \} from "\.\/registry"/);
	assert.doesNotMatch(icon, /@iconify\/react|loadIcon|api\.iconify\.design|api2\.iconify\.design/);
	for (const name of [
		"play_arrow", "pause", "skip_previous", "skip_next", "repeat_one",
		"music_note_2", "search", "settings", "folder", "folder_open", "audio_file"
	]) {
		assert.ok(registry.includes(name + ":"), "Expected bundled icon path: " + name);
	}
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
	assert.equal(manifest.version, "1.1.0");
	assert.equal(packageData.version, "1.1.0");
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
	assert.match(readme, /toInternalUrl\(\)/);
	assert.match(readme, /Offline interface icons/);
	assert.match(readme, /does not retain a full audio Blob for every queued track/);
	assert.match(changelog, /1\.1\.0/);
	assert.match(changelog, /Offline icons/);
	assert.match(changelog, /AudioAssetCache\.clear\(\)/);
});
