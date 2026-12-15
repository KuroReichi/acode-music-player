# Kuro Music Context System

This folder documents the public React context APIs and the internal hooks that implement them. The public API provides shared state and operations; player and queue UI remain in interface components.

## Documentation map

| Document                                     | Covers                                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------------------------ |
| [Tracks context](./TracksContext.md)         | Provider setup, the `useTracks()` API, collection state, and consumer examples.            |
| [Audio playback](./AudioPlayback.md)         | Internal audio hook, event lifecycle, progression, source ownership, and error recovery.   |
| [Player preferences](./PlayerPreferences.md) | Persistent shuffle/repeat settings and how consumers update them.                          |
| [Track import](./TrackImport.md)             | File and folder import, scanning, metadata, artwork, and cleanup.                          |
| [Page context](./PageContext.md)             | Route registration, kept-mounted page state, orientation filtering, and rotation fallback. |
| [Orientation hook](./OrientationHook.md)     | The `useOrientation()` API, browser fallbacks, and listener lifecycle.                     |

## Public API

Import public APIs from `src/context`:

- `TracksProvider` and `useTracks()` share the track collection, playback controls, import operations, and player preferences.
- `PageProvider` and `usePage()` share the visible routes, active page, and current orientation.
- `Orientation` and `useOrientation()` expose the standalone orientation type and hook.

The implementation hooks `useAudioPlayer()`, `usePlayerPreferences()`, and `useTrackImporter()` are internal. They are intentionally not exported from `src/context/index.ts`. Consumers should use `useTracks()` rather than importing those hooks directly.

The `MusicTrack` and page-definition types are imported from `src/types/MusicTrack` and `src/types/PageDefinition`; they are not context-barrel exports.

## Provider and data flow

`PageProvider` wraps the routed UI. `TracksProvider` wraps consumers that need music state. Inside it, one preferences hook, one player hook, and one importer hook are composed into the `TracksContext` value.

```mermaid
flowchart TD
    APP[Application] --> PAGES[PageProvider]
    PAGES --> PAGE_API[usePage consumers]
    APP --> TRACKS[TracksProvider]
    TRACKS --> PUBLIC[useTracks consumers]
    TRACKS --> PLAYER[Internal audio player]
    TRACKS --> IMPORT[Internal track importer]
    TRACKS --> PREF[Internal preferences]
    PLAYER --> PROGRESSION[Shared progression policy]
    PLAYER --> MEDIA[HTMLAudioElement]
    IMPORT --> FILES[Acode file APIs]
    FILES --> METADATA[Browser metadata parser]

    classDef provider fill:#183153,stroke:#4472c4,color:#ffffff,stroke-width:2px;
    classDef api fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef internal fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef resource fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;

    class PAGES,TRACKS provider;
    class PAGE_API,PUBLIC api;
    class PLAYER,IMPORT,PREF,PROGRESSION,FILES,METADATA internal;
    class MEDIA resource;
```

The actual application mounts `PageProvider` outside `TracksProvider` in `src/interface/SidebarApp.tsx`. See the linked pages for provider contracts, implementation details, and working consumer patterns.

## Implementation guidance

1. Keep collection and playback state in `TracksProvider`; do not create a second player or preference instance in a page.
2. Use `useTracks()` only below `TracksProvider` and `usePage()` only below `PageProvider`.
3. Add route visibility metadata to `PageDefinition` instead of hard-coding orientation checks in navigation components.
4. Keep browser-owned resources, such as audio and artwork object URLs, with the internal hook that creates and cleans them.
5. When changing a provider contract, update its dedicated document and this index.
