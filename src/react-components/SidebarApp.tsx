import Icon from "src/react-components/Icon";
import getTrackArtStyle from "src/react-components/GetTrackArtStyle";
import tracks from "src/react-components/tracks";
import type { SidebarAppProps } from "src/types/MusicPlayer";

export default function SidebarApp({
	track,
	activeTrack,
	isPlaying,
	progress,
	onTogglePlayback,
	onPrevious,
	onNext,
	onSelectTrack,
	onSeek,
	onOpenFloating
}: SidebarAppProps) {
	const elapsed = Math.floor((track.duration * progress) / 100);
	const artStyle = getTrackArtStyle(track);

	return (
		<main className={"music-player" + (isPlaying ? " music-player--playing" : "")}>
			<header className="music-player__topbar">
				<div className="music-player__brand">
					<span className="music-player__brand-mark">
						<Icon
							name="music"
							size={17}
						/>
					</span>
					<div>
						<p className="music-player__eyebrow">Your listening space</p>
						<p className="music-player__brand-name">Music Player</p>
					</div>
				</div>
				<button
					className="music-player__popout"
					type="button"
					onClick={onOpenFloating}
					aria-label="Open floating player">
					<Icon
						name="popout"
						size={14}
					/>
					<span>Pop out</span>
				</button>
			</header>

			<section
				className="music-player__now-playing"
				aria-label="Now playing">
				<div
					className="music-player__artwork"
					style={artStyle}
					aria-hidden="true">
					<span className="music-player__artwork-orb" />
					<span className="music-player__artwork-mark">
						<Icon
							name="music"
							size={25}
						/>
					</span>
					<span className="music-player__artwork-bars">
						<span />
						<span />
						<span />
						<span />
						<span />
					</span>
				</div>
				<div className="music-player__song-line">{track.title}</div>
				<div className="music-player__artist-line">{track.artist} · Demo playlist</div>
				<div className="music-player__seek">
					<input
						type="range"
						min="0"
						max="100"
						value={progress}
						aria-label="Track progress"
						onChange={(event) => onSeek(Number(event.currentTarget.value))}
					/>
					<div className="music-player__time">
						<span>{formatTime(elapsed)}</span>
						<span>{formatTime(track.duration)}</span>
					</div>
				</div>
				<div className="music-player__controls">
					<button
						className="music-player__icon-button"
						type="button"
						aria-label="Previous track"
						onClick={onPrevious}>
						<Icon
							name="previous"
							size={20}
						/>
					</button>
					<button
						className="music-player__play-button"
						type="button"
						aria-label={isPlaying ? "Pause playback" : "Start playback"}
						aria-pressed={isPlaying}
						onClick={onTogglePlayback}>
						<Icon
							name={isPlaying ? "pause" : "play"}
							size={21}
						/>
					</button>
					<button
						className="music-player__icon-button"
						type="button"
						aria-label="Next track"
						onClick={onNext}>
						<Icon
							name="next"
							size={20}
						/>
					</button>
				</div>
			</section>

			<section
				className="music-player__playlist"
				aria-label="Playlist">
				<div className="music-player__section-heading">
					<h2>Up next</h2>
					<span className="music-player__section-count">{tracks.length} tracks</span>
				</div>
				<ul className="music-player__track-list">
					{tracks.map((item, index) => (
						<li key={item.title}>
							<button
								className={
									"music-player__track-button" +
									(index === activeTrack
										? " music-player__track-button--active"
										: "")
								}
								type="button"
								onClick={() => onSelectTrack(index)}
								aria-current={index === activeTrack ? "true" : undefined}>
								<span className="music-player__track-number">
									{index === activeTrack && isPlaying
										? "♫"
										: String(index + 1).padStart(2, "0")}
								</span>
								<span
									className="music-player__mini-cover"
									style={getTrackArtStyle(item)}>
									<Icon
										name="music"
										size={15}
									/>
								</span>
								<span className="music-player__track-copy">
									<span className="music-player__track-title">{item.title}</span>
									<span className="music-player__track-artist">
										{item.artist}
									</span>
								</span>
								<span className="music-player__track-duration">
									{formatTime(item.duration)}
								</span>
							</button>
						</li>
					))}
				</ul>
			</section>
			<footer className="music-player__footer">
				A small player for your workspace. Playback controls are a UI demo.
			</footer>
		</main>
	);
}

function formatTime(seconds: number): string {
	return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
