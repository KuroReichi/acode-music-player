export interface MusicTrack {
	id: string;
	title: string;
	url: string;
	playbackAssetKey: string;
	artist?: string;
	album?: string;
	artworkUrl?: string;
}
