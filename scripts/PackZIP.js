const fs = require("node:fs");
const path = require("node:path");
const { pipeline } = require("node:stream/promises");
const JSZip = require("jszip");
const projectRoot = path.resolve(__dirname, "..");
const sourceAssetsFolder = path.join(projectRoot, "src/assets");

createPluginZip();

async function createPluginZip() {
	try {
		const iconFile = path.join(projectRoot, "icon.png");
		const licenseFile = path.join(projectRoot, "LICENSE");
		const pluginFile = path.join(projectRoot, "plugin.json");
		const distFolder = path.join(projectRoot, "dist");
		const pluginData = JSON.parse(fs.readFileSync(pluginFile, "utf8"));
		const assetEntries = listFilesRecursively(sourceAssetsFolder).map((filePath) => ({
			filePath,
			zipPath: path.posix.join(
				"assets",
				path.relative(sourceAssetsFolder, filePath).split(path.sep).join("/")
			)
		}));
		pluginData.files = [
			...(pluginData.files ?? []).filter((file) => !file.startsWith("assets/")),
			...assetEntries.map(({ zipPath }) => zipPath)
		];
		const readmeFile = resolveMetadataFile(pluginData.readme, ["readme.md", "README.md"]);
		const changelogFile = resolveMetadataFile(pluginData.changelogs, [
			"changelogs.md",
			"changelog.md",
			"CHANGELOG.md"
		]);

		const zip = new JSZip();
		zip.file("icon.png", fs.readFileSync(iconFile));
		zip.file("plugin.json", `${JSON.stringify(pluginData, null, "\t")}\n`);

		if (fs.existsSync(licenseFile)) {
			zip.file("LICENSE", fs.readFileSync(licenseFile));
		}

		if (readmeFile) {
			const readmePath = pluginData.readme || path.basename(readmeFile);
			zip.file(readmePath, fs.readFileSync(readmeFile));
		}

		if (changelogFile) {
			const changelogPath = pluginData.changelogs || path.basename(changelogFile);
			zip.file(changelogPath, fs.readFileSync(changelogFile));
		}

		loadFiles(zip, "", distFolder);
		for (const assetEntry of assetEntries) {
			zip.file(assetEntry.zipPath, fs.readFileSync(assetEntry.filePath));
		}
		await pipeline(
			zip.generateNodeStream({ type: "nodebuffer", streamFiles: true }),
			fs.createWriteStream(path.join(projectRoot, "plugin.zip"))
		);
		console.log("Plugin plugin.zip written.");
	} catch (error) {
		console.error("Error packing zip:", error);
		process.exitCode = 1;
	}
}

function listFilesRecursively(folder) {
	if (!fs.existsSync(folder)) return [];

	return fs
		.readdirSync(folder, { withFileTypes: true })
		.flatMap((entry) => {
			const entryPath = path.join(folder, entry.name);
			if (entry.isDirectory()) return listFilesRecursively(entryPath);
			return entry.isFile() ? [entryPath] : [];
		})
		.sort();
}

function loadFiles(zip, root, folder) {
	for (const file of fs.readdirSync(folder)) {
		const filePath = path.join(folder, file);
		const zipPath = path.join(root, file);
		const stat = fs.statSync(filePath);

		if (stat.isDirectory()) {
			zip.folder(zipPath);
			loadFiles(zip, zipPath, filePath);
			continue;
		}

		if (!/LICENSE.txt/.test(file)) {
			zip.file(zipPath, fs.readFileSync(filePath));
		}
	}
}

function resolveMetadataFile(configuredPath, fallbacks) {
	if (configuredPath) {
		const file = path.join(projectRoot, configuredPath);
		if (!fs.existsSync(file)) {
			throw new Error(`Missing plugin metadata file: ${configuredPath}`);
		}
		return file;
	}

	for (const fallback of fallbacks) {
		const file = path.join(projectRoot, fallback);
		if (fs.existsSync(file)) return file;
	}
	return null;
}
