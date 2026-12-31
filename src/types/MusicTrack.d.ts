export interface MusicTrack {
	id: string;
	title: string;
	url: string;
	playbackAssetKey: string;
	fileName?: string;
	size?: number;
	modifiedDate?: number;
	artist?: string;
	album?: string;
	artworkUrl?: string;
	isFavorite?: boolean;
}
