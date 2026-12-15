# Audio Playback

The audio player is an internal implementation of `TracksProvider`, not a separately exported context. Public components call its operations through `useTracks()`.

## Internal API and public access

`useAudioPlayer()` returns the internal `AudioPlayerState` used to construct the tracks context:

| Operation or state                     | Behavior                                                                                                  |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `playTrack(trackId)`                   | Ignores unknown IDs, selects a known track, and starts an asynchronous source load.                       |
| `togglePlayback()`                     | Pauses, resumes a loaded source, or loads the selected track when necessary.                              |
| `seek(seconds)`                        | Rejects non-finite input and clamps the value to the media duration.                                      |
| `playPrevious()`, `playNext()`         | Navigate the shared queue order, wrapping at queue/cycle boundaries regardless of repeat-one.             |
| `stopPlayback()`                       | Invalidates pending loads, detaches the source, and resets time/duration. It keeps the selected track ID. |
| `currentTime`, `duration`, `isPlaying` | Updated from the media element and its events.                                                            |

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
    RESULT -- Started --> EVENTS[Media events own playback state]
    RESULT -- Policy blocked --> RETRY[Keep valid source for retry]
    RESULT -- Source failed --> CLEAN[Detach source and reset timing]
    EVENTS --> ENDED{Ended event?}
    ENDED -- Yes --> REPEAT{Repeat current track?}
    REPEAT -- Yes --> RESTART[Seek loaded source to zero and resume]
    REPEAT -- No --> POLICY[Queue progression policy]
    POLICY --> REQUEST

    classDef request fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef decision fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef media fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
    classDef cleanup fill:#ffe2e2,stroke:#c53030,color:#5b1a1a,stroke-width:1.5px;

    class REQUEST,TOKEN,OLD,CREATE,ATTACH,PLAY,POLICY request;
    class CURRENT,RESULT,ENDED decision;
    class EVENTS,RETRY media;
    class RELEASE,CLEAN cleanup;
```

The lifecycle hook listens to time updates, metadata/duration changes, play, pause, ended, and error events. The media element is the source of truth for `isPlaying`. React state is updated from its events rather than from an independently persisted “playing” value.

## Source ownership and cleanup

`createAudioSource()` in `TrackFiles.ts` follows this order:

1. Keep HTTP(S) URLs as direct sources.
2. For local files, try Acode’s internal URL conversion.
3. If conversion fails, read the file through Acode and create a Blob object URL.
4. Track ownership so cleanup revokes only URLs created by this context.

When detaching an owned URL, pause the media, remove `src`, call `load()` so the element releases the file, and then revoke the URL. Normal remote URLs and Acode internal URLs are not revoked. Unmount also removes event listeners and detaches the active source.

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
| Shuffle on               | Keep a stable shuffled cycle anchored at the active track; start another cycle when the current one ends.     |
| Repeat current track off | On natural media end, advance through the queue, including its next cycle.                                    |
| Repeat current track on  | On natural media end, seek the loaded source to zero and resume without advancing the queue or shuffle cycle. |

Manual next/previous always navigate the queue regardless of repeat-current-track. A one-track queue naturally starts that track again at its cycle boundary. Turning shuffle on mid-track anchors the new cycle at the current track rather than replaying it immediately.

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

    class TRACKS,CURRENT,SHUFFLE,CYCLE input;
    class DECIDE policy;
    class NEXT,LOAD,STOP output;
```

## Implementation guidance

- Use `useTracks()` in UI components and keep the audio element private to the provider.
- Route button handlers through `playTrack`, `togglePlayback`, `seek`, and navigation operations.
- Never revoke a direct HTTP(S) or Acode internal URL.
- Keep request invalidation and source detachment together when adding new stop/removal paths.
- Keep queue advancement on `getProgressionDecision()`; apply repeat-current-track only to automatic `ended` events before requesting queue progression.
