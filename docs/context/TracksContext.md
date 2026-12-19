# Tracks Context

`TracksProvider` owns the in-memory music collection and composes playback, import, and preference behavior into one public context. Interface components should use `useTracks()` rather than reaching into internal hooks.

## Provider setup

Mount one provider of each kind around components that read or update music state. The application places the page provider outside the tracks provider and the music-library provider inside it:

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

All three providers are exported from `src/context`. A component outside the matching provider receives a descriptive error from its hook. See [Music Library Context](./MusicLibraryContext.md) for the saved library API.

## Public hook

`useTracks()` returns the shared context value. The value interface is internal, so consumers should rely on the hook and its inferred TypeScript type.

| Value                                   | Type                                                                 | Purpose                                                         |
| --------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------- |
| `tracks`                                | `MusicTrack[]`                                                       | Current runtime collection. It is not persisted.                |
| `currentTrack`                          | `MusicTrack                                                          | null`                                                           | Derived from the collection and selected track ID.        |
| `isLoading`, `error`                    | `boolean`, `string                                                   | null`                                                           | Import activity and the latest user-facing context error. |
| `addFile()`, `addFolder()`              | `() => Promise<void>`                                                | Open Acode pickers and import supported audio into the queue.   |
| `addFileToQueue(file)`                  | `(file: AudioFileReference) => Promise<void>`                        | Add one supplied file reference to the queue.                   |
| `addFilesToQueue(files)`                | `(files: AudioFileReference[]) => Promise<void>`                     | Add an existing scan result without scanning the folder again.  |
| `addFolderToQueue(url)`                 | `(url: string) => Promise<void>`                                     | Scan a folder and add supported audio to the queue.             |
| `removeTrack(id)`, `clearTracks()`      | `void`                                                               | Remove one track or clear the collection and owned resources.   |
| `moveTrack(id, direction)`              | `(id: string, direction: -1 or 1) => void`                           | Move one track by one queue position.                           |
| `reorderTrack(id, targetId, placement)` | `(id: string, targetId: string, placement: before or after) => void` | Place a track relative to another.                              |
| `playTrack(id)`                         | `(id: string) => Promise<void>`                                      | Select and attempt to play a known track.                       |
| `togglePlayback()`, `stopPlayback()`    | `() => void`                                                         | Pause/resume or stop and detach the active source.              |
| `seek(time)`                            | `(time: number) => void`                                             | Seek to a finite time clamped to the loaded media duration.     |
| `playNext()`, `playPrevious()`          | `() => void`                                                         | Navigate using the shared shuffle order; queue boundaries wrap. |
| `currentTime`, `duration`               | `number`                                                             | Current media position and duration in seconds.                 |
| `isPlaying`                             | `boolean`                                                            | Actual media-element state, not a persisted preference.         |
| `shuffle`, `repeat`                     | `boolean`                                                            | Persistent shuffle and repeat-current-track preferences.        |
| `setShuffleState`, `setRepeatState`     | React state dispatchers                                              | Set a value directly or with a functional update.               |

`MusicTrack` is defined in `src/types/MusicTrack.d.ts`. It has required `id`, `title`, `url`, and `playbackAssetKey` fields plus optional `artist`, `album`, and `artworkUrl` metadata. `AudioFileReference` is defined in `src/media/AudioFileReference.ts` and includes optional `size`, `modifiedDate`, and `statResolved` fingerprint fields. The importer currently uses the source file URL as `id`. The artwork URL is a runtime object URL, not persistent data.

## Consumer examples

Use the context for controls and progress. The current interface follows this pattern in `Main.tsx` and `TrackProgress.tsx`:

```tsx
import type React from "react";
import { useTracks } from "src/context";

function PlaybackActions(): React.JSX.Element {
  const { currentTrack, isPlaying, togglePlayback, playNext, playPrevious } = useTracks();

  return (
    <section>
      <p>{currentTrack?.title ?? "No track selected"}</p>
      <button
        type="button"
        onClick={playPrevious}>
        Previous
      </button>
      <button
        type="button"
        onClick={togglePlayback}>
        {isPlaying ? "Pause" : "Play"}
      </button>
      <button
        type="button"
        onClick={playNext}>
        Next
      </button>
    </section>
  );
}
```

Picker-based import operations are asynchronous. Avoid returning their promises from a DOM event handler. These methods add to the current queue; they do not save items to the persistent Library:

```tsx
import type React from "react";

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

To update a preference, use its state dispatcher from the same context:

```tsx
const { setShuffleState, setRepeatState } = useTracks();
setShuffleState((enabled) => !enabled);
setRepeatState((enabled) => !enabled);
```

## Ownership and behavior

- The collection and selected track ID are runtime state. Reloading the app starts with an empty collection.
- `currentTrack` is derived from `tracks` and the selected ID; do not maintain another copy in a page.
- Adding the first imported track selects it but does not automatically start playback.
- Removing the active track stops and detaches playback, then selects the item at the removed position (or the last remaining item). The replacement is not automatically played.
- `clearTracks()` invalidates outstanding imports, stops playback, clears selection and errors, and releases artwork URLs and Queue audio leases owned by the provider.
- Queue progression wraps by default in linear and shuffled modes; `repeat` only replays the current track when media ends naturally. Manual next/previous always navigate the queue regardless of `repeat`.
- Artwork remains alive if another retained track still refers to the same URL.
- Every queued playable track owns one `QueueAudioAssetLease`; removing a track releases its lease, while changing the current track does not.
- Local playback Blobs stay pinned for the entire time their tracks remain in Queue, including during sequential and shuffled playback.

```mermaid
flowchart TD
    APP[SidebarApp] --> PAGE[PageProvider]
    PAGE --> TRACKS[TracksProvider]
    TRACKS --> STATE[Collection and selected ID]
    TRACKS --> PLAYER[Audio player hook]
    TRACKS --> IMPORT[Importer hook]
    TRACKS --> PREF[Preference hook]
    STATE --> VALUE[Memoized TracksContext value]
    PLAYER --> VALUE
    IMPORT --> VALUE
    PREF --> VALUE
    VALUE --> CONSUMERS[useTracks consumers]

    classDef provider fill:#183153,stroke:#4472c4,color:#ffffff,stroke-width:2px;
    classDef state fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef hook fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef api fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;

    class PAGE,TRACKS provider;
    class STATE state;
    class PLAYER,IMPORT,PREF hook;
    class VALUE,CONSUMERS api;
```

## Implementation checklist

1. Mount one `TracksProvider` above the UI that needs music.
2. Read or update state through `useTracks()`.
3. Keep only view-local state, such as a search query, in the component.
4. Use `removeTrack()` or `clearTracks()` rather than editing the collection outside the provider.
5. Let the provider own media resources and artwork cleanup.

## Audio asset contract

Use `src/media/AudioAssetCache.ts` for metadata and playback asset preparation. Do not read audio files or create playback Blob URLs from UI components. Library scanning preloads reusable assets; Queue acquires a lease through `prepareQueueAsset()` during import. Public Context consumers use file-list and queue methods rather than cache internals.
