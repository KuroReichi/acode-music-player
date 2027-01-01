# Tracks Context

`TracksProvider` owns the in-memory music collection and composes audio playback, Queue importing, favorite management, and player preferences into one public context. Interface components should use `useTracks()` rather than reaching into internal hooks.

## Provider setup

The application mounts `TracksProvider` below `PageProvider` and above `MusicLibraryProvider`:

```tsx
<PageProvider>
  <TracksProvider>
    <MusicLibraryProvider>
      <AppBar />
      <AppContent />
      <AppNav />
    </MusicLibraryProvider>
  </TracksProvider>
</PageProvider>
```

All three providers are exported from `src/context`. A component outside the matching provider receives a descriptive error from its hook. See [Music Library Context](./MusicLibraryContext.md) for saved Library state.

## Public hook and API

`useTracks()` returns the shared context value. The value interface is internal, so consumers should rely on the hook and its inferred TypeScript type.

### Queue and track state

| Value | Purpose |
| --- | --- |
| `tracks` | Current runtime `MusicTrack[]` collection. |
| `currentTrack` | Selected track, derived from `tracks` and the selected track ID. |
| `isLoading`, `error` | Import activity and latest user-facing error. |
| `setTrackFavorite(id, favorite)` | Marks/unmarks a track and persists its source URL in the favorite ID set. |
| `removeTrack(id)`, `clearTracks()` | Remove a track or clear the current Queue and release owned resources. |
| `moveTrack(id, direction)` | Move a track one position up/down. |
| `reorderTrack(id, targetId, placement)` | Place a track before or after another track. |

### Import methods

| Method | Purpose |
| --- | --- |
| `addFile()` | Open Acode's file picker and import a supported audio file. |
| `addFolder()` | Open Acode's folder picker, scan, sort, and import supported audio. |
| `addFileToQueue(file)` | Import one existing file reference. |
| `addFilesToQueue(files)` | Import an existing list of file references without rescanning a folder. |
| `addFolderToQueue(url)` | Scan a supplied folder URL and import its supported audio files. |

### Playback methods and state

| Value | Purpose |
| --- | --- |
| `playTrack(id)` | Select and load a known track, then attempt playback. |
| `togglePlayback()` | Pause/resume the current source or start the selected source. |
| `stopPlayback()` | Invalidate pending loads, detach the active source, and reset timing. |
| `seek(time)`, `seekBy(offset)` | Seek to a finite time or relative offset. |
| `playNext()`, `playPrevious()` | Navigate using the shared linear/shuffle progression policy. |
| `currentTime`, `duration` | Current position and media duration in seconds. |
| `isPlaying` | Playback UI state. Direct pause/resume toggles update it optimistically; media events and the `play()` result reconcile it with `audio.paused`. |

### Preference fields

Player preferences are also included in the context. See [Player Preferences](./PlayerPreferences.md) for defaults and persistence.

| Group | Fields |
| --- | --- |
| Playback | `shuffle`, `setShuffleState`, `repeat`, `setRepeatState`, `rememberShuffle`, `setRememberShuffle`, `rememberRepeatOne`, `setRememberRepeatOne`, `playbackSpeed`, `setPlaybackSpeed` |
| Queue behavior | `preventQueueTrackSwitch`, `setPreventQueueTrackSwitch`, `shuffleOnlyUnplayedTracks`, `setShuffleOnlyUnplayedTracks`, `autoPlayFirstTrackAdded`, `setAutoPlayFirstTrackAdded`, `notifyNextSong`, `setNotifyNextSong` |
| Queue import/restoration | `queueOrdering`, `setQueueOrdering`, `saveQueueTracks`, `setSaveQueueTracks` |
| Artwork gestures | `artworkSeekEnabled`, `setArtworkSeekEnabled`, `artworkSeekSeconds`, `setArtworkSeekSeconds`, `artworkHoldBoostEnabled`, `setArtworkHoldBoostEnabled`, `artworkHoldDurationMs`, `setArtworkHoldDurationMs`, `artworkHoldPlaybackRate`, `setArtworkHoldPlaybackRate` |
| General | `resetAllSettings()` |

## Immediate Play/Pause feedback

For an already loaded track, `togglePlayback()` updates `isPlaying` synchronously before the media operation completes. This lets the button label and pressed state react immediately. If `audio.play()` is rejected, the provider reconciles the state with the media element instead of leaving an incorrect Playing state.

```tsx
import type React from "react";
import { useTracks } from "src/context";

function PlaybackToggle(): React.JSX.Element {
  const { isPlaying, togglePlayback } = useTracks();

  return (
    <button
      type="button"
      aria-pressed={isPlaying}
      onClick={togglePlayback}>
      {isPlaying ? "Pause" : "Play"}
    </button>
  );
}
```
## Consumer examples

Use the context for controls and progress. This example keeps the media element private to the provider:

