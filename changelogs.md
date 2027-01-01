# 1.1.0 — Reliability, offline assets, and playback memory fixes

This release addresses the Acode plugin-inspector findings and improves offline behavior, compatibility, playback resource usage, and overlay layering.

## Compatibility

- Raised the minimum supported Acode version to **113.8 (version code 1029)**, matching the minimum required by the Library file-icons integration.
- Added a guarded fallback when Acode's `fileicons` API is unavailable or throws, so the Library remains renderable instead of failing during module evaluation.

## Offline icons

- Replaced runtime Iconify API loading with a local SVG path registry bundled into the plugin.
- Removed the runtime `@iconify/react` dependency and all icon-data fetches from `api.iconify.design` and `api2.iconify.design`.
- Preserved SVG rendering and Flubber path morph transitions for supported local icons.
- Added local folder and audio-file fallback icons for Library entries.

## Playback memory and resource lifecycle

- Changed Queue preparation to cache metadata and resolve an Acode internal playback URL instead of reading each queued audio file into a retained Blob.
- Playback now uses Acode's `toInternalUrl()` result for local audio sources, keeping original audio bytes out of the Queue's long-lived cache.
- Kept metadata and embedded artwork handling separate from audio playback resources.
- Added an explicit `AudioAssetCache.clear()` lifecycle method and call it during plugin unmount.
- Added generation guards so in-flight metadata and Library preload tasks cannot repopulate the cache after it has been cleared.
- Kept Queue leases as lightweight ownership references; they no longer pin audio file bytes in memory.

## Interface and documentation

- Lowered the Floating Player stacking level so Acode dialogs and command surfaces can appear above it.
- Updated the README with minimum Acode compatibility, offline icon behavior, internal audio URL handling, and resource cleanup details.
- Added regression coverage for offline icons, guarded file-icons fallback, bounded playback resources, cache cleanup, version metadata, and Floating Player stacking.

## 1.0.0 — Initial release

- Added local audio playback, Queue management, and a persistent Library.
- Added track metadata and embedded artwork.
- Added the Floating Player with draggable and minimized states.
- Added configurable playback controls and artwork gestures.
