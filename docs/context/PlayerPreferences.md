# Player Preferences

Player preferences are implemented by the internal `usePlayerPreferences()` hook in `src/context/lib/PlayerControls.ts` and exposed through `useTracks()`. The hook is created once by `TracksProvider`; UI components must not import it directly.

Preferences configure future playback, Queue behavior, and artwork gestures. Runtime state such as `isPlaying`, current time, the selected track, and the current Queue collection is not treated as a preference.

## Access and usage

```tsx
import type React from "react";
import { useTracks } from "src/context";

function QueueProtectionSetting(): React.JSX.Element {
  const {
    preventQueueTrackSwitch,
    setPreventQueueTrackSwitch
  } = useTracks();

  return (
    <button
      type="button"
      aria-pressed={preventQueueTrackSwitch}
      onClick={() => setPreventQueueTrackSwitch((enabled) => !enabled)}>
      {preventQueueTrackSwitch ? "Queue protection on" : "Queue protection off"}
    </button>
  );
}
```

Preference setters are React state dispatchers. They accept either a direct value or a functional update. The same preference instance is shared with the player and all `useTracks()` consumers.

## Preference reference

### Playback

| Preference | Default | Behavior |
| --- | --- | --- |
| `rememberShuffle` | `true` | Persists the last Shuffle state. When disabled, the saved `shuffle` value is removed and Shuffle initializes off next time. |
| `rememberRepeatOne` | `true` | Persists Repeat One. When disabled, the saved `repeatOne` value is removed and Repeat One initializes off next time. |
| `playbackSpeed` | `1` | Default playback rate for a newly loaded track. Allowed values: 0.5, 0.75, 1, 1.25, 1.5, 1.75, and 2. |
| `notifyNextSong` | `false` | Shows an Acode notification when automatic end-of-track progression selects the next track. |

### Queue

| Preference | Default | Behavior |
| --- | --- | --- |
| `preventQueueTrackSwitch` | `false` | While playback is active, ignores a normal tap on another Queue row. The explicit **Play** action in that track's menu still switches tracks. |
| `shuffleOnlyUnplayedTracks` | `true` | In Shuffle mode, each track is played once per cycle. The next cycle excludes the track that ended the previous cycle as its first selection. |
| `autoPlayFirstTrackAdded` | `false` | Starts playback when a user adds the first track to an empty Queue after Queue restoration has completed. Restoring a saved Queue at startup does not trigger this option. |
| `queueOrdering` | `title-asc` | Orders a newly added file batch before playback assets are prepared and appended to Queue. |
| `saveQueueTracks` | `disabled` | Controls Queue restoration: `all`, `favorites`, or `disabled`. |

Queue ordering values:

| Stored value | Display label |
| --- | --- |
| `title-asc` | Title (A–Z) |
| `title-desc` | Title (Z–A) |
| `artist-asc` | Artist (A–Z) |
| `artist-desc` | Artist (Z–A) |
| `newest` | Newest |
| `oldest` | Oldest |
| `random` | Randomize |

For title and artist ordering, the importer reads metadata before the incremental preparation loop. For date ordering, it uses each file reference's `modifiedDate`. Once sorting is complete, tracks are prepared and appended to the Queue one at a time.

Queue save modes:

- `all`: stores each Queue file reference for restoration.
- `favorites`: stores only tracks marked as favorites.
- `disabled`: removes the saved Queue record.

The saved Queue contains file references and optional fingerprints (`name`, `url`, `size`, `modifiedDate`), not Blob objects, artwork object URLs, or playback URLs.

### Artwork gestures

| Preference | Default | Behavior |
| --- | --- | --- |
| `artworkSeekEnabled` | `true` | Enables double-tap seeking on the left/right side of artwork. |
| `artworkSeekSeconds` | `10` | Skip interval. Allowed values: 3, 5, 10, and 15 seconds. |
| `artworkHoldBoostEnabled` | `true` | Enables press-and-hold playback-speed boost while a track is playing. |
| `artworkHoldDurationMs` | `500` | Hold duration before boost activation, clamped to 500–5000 ms. |
| `artworkHoldPlaybackRate` | `2` | Playback rate while the artwork is held. Allowed values: 1.25, 1.5, 1.75, 2, 2.5, 3, and 4. |

## Persistence rules

Preferences are stored through the plugin-scoped `Database` wrapper in localStorage. Boolean and numeric values are validated when read; invalid values fall back to their defaults. The active Shuffle and Repeat One values are persisted only when their respective remember flags are enabled.

Additional Queue records are stored by `TracksProvider`:

- `favoriteTrackIds` stores favorite track IDs (the source file URLs).
- `savedQueueTracks` stores Queue file references when Queue saving is enabled.

The Library tree is stored separately in IndexedDB during normal operation. See [Plugin Database](../database/Database.md) and [Music Library Context](./MusicLibraryContext.md).

## Reset behavior

`resetAllSettings()`, available through `useTracks()`, restores every preference to its default:

- Shuffle and Repeat One are off; both remember flags are on.
- Queue protection is off; shuffle-only-unplayed is on.
- First-track autoplay and next-song notification are off.
- Queue ordering is Title (A–Z); Queue saving is disabled.
- Playback speed is 1×.
- Artwork seek and hold boost are enabled with their default intervals and rates.

Resetting preferences does not clear the saved Library, favorite IDs, or the existing Queue collection.

## Data flow

```mermaid
flowchart TD
  PROVIDER[TracksProvider] --> HOOK[One usePlayerPreferences instance]
  HOOK --> READ[Read and validate stored values]
  READ --> STATE[Initialize preference state]
  STATE --> CONTEXT[Expose values through useTracks]
  CONTEXT --> UI[Settings and player controls]
  UI --> UPDATE[Preference setter]
  UPDATE --> STATE
  STATE --> STORE[Persist current preference keys]
  STORE --> DB[Plugin Database wrapper]
  HOOK --> CLEAN[Remove obsolete preference keys]

  classDef provider fill:#183153,stroke:#4472c4,color:#fff,stroke-width:2px;
  classDef state fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
  classDef storage fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
  classDef cleanup fill:#ffe2e2,stroke:#c53030,color:#5b1a1a,stroke-width:1.5px;
  class PROVIDER,HOOK provider;
  class READ,STATE,CONTEXT,UI,UPDATE state;
  class STORE,DB storage;
  class CLEAN cleanup;
```

## Implementation guidance

1. Read and update preferences through `useTracks()`.
2. Do not import `usePlayerPreferences()` into a route or component.
3. Use functional updates when a value depends on its previous state.
4. Do not persist runtime playback state such as `isPlaying`, `currentTime`, or the selected track ID.
5. Keep Queue file-reference persistence separate from preference persistence and from Library-tree persistence.
