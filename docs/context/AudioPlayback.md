# Audio Playback

The audio player is an internal implementation of `TracksProvider`, not a separately exported context. Public components call its operations through `useTracks()`.

## Internal API and public access

`useAudioPlayer()` returns the internal `AudioPlayerState` used to construct the tracks context:

| Operation or state                     | Behavior                                                                                                  |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `playTrack(trackId)`                   | Ignores unknown IDs, selects a known track, and starts an asynchronous source load.                       |
| `togglePlayback()`                     | Updates the UI state immediately when pausing/resuming a loaded source, then reconciles it with the media element. Loads the selected track when its source is not ready. |
| `seek(seconds)`                        | Rejects non-finite input and clamps the value to the media duration.                                      |
| `playPrevious()`, `playNext()`         | Navigate the shared queue order, wrapping at queue/cycle boundaries regardless of repeat-one.             |
| `stopPlayback()`                       | Invalidates pending loads, detaches the source, and resets time/duration. It keeps the selected track ID. |
| `currentTime`, `duration`, `isPlaying` | Time and duration follow media events. `isPlaying` updates optimistically for direct pause/resume actions and is reconciled with the media element. |

Do not import `useAudioPlayer()` from a page. Use the public API:

```tsx
const { isPlaying, currentTime, duration, togglePlayback, seek, playNext, playPrevious } =
  useTracks();
```

## Load and event lifecycle

Every load receives a request ID. Starting another load, stopping, removing the active track, or unmounting invalidates the older request. A late result is released rather than attached. The lifecycle hook creates one `HTMLAudioElement`, wires events, and removes listeners during cleanup.

```mermaid
flowchart TD
    REQUEST[playTrack or navigation] --> TOKEN[Advance request ID]
    TOKEN --> OLD[Pause and detach previous source]
    OLD --> CREATE[Create source for selected track]
    CREATE --> CURRENT{Request still current?}
    CURRENT -- No --> RELEASE[Release stale owned URL]
    CURRENT -- Yes --> ATTACH[Attach source and call load]
    ATTACH --> PLAY[Call audio.play]
    PLAY --> RESULT{Playback result}
    RESULT -- Started --> EVENTS[Media play event confirms state]
    RESULT -- Policy blocked --> RETRY[Keep valid source for retry]
    RESULT -- Source failed --> CLEAN[Detach source and reset timing]
    EVENTS --> ENDED{Ended event?}
    ENDED -- Yes --> REPEAT{Repeat current track?}
    REPEAT -- Yes --> RESTART[Seek loaded source to zero and resume]
    REPEAT -- No --> POLICY[Queue progression policy]
    POLICY --> REQUEST

    TOGGLE[User toggles loaded source] --> PAUSED{Audio paused?}
    PAUSED -- Yes --> OPTPLAY[Set isPlaying true immediately]
    PAUSED -- No --> OPTPAUSE[Set isPlaying false immediately]
    OPTPLAY --> RESUME[Call audio.play]
    OPTPAUSE --> PAUSE[Call audio.pause]
    RESUME --> RECONCILE[Reconcile from audio.paused]
    PAUSE --> RECONCILE
    EVENTS --> RECONCILE
    RETRY --> RECONCILE

    classDef request fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef decision fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef media fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
    classDef cleanup fill:#ffe2e2,stroke:#c53030,color:#5b1a1a,stroke-width:1.5px;

    class REQUEST,TOKEN,OLD,CREATE,ATTACH,PLAY,POLICY,TOGGLE,OPTPLAY,OPTPAUSE,RESUME,PAUSE,RECONCILE request;
    class CURRENT,RESULT,ENDED,REPEAT,PAUSED decision;
    class EVENTS,RETRY,RESTART media;
    class RELEASE,CLEAN cleanup;
```

The lifecycle hook listens to time updates, metadata/duration changes, play, pause, ended, and error events. Those events keep `isPlaying` synchronized with the media element. For a direct toggle on an already loaded source, `togglePlayback()` also updates React state optimistically before calling `pause()` or awaiting `play()`, so the control responds in the same interaction. The result of `play()` is reconciled against `audio.paused`; a rejected play request cannot leave the optimistic state stuck at Playing. Starting a track whose source is not loaded still waits for source attachment and a successful media play event.

## Immediate playback UI state

For a loaded source, `togglePlayback()` changes `isPlaying` before invoking the media operation. This keeps the Play/Pause control responsive while the browser completes the asynchronous `play()` request. The media element's `play` and `pause` events remain the lifecycle signal, and the play promise result is reconciled against `audio.paused`.

If the selected track has not been loaded yet, the method delegates to `playTrack()`; it does not claim that playback has started while a source is still being prepared.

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
## Source ownership and cleanup

`AudioAssetCache` in `src/media/AudioAssetCache.ts` owns playback asset preparation and source references:

