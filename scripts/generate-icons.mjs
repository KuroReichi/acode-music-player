import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const svgpath = require("svgpath");

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const metadataRoot = join(projectRoot, "node_modules/@material-symbols-svg/metadata");
const pathsRoot = join(metadataRoot, "paths");
const indexPath = join(metadataRoot, "icon-index.json");
const outputRegistry = join(projectRoot, "src/interface/icons/registry.ts");
const outputTypes = join(projectRoot, "src/types/IconTypes.d.ts");

const iconIndex = JSON.parse(await readFile(indexPath, "utf8"));
const catalogNames = Object.keys(iconIndex).sort();
const availableFiles = new Set(await readdir(pathsRoot));

async function collectSourceFiles(directory) {
	const entries = await readdir(directory, { withFileTypes: true });
	const files = [];
	for (const entry of entries) {
		const path = join(directory, entry.name);
		if (entry.isDirectory()) files.push(...(await collectSourceFiles(path)));
		else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name)) files.push(path);
	}
	return files;
}

const sourceFiles = [
	...(await collectSourceFiles(join(projectRoot, "src"))).filter(
		(path) =>
			!path.endsWith("src/types/IconTypes.d.ts") &&
			!path.endsWith("src/interface/icons/registry.ts")
	),
	...(await collectSourceFiles(join(projectRoot, "tests")))
];
const sourceText = (await Promise.all(sourceFiles.map((path) => readFile(path, "utf8")))).join(
	"\n"
);
const referencedNames = new Set(
	[...sourceText.matchAll(/["']([a-z][a-z0-9_]+)["']/g)].map((match) => match[1])
);
for (const match of sourceText.matchAll(/ICON_PATHS\.([a-z][a-z0-9_]*)/g)) {
	referencedNames.add(match[1]);
}
referencedNames.add("help");
referencedNames.add("warning");

const iconNames = catalogNames.filter((name) => referencedNames.has(name));
const icons = [];

for (const name of iconNames) {
	const fileName = name + ".json";
	if (!availableFiles.has(fileName)) continue;

	const data = JSON.parse(await readFile(join(pathsRoot, fileName), "utf8"));
	const path =
		data.rounded?.fill?.w600 ??
		data.outlined?.fill?.w600 ??
		data.sharp?.fill?.w600 ??
		data.rounded?.outline?.w600 ??
		data.outlined?.outline?.w600 ??
		data.sharp?.outline?.w600 ??
		data.rounded?.fill?.w500 ??
		data.rounded?.fill?.w700 ??
		data.rounded?.fill?.w400 ??
		data.outlined?.fill?.w500 ??
		data.sharp?.fill?.w500 ??
		data.rounded?.outline?.w500 ??
		data.rounded?.outline?.w700 ??
		data.rounded?.outline?.w400 ??
		data.outlined?.outline?.w400 ??
		data.sharp?.outline?.w400;

	if (typeof path !== "string" || !path.trim()) continue;
	icons.push([name, svgpath(path).abs().unshort().unarc().round(3).toString()]);
}

if (icons.length === 0) {
	const sampleFile = [...availableFiles].find((file) => file.endsWith(".json"));
	const sampleData = sampleFile
		? JSON.parse(await readFile(join(pathsRoot, sampleFile), "utf8"))
		: null;
	throw new Error(
		"No Material Symbols paths were generated. " +
			"Requested icons: " +
			iconNames.length +
			"; catalog entries: " +
			catalogNames.length +
			"; path files: " +
			availableFiles.size +
			"; first path file: " +
			(sampleFile ?? "none") +
			"; path styles: " +
			Object.keys(sampleData ?? {}).join(", ")
	);
}

const registryLines = [
	"/** Generated from @material-symbols-svg/metadata. Do not edit by hand. */",
	"export const ICON_PATHS: Record<IconTypes, string> = {",
	...icons.map(([name, path]) => "\t" + JSON.stringify(name) + ": " + JSON.stringify(path) + ","),
	"};",
	""
];

const typeLines = [
	"/** Generated from @material-symbols-svg/metadata. Do not edit by hand. */",
	"export {};",
	"",
	"declare global {",
	"\ttype IconTypes =",
	icons.map(([name]) => "\t\t| " + JSON.stringify(name)).join("\n"),
	";",
	"};",
	""
];

await Promise.all([
	writeFile(outputRegistry, registryLines.join("\n"), "utf8"),
	writeFile(outputTypes, typeLines.join("\n"), "utf8")
]);

console.log(
	"Generated " +
		icons.length.toLocaleString("en-US") +
		" local Material Symbols icons from " +
		catalogNames.length.toLocaleString("en-US") +
		" available symbols."
);
