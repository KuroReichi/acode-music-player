# Floating Player State

`useFloatingPlayer()` is a small state hook exported from `src/context`. It provides the open/closed state used by the AppBar to mount or unmount the Floating Player. It is not a React context provider and does not manage playback; playback state and controls remain owned by `useTracks()`.

## API

The hook returns a two-item tuple:

| Tuple item | Type | Purpose |
| --- | --- | --- |
| `isOpen` | `boolean` | Whether the Floating Player window should be rendered. |
| `setOpen` | `React.Dispatch<React.SetStateAction<boolean>>` | Opens, closes, or toggles the window state. |

The state is local to the component that calls the hook. The AppBar is the current owner. The Floating Player is rendered into `document.body` through a React portal so it can float above the sidebar layout.

## Usage

A component can use the hook to expose an accessible toggle. In the application, `AppBar` also mounts the window when `isOpen` is true and closes it through the `onClose` callback.

```tsx
import type React from "react";
import { useFloatingPlayer } from "src/context";

function FloatingPlayerToggle(): React.JSX.Element {
  const [isOpen, setOpen] = useFloatingPlayer();

  return (
    <button
      type="button"
      aria-pressed={isOpen}
      onClick={() => setOpen((current) => !current)}>
      {isOpen ? "Close player" : "Open player"}
    </button>
  );
}
```

## Lifecycle and ownership

- The hook initializes as closed on mount.
- It does not persist open state to localStorage or sessionStorage.
- Closing the Floating Player unmounts the window component; the audio session continues because it belongs to `TracksProvider`.
- The window's draggable position is separate from this hook. `FloatingPlayer.tsx` stores its last expanded position in `sessionStorage` under `kuro-music-floating-position`.
- Minimize/restore state, drag state, and edge docking belong to the Floating Player component, not the visibility hook.

```mermaid
flowchart TD
  APPBAR[AppBar mounts] --> HOOK[useFloatingPlayer]
  HOOK --> STATE[isOpen = false]
  BUTTON[User toggles button] --> SET[setOpen]
  SET --> OPEN{isOpen?}
  OPEN -- Yes --> PORTAL[Render FloatingPlayer portal]
  OPEN -- No --> HIDDEN[Do not render window]
  PORTAL --> CLOSE[onClose callback]
  CLOSE --> SETCLOSE[setOpen false]
  SETCLOSE --> HIDDEN

  classDef owner fill:#183153,stroke:#4472c4,color:#fff,stroke-width:2px;
  classDef state fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
  classDef action fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
  class APPBAR,HOOK owner;
  class STATE,OPEN,HIDDEN state;
  class BUTTON,SET,PORTAL,CLOSE,SETCLOSE action;
```

## Implementation guidance

- Use `useFloatingPlayer()` only for window visibility.
- Use `useTracks()` for current track, progress, and playback controls.
- Keep the portal and drag/resize behavior inside the Floating Player UI.
- Do not expect the hook to preserve visibility across a page reload.
