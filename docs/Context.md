## Contexts and playback

| Document                                                  | Description                                                                              |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Tracks context](./context/TracksContext.md)              | Public useTracks API, queue state, import operations, and controls.                      |
| [Music library context](./context/MusicLibraryContext.md) | Saved library tree, folder scanning, persistence, and adding library items to the queue. |
| [Audio playback](./context/AudioPlayback.md)              | Audio lifecycle, source ownership, progression, and error recovery.                      |
| [Player preferences](./context/PlayerPreferences.md)      | Shuffle/repeat-current-track preferences and compatibility behavior.                     |
| [Track import](./context/TrackImport.md)                  | Queue file/folder imports, supported formats, metadata, and artwork resources.           |
| [Page context](./context/PageContext.md)                  | Route registration, orientation filtering, page state, and keep-mounted behavior.        |
| [Orientation hook](./context/OrientationHook.md)          | Orientation API, browser fallbacks, and listener lifecycle.                              |

## Persistence

| Document                                  | Description                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| [Plugin database](./database/Database.md) | localStorage wrapper, plugin-scoped keys, current records, and migration behavior. |

The former context documentation index, [MusicPlayerContext.md](./context/MusicPlayerContext.md), now redirects here.

## Development

- **npm run dev** starts the development build.
- **npm run typecheck** checks TypeScript without emitting files.
- **npm run build** type-checks and creates the production plugin bundle.
