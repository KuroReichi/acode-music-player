export interface AudioBlobCache {
	blobs: Map<string, Promise<Blob>>;
	blobSizes: Map<string, number>;
	totalBytes: number;
}

const maximumCachedAudioBytes = 128 * 1024 * 1024;

export function createAudioBlobCache(): AudioBlobCache {
	return {
		blobs: new Map(),
		blobSizes: new Map(),
		totalBytes: 0
	};
}

export async function getOrCreateAudioBlob(
	cache: AudioBlobCache,
	fileUrl: string,
	mimeType: string
): Promise<Blob> {
	let blobPromise = cache.blobs.get(fileUrl);
	const isNewEntry = !blobPromise;
	if (!blobPromise) {
		blobPromise = readAudioBlob(fileUrl, mimeType);
		cache.blobs.set(fileUrl, blobPromise);
	}

	try {
		const blob = await blobPromise;
		if (cache.blobs.get(fileUrl) === blobPromise) {
			cache.blobs.delete(fileUrl);
			cache.blobs.set(fileUrl, blobPromise);

			if (isNewEntry) {
				if (blob.size > maximumCachedAudioBytes) {
					removeCachedAudioBlob(cache, fileUrl);
				} else {
					cache.blobSizes.set(fileUrl, blob.size);
					cache.totalBytes += blob.size;
					evictOldAudioBlobs(cache, fileUrl);
				}
			}
		}
		return blob;
	} catch (error) {
		if (cache.blobs.get(fileUrl) === blobPromise) removeCachedAudioBlob(cache, fileUrl);
		throw error;
	}
}

export function pruneAudioBlobCache(cache: AudioBlobCache, retainedUrls: Set<string>): void {
	for (const fileUrl of cache.blobs.keys()) {
		if (!retainedUrls.has(fileUrl)) removeCachedAudioBlob(cache, fileUrl);
	}
}

export function clearAudioBlobCache(cache: AudioBlobCache): void {
	cache.blobs.clear();
	cache.blobSizes.clear();
	cache.totalBytes = 0;
}

async function readAudioBlob(fileUrl: string, mimeType: string): Promise<Blob> {
	const fileData = await acode.fsOperation(fileUrl).readFile();
	return new Blob([fileData], { type: mimeType });
}

function evictOldAudioBlobs(cache: AudioBlobCache, retainedUrl: string): void {
	for (const fileUrl of cache.blobs.keys()) {
		if (cache.totalBytes <= maximumCachedAudioBytes) return;
		if (fileUrl === retainedUrl || !cache.blobSizes.has(fileUrl)) continue;
		removeCachedAudioBlob(cache, fileUrl);
	}
}

function removeCachedAudioBlob(cache: AudioBlobCache, fileUrl: string): void {
	cache.blobs.delete(fileUrl);
	const blobSize = cache.blobSizes.get(fileUrl);
	if (blobSize === undefined) return;
	cache.blobSizes.delete(fileUrl);
	cache.totalBytes = Math.max(0, cache.totalBytes - blobSize);
}
