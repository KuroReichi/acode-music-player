import { parseBuffer, selectCover } from "music-metadata";
import { getOrCreateAudioBlob } from "./AudioBlobCache";
import type { AudioBlobCache } from "./AudioBlobCache";

export interface AudioFileReference {
	name: string;
	url: string;
}

export interface AudioScanResult {
	files: AudioFileReference[];
	scanErrorCount: number;
}

export interface AudioMetadataResult {
	title?: string;
	artist?: string;
	album?: string;
	artworkUrl?: string;
	warning?: string;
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

const artworkMimeTypes = new Set([
	"image/avif",
	"image/bmp",
	"image/gif",
	"image/heic",
	"image/heif",
	"image/jpeg",
	"image/png",
	"image/tiff",
	"image/webp"
]);

export function isAudioFile(fileName: string): boolean {
	const extension = getExtension(fileName);
	return extension !== null && supportedExtensions.has(extension);
}

export async function scanAudioFolder(folderUrl: string): Promise<AudioScanResult> {
	const directoryQueue = [folderUrl];
	const scannedDirectories = new Set<string>();
	const audioFiles: AudioFileReference[] = [];
	let scanErrorCount = 0;

	for (let directoryIndex = 0; directoryIndex < directoryQueue.length; directoryIndex += 1) {
		const directoryUrl = directoryQueue[directoryIndex];
		if (scannedDirectories.has(directoryUrl)) continue;
		scannedDirectories.add(directoryUrl);

		try {
			const entries = await acode.fsOperation(directoryUrl).lsDir();
			for (const entry of entries) {
				if (entry.isLink) continue;
				if (entry.isDirectory) {
					directoryQueue.push(entry.url);
				} else if (entry.isFile && isAudioFile(entry.name)) {
					audioFiles.push({ name: entry.name, url: entry.url });
				}
			}
		} catch (error) {
			console.error("Unable to scan audio directory", directoryUrl, error);
			if (directoryUrl === folderUrl) {
				throw new Error("Unable to read the selected music folder.");
			}
			scanErrorCount += 1;
		}
	}

	return {
		files: audioFiles.sort((firstFile, secondFile) =>
			firstFile.name.localeCompare(secondFile.name)
		),
		scanErrorCount
	};
}

export async function extractAudioMetadata(file: AudioFileReference): Promise<AudioMetadataResult> {
	try {
		const fileData = await acode.fsOperation(file.url).readFile();
		const audioBytes = toAudioBytes(fileData);
		const metadata = await parseBuffer(audioBytes, {
			path: file.name,
			size: audioBytes.byteLength,
			mimeType: getMimeType(file.name)
		});
		const result: AudioMetadataResult = {
			title: getUsableText(metadata.common.title),
			artist: getUsableText(metadata.common.artist),
			album: getUsableText(metadata.common.album)
		};

		try {
			const picture = selectCover(metadata.common.picture);
			const artworkMimeType = getArtworkMimeType(picture?.format);
			if (
				!picture ||
				!artworkMimeType ||
				!(picture.data instanceof Uint8Array) ||
				picture.data.byteLength === 0
			) {
				return result;
			}

			const artworkBytes = new Uint8Array(picture.data.byteLength);
			artworkBytes.set(picture.data);
			result.artworkUrl = URL.createObjectURL(
				new Blob([artworkBytes.buffer], { type: artworkMimeType })
			);
		} catch (artworkError) {
			console.error("Unable to extract embedded artwork", file.name, artworkError);
			result.warning = "Embedded artwork could not be read.";
		}

		return result;
	} catch (error) {
		console.error("Unable to extract audio metadata", file.name, error);
		return { warning: "Audio metadata could not be read." };
	}
}

export async function createAudioSource(
	fileUrl: string,
	audioBlobCache: AudioBlobCache
): Promise<AudioSource> {
	if (/^https?:\/\//i.test(fileUrl)) return { url: fileUrl, isObjectUrl: false };
	if (/^[a-z][a-z\d+.-]*:\/\//i.test(fileUrl) && !fileUrl.startsWith("file://")) {
		return createObjectAudioSource(fileUrl, audioBlobCache);
	}

	const localFileUrl = fileUrl.startsWith("file://")
		? fileUrl
		: `file://${fileUrl.startsWith("/") ? "" : "/"}${fileUrl}`;

	try {
		const internalUrl = await acode.toInternalUrl(localFileUrl);
		if (!internalUrl) throw new Error("Acode returned an empty internal URL.");
		return { url: internalUrl, isObjectUrl: false };
	} catch {
		return createObjectAudioSource(fileUrl, audioBlobCache);
	}
}

export function releaseAudioSource(source: AudioSource): void {
	if (source.isObjectUrl) URL.revokeObjectURL(source.url);
}

async function createObjectAudioSource(
	fileUrl: string,
	audioBlobCache: AudioBlobCache
): Promise<AudioSource> {
	const blob = await getOrCreateAudioBlob(audioBlobCache, fileUrl, getMimeType(fileUrl));
	return { url: URL.createObjectURL(blob), isObjectUrl: true };
}

function toAudioBytes(fileData: unknown): Uint8Array {
	if (fileData instanceof ArrayBuffer) return new Uint8Array(fileData);

	if (ArrayBuffer.isView(fileData) && fileData.buffer instanceof ArrayBuffer) {
		return new Uint8Array(fileData.buffer, fileData.byteOffset, fileData.byteLength);
	}

	throw new TypeError("Acode returned an unsupported audio file data format.");
}

function getExtension(fileName: string): string | null {
	const extensionSeparator = fileName.lastIndexOf(".");
	if (extensionSeparator < 0) return null;
	return fileName.slice(extensionSeparator + 1).toLowerCase();
}

function getMimeType(fileName: string): string {
	const extension = getExtension(fileName);
	return extension
		? (mimeTypes[extension] ?? "application/octet-stream")
		: "application/octet-stream";
}

function getArtworkMimeType(mimeType: string | undefined): string | null {
	if (!mimeType) return null;
	const normalizedMimeType = mimeType.toLowerCase().split(";")[0].trim();
	return artworkMimeTypes.has(normalizedMimeType) ? normalizedMimeType : null;
}

function getUsableText(value: unknown): string | undefined {
	return typeof value === "string" && value.trim() ? value.trim() : undefined;
}
