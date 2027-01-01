# 1.1.2 — Responsive playback and refined Settings navigation

## Playback and icon transitions

- Play/Pause controls now update `isPlaying` optimistically on direct user interaction, then reconcile the state with the actual `HTMLAudioElement` after playback succeeds or fails.
- Precomputed Play → Pause and Pause → Play morph interpolators before the first playback interaction and reuse them from a bounded cache, removing Flubber geometry preparation from the click path.
- Increased the default icon interpolation segment length to reduce setup and per-frame geometry work while retaining compound-path interpolation.
- Material Symbols generation now prioritizes **Rounded Filled weight 600** paths, with local fallbacks for icons that do not expose the preferred variant.
- Kept all icon paths and morphing local so playback controls continue to work offline.

## Settings and navigation

- Removed the redundant Settings page header and back button.
- Promoted the breadcrumb trail to the sole Settings navigation header. The current page is identified with `aria-current="page"`, and the Settings breadcrumb returns to the category list.

## Documentation and developer experience

- Updated the README release summary, version information, icon behavior, Settings navigation, and available build scripts.
- Updated Audio Playback and Tracks Context documentation to describe optimistic playback state and media-event reconciliation, including the state flow and consumer example.
- Added an Icon Transitions guide covering the local Material Symbols registry, Play/Pause precomputation, bounded morph caching, and the SVG animation lifecycle.
- Added `npm run format` and `npm run format:check`. Prettier covers supported repository files outside `docs/`; documentation keeps its existing two-space code-example style.
- Added a CI formatting check before unit tests and production build.
- Synchronized `package.json`, `package-lock.json`, and `plugin.json` to version **1.1.2**.

---

# 1.1.1 — Local playback and complete offline Material Symbols

This update fixes the playback source failure and the incomplete Material Symbols registry found during device testing.

## Compatibility

- Raised the minimum supported Acode version to **113.8 (version code 1029)**, matching the minimum required by the Library file-icons integration.
- Added a guarded fallback when Acode's `fileicons` API is unavailable or throws, so the Library remains renderable instead of failing during module evaluation.

## Local audio playback

- Queue preparation stores file references and metadata without resolving or retaining a playback URL for every track.
- Local audio bytes are read only when the user selects a track.
- Creates a MIME-typed Blob URL for the active audio source instead of assigning an Acode internal URL directly to HTML Audio.
- Revokes the active object URL when the source is detached and releases stale asynchronous source requests.
- Calls `AudioAssetCache.clear()` on plugin unmount to release cached metadata and Library preload state; in-flight work is guarded against repopulating cleared state.
- Keeps remote HTTP(S) playback URLs direct and avoids creating unnecessary Blob URLs for them.

## Offline Material Symbols and Flubber

- Added `@material-symbols-svg/metadata` as a build-time source for the complete Material Symbols catalog.
- Added a generator that bundles every Material Symbols path referenced by the plugin and regenerates the matching `IconTypes` union.
- Removed the limited hand-maintained path list; all catalogued symbols are available locally without Iconify network requests.
- Updated the SVG viewBox to the Material Symbols 960-unit coordinate system.
- Reworked Flubber morphing to interpolate each compound subpath independently, avoiding topology-collapse errors when source and target icons have different subpath counts.
- Added regression coverage for every generated icon, offline rendering contracts, and lazy Blob URL lifecycle.

## 1.0.0 - Initial Release

This changelog records the features, refinements, and documentation included in Kuro Music Player **1.0.0**.

## Playback and Queue

- Added configurable Queue ordering for newly imported batches: Title (A–Z/Z–A), Artist (A–Z/Z–A), Newest, Oldest, and Randomize. Sorting runs on file references before playback assets are prepared; title and artist modes use metadata-only reads.
    - Source: [Queue ordering and import pipeline](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5).
- Queue imports now publish tracks incrementally. Each track is prepared, appended, and rendered before the next file is processed.
    - Source: [incremental Queue import](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5).
