# Kuro Music Player

**Kuro Music Player** is an open-source music player plugin for [Acode](https://acode.app/). It brings local audio playback into Acode through a dedicated sidebar workspace, with a persistent music library, an editable playback queue, track metadata and artwork, configurable playback gestures, and a compact floating player.

The interface is designed to work across portrait and landscape layouts while keeping playback controls and music organization close to your coding workspace.

## Features

### Music playback

- Play audio files selected through Acode's file browser.
- View track title, artist, playback progress, and embedded artwork when available.
- Use previous, play/pause, and next controls.
- Adjust playback speed from **0.5× to 2×**.
- Enable shuffle and repeat-current-track playback.
- Continue through the queue with wrap-around track navigation.

### Queue management

- Add individual audio files or whole folders from the Library.
- Search the current queue by track title.
- Select a track to start playback.
- Reorder tracks with drag and drop, or move them up and down.
- Remove tracks without deleting the original audio files.
- View the queue alongside the player in portrait layout, or open the dedicated Queue page in landscape layout.

The playback queue is session state. It starts empty after the plugin is reloaded; it is not the same as the saved Library.

### Music library

- Save references to audio files and folders accessible through Acode.
- Scan folders recursively to discover supported audio files.
- Expand folders, refresh their contents, and remove entries from the Library.
- Add one file, a folder, or the contents of a loaded folder to the queue.
- Avoid duplicate Library entries and respect Acode's excluded-folder setting.

The Library stores references to your selected files and folders. It does not move or reorganize your original audio files.

### Track metadata and artwork

Kuro Music reads available audio metadata, including title, artist, album, and embedded artwork. Metadata and artwork availability depends on the source file.

The audio format registry distinguishes between formats recognized by the Library/metadata pipeline and formats registered for playback through the browser's HTML Audio engine. Actual playback also depends on the device, browser engine, and available codec support.

**Registered for HTML Audio playback:** `3gp`, `aac`, `flac`, `m4a`, `mp3`, `oga`, `ogg`, `opus`, `wav`, `weba`, `webm`, and `wma`.

**Recognized for file/metadata processing, but not registered for HTML Audio playback:** `3ga`, `aif`, `aifc`, `aiff`, `alac`, `amr`, `ape`, `au`, `caf`, `dff`, `dsf`, `m4b`, `m4p`, `mid`, `midi`, `mka`, `mp1`, `mp2`, `mpc`, `mpga`, `tta`, `voc`, and `wv`.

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
- Minimize the player into an artwork-backed slime-style bubble.
- Drag the minimized bubble; it docks to the nearest screen edge.
- Restore the player from the bubble's position. The normal player position follows the bubble's docked location.
- Close and reopen the player without losing its last normal position for the current session.

## Workspace

Kuro Music is organized into four pages:

| Page         | Description                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------- |
| **Main**     | Track artwork, metadata, playback progress, controls, and the portrait queue panel.                     |
| **Queue**    | Search and manage the current playback queue. The dedicated page is available in landscape orientation. |
| **Library**  | Add, browse, refresh, and manage saved audio file and folder references.                                |
| **Settings** | Configure playback speed, artwork seek, and artwork hold boost.                                         |

## Getting started

1. Open Kuro Music Player from the Acode sidebar.
2. Open **Library** and add an audio file or a music folder.
3. Add a Library item to the queue.
4. Select a track from the queue to start playback.
5. Open **Settings** to customize playback speed and artwork gestures.

## Data and persistence

- **Library:** saved separately from the playback queue.
- **Playback preferences:** saved between sessions, including shuffle, repeat-current-track, playback speed, and artwork gesture settings.
- **Queue:** held in memory for the current session and starts empty after reload.
- **Floating Player position:** stored for the current browser/webview session.

## Build from source

Clone the repository and install its dependencies:

```sh
git clone https://github.com/KuroReichi/acode-music-player.git
cd acode-music-player
npm install
```

Available scripts:

| Command             | Description                                                        |
| ------------------- | ------------------------------------------------------------------ |
| `npm run dev`       | Start the local development build and watch for changes.           |
| `npm run typecheck` | Run the TypeScript type check.                                     |
| `npm test`          | Run the project test suite.                                        |
| `npm run build`     | Type-check, build the production plugin, and package `plugin.zip`. |

The build uses the Acode plugin metadata in `plugin.json` and includes the configured README, changelog, icon, bundled output, and plugin assets in the generated package.

## Project

- **Repository:** [KuroReichi/acode-music-player](https://github.com/KuroReichi/acode-music-player)
- **Plugin ID:** `kuro.music.player`
- **Version:** `1.0.0`
- **Author:** Kuro Reichi
- **License:** [Apache-2.0](LICENSE)

Contributions, bug reports, and feature suggestions are welcome through the repository's issue tracker.
