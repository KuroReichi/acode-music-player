export interface AudioFormat {
	extension: string;
	mimeType: string;
	playback: "html-audio" | "metadata-only";
}

const supportedAudioFormats: AudioFormat[] = [
	{ extension: "3ga", mimeType: "audio/3gpp", playback: "metadata-only" },
	{ extension: "3gp", mimeType: "audio/3gpp", playback: "html-audio" },
	{ extension: "aac", mimeType: "audio/aac", playback: "html-audio" },
	{ extension: "aif", mimeType: "audio/aiff", playback: "metadata-only" },
	{ extension: "aifc", mimeType: "audio/aiff", playback: "metadata-only" },
	{ extension: "aiff", mimeType: "audio/aiff", playback: "metadata-only" },
	{ extension: "alac", mimeType: "audio/mp4", playback: "metadata-only" },
	{ extension: "amr", mimeType: "audio/amr", playback: "metadata-only" },
	{ extension: "ape", mimeType: "audio/ape", playback: "metadata-only" },
	{ extension: "au", mimeType: "audio/basic", playback: "metadata-only" },
	{ extension: "caf", mimeType: "audio/x-caf", playback: "metadata-only" },
	{ extension: "dff", mimeType: "audio/dsd", playback: "metadata-only" },
	{ extension: "dsf", mimeType: "audio/dsd", playback: "metadata-only" },
	{ extension: "flac", mimeType: "audio/flac", playback: "html-audio" },
	{ extension: "m4a", mimeType: "audio/mp4", playback: "html-audio" },
	{ extension: "m4b", mimeType: "audio/mp4", playback: "metadata-only" },
	{ extension: "m4p", mimeType: "audio/mp4", playback: "metadata-only" },
	{ extension: "mid", mimeType: "audio/midi", playback: "metadata-only" },
	{ extension: "midi", mimeType: "audio/midi", playback: "metadata-only" },
	{ extension: "mka", mimeType: "audio/x-matroska", playback: "metadata-only" },
	{ extension: "mp1", mimeType: "audio/mpeg", playback: "metadata-only" },
	{ extension: "mp2", mimeType: "audio/mpeg", playback: "metadata-only" },
	{ extension: "mp3", mimeType: "audio/mpeg", playback: "html-audio" },
	{ extension: "mpc", mimeType: "audio/x-musepack", playback: "metadata-only" },
	{ extension: "mpga", mimeType: "audio/mpeg", playback: "metadata-only" },
	{ extension: "oga", mimeType: "audio/ogg", playback: "html-audio" },
	{ extension: "ogg", mimeType: "audio/ogg", playback: "html-audio" },
	{ extension: "opus", mimeType: "audio/ogg; codecs=opus", playback: "html-audio" },
	{ extension: "tta", mimeType: "audio/x-tta", playback: "metadata-only" },
	{ extension: "voc", mimeType: "audio/x-voc", playback: "metadata-only" },
	{ extension: "wav", mimeType: "audio/wav", playback: "html-audio" },
	{ extension: "weba", mimeType: "audio/webm", playback: "html-audio" },
	{ extension: "webm", mimeType: "audio/webm", playback: "html-audio" },
	{ extension: "wma", mimeType: "audio/x-ms-wma", playback: "html-audio" },
	{ extension: "wv", mimeType: "audio/wavpack", playback: "metadata-only" }
];

const audioFormatsByExtension = new Map<string, AudioFormat>();
for (const format of supportedAudioFormats) audioFormatsByExtension.set(format.extension, format);

export function getAudioFormat(fileName: string): AudioFormat | null {
	const extensionSeparator = fileName.lastIndexOf(".");
	if (extensionSeparator < 0) return null;
	return (
		audioFormatsByExtension.get(fileName.slice(extensionSeparator + 1).toLowerCase()) ?? null
	);
}

export function isSupportedAudioFile(fileName: string): boolean {
	return getAudioFormat(fileName) !== null;
}

export function isPlayableAudioFile(fileName: string): boolean {
	return getAudioFormat(fileName)?.playback === "html-audio";
}

export function getAudioMimeType(fileName: string): string {
	return getAudioFormat(fileName)?.mimeType ?? "application/octet-stream";
}

export default { getAudioFormat, getAudioMimeType, isPlayableAudioFile, isSupportedAudioFile };
