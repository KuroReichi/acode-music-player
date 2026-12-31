# Orientation Hook

`useOrientation()` reports whether the current viewport is portrait or landscape. It does not lock the screen or change device orientation.

## API

Import the hook and type from `src/context`:

```tsx
import type React from "react";
import { useOrientation } from "src/context";

function Layout(): React.JSX.Element {
  const [orientation] = useOrientation();
  return <main data-orientation={orientation}>...</main>;
}
```

The return type is `readonly [Orientation]`, where `Orientation` is `"portrait" | "landscape"`. There is no setter because the hook reports browser state; applications should not simulate or persist it as a user preference.

For page routes, prefer `usePage().orientation`. `PageProvider` uses this hook once and publishes the same orientation to navigation and page content. Main uses that shared value to show the queue panel in portrait, avoiding separate orientation state for route filtering and panel placement.

## Detection and fallback order

The initial value and every update use the same policy:

1. If `window.screen.orientation.type` exists, classify its value by whether it contains `portrait`.
2. Otherwise, use `matchMedia("(orientation: portrait)")` when available.
3. Otherwise, compare `window.innerHeight` and `window.innerWidth`.
4. When `window` is unavailable, return `portrait` as a safe server-side fallback.

The hook subscribes to available Screen Orientation and media-query change events plus window resize. It uses `addEventListener` where supported and the older media-query `addListener` fallback otherwise. All installed listeners are removed when the hook unmounts.

```mermaid
flowchart TD
    START[Initialize or receive orientation event] --> SCREEN{Screen Orientation API available?}
    SCREEN -- Yes --> TYPE[Read screen orientation type]
    TYPE --> CLASSIFY[Classify portrait or landscape]
    SCREEN -- No --> MEDIA{matchMedia available?}
    MEDIA -- Yes --> MATCH[Read portrait media query]
    MEDIA -- No --> VIEWPORT[Compare viewport height and width]
    MATCH --> STATE[Update Orientation state]
    CLASSIFY --> STATE
    VIEWPORT --> STATE
    STATE --> CLEANUP[Remove listeners on unmount]

    classDef event fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef decision fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef state fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
    classDef cleanup fill:#ffe2e2,stroke:#c53030,color:#5b1a1a,stroke-width:1.5px;

    class START,TYPE,CLASSIFY,MATCH,VIEWPORT event;
    class SCREEN,MEDIA decision;
    class STATE state;
    class CLEANUP cleanup;
```

## Implementation guidance

- Use the hook inside a React component or another hook; it calls React state and effects.
- Do not read browser globals at module initialization.
- Do not assume every device supports Screen Orientation API events.
- Use `usePage().orientation` when a component must stay exactly synchronized with route visibility.
