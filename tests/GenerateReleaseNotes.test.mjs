import assert from "node:assert/strict";
import test from "node:test";
import {
	extractVersionChangelog,
	generateReleaseNotes,
	parseCommitLog,
	renderCommitNotes
} from "../scripts/generate-release-notes.mjs";

test("all fixes are retained, including commits with the same or empty scope", () => {
	const commits = [
		"1111111\tfix: repair playback start",
		"2222222\tfix: restore offline icon rendering",
		"3333333\tfix(audio): prevent source interruption",
		"4444444\thotfix(audio): release stale playback URL"
	].join("\n");

	const notes = renderCommitNotes(parseCommitLog(commits), "1.1.2");
	assert.equal((notes.match(/^- .*$/gm) || []).length, 4);
	assert.match(notes, /repair playback start/);
	assert.match(notes, /restore offline icon rendering/);
	assert.match(notes, /prevent source interruption/);
	assert.match(notes, /release stale playback URL/);
});

test("Conventional Commit scopes and breaking markers are preserved", () => {
	const commits = parseCommitLog(
		[
			"abcdef0123456789\tfeat(settings)!: replace page navigation",
			"abcdef1123456789\tperf(queue): reduce scan work",
			"abcdef2123456789\tUpdate release workflow"
		].join("\n")
	);

	const notes = renderCommitNotes(commits);
	assert.match(notes, /\*\*settings:\*\* replace page navigation \*\*\(BREAKING\)\*\*/);
	assert.match(notes, /\*\*queue:\*\* reduce scan work/);
	assert.match(notes, /Other Changes/);
	assert.match(notes, /Update release workflow/);
});

test("version changelog extraction selects only the requested release section", () => {
	const changelog = [
		"# 1.1.2 — Responsive playback",
		"",
		"## Playback",
		"",
		"- Keep every playback fix.",
		"",
		"---",
		"",
		"# 1.1.1 — Offline assets",
		"",
		"- Previous release details."
	].join("\n");

	assert.equal(
		extractVersionChangelog(changelog, "1.1.2"),
		"# 1.1.2 — Responsive playback\n\n## Playback\n\n- Keep every playback fix."
	);
	assert.equal(extractVersionChangelog(changelog, "1.1.0"), null);
});

test("first release of a version uses its curated changelog section", () => {
	const notes = generateReleaseNotes({
		version: "1.1.2",
		mode: "changelog",
		commitLog: "abcdef0\tfix: fallback commit",
		changelog:
			"# 1.1.2 — Current version\n\n## Fixes\n\n- Current release fix.\n\n---\n\n# 1.1.1 — Previous version\n\n- Older fix."
	});

	assert.match(notes, /Current release fix/);
	assert.doesNotMatch(notes, /Older fix/);
	assert.doesNotMatch(notes, /fallback commit/);
});

test("subsequent Nightly releases use every commit since the previous same-version Nightly", () => {
	const notes = generateReleaseNotes({
		version: "1.1.2",
		mode: "commits",
		commitLog: "abcdef0\tfix: first regression fix\nabcdef1\tfix: second regression fix",
		changelog: "# 1.1.2 — Current version\n\n- Curated release fix."
	});

	assert.match(notes, /first regression fix/);
	assert.match(notes, /second regression fix/);
	assert.doesNotMatch(notes, /Curated release fix/);
});

test("empty commit ranges produce a readable fallback", () => {
	const notes = renderCommitNotes([], "1.1.2");
	assert.match(notes, /No changes recorded for this Nightly/);
});
