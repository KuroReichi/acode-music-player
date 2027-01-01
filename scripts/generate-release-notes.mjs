import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const CATEGORY_LABELS = {
	feat: "Features",
	fix: "Fixes",
	hotfix: "Fixes",
	refactor: "Refactoring",
	perf: "Performance",
	docs: "Documentation",
	style: "Styling",
	test: "Tests",
	build: "Build",
	ci: "CI",
	chore: "Chores",
	revert: "Reverts",
	deps: "Dependencies",
	update: "Updates",
	remove: "Removals",
	patch: "Patches",
	move: "Moves",
	rename: "Renames",
	config: "Configuration",
	init: "Initialization",
	release: "Releases"
};

export function parseCommitLog(raw) {
	return raw
		.split(/\r?\n/)
		.filter(Boolean)
		.map((line) => {
			const separator = line.indexOf("\t");
			if (separator < 0) {
				return {
					sha: "",
					type: "other",
					scope: "",
					breaking: false,
					subject: line.trim()
				};
			}

			const sha = line.slice(0, separator).trim();
			const subject = line.slice(separator + 1).trim();
			const match = subject.match(/^([a-z][a-z0-9-]*)(?:\(([^)]+)\))?(!)?:\s*(.+)$/i);

			return match
				? {
						sha,
						type: match[1].toLowerCase(),
						scope: match[2] || "",
						breaking: Boolean(match[3]),
						subject: match[4]
					}
				: {
						sha,
						type: "other",
						scope: "",
						breaking: false,
						subject
					};
		});
}

export function renderCommitNotes(commits, version = "") {
	if (!commits.length) {
		return `## Kuro Music Player Nightly${version ? ` — v${version}` : ""}\n\nNo changes recorded for this Nightly.\n`;
	}

	const groups = new Map();

	for (const commit of commits) {
		const heading =
			CATEGORY_LABELS[commit.type] || (commit.type === "other" ? "Other Changes" : commit.type);
		if (!groups.has(heading)) groups.set(heading, []);
		const scope = commit.scope ? `**${commit.scope}:** ` : "";
		const breaking = commit.breaking ? " **(BREAKING)**" : "";
		const reference = commit.sha ? ` (${commit.sha.slice(0, 7)})` : "";
		groups.get(heading).push(`- ${scope}${commit.subject}${breaking}${reference}`);
	}

	const sections = [...groups].map(
		([heading, entries]) => `### ${heading}\n\n${entries.join("\n")}`
	);
	return `## Kuro Music Player Nightly${version ? ` — v${version}` : ""}\n\n${sections.join("\n\n")}\n`;
}

export function extractVersionChangelog(changelog, version) {
	if (!version) return null;

	const escapedVersion = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const headingPattern = new RegExp(`^#\\s+${escapedVersion}(?:\\s|$)`);
	const lines = changelog.split(/\r?\n/);
	const start = lines.findIndex((line) => headingPattern.test(line));
	if (start < 0) return null;

	let end = lines.length;
	for (let index = start + 1; index < lines.length; index += 1) {
		if (/^---\\s*$/.test(lines[index]) || /^#\\s+/.test(lines[index])) {
			end = index;
			break;
		}
	}

	const section = lines.slice(start, end).join("\n").trim();
	return section || null;
}

export function generateReleaseNotes({ version, mode, commitLog, changelog }) {
	if (mode === "changelog") {
		const section = extractVersionChangelog(changelog || "", version);
		if (section) return `${section}\n`;
	}
	return renderCommitNotes(parseCommitLog(commitLog || ""), version);
}

function main() {
	const version = process.env.RELEASE_VERSION || "";
	const range = process.env.RELEASE_RANGE || "HEAD";
	const mode = process.env.RELEASE_NOTES_MODE || "commits";
	const commitLog = execFileSync(
		"git",
		["log", range, "--no-merges", "--format=%H%x09%s"],
		{ encoding: "utf8" }
	);
	let changelog = "";

	try {
		changelog = readFileSync("changelogs.md", "utf8");
	} catch {
		// Commit notes remain available when the project changelog is absent.
	}

	const notes = generateReleaseNotes({ version, mode, commitLog, changelog });
	writeFileSync(process.env.RELEASE_NOTES_OUTPUT || "release-notes.md", notes);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
	main();
}
