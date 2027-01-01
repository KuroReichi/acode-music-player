# Unreleased

## Added

- Added configurable Queue ordering for newly imported batches: Title (A–Z/Z–A), Artist (A–Z/Z–A), Newest, Oldest, and Randomize.
  - Source: [Queue ordering and import pipeline](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5).
- Added incremental Queue rendering after the import batch has been sorted. Tracks are prepared and appended one at a time, with an event-loop yield between additions.
  - Source: [incremental Queue import](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5).
- Added **Remember Shuffle** and **Remember Repeat One** preferences.
  - Source: [playback and Queue preferences](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added **Shuffle only unplayed tracks**, with a new cycle that avoids immediately selecting the track that ended the previous cycle.
  - Source: [shuffle-cycle preferences](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added **Auto play first track added** for a previously empty Queue.
  - Source: [Queue playback preferences](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added optional **Notify next song** notifications for automatic end-of-track progression.
  - Source: [playback notification preference](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added Queue persistence modes: **All**, **Only favorite tracks**, and **Disable**.
  - Source: [Queue persistence preferences](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added track favorites and favorite-aware Queue restoration.
  - Source: [Queue preferences and favorite-aware restoration](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added **Prevent accidental track switching** to ignore taps on other Queue rows while playback is active. The explicit **Play** action in a track menu remains available.
  - Source: [Queue track-selection protection](https://github.com/KuroReichi/acode-music-player/commit/4aeaa24d6d29dffdc8165b1109e74687ed1f4bd5).
- Added redesigned Settings categories for Playback, Artwork gestures, Queue, and General, with Acode Select dialogs for value-based options.
  - Source: [Settings redesign](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Added adaptive Library actions that switch from labeled buttons to icon-only buttons or a single add menu when the available header width is constrained.
  - Source: [responsive Library header](https://github.com/KuroReichi/acode-music-player/commit/3c62d4e43120886c66a4abb82eacc5f6127864fd), [width-adaptive action modes](https://github.com/KuroReichi/acode-music-player/commit/922d09211935f66a073ac7832e5c6ee8cddefb4c), [Acode Select add menu](https://github.com/KuroReichi/acode-music-player/commit/b08db7903e205e8b70da70ff9859a08cdfc61155).
- Added context guides for Floating Player state and expanded examples, flow diagrams, and API references across the context documentation.
  - Source: [context documentation update](https://github.com/KuroReichi/acode-music-player/commit/9c2849f1100829c2ebf94b9dbd3d716dbacda60b).

## Changed

- Queue ordering now runs on file references before playback assets are prepared. Title and artist modes use the metadata-only cache path; sorting does not preload playback Blobs.
  - Source: [Queue ordering implementation](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5).
- Kept track insertion incremental after sorting, so Queue items become visible as each playback asset is prepared instead of appearing as one completed batch.
  - Source: [incremental Queue updates](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5).
- Reorganized Settings into focused categories and replaced the old grouped choice controls with Acode Select dialogs.
  - Source: [Settings redesign](https://github.com/KuroReichi/acode-music-player/commit/48ae03c49e34e91298ecb0ce9d44f69cc5de12e8).
- Updated Settings rows, toggles, sliders, and playback controls to use compact, fixed pixel dimensions for more predictable sizing under Acode UI zoom.
  - Source: [fixed-pixel interface sizing](https://github.com/KuroReichi/acode-music-player/commit/7fd7f5cd165138aff8c07767ac16af1e3dc16779), [compact playback and settings controls](https://github.com/KuroReichi/acode-music-player/commit/8b15898eb9bf2641ee40668431ca010a1b8ec36f), [typography baseline](https://github.com/KuroReichi/acode-music-player/commit/95ecac6a69fb3e0f0bb61c612c095dff23ce945f), [icon sizing](https://github.com/KuroReichi/acode-music-player/commit/0d914e493c93ae0f054a3151d6ff1de32670c720).
- Changed the Queue selection preference from **Play audio when selected** to **Prevent accidental track switching**. Normal row taps are blocked only while playback is active and protection is enabled; explicit menu playback still switches tracks.
  - Source: [Queue selection behavior](https://github.com/KuroReichi/acode-music-player/commit/4aeaa24d6d29dffdc8165b1109e74687ed1f4bd5), [portrait/landscape Queue wiring](https://github.com/KuroReichi/acode-music-player/commit/493567dd4855f3fbd2142317a24f36f807ad4c0a).
- Updated artwork seek feedback to fade the dimmed overlay in and out, while the ripple animates across the full artwork area without being clipped by the opposite seek region.
  - Source: [seek feedback animation](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5), [ripple size and positioning](https://github.com/KuroReichi/acode-music-player/commit/ef86c856a8b94e8050a34c5a36a55099ee82b1ed).
- Updated the Library header to measure available width and choose the appropriate action presentation without wrapping or clipping.
  - Source: [responsive Library header](https://github.com/KuroReichi/acode-music-player/commit/3c62d4e43120886c66a4abb82eacc5f6127864fd), [width-adaptive action modes](https://github.com/KuroReichi/acode-music-player/commit/922d09211935f66a073ac7832e5c6ee8cddefb4c), [Select-based add menu](https://github.com/KuroReichi/acode-music-player/commit/b08db7903e205e8b70da70ff9859a08cdfc61155).
- Expanded README feature, workspace, persistence, build, and documentation sections. Internal documentation links now use absolute GitHub URLs so they do not resolve to the Acode WebView's localhost origin.
  - Source: [README update](https://github.com/KuroReichi/acode-music-player/commit/58e07e812eecb98e41632a2d8366f12345664f73), [absolute GitHub links](https://github.com/KuroReichi/acode-music-player/commit/1b2098421ed8ee3ce86eaa224b56bf974e618af7).
- Updated context and database documentation to match the current provider composition, Queue lifecycle, Library persistence, preferences, and import pipeline.
  - Source: [context and persistence guides](https://github.com/KuroReichi/acode-music-player/commit/9c2849f1100829c2ebf94b9dbd3d716dbacda60b).

## Fixed

- Fixed Favorite actions in the Queue menu so the Add to Favorites action has a visible icon.
  - Source: [Queue favorite action](https://github.com/KuroReichi/acode-music-player/commit/4aeaa24d6d29dffdc8165b1109e74687ed1f4bd5).
- Fixed Queue selection handling in both portrait and landscape layouts.
  - Source: [Queue selection protection](https://github.com/KuroReichi/acode-music-player/commit/4aeaa24d6d29dffdc8165b1109e74687ed1f4bd5), [landscape Queue wiring](https://github.com/KuroReichi/acode-music-player/commit/493567dd4855f3fbd2142317a24f36f807ad4c0a).
- Fixed the Settings dropdown icon to use an icon supported by the project's icon definitions.
  - Source: [Settings and landscape Queue integration](https://github.com/KuroReichi/acode-music-player/commit/493567dd4855f3fbd2142317a24f36f807ad4c0a).
- Fixed artwork seek ripple clipping at the boundary between backward and forward gesture regions.
  - Source: [artwork ripple bounds](https://github.com/KuroReichi/acode-music-player/commit/ef86c856a8b94e8050a34c5a36a55099ee82b1ed).
- Added regression coverage for Queue ordering, incremental import, Queue tap protection, and artwork seek presentation.
  - Source: [Queue import and artwork tests](https://github.com/KuroReichi/acode-music-player/commit/cf5fe120f6b92a16b39008e9ee147a4511379fc5), [ripple regression coverage](https://github.com/KuroReichi/acode-music-player/commit/ef86c856a8b94e8050a34c5a36a55099ee82b1ed), [Queue selection integration](https://github.com/KuroReichi/acode-music-player/commit/493567dd4855f3fbd2142317a24f36f807ad4c0a).

## Removed

- Removed the non-functional **Pause when muted** setting and its unused preference, player state, and media lifecycle handlers.
  - Source: [remove mute-pause option](https://github.com/KuroReichi/acode-music-player/commit/4aeaa24d6d29dffdc8165b1109e74687ed1f4bd5).

# 1.0.0

- Initial Release
