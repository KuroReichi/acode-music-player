export interface AudioFileReference {
	name: string;
	url: string;
	parentUrl?: string;
	size?: number;
	modifiedDate?: number;
	statResolved?: boolean;
}

export function normalizeAudioFileUrl(url: string): string {
	const normalizedUrl = url.trim().replace(/\\/g, "/");
	try {
		const parsedUrl = new URL(normalizedUrl);
		if (parsedUrl.protocol === "file:" || parsedUrl.protocol === "content:") {
			parsedUrl.pathname = parsedUrl.pathname.replace(/\/+$/g, "") || "/";
		}
		return parsedUrl.href;
	} catch {
		return normalizedUrl.length > 1 ? normalizedUrl.replace(/\/+$/g, "") : normalizedUrl;
	}
}

export function getAudioFileCacheKey(file: AudioFileReference): string {
	const size = Number.isFinite(file.size) ? file.size : null;
	const modifiedDate = Number.isFinite(file.modifiedDate) ? file.modifiedDate : null;
	return JSON.stringify([normalizeAudioFileUrl(file.url), size, modifiedDate]);
}
