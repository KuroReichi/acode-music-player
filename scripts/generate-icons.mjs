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
const iconNames = Object.keys(iconIndex).sort();
const availableFiles = new Set(await readdir(pathsRoot));
const icons = [];

for (const name of iconNames) {
	const fileName = name + ".json";
	if (!availableFiles.has(fileName)) continue;

	const data = JSON.parse(await readFile(join(pathsRoot, fileName), "utf8"));
	const path =
		data.rounded?.outline?.w400 ??
		data.outlined?.outline?.w400 ??
		data.sharp?.outline?.w400 ??
		data.rounded?.fill?.w400 ??
		data.outlined?.fill?.w400 ??
		data.sharp?.fill?.w400 ??
		data.rounded?.outline?.w500 ??
		data.outlined?.outline?.w500 ??
		data.sharp?.outline?.w500 ??
		data.rounded?.outline?.w300 ??
		data.outlined?.outline?.w300 ??
		data.sharp?.outline?.w300;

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
		`Index entries: ${iconNames.length}; path files: ${availableFiles.size}; ` +
		`first icon: ${iconNames[0] ?? "none"}; first path file: ${sampleFile ?? "none"}; ` +
		`path styles: ${Object.keys(sampleData ?? {}).join(", ") || "none"}; rounded shapes: ${Object.keys(sampleData?.rounded ?? {}).join(", ") || "none"}`
	);
}

const registryLines = [
	"/** Generated from @material-symbols-svg/metadata. Do not edit by hand. */",
	"export const ICON_PATHS: Record<IconTypes, string> = {",
	...icons.map(([name, path]) => `\t${JSON.stringify(name)}: ${JSON.stringify(path)},`),
	"};",
	""
];

const typeLines = [
	"/** Generated from @material-symbols-svg/metadata. Do not edit by hand. */",
	"export {};",
	"",
	"declare global {",
	"\ttype IconTypes =",
		icons.map(([name]) => `\t\t| ${JSON.stringify(name)}`).join("\n"),
	";",
	"};",
	""
];

await Promise.all([
	writeFile(outputRegistry, registryLines.join("\n"), "utf8"),
	writeFile(outputTypes, typeLines.join("\n"), "utf8")
]);

console.log(`Generated ${icons.length.toLocaleString("en-US")} offline Material Symbols icons.`);
