export interface Track {
	title: string;
	artist: string;
	duration: number;
	colors: [string, string];
}

export type IconName = "music" | "play" | "pause" | "previous" | "next" | "popout" | "close";

export interface IconProps {
	name: IconName;
	size?: number;
}

export interface SidebarAppProps {
	track: Track;
	activeTrack: number;
	isPlaying: boolean;
	progress: number;
	onTogglePlayback: () => void;
	onPrevious: () => void;
	onNext: () => void;
	onSelectTrack: (index: number) => void;
	onSeek: (progress: number) => void;
	onOpenFloating: () => void;
}

export interface FloatingPlayerWindowProps {
	open: boolean;
	track: Track;
	isPlaying: boolean;
	onTogglePlayback: () => void;
	onClose: () => void;
}
