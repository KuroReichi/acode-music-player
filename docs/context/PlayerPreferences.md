# Player Preferences

Playback, Queue, and artwork gesture preferences are persisted through the plugin database. The active playback state belongs to the media element and is never persisted. Queue wrapping is always enabled and is not a preference.

## Public access and internal hook

`usePlayerPreferences()` in `PlayerControls.ts` is internal and is instantiated once by `TracksProvider`. It is not exported from `src/context/index.ts`. Consumers read and update preferences through `useTracks()`:

```tsx
import type React from "react";
import { useTracks } from "src/context";

function ShuffleButton(): React.JSX.Element {
  const { shuffle, setShuffleState } = useTracks();

  return (
    <button
      type="button"
      aria-pressed={shuffle}
      onClick={() => setShuffleState((value) => !value)}>
      Shuffle
    </button>
  );
}
```

The context exposes `shuffle` and `repeat` booleans and React state dispatchers `setShuffleState` and `setRepeatState`. Each setter accepts either a boolean or a functional update.

## Persistence behavior

- Initial values are read from the plugin database wrapper, which stores JSON in `localStorage`.
- Boolean preferences are validated before use; missing or malformed values fall back to their documented defaults.
- Shuffle is stored under `shuffle` and repeat-current-track under `repeatOne` only while their corresponding remember options are enabled. Disabling a remember option removes that saved state.
- Other preferences include playback speed, artwork gesture options, Queue ordering, Queue restoration mode, accidental Queue track-switch protection, first-track autoplay, and next-track notifications.
- `preventQueueTrackSwitch` defaults to `false`. When enabled, tapping another Queue row is ignored while playback is active; the explicit Play action in that track's menu still switches tracks.
- The legacy `repeat` key represented queue wrapping, so it is discarded once and never interpreted as repeat-current-track. A saved `true` value is not carried into the new preference; an existing valid `repeatOne` value is preserved.
- Read/write failures are logged and do not prevent playback from working.
- On mount, the obsolete `playing` key is deleted. `isPlaying` is event-driven runtime state, not a preference.

The provider does not create a preference hook in every consumer. One instance supplies the same preference values to the player and the public context.

```mermaid
flowchart TD
    PROVIDER[TracksProvider] --> HOOK[One usePlayerPreferences instance]
    HOOK --> READ[Read shuffle and repeatOne]
    READ --> VALIDATE{Boolean value?}
    VALIDATE -- Yes --> STATE[Initialize React state]
    VALIDATE -- No --> DEFAULT[Use false]
    STATE --> CONTEXT[Expose through useTracks]
    DEFAULT --> CONTEXT
    CONTEXT --> UPDATE[Consumer updates preference]
    UPDATE --> PERSIST[Persist preference key]
    HOOK --> LEGACY[Delete obsolete playing and legacy queue-repeat keys]

    classDef provider fill:#183153,stroke:#4472c4,color:#ffffff,stroke-width:2px;
    classDef storage fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef state fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef cleanup fill:#ffe2e2,stroke:#c53030,color:#5b1a1a,stroke-width:1.5px;

    class PROVIDER provider;
    class READ,VALIDATE,PERSIST storage;
    class HOOK,STATE,DEFAULT,CONTEXT,UPDATE state;
    class LEGACY cleanup;
```

## Implementation rules

1. Do not import `usePlayerPreferences()` from UI code; it is an internal provider helper.
2. Read preference state through `useTracks()` below `TracksProvider`.
3. Prefer functional updates when the next value depends on the previous value.
4. Do not add `isPlaying` back to storage; a newly created audio element is not playing after reload.
