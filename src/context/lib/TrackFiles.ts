export interface AudioFileReference {
	name: string;
	url: string;
}

export interface AudioSource {
	url: string;
	isObjectUrl: boolean;
}

const supportedExtensions = new Set([
	"aac",
	"flac",
	"m4a",
	"mp3",
	"oga",
	"ogg",
	"opus",
	"wav",
	"weba",
	"webm",
	"wma",
	"3gp"
]);

const mimeTypes: Record<string, string> = {
	aac: "audio/aac",
	flac: "audio/flac",
	m4a: "audio/mp4",
	mp3: "audio/mpeg",
	oga: "audio/ogg",
	ogg: "audio/ogg",
	opus: "audio/ogg; codecs=opus",
	wav: "audio/wav",
	weba: "audio/webm",
	webm: "audio/webm",
	wma: "audio/x-ms-wma",
	"3gp": "audio/3gpp"
};

export function isAudioFile(fileName: string): boolean {
	const extension = getExtension(fileName);
	return extension !== null && supportedExtensions.has(extension);
}

export async function scanAudioFolder(folderUrl: string): Promise<AudioFileReference[]> {
	const fileSystem = acode.require("fsOperation");
	const directoryQueue = [folderUrl];
	const scannedDirectories = new Set<string>();
	const audioFiles: AudioFileReference[] = [];

	for (let directoryIndex = 0; directoryIndex < directoryQueue.length; directoryIndex += 1) {
		const directoryUrl = directoryQueue[directoryIndex];
		if (scannedDirectories.has(directoryUrl)) continue;
		scannedDirectories.add(directoryUrl);

		const directory = await fileSystem(directoryUrl);
		const entries = await directory.lsDir();

		for (const entry of entries) {
			if (entry.isDirectory && !entry.isLink) {
				directoryQueue.push(entry.url);
			} else if (entry.isFile && isAudioFile(entry.name)) {
				audioFiles.push({ name: entry.name, url: entry.url });
			}
		}
	}

	return audioFiles.sort((firstFile, secondFile) =>
		firstFile.name.localeCompare(secondFile.name)
	);
}

export async function createAudioSource(fileUrl: string): Promise<AudioSource> {
	if (/^https?:\/\//i.test(fileUrl)) return { url: fileUrl, isObjectUrl: false };
	if (/^[a-z][a-z\d+.-]*:\/\//i.test(fileUrl) && !fileUrl.startsWith("file://")) {
		return createObjectAudioSource(fileUrl);
	}

	const localFileUrl = fileUrl.startsWith("file://")
		? fileUrl
		: "file://" + (fileUrl.startsWith("/") ? "" : "/") + fileUrl;

	try {
		return { url: await acode.toInternalUrl(localFileUrl), isObjectUrl: false };
	} catch {
		return createObjectAudioSource(fileUrl);
	}
}

export function releaseAudioSource(source: AudioSource): void {
	if (source.isObjectUrl) URL.revokeObjectURL(source.url);
}

async function createObjectAudioSource(fileUrl: string): Promise<AudioSource> {
	const fileSystem = await acode.require("fsOperation")(fileUrl);
	const fileData = await fileSystem.readFile();
	const blob = new Blob([fileData], { type: getMimeType(fileUrl) });
	return { url: URL.createObjectURL(blob), isObjectUrl: true };
}

function getExtension(fileName: string): string | null {
	const extensionSeparator = fileName.lastIndexOf(".");
	if (extensionSeparator < 0) return null;
	return fileName.slice(extensionSeparator + 1).toLowerCase();
}

function getMimeType(fileUrl: string): string {
	const extension = getExtension(fileUrl);
	return extension
		? (mimeTypes[extension] ?? "application/octet-stream")
		: "application/octet-stream";
}