```tsx
import type React from "react";
import { useTracks } from "src/context";

function PlaybackActions(): React.JSX.Element {
  const {
    currentTrack,
    isPlaying,
    togglePlayback,
    playNext,
    playPrevious
  } = useTracks();

  return (
    <section>
      <p>{currentTrack?.title ?? "No track selected"}</p>
      <button type="button" onClick={playPrevious}>Previous</button>
      <button type="button" onClick={togglePlayback}>
        {isPlaying ? "Pause" : "Play"}
      </button>
      <button type="button" onClick={playNext}>Next</button>
    </section>
  );
}
```

Picker-based import operations are asynchronous. Avoid returning their promises directly from an event handler:

```tsx
import type React from "react";
import { useTracks } from "src/context";

function ImportActions(): React.JSX.Element {
  const { addFile, addFolder, isLoading, error } = useTracks();

  return (
    <section>
      <button
        type="button"
        disabled={isLoading}
        onClick={() => void addFile()}>
        Add file
      </button>
      <button
        type="button"
        disabled={isLoading}
        onClick={() => void addFolder()}>
        Add folder
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
```

Update preferences through the same public context:

```tsx
function PreferenceActions(): React.JSX.Element {
  const { setShuffleState, setPreventQueueTrackSwitch } = useTracks();

  return (
    <section>
      <button onClick={() => setShuffleState((enabled) => !enabled)}>
        Toggle Shuffle
      </button>
      <button onClick={() => setPreventQueueTrackSwitch(true)}>
        Enable Queue protection
      </button>
    </section>
  );
}
```

## Queue behavior

- The collection and selected track ID are runtime state. The current Queue is not restored unless Queue saving is enabled.
- `currentTrack` is derived from `tracks` and the selected ID; do not keep a second copy in a page.
- Removing the active track stops and detaches playback, then selects the item at the removed position (or the last remaining item). The replacement is not automatically played.
- `clearTracks()` invalidates outstanding imports, stops playback, clears selection and errors, and releases artwork URLs and Queue audio leases.
- Queue order is canonical. Shuffle navigation uses a separate cycle and does not reorder the canonical `tracks` array.
- With Shuffle and `shuffleOnlyUnplayedTracks` enabled, each track is visited once in a cycle. A new cycle avoids immediately choosing the track that completed the previous cycle.
- Queue progression wraps by default. Repeat One only replays the current track on natural media end; manual previous/next still navigate.
- `preventQueueTrackSwitch` ignores normal taps on another Queue row while audio is playing. The explicit Play action in a track's menu remains available for intentional switching. Tapping the active row still toggles playback.
- `queueOrdering` sorts each newly imported batch before playback assets are prepared. The importer then appends and publishes each track one at a time.
- When `autoPlayFirstTrackAdded` is enabled, the first user-added track starts playback only when the Queue was empty. Startup restoration does not count as a user addition.
- `notifyNextSong` displays a notification when automatic end-of-track progression starts another track.
- `setTrackFavorite()` persists favorite source URLs. Queue save mode `favorites` uses these flags when it writes the saved Queue.
- Artwork object URLs and Queue audio leases are owned by the provider/cache, not by pages.

## Queue and provider flow

```mermaid
flowchart TD
  APP[SidebarApp] --> PAGE[PageProvider]
  PAGE --> PROVIDER[TracksProvider]
  PROVIDER --> PREF[Player preferences]
  PROVIDER --> IMPORT[Queue importer]
  PROVIDER --> PLAYER[Audio player]
  PROVIDER --> STATE[Queue and selected track state]
  IMPORT --> STATE
  PLAYER --> STATE
  STATE --> PERSIST[Save Queue / favorite records]
  STATE --> API[Memoized TracksContext value]
  API --> UI[useTracks consumers]

  classDef provider fill:#183153,stroke:#4472c4,color:#fff,stroke-width:2px;
  classDef internal fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
  classDef state fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
  classDef api fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
  class PAGE,PROVIDER provider;
  class PREF,IMPORT,PLAYER internal;
  class STATE,PERSIST state;
  class API,UI api;
```

## Implementation checklist

1. Mount one `TracksProvider` above components that need music state.
2. Read or update Queue, playback, favorites, and preferences through `useTracks()`.
3. Keep only view-local state (for example, a Queue search query) in the component.
4. Use `removeTrack()` or `clearTracks()` rather than editing the Queue outside the provider.
5. Let the provider own audio assets, artwork URLs, and their cleanup.
6. Use `useMusicLibrary()` for persistent Library entries; do not treat Library items as Queue tracks.

## Audio asset contract

Use `src/media/AudioAssetCache.ts` for metadata and playback asset preparation. Do not read audio files or create playback object URLs from UI components. Queue acquires a lease through `prepareQueueAsset()` during import. Public context consumers use file-list and Queue methods rather than cache internals.
