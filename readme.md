# Kuro Music Player

## Version 1.1.2

This update improves playback responsiveness, icon transitions, and Settings navigation. It also synchronizes release metadata and adds a repository-wide Prettier check for files outside `docs/`.

- **Responsive playback controls:** Play/Pause state updates immediately on interaction and is reconciled with the actual audio element state.
- **Precomputed icon transitions:** Play/Pause compound-path morphs are prepared ahead of interaction and reused from a bounded cache.
- **Filled offline icons:** Material Symbols generation prioritizes Rounded Filled weight 600 paths, with local variant fallbacks.
- **Settings navigation:** Removed the redundant page header; breadcrumbs now provide the Settings navigation path.
- **Formatting:** Added `npm run format` and `npm run format:check`; CI checks all Prettier-supported repository files outside `docs/`.

**Kuro Music Player** is an open-source local music player plugin for [Acode](https://acode.app/). It brings audio playback and music organization into a dedicated Acode sidebar workspace, with a persistent Library, an editable playback Queue, track metadata and artwork, configurable gestures, and a draggable Floating Player.

The interface supports portrait and landscape layouts so you can manage music while keeping your coding workspace open.

## Features

### Local music playback

- Play supported local audio files through Acode's file browser.
- Display track title, artist, album information, and embedded artwork when available.
- Control playback with previous, play/pause, next, seek, Shuffle, and Repeat One.
- Set the default playback speed from **0.5× to 2×**.
- Continue through the Queue with wrap-around navigation.
- Receive an optional notification when automatic playback advances to the next track.

Playback uses the browser's HTML Audio engine. Queue preparation stores only file references and metadata; it does not retain audio bytes for every queued track. When a local track is selected, Kuro Music reads that file, creates a MIME-typed Blob URL for the active source, and revokes the URL when the source is detached. Only the active track is materialized for playback. Actual codec support depends on the Android WebView/browser engine and the device.

### Offline Material Symbols

The interface uses a locally bundled Material Symbols Rounded SVG registry generated from `@material-symbols-svg/metadata`.

- The build bundles the available icon paths into the plugin, so icons render without an internet connection.
- The icon renderer uses a shared 24 × 24 SVG coordinate system.
- Rounded Filled weight-600 paths are preferred, with local fallbacks for unavailable variants.
- Play/Pause compound-path morphs are prepared before interaction and reused from a bounded cache.
- Flubber morphs icon paths between states, including icons with different numbers of subpaths.
- No Iconify API or remote icon font is requested at runtime.

Material Symbols are by Google and distributed under the Apache License 2.0.

### Queue management

- Add individual files, folders, or items already saved in the Library.
- Search the current Queue by track title.
- Reorder tracks with drag and drop or move them up and down.
- Mark tracks as favorites and remove tracks from the Queue without deleting their original files.
- Sort each newly imported batch before playback assets are prepared:
    - Title (A–Z) or Title (Z–A)
    - Artist (A–Z) or Artist (Z–A)
    - Newest or Oldest file modification time
    - Randomize
- Render imported tracks incrementally after sorting, instead of waiting for an entire folder to finish preparing.
- Optionally restore the Queue after reopening the plugin.

The Queue and Library have different responsibilities: the Queue contains prepared tracks for playback, while the Library stores references to the original files and folders.

### Queue playback preferences

The Queue settings include a few controls for safer and more predictable playback:

- **Prevent accidental track switching:** ignore normal taps on other Queue rows while a track is playing. Use the track's **Play** menu action to switch intentionally. Tapping the active track still toggles playback.
- **Shuffle only unplayed tracks:** visit each track once per Shuffle cycle. The next cycle avoids immediately selecting the track that ended the previous cycle.
- **Remember Shuffle** and **Remember Repeat One:** optionally restore their previous states when the plugin is reopened.
- **Auto play first track added:** start playback when a user adds the first track to an empty Queue.
- **Save Queue Tracks:** restore all tracks, only favorite tracks, or disable Queue restoration.

### Persistent music Library

- Save references to audio files and folders accessible through Acode.
- Scan folders recursively to discover supported audio files.
- Expand folders, refresh their contents, and remove entries from the Library.
- Add a file, an unloaded folder, or the contents of an already-loaded folder to the Queue.
- Avoid duplicate Library entries and respect Acode's excluded-folder setting.

The Library stores references to selected files and folders. It does not move, copy, or reorganize the original audio files. IndexedDB is the primary Library store; a local storage fallback is used when IndexedDB is unavailable.

### Track metadata and artwork

Kuro Music reads available audio metadata, including title, artist, album, and embedded artwork.

- A missing title falls back to the file name.
- Missing or invalid artwork does not prevent an otherwise playable track from being added.
- Artwork URLs and playback assets are managed at runtime and are not serialized into saved Queue records.

The format registry distinguishes between files recognized for Library/metadata processing and formats registered for HTML Audio playback.

**Registered for HTML Audio playback:**

`3gp`, `aac`, `flac`, `m4a`, `mp3`, `oga`, `ogg`, `opus`, `wav`, `weba`, `webm`, and `wma`.

**Recognized for file/metadata processing, but not registered for HTML Audio playback:**

`3ga`, `aif`, `aifc`, `aiff`, `alac`, `amr`, `ape`, `au`, `caf`, `dff`, `dsf`, `m4b`, `m4p`, `mid`, `midi`, `mka`, `mp1`, `mp2`, `mpc`, `mpga`, `tta`, `voc`, and `wv`.

Recognition does not guarantee that a format can be played by the device's HTML Audio engine.

### Artwork gestures

The Main player artwork supports optional playback gestures:

- **Artwork seek:** double-tap the left or right side to seek backward or forward. Choose a skip interval of 3, 5, 10, or 15 seconds.
- **Artwork hold boost:** press and hold the artwork while playing to temporarily increase playback speed. Configure the activation delay and boost rate.

Both features can be enabled or disabled in Settings.

### Floating Player

The Floating Player provides playback controls in a compact overlay while you work elsewhere in Acode.

- Drag the player by its header and keep it within the viewport.
- Display the current track's artwork as a dimmed, blurred background.
- Control previous, play/pause, and next playback, with a progress indicator.
- Minimize the player into an artwork-backed bubble.
- Drag the minimized bubble; it docks to the nearest screen edge.
- Restore the player from the bubble's position. The normal player position follows the bubble's docked location.
- Close and reopen the player without losing its last normal position during the current WebView session.

## Offline interface icons

The plugin bundles Material-style SVG path data in its local icon registry. Icon rendering does not request remote Iconify icon data and works without a network connection. Flubber path transitions also run locally.

The Library uses Acode's file-icons API when available and falls back to bundled folder and audio-file icons when the API is unavailable or fails.

## Workspace

Kuro Music is organized into four pages:

| Page         | Description                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| **Main**     | Track artwork, metadata, playback progress, controls, and the portrait Queue panel.                             |
| **Queue**    | Search, select, reorder, favorite, and remove tracks. The dedicated page is available in landscape orientation. |
| **Library**  | Add, browse, refresh, and manage saved audio file and folder references.                                        |
| **Settings** | Configure playback, artwork gestures, Queue behavior, and general preferences.                                  |

### Settings categories

| Category             | Available options                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Playback**         | Default playback speed, Remember Shuffle, Remember Repeat One, next-song notification.                                   |
| **Artwork gestures** | Artwork seek, skip interval, artwork hold boost, hold duration, boost speed.                                             |
| **Queue**            | Queue ordering, Queue restoration mode, accidental track-switch protection, unplayed-only Shuffle, first-track autoplay. |
| **General**          | Reset all settings.                                                                                                      |

Settings subpages use the breadcrumb trail as their only page-navigation header. Select **Settings** in the breadcrumb to return to the category list.

## Getting started

1. Open **Kuro Music Player** from the Acode sidebar.
2. Open **Library** and add an audio file or a music folder.
3. Add a Library item to the playback Queue.
4. Select a track to start playback.
5. Open **Settings** to customize playback, gestures, and Queue behavior.

To switch tracks while **Prevent accidental track switching** is enabled, open the track's action menu and choose **Play**.

## Data and persistence

| Data                                 | Storage and behavior                                                                                             |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Library**                          | Saved persistently in IndexedDB, with a local-storage fallback. Stores references to original files and folders. |
| **Playback preferences**             | Stored between sessions through the plugin-scoped database.                                                      |
| **Favorites**                        | Favorite source-file URLs are stored separately from the active Queue.                                           |
| **Queue**                            | Restored only when **Save Queue Tracks** is set to **All** or **Only favorite tracks**.                          |
| **Playback assets and artwork URLs** | Runtime resources. They are rebuilt when tracks are restored and are not serialized.                             |
| **Floating Player position**         | Stored for the current WebView session.                                                                          |

**Reset all settings** restores preference defaults. It does not delete the saved Library, favorite IDs, or the active Queue.

## Documentation

Technical documentation is maintained in the `docs/` directory.

| Guide                                                                                                                     | Covers                                                                                   |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [Context and State Architecture](https://github.com/KuroReichi/acode-music-player/blob/master/docs/Context.md)            | Provider composition and public context/hook index.                                      |
| [Tracks Context](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/TracksContext.md)              | Queue state, playback API, favorites, and provider behavior.                             |
| [Music Library Context](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/MusicLibraryContext.md) | Library tree, folder scanning, and persistence.                                          |
| [Audio Playback](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/AudioPlayback.md)              | Audio lifecycle, source ownership, progression, and Shuffle cycles.                      |
| [Track Import](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/TrackImport.md)                  | File discovery, Queue ordering, incremental import, metadata, and resource cleanup.      |
| [Player Preferences](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/PlayerPreferences.md)      | Preference defaults, settings, and persistence rules.                                    |
| [Page Context](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/PageContext.md)                  | Route registration, navigation, and orientation behavior.                                |
| [Orientation Hook](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/OrientationHook.md)          | Viewport orientation detection and listener lifecycle.                                   |
| [Floating Player State](https://github.com/KuroReichi/acode-music-player/blob/master/docs/context/FloatingPlayer.md)      | Floating Player visibility state and ownership.                                          |
| [Icon Transitions](https://github.com/KuroReichi/acode-music-player/blob/master/docs/interface/IconTransitions.md) | Local Material Symbols registry, icon rendering, precomputed Flubber morphs, and transition lifecycle. |
| [Plugin Database](https://github.com/KuroReichi/acode-music-player/blob/master/docs/database/Database.md)                 | Plugin-scoped localStorage records, Queue restoration, favorites, and Library migration. |

## Build from source

Clone the repository and install its dependencies:

```sh
git clone https://github.com/KuroReichi/acode-music-player.git
cd acode-music-player
npm install
```

### Available scripts

| Command                | Description                                                        |
| ---------------------- | ------------------------------------------------------------------ |
| `npm run dev`          | Start the local development build and watch for changes.           |
| `npm run typecheck`    | Run the TypeScript type check without emitting files.              |
| `npm test`             | Run the project test suite.                                        |
| `npm run build`        | Type-check, build the production plugin, and package `plugin.zip`. |
| `npm run format`       | Format Prettier-supported repository files outside `docs/`.        |
| `npm run format:check` | Verify Prettier formatting outside `docs/` without changing files. |

The build uses the metadata in `plugin.json`. The package includes the configured README, changelog, icon, bundled output, and plugin assets.

## Project structure

```text
.
├── docs/                 # Context, playback, import, and persistence guides
├── scripts/              # Development and production build configuration
├── src/
│   ├── context/          # React providers, public hooks, and player logic
│   ├── database/         # Plugin database and Library persistence
│   ├── interface/        # Sidebar pages, components, and Floating Player
│   ├── media/            # Audio formats, scanning, metadata, and asset cache
│   └── types/            # Shared TypeScript contracts
├── tests/                # Unit and regression tests
├── plugin.json           # Acode plugin manifest
└── package.json          # Dependencies and scripts
```

## Project information

- **Repository:** [KuroReichi/acode-music-player](https://github.com/KuroReichi/acode-music-player)
- **Plugin ID:** `kuro.music.player`
- **Version:** `1.1.2`
- **Author:** Kuro Reichi
- **License:** [Apache-2.0](https://github.com/KuroReichi/acode-music-player/blob/master/LICENSE)

Contributions, bug reports, and feature suggestions are welcome through the repository's issue tracker.
