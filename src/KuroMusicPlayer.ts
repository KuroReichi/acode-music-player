import playerStyles from "src/react-components/styles.scss";
import { createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import SidebarApp from "src/react-components/SidebarApp";
import tracks from "src/react-components/tracks";
import FloatingPlayerWindow from "src/react-components/windows/FloatingPlayerWindow";
import sidebarIconClass from "src/SidebarIconClass";
import type { Track } from "src/types/MusicPlayer";

const SIDEBAR_APP_ID = "kuro.music.player.sidebar";

export default class KuroMusicPlayer {
	#sidebarApps: Acode.SidebarApps | null = null;
	#sidebarRoot: Root | null = null;
	#floatingRoot: Root | null = null;
	#floatingHost: HTMLDivElement | null = null;
	#styleElement: HTMLStyleElement | null = null;
	#currentTrackIndex = 0;
	#progress = 18;
	#isPlaying = false;
	#floatingOpen = false;

	async init(): Promise<void> {
		this.#styleElement = document.createElement("style");
		this.#styleElement.id = "kuro-music-player-styles";
		this.#styleElement.textContent = playerStyles;
		document.head.appendChild(this.#styleElement);
		this.#sidebarApps = acode.require("sidebarApps");
		this.#sidebarApps.add(
			sidebarIconClass,
			SIDEBAR_APP_ID,
			"Music Player",
			(container) => {
				this.#sidebarRoot?.unmount();
				this.#sidebarRoot = createRoot(container);
				this.#render();
			},
			false
		);

		this.#floatingHost = document.createElement("div");
		this.#floatingHost.className = "music-player-floating-root";
		document.body.appendChild(this.#floatingHost);
		this.#floatingRoot = createRoot(this.#floatingHost);
		this.#render();
	}

	destroy(): void {
		this.#sidebarRoot?.unmount();
		this.#sidebarRoot = null;
		this.#floatingRoot?.unmount();
		this.#floatingRoot = null;
		this.#floatingHost?.remove();
		this.#floatingHost = null;
		this.#styleElement?.remove();
		this.#styleElement = null;
		this.#sidebarApps?.remove(SIDEBAR_APP_ID);
		this.#sidebarApps = null;
	}

	#render(): void {
		const track: Track = tracks[this.#currentTrackIndex];
		const sharedPlayerProps = {
			track,
			isPlaying: this.#isPlaying,
			onTogglePlayback: () => {
				this.#isPlaying = !this.#isPlaying;
				this.#render();
			}
		};

		this.#sidebarRoot?.render(
			createElement(SidebarApp, {
				...sharedPlayerProps,
				activeTrack: this.#currentTrackIndex,
				progress: this.#progress,
				onPrevious: () => this.#changeTrack(-1),
				onNext: () => this.#changeTrack(1),
				onSelectTrack: (index) => this.#selectTrack(index),
				onSeek: (progress) => {
					this.#progress = progress;
					this.#render();
				},
				onOpenFloating: () => {
					this.#floatingOpen = true;
					this.#render();
				}
			})
		);

		this.#floatingRoot?.render(
			createElement(FloatingPlayerWindow, {
				...sharedPlayerProps,
				open: this.#floatingOpen,
				onClose: () => {
					this.#floatingOpen = false;
					this.#render();
				}
			})
		);
	}

	#changeTrack(offset: number): void {
		this.#currentTrackIndex =
			(this.#currentTrackIndex + offset + tracks.length) % tracks.length;
		this.#progress = 0;
		this.#render();
	}

	#selectTrack(index: number): void {
		this.#currentTrackIndex = index;
		this.#progress = 0;
		this.#isPlaying = true;
		this.#render();
	}
}
