export interface AudioPlaybackFile {
	name: string;
	url: string;
}

export interface AudioPlaybackSource {
	url: string;
	isObjectUrl: boolean;
	release: () => void;
}

export type AudioFileReader = (fileUrl: string) => Promise<unknown>;
export type AudioObjectUrlFactory = (blob: Blob) => string;
export type AudioObjectUrlRevoker = (url: string) => void;

export async function createAudioPlaybackSource(
	file: AudioPlaybackFile,
	readFile: AudioFileReader,
	createObjectUrl: AudioObjectUrlFactory = (blob) => URL.createObjectURL(blob),
	revokeObjectUrl: AudioObjectUrlRevoker = (url) => URL.revokeObjectURL(url)
): Promise<AudioPlaybackSource> {
	if (/^https?:\/\//i.test(file.url)) {
		return { url: file.url, isObjectUrl: false, release: () => undefined };
	}

	const fileData = await readFile(file.url);
	const bytes = toAudioBytes(fileData);
	if (bytes.byteLength === 0) throw new Error("The selected audio file is empty.");

	const audioBuffer = bytes.buffer.slice(
		bytes.byteOffset,
		bytes.byteOffset + bytes.byteLength
	) as ArrayBuffer;
	const blob = new Blob([audioBuffer], { type: getAudioMimeType(file.name) });
	const url = createObjectUrl(blob);
	let released = false;

	return {
		url,
		isObjectUrl: true,
		release: () => {
			if (released) return;
			released = true;
			revokeObjectUrl(url);
		}
	};
}

function toAudioBytes(fileData: unknown): Uint8Array {
	if (fileData instanceof ArrayBuffer) return new Uint8Array(fileData);

	if (ArrayBuffer.isView(fileData) && fileData.buffer instanceof ArrayBuffer) {
		return new Uint8Array(fileData.buffer, fileData.byteOffset, fileData.byteLength);
	}

	throw new TypeError("Acode returned an unsupported audio file data format.");
}

const audioMimeTypes: Record<string, string> = {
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

function getAudioMimeType(fileName: string): string {
	const extension = fileName.slice(fileName.lastIndexOf(".") + 1).toLowerCase();
	return audioMimeTypes[extension] ?? "application/octet-stream";
}