1. Keep remote HTTP(S) URLs as direct sources.
2. For local playable files, read the file once and retain a Blob in the shared cache.
3. Parse metadata from the same byte buffer used to create the Blob.
4. Create a short-lived object URL when attaching a cached Blob to the audio element.

When detaching an owned object URL, pause the media, remove `src`, call `load()` so the element releases the file, and then revoke that object URL. The underlying cached Blob remains available while a Queue lease exists. Removing a queue item releases its lease; clearing Queue releases every lease. Remote URL sources are not revoked. Unmount also removes event listeners and detaches the active source.

## Errors and recovery

- A source creation or media error sets a context error, detaches the invalid source, and resets playback timing. The track remains in the collection.
- A browser gesture-policy rejection such as `NotAllowedError` keeps the valid source attached so the user can retry from a gesture.
- A pause-related `AbortError` is ignored when the media is already paused; it is not treated as a broken file.
- A successful current retry clears the previous playback error.
- A stale load or retry cannot overwrite the current request’s state.
- Manual previous/next always wraps through the queue or shuffle cycle. A one-track queue naturally starts that track again at its cycle boundary.

## Progression policy

`PlaybackProgression.ts` owns linear and shuffled queue navigation and does not reorder the canonical `tracks` array. Both manual navigation and automatic progression use it when repeat-current-track does not intercept an automatic end.

| Setting                  | Behavior                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------- |
| Shuffle off              | Follow canonical collection order; next/previous wrap at the ends.                                            |
| Shuffle on, unplayed-only on | Keep a shuffled cycle anchored at the active track. Visit each track once before starting another cycle. The next cycle does not immediately select the track that ended the previous cycle. |
| Shuffle on, unplayed-only off | Choose a random track other than the current track for each navigation. |
| Repeat current track off | On natural media end, advance through the queue, including its next cycle. |
| Repeat current track on | On natural media end, seek the loaded source to zero and resume without advancing the queue or shuffle cycle. |

Manual next/previous always navigate the queue regardless of repeat-current-track. With unplayed-only Shuffle enabled, a cycle contains every current track ID exactly once. When the cycle ends, a new order is created around the current track so that the previous track is not selected immediately again. If unplayed-only Shuffle is disabled, each navigation chooses a random candidate other than the current track. A one-track queue naturally starts that track again at its cycle boundary. Turning Shuffle on mid-track anchors the new cycle at the current track rather than replaying it immediately.

When `notifyNextSong` is enabled, only automatic end-of-track progression emits an Acode `Up next` notification. Manual previous/next navigation does not send that notification. The notification is best-effort and cannot block loading the next track.

```mermaid
flowchart LR
    TRACKS[Canonical track list] --> DECIDE[Progression decision]
    CURRENT[Current track ID] --> DECIDE
    SHUFFLE[Shuffle preference] --> DECIDE
    CYCLE[Shuffle cycle state] --> DECIDE
    DECIDE --> NEXT[Next track ID or no target]
    NEXT --> LOAD[AudioPlayer loads target]
    NEXT --> STOP[Stop at manual boundary]

    classDef input fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef policy fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef output fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;

    class TRACKS,CURRENT,SHUFFLE,CYCLE,UNPLAYED input;
    class DECIDE policy;
    class NEXT,LOAD,STOP output;
```

## Implementation guidance

- Use `useTracks()` in UI components and keep the audio element private to the provider.
- Route button handlers through `playTrack`, `togglePlayback`, `seek`, and navigation operations.
- Never revoke a direct HTTP(S) URL.
- Do not replace the shared Blob cache with a second `TrackFiles` or `AudioBlobCache` implementation.
- Keep request invalidation and source detachment together when adding new stop/removal paths.
- Keep queue advancement on `getProgressionDecision()`; apply repeat-current-track only to automatic `ended` events before requesting queue progression.

## Shared asset preparation and Queue ownership

Bulk folder scans are discovery-only and do not call `preloadLibraryAsset()` or schedule media preparation. An explicit single-file Library addition may schedule one background preload. For browser-playable local files, the cache prepares metadata and the retained playback Blob from one Acode file read. Queue import calls `prepareQueueAsset(file)`, which acquires a lease before preparation and returns both the metadata and the lease. If Queue requests a file while an explicit single-file preload is already in flight, it joins that preparation and promotes it to Queue-owned work.

A Queue lease pins the corresponding Blob against LRU eviction until that track is removed or Queue is cleared. Switching tracks, pausing, seeking, sequential playback, and shuffle do not release the Queue lease. The playback controller owns only the short-lived object URL/reference attached to the current `HTMLAudioElement`.

Library-preloaded Blobs that are not yet in Queue are unpinned and remain subject to the cache budget. If an unpinned Blob was evicted before Queue acquires it, Queue prepares it again and then pins it. Cache pressure must be reported when pinned assets exceed the configured budget; pinned assets must not be silently evicted.
