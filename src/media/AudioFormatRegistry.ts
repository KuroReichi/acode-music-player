export interface AudioFormat {
	extension: string;
	mimeType: string;
	playback: "html-audio";
}

const supportedAudioFormats: AudioFormat[] = [
	{ extension: "aac", mimeType: "audio/aac", playback: "html-audio" },
	{ extension: "flac", mimeType: "audio/flac", playback: "html-audio" },
	{ extension: "m4a", mimeType: "audio/mp4", playback: "html-audio" },
	{ extension: "mp3", mimeType: "audio/mpeg", playback: "html-audio" },
	{ extension: "oga", mimeType: "audio/ogg", playback: "html-audio" },
	{ extension: "ogg", mimeType: "audio/ogg", playback: "html-audio" },
	{ extension: "opus", mimeType: "audio/ogg; codecs=opus", playback: "html-audio" },
	{ extension: "wav", mimeType: "audio/wav", playback: "html-audio" },
	{ extension: "weba", mimeType: "audio/webm", playback: "html-audio" },
	{ extension: "webm", mimeType: "audio/webm", playback: "html-audio" }
];

const audioFormatsByExtension = new Map<string, AudioFormat>();
for (const format of supportedAudioFormats) {
	audioFormatsByExtension.set(format.extension, format);
}

export function getAudioFormat(fileName: string): AudioFormat | null {
	const extensionSeparator = fileName.lastIndexOf(".");
	if (extensionSeparator < 0) return null;
	return audioFormatsByExtension.get(fileName.slice(extensionSeparator + 1).toLowerCase()) ?? null;
}

export function isSupportedAudioFile(fileName: string): boolean {
	return getAudioFormat(fileName) !== null;
}

export function getAudioMimeType(fileName: string): string {
	return getAudioFormat(fileName)?.mimeType ?? "application/octet-stream";
}

export default {
	getAudioFormat,
	getAudioMimeType,
	isSupportedAudioFile
};
