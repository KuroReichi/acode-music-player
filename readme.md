# Kuro Music Player

**Kuro Music Player** is an open-source local music player plugin for [Acode](https://acode.app/). It brings audio playback and music organization into a dedicated sidebar workspace, with a persistent Library, an editable playback Queue, track metadata and artwork, configurable playback gestures, and a draggable Floating Player.

The interface supports portrait and landscape layouts so you can manage music while keeping your coding workspace open.

## Compatibility

- **Minimum Acode version:** 113.8 (version code 1029).
- **Plugin version:** 1.1.0.
- **Platform:** Acode on Android.

The minimum version matches the Acode APIs used for Library file icons and local playback URL resolution.

## Features

### Local music playback

- Play supported local audio files through Acode's file browser.
- Display track title, artist, album information, and embedded artwork when available.
- Control playback with previous, play/pause, next, seek, Shuffle, and Repeat One.
- Set the default playback speed from **0.5× to 2×**.
- Continue through the Queue with wrap-around navigation.

Playback uses the browser's HTML Audio engine. Local file URLs are resolved through Acode's `toInternalUrl()` API before they are assigned to the audio element. The Queue stores lightweight file references and playback URLs; it does not retain a full audio Blob for every queued track. Audio bytes are read temporarily for metadata extraction, while the playback cache stores URLs rather than copies of the original audio.

Actual codec support depends on the Android WebView/browser engine and the device.

### Queue management

- Add individual audio files or whole folders from the Library.
- Search the current Queue by track title.
- Select a track to start playback.
- Reorder tracks with drag and drop, or move them up and down.
- Remove tracks without deleting the original audio files.
- View the Queue alongside the player in portrait layout, or open the dedicated Queue page in landscape layout.

The Queue is session state. It starts empty after the plugin is reloaded; it is separate from the saved Library.

### Persistent music Library

- Save references to audio files and folders accessible through Acode.
- Scan folders recursively to discover supported audio files.
- Expand folders, refresh their contents, and remove entries from the Library.
- Add one file, a folder, or the contents of a loaded folder to the Queue.
- Avoid duplicate Library entries and respect Acode's excluded-folder setting.

The Library stores references to your selected files and folders. It does not move or reorganize your original audio files. IndexedDB is the primary Library store; a local-storage fallback is used when IndexedDB is unavailable.

### Track metadata and artwork

Kuro Music reads available audio metadata, including title, artist, album, and embedded artwork.

- A missing title falls back to the file name.
- Missing or invalid artwork does not prevent an otherwise playable track from being added.
- Artwork URLs are managed separately from playback URLs and are released when their owning Queue track is removed or the plugin is unloaded.

The audio format registry distinguishes between files recognized by the Library/metadata pipeline and formats registered for playback through the browser's HTML Audio engine. Actual playback also depends on the device and available codec support.

**Registered for HTML Audio playback:** `3gp`, `aac`, `flac`, `m4a`, `mp3`, `oga`, `ogg`, `opus`, `wav`, `weba`, `webm`, and `wma`.

**Recognized for file/metadata processing, but not registered for HTML Audio playback:** `3ga`, `aif`, `aifc`, `aiff`, `alac`, `amr`, `ape`, `au`, `caf`, `dff`, `dsf`, `m4b`, `m4p`, `mid`, `midi`, `mka`, `mp1`, `mp2`, `mpc`, `mpga`, `tta`, `voc`, and `wv`.

Recognition does not guarantee that a format can be played by the device's HTML Audio engine.

### Artwork gestures

The Main player artwork supports optional playback gestures:

- **Artwork seek:** double-tap the left or right side to seek backward or forward. Choose a skip interval of 3, 5, 10, or 15 seconds.
- **Artwork hold boost:** press and hold the artwork to temporarily increase playback speed. Configure the activation delay and boost rate.

Both features can be enabled or disabled in Settings.

### Floating Player

The Floating Player provides playback controls in a compact overlay while you work elsewhere in Acode.

- Drag the player by its header and keep it within the viewport.
- Display the current track's artwork as a blurred, dimmed background.
- Control previous, play/pause, and next playback, with a progress indicator.
- Minimize the player into an artwork-backed bubble.
- Drag the minimized bubble; it docks to the nearest screen edge.
- Restore the player from the bubble's position. The normal player position follows the bubble's docked location.
- Close and reopen the player without losing its last normal position for the current session.

The overlay uses a lower stacking level so Acode dialogs and command surfaces can remain above it.

### Offline interface icons

All icons used by the plugin are defined in a local SVG path registry and bundled into the production JavaScript. Icon rendering does not call Iconify's remote API, download icon data at startup, or require an internet connection. SVG rendering and Flubber path transitions are performed locally.

The Library uses Acode's file-icons API when available and falls back to the plugin's local folder and audio-file icons if that API is unavailable.

## Workspace

Kuro Music is organized into four pages:

| Page | Description |
| --- | --- |
| **Main** | Track artwork, metadata, playback progress, controls, and the portrait Queue panel. |
| **Queue** | Search and manage the current playback Queue. The dedicated page is available in landscape orientation. |
| **Library** | Add, browse, refresh, and manage saved audio file and folder references. |
| **Settings** | Configure playback speed and artwork gestures. |

## Getting started

1. Open Kuro Music Player from the Acode sidebar.
2. Open **Library** and add an audio file or a music folder.
3. Add a Library item to the Queue.
4. Select a track from the Queue to start playback.
5. Open **Settings** to customize playback speed and artwork gestures.

## Data and persistence

- **Library:** saved separately from the playback Queue in IndexedDB, with a local-storage fallback.
- **Playback preferences:** saved between sessions, including Shuffle, Repeat One, playback speed, and artwork gesture settings.
- **Queue:** held in memory for the current session and starts empty after reload.
- **Playback URLs:** Acode internal URLs; audio bytes are not copied into a long-lived Blob for each Queue entry.
- **Metadata and artwork:** metadata uses a bounded cache; artwork object URLs have explicit cleanup.
- **Floating Player position:** stored for the current browser/WebView session.

## Build from source

Clone the repository and install its dependencies:

```sh
git clone https://github.com/KuroReichi/acode-music-player.git
cd acode-music-player
npm install
```

### Available scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development build and watch for changes. |
| `npm run typecheck` | Run the TypeScript type check without emitting files. |
| `npm test` | Run the project test suite. |
| `npm run build` | Type-check, build the production plugin, and package `plugin.zip`. |

The build uses the metadata in `plugin.json` and includes the configured README, changelog, icon, bundled output, and plugin assets in the generated package.

## Documentation

Technical documentation is maintained in the `docs/` directory. It covers the context architecture, audio playback, Library behavior, Queue import, preferences, and persistence.

## Project information

- **Repository:** [KuroReichi/acode-music-player](https://github.com/KuroReichi/acode-music-player)
- **Plugin ID:** `kuro.music.player`
- **Version:** `1.1.0`
- **Author:** Kuro Reichi
- **License:** [Apache-2.0](https://github.com/KuroReichi/acode-music-player/blob/dev/LICENSE)

Contributions, bug reports, and feature suggestions are welcome through the repository's issue tracker.
