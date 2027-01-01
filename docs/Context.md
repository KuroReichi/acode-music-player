# Context and State Architecture

This directory documents the public React contexts and hooks, plus the internal systems that implement playback, importing, and persistence. Public exports are defined by `src/context/index.ts`.

## Public context and hook guides

| Public API | Owner | Responsibility | Guide |
| --- | --- | --- | --- |
| `useTracks()` / `TracksProvider` | Tracks context | Runtime Queue, selected track, playback controls, imports, favorites, and preferences. | [Tracks Context](./context/TracksContext.md) |
| `useMusicLibrary()` / `MusicLibraryProvider` | Music Library context | Persistent Library roots, folder expansion, refresh, and removal. | [Music Library Context](./context/MusicLibraryContext.md) |
| `usePage()` / `PageProvider` | Page context | Registered routes, orientation-aware navigation, and active page. | [Page Context](./context/PageContext.md) |
| `useOrientation()` | Orientation hook | Reports the current viewport orientation and manages browser listeners. | [Orientation Hook](./context/OrientationHook.md) |
| `useFloatingPlayer()` | Floating Player state hook | Owns the open/closed state used by the AppBar. | [Floating Player State](./context/FloatingPlayer.md) |

## Internal implementation guides

These are not standalone public contexts. They explain systems composed by `TracksProvider` or consumed by public hooks.

| Guide | Scope |
| --- | --- |
| [Audio Playback](./context/AudioPlayback.md) | Media-element lifecycle, source ownership, queue progression, shuffle cycles, and playback errors. |
| [Track Import](./context/TrackImport.md) | Picker operations, folder discovery, pre-import sorting, incremental Queue updates, metadata, and artwork. |
| [Player Preferences](./context/PlayerPreferences.md) | Preference defaults, persistence, and the public preference fields available through `useTracks()`. |
| [Plugin Database](./database/Database.md) | Plugin-scoped localStorage wrapper, current records, and IndexedDB Library storage. |

## Provider composition

`SidebarApp` mounts one page provider, one tracks provider, and one music-library provider. Keep this order: the Library and page UI consume the shared tracks context, while the tracks provider is independent of the Library provider.

```tsx
import type React from "react";
import { MusicLibraryProvider, PageProvider, TracksProvider } from "src/context";
import AppBar from "src/interface/layout/AppBar";
import AppContent from "src/interface/layout/AppContent";
import AppNav from "src/interface/layout/AppNav";

export default function SidebarApp(): React.JSX.Element {
  return (
    <PageProvider>
      <TracksProvider>
        <MusicLibraryProvider>
          <AppBar />
          <AppContent />
          <AppNav />
        </MusicLibraryProvider>
      </TracksProvider>
    </PageProvider>
  );
}
```

```mermaid
flowchart TD
  APP[SidebarApp] --> PAGE[PageProvider]
  PAGE --> TRACKS[TracksProvider]
  TRACKS --> LIBRARY[MusicLibraryProvider]
  LIBRARY --> UI[AppBar, AppContent, AppNav]
  UI --> ROUTES[Registered route components]
  ROUTES --> PAGEHOOK[usePage]
  ROUTES --> TRACKHOOK[useTracks]
  ROUTES --> LIBHOOK[useMusicLibrary]
  APPBAR[AppBar] --> FLOAT[useFloatingPlayer]
  FLOAT --> WINDOW[FloatingPlayer portal]

  classDef provider fill:#183153,stroke:#4472c4,color:#fff,stroke-width:2px;
  classDef hook fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
  classDef ui fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
  class PAGE,TRACKS,LIBRARY provider;
  class PAGEHOOK,TRACKHOOK,LIBHOOK,FLOAT hook;
  class UI,ROUTES,APPBAR,WINDOW ui;
```

## Practical usage

Use the hook that owns the state you need. Do not duplicate provider state in a route component, and do not import internal hooks such as `useAudioPlayer()` or `usePlayerPreferences()` into UI code.

```tsx
import type React from "react";
import { useMusicLibrary, usePage, useTracks } from "src/context";

function CurrentWorkspace(): React.JSX.Element {
  const { activePage, orientation } = usePage();
  const { currentTrack, isPlaying } = useTracks();
  const { libraryItems, isLoading } = useMusicLibrary();

  return (
    <section>
      <p>{activePage.label} · {orientation}</p>
      <p>{currentTrack?.title ?? "No track selected"}</p>
      <p>{isPlaying ? "Playing" : "Paused"}</p>
      <p>{isLoading ? "Loading Library" : `${libraryItems.length} Library roots`}</p>
    </section>
  );
}
```

## Development commands

- `npm run dev` starts the development build.
- `npm run typecheck` checks TypeScript without emitting files.
- `npm run build` type-checks and creates the production plugin bundle.

`MusicPlayerContext.md` is retained as a legacy documentation path; it does not describe an exported context.

When changing a context contract, update its guide and the relevant examples in this index in the same change.
