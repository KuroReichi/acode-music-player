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
