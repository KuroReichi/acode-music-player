# Unreleased

## Added

- Added configurable Queue ordering for newly imported batches: Title (A–Z/Z–A), Artist (A–Z/Z–A), Newest, Oldest, and Randomize.
- Added incremental Queue rendering after the import batch has been sorted. Tracks are prepared and appended one at a time, with an event-loop yield between additions.
- Added **Remember Shuffle** and **Remember Repeat One** preferences.
- Added **Shuffle only unplayed tracks**, with a new cycle that avoids immediately selecting the track that ended the previous cycle.
- Added **Auto play first track added** for a previously empty Queue.
- Added optional **Notify next song** notifications for automatic end-of-track progression.
- Added Queue persistence modes: **All**, **Only favorite tracks**, and **Disable**.
- Added track favorites and favorite-aware Queue restoration.
- Added **Prevent accidental track switching** to ignore taps on other Queue rows while playback is active. The explicit **Play** action in a track menu remains available.
- Added redesigned Settings categories for Playback, Artwork gestures, Queue, and General, with Acode Select dialogs for value-based options.
- Added adaptive Library actions that switch from labeled buttons to icon-only buttons or a single add menu when the available header width is constrained.
- Added context guides for Floating Player state and expanded examples, flow diagrams, and API references across the context documentation.

## Changed

- Queue ordering now runs on file references before playback assets are prepared. Title and artist modes use the metadata-only cache path; sorting does not preload playback Blobs.
- Kept track insertion incremental after sorting, so Queue items become visible as each playback asset is prepared instead of appearing as one completed batch.
- Reorganized Settings into focused categories and replaced the old grouped choice controls with Acode Select dialogs.
- Updated Settings rows, toggles, sliders, and playback controls to use compact, fixed pixel dimensions for more predictable sizing under Acode UI zoom.
- Changed the Queue selection preference from **Play audio when selected** to **Prevent accidental track switching**. Normal row taps are blocked only while playback is active and protection is enabled; explicit menu playback still switches tracks.
- Updated artwork seek feedback to fade the dimmed overlay in and out, while the ripple animates across the full artwork area without being clipped by the opposite seek region.
- Updated the Library header to measure available width and choose the appropriate action presentation without wrapping or clipping.
- Expanded README feature, workspace, persistence, build, and documentation sections. Internal documentation links now use absolute GitHub URLs so they do not resolve to the Acode WebView's localhost origin.
- Updated context and database documentation to match the current provider composition, Queue lifecycle, Library persistence, preferences, and import pipeline.

## Fixed

- Fixed Favorite actions in the Queue menu so the Add to Favorites action has a visible icon.
- Fixed Queue selection handling in both portrait and landscape layouts.
- Fixed the Settings dropdown icon to use an icon supported by the project's icon definitions.
- Fixed artwork seek ripple clipping at the boundary between backward and forward gesture regions.
- Added regression coverage for Queue ordering, incremental import, Queue tap protection, and artwork seek presentation.

## Removed

- Removed the non-functional **Pause when muted** setting and its unused preference, player state, and media lifecycle handlers.

# 1.0.0

- Initial Release
