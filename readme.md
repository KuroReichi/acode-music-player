# Kuro Music Player

Kuro Music Player is an open-source music player plugin for Acode. It provides a playback queue, a saved music library, audio metadata and artwork, and orientation-aware player pages.

## Features

- Play audio tracks from Acode-accessible files and folders.
- Manage the current in-memory queue, reorder tracks, and navigate with shuffle and repeat-current-track controls. Queue progression wraps by default.
- Save file and folder references in a persistent library, then add library entries to the current queue when needed.
- Read title, artist, album, and optional embedded artwork where available.
- Keep audio and artwork resources under player ownership with cleanup when tracks are removed or the queue is cleared.
- Switch between Main, Queue, Library, and Settings pages; Queue is restricted to landscape orientation.

The queue is session state and starts empty after reload. The saved library and playback preferences are stored separately.

## Provider overview

The sidebar app composes its providers as **PageProvider → TracksProvider → MusicLibraryProvider**. **usePage()** manages route visibility and orientation, **useTracks()** exposes queue/playback/import operations, and **useMusicLibrary()** exposes saved library entries. The persistent library is not the active queue; adding a library item to the queue creates a session track through the track importer.

## Documentation

### Contexts and playback

| Document                                                       | Description                                                                              |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Tracks context](./docs/context/TracksContext.md)              | Public useTracks API, queue state, import operations, and controls.                      |
| [Music library context](./docs/context/MusicLibraryContext.md) | Saved library tree, folder scanning, persistence, and adding library items to the queue. |
| [Audio playback](./docs/context/AudioPlayback.md)              | Audio lifecycle, source ownership, progression, and error recovery.                      |
| [Player preferences](./docs/context/PlayerPreferences.md)      | Shuffle/repeat-current-track preferences and compatibility behavior.                     |
| [Track import](./docs/context/TrackImport.md)                  | Queue file/folder imports, supported formats, metadata, and artwork resources.           |
| [Page context](./docs/context/PageContext.md)                  | Route registration, orientation filtering, page state, and keep-mounted behavior.        |
| [Orientation hook](./docs/context/OrientationHook.md)          | Orientation API, browser fallbacks, and listener lifecycle.                              |

### Persistence

| Document                                     | Description                                                                        |
| -------------------------------------------- | ---------------------------------------------------------------------------------- |
| [Plugin database](docs/database/Database.md) | localStorage wrapper, plugin-scoped keys, current records, and migration behavior. |

The former context documentation index, [MusicPlayerContext.md](docs/context/MusicPlayerContext.md), now redirects here.

## Development

- **npm run dev** starts the development build.
- **npm run typecheck** checks TypeScript without emitting files.
- **npm run build** type-checks and creates the production plugin bundle.

## Project

- Repository: [github.com/KuroReichi/acode-music-player](https://github.com/KuroReichi/acode-music-player)
- License: Apache-2.0
