import type { CSSProperties } from "react";
import type { Track } from "src/types/MusicPlayer";

export default function getTrackArtStyle(track: Track): CSSProperties {
	return {
		"--art-start": track.colors[0],
		"--art-end": track.colors[1]
	} as CSSProperties;
}
