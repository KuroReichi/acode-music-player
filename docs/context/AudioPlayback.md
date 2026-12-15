# Audio Playback

The audio player is an internal implementation of `TracksProvider`, not a separately exported context. Public components call its operations through `useTracks()`.

## Internal API and public access

`useAudioPlayer()` returns the internal `AudioPlayerState` used to construct the tracks context:

| Operation or state                     | Behavior                                                                                                  |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `playTrack(trackId)`                   | Ignores unknown IDs, selects a known track, and starts an asynchronous source load.                       |
| `togglePlayback()`                     | Pauses, resumes a loaded source, or loads the selected track when necessary.                              |
| `seek(seconds)`                        | Rejects non-finite input and clamps the value to the media duration.                                      |
| `playPrevious()`, `playNext()`         | Use the shared progression policy.                                                                        |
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
    ENDED -- Yes --> POLICY[Shared progression policy]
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
- Manual previous/next without a target calls `stopPlayback()`. At the end of the final track with repeat off, playback has already ended and the source remains until replaced, cleared, or unmounted.

## Progression policy

`PlaybackProgression.ts` is shared by manual navigation and the media `ended` handler. It does not reorder the canonical `tracks` array.

| Settings    | Navigation behavior                                                                                       |
| ----------- | --------------------------------------------------------------------------------------------------------- |
| Shuffle off | Follow the canonical collection order.                                                                    |
| Shuffle on  | Keep a stable shuffled cycle anchored at the active track; visit other tracks before repeating the cycle. |
| Repeat off  | Stop at the cycle boundary.                                                                               |
| Repeat on   | Start another cycle; shuffled repeat creates a new cycle anchored at the active track.                    |

A one-track playlist repeats that track only when repeat is on. Turning shuffle on mid-track anchors the new cycle at the current track rather than replaying it immediately.

```mermaid
flowchart LR
    TRACKS[Canonical track list] --> DECIDE[Progression decision]
    CURRENT[Current track ID] --> DECIDE
    SHUFFLE[Shuffle preference] --> DECIDE
    REPEAT[Repeat preference] --> DECIDE
    CYCLE[Shuffle cycle state] --> DECIDE
    DECIDE --> NEXT[Next track ID or no target]
    NEXT --> LOAD[AudioPlayer loads target]
    NEXT --> STOP[Stop at manual boundary]

    classDef input fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef policy fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef output fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;

    class TRACKS,CURRENT,SHUFFLE,REPEAT,CYCLE input;
    class DECIDE policy;
    class NEXT,LOAD,STOP output;
```

## Implementation guidance

- Use `useTracks()` in UI components and keep the audio element private to the provider.
- Route button handlers through `playTrack`, `togglePlayback`, `seek`, and navigation operations.
- Never revoke a direct HTTP(S) or Acode internal URL.
- Keep request invalidation and source detachment together when adding new stop/removal paths.
- Keep automatic and manual navigation on `getProgressionDecision()` so shuffle/repeat behavior cannot diverge.