- Added **Remember Shuffle**, **Remember Repeat One**, **Shuffle only unplayed tracks**, and optional **Notify next song** notifications for automatic progression.
    - Source: [playback and Queue preferences](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added **Auto play first track added** for a previously empty Queue.
    - Source: [Queue playback preferences](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added Queue restoration modes: **All**, **Only favorite tracks**, and **Disable**, together with favorite-aware Queue restoration.
    - Source: [Queue persistence and favorites](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added **Prevent accidental track switching**. When enabled, normal taps on other Queue rows are ignored while playback is active; the explicit **Play** action in a track menu can still switch tracks intentionally. The behavior is wired for portrait and landscape Queue layouts.
    - Source: [Queue selection protection](https://github.com/KuroReichi/acode-music-player/commit/4aeaa24d6d29dffdc8165b1109e74687ed1f4bd5), [landscape integration](https://github.com/KuroReichi/acode-music-player/commit/493567dd4855f3fbd2142317a24f36f807ad4c0a).
- The ineffective **Pause when muted** option and its unused preference and audio lifecycle handlers are no longer part of the player.
    - Source: [Queue preference and player cleanup](https://github.com/KuroReichi/acode-music-player/commit/4aeaa24d6d29dffdc8165b1109e74687ed1f4bd5).
- Refined artwork seek feedback with a fading dim overlay and a ripple that spans the gesture area without clipping at the boundary between backward and forward seeking.
    - Source: [seek feedback animation](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5), [ripple bounds](https://github.com/KuroReichi/acode-music-player/commit/ef86c856a8b94e8050a34c5a36a55099ee82b1ed).

## Interface and usability

- Reorganized Settings into **Playback**, **Artwork gestures**, **Queue**, and **General** categories. Value-based settings use Acode Select dialogs, with compact toggles, sliders, and square choice controls.
    - Source: [Settings redesign](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8), [compact controls](https://github.com/KuroReichi/acode-music-player/commit/8b15898eb9bf2641ee40668431ca010a1b8ec36f).
- Standardized interface dimensions with fixed pixel values to make the sidebar UI more predictable under Acode UI zoom. Typography, playback controls, and icon sizing were also refined.
    - Source: [fixed-pixel interface sizing](https://github.com/KuroReichi/acode-music-player/commit/7fd7f5cd165138aff8c07767ac16af1e3dc16779), [typography baseline](https://github.com/KuroReichi/acode-music-player/commit/95ecac6a69fb3e0f0bb61c612c095dff23ce945f), [compact icon and playback sizing](https://github.com/KuroReichi/acode-music-player/commit/0d914e493c93ae0f054a3151d6ff1de32670c720).
- Library header actions now adapt to the available sidebar width: labeled buttons, icon-only buttons, or a single Acode Select action menu. Actions remain on one row instead of wrapping or clipping.
    - Source: [responsive Library actions](https://github.com/KuroReichi/acode-music-player/commit/3c62d4e43120886c66a4abb82eacc5f6127864fd), [width-adaptive action modes](https://github.com/KuroReichi/acode-music-player/commit/922d09211935f66a073ac7832e5c6ee8cddefb4c), [Acode Select add menu](https://github.com/KuroReichi/acode-music-player/commit/b08db7903e205e8b70da70ff9859a08cdfc61155).
- Floating Player sizing is more consistent between portrait and landscape. The landscape width is expanded within viewport bounds, the header no longer clips at its right edge, and header height is normalized across orientations.
    - Source: [header height](https://github.com/KuroReichi/acode-music-player/commit/f90a94034c45def32adbd79e320d15fc87612327), [landscape width](https://github.com/KuroReichi/acode-music-player/commit/7500f2c4950d7448f2706088e740ea1a9a2ae2eb), [header clipping](https://github.com/KuroReichi/acode-music-player/commit/2369229f70ce96c47cc0bac23165ad5984be9d1b).
- Compressed the plugin icon to approximately **30 KB**.
    - Source: [icon compression](https://github.com/KuroReichi/acode-music-player/commit/04567a4bb4ed0ff41f7b0007fa75d603fab70de2).

## Documentation and developer experience

- Expanded the context documentation with provider composition, public hook references, flow diagrams, usage examples, Queue behavior, and persistence details. Added a dedicated Floating Player state guide.
    - Source: [context and persistence guides](https://github.com/KuroReichi/acode-music-player/commit/9c2849f1100829c2ebf94b9dbd3d716dbacda60b).
- Updated the README with current features, workspace pages, settings, persistence behavior, build scripts, and project structure.
    - Source: [README update](https://github.com/KuroReichi/acode-music-player/commit/58e07e812eecb98e41632a2d8366f12345664f73).
- Changed README documentation and license links to absolute GitHub URLs so links open correctly from Acode's WebView instead of resolving against localhost.
    - Source: [absolute GitHub links](https://github.com/KuroReichi/acode-music-player/commit/1b2098421ed8ee3ce86eaa224b56bf974e618af7).
- Added regression coverage for Queue ordering, incremental imports, Queue selection protection, layout contracts, and artwork seek presentation.
    - Source: [Queue import and artwork tests](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5), [layout and ripple coverage](https://github.com/KuroReichi/acode-music-player/commit/ef86c856a8b94e8050a34c5a36a55099ee82b1ed).
