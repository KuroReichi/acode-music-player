import React from "react";
import { QueuePanel } from "components/QueuePanel";
import { useTracks } from "src/context";
import type { PageRegistration } from "src/types/PageDefinition";

export default (): PageRegistration => {
	return {
		page: {
			index: 1,
			orientation: "landscape",
			label: "Queue",
			icon: "queue_music",
			component: (): React.JSX.Element => {
				const tracks = useTracks();
				return (
					<QueuePanel
						tracks={tracks.tracks}
						currentTrackId={tracks.currentTrack?.id ?? null}
						onSelectTrack={(trackId: string, explicit = false) => {
							if (!explicit && tracks.isPlaying && tracks.preventQueueTrackSwitch)
								return;
							void tracks.playTrack(trackId);
						}}
						onMoveTrack={tracks.moveTrack}
						onReorderTrack={tracks.reorderTrack}
						onRemoveTrack={tracks.removeTrack}
						onToggleFavorite={tracks.setTrackFavorite}
					/>
				);
			}
		}
	};
};
