# Music Library Context

**MusicLibraryProvider** owns the saved library tree exposed by **useMusicLibrary()**. It is separate from the in-memory playback queue exposed by **useTracks()**. The Library route uses both contexts: library entries are saved references, and queue operations create current-session tracks from those references.

## Provider setup

The application mounts one library provider inside the tracks provider and below the page provider in **src/interface/SidebarApp.tsx**:

    PageProvider
      TracksProvider
        MusicLibraryProvider
          AppBar, AppContent, AppNav

Both **MusicLibraryProvider** and **useMusicLibrary()** are exported from **src/context**. Calling the hook outside its provider throws an error.

## Public API

| Value                         | Behavior                                                                                                   |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **libraryItems**              | Root **LibraryItem[]** entries currently displayed in the library tree.                                    |
| **addLibraryItem(type)**      | Opens Acode's file or folder picker and adds a supported file or scanned folder to the saved library.      |
| **toggleLibraryFolder(url)**  | Opens/closes a folder; an unloaded folder is scanned when first opened.                                    |
| **refreshLibraryFolder(url)** | Rescans a saved folder and retains its prior expansion state where possible.                               |
| **removeLibraryItem(item)**   | Removes a matching root entry by its type and URL. This operation targets roots, not nested child entries. |

A library item has a **name**, a **type** (**"file"** or **"folder"**), and an Acode file **url**. Folders can also hold **children**, **isOpen**, and **isLoaded** state. The type is defined in [LibraryItem.d.ts](../../src/types/LibraryItem.d.ts).

## Adding and scanning entries

**addLibraryItem("file")** opens Acode's file picker. Unsupported files and duplicate root entries with the same type and URL are ignored; unsupported files produce a warning. **addLibraryItem("folder")** recursively scans the selected folder and retains it only when supported audio is found. Scan progress updates the visible tree. Folder exclusions follow Acode's **excludeFolders** setting, symbolic links are skipped, and repeated directory URLs are not rescanned. Partial directory failures produce a warning while successful files remain available.

Library and Queue share the case-insensitive extension registry in `src/media/AudioFormatRegistry.ts`. It preserves the union of formats previously recognized by either feature and marks each format as `html-audio` or `metadata-only`. Library can recognize metadata-only formats; Queue only accepts formats marked `html-audio`.

## Library and queue are separate

Saving a file or folder in the Library does not add it to the playback queue. The Library tree offers separate queue actions: a file is added through `addFileToQueue(file)`, while a loaded folder is flattened into cached file references and passed to `addFilesToQueue(files)`. `addFolderToQueue(url)` remains the fallback for an unloaded or external folder. All three methods come from `useTracks()` and do not alter the saved library tree. See [Tracks Context](./TracksContext.md) and [Track Import](./TrackImport.md).

## Persistence

The library is saved under the plugin database key **music-library**. It stores file/folder references, tree state, and optional file fingerprints (`size`, `modifiedDate`, and `statResolved`), not file bytes, parsed metadata, playback position, or artwork. The provider loads and normalizes saved data when it initializes. A legacy unscoped key, **music-player:library:v1**, is used as a migration fallback when current library data is not an array; migrated data is written under **music-library** and the old key is retained. See [Database documentation](../database/Database.md) for storage and migration details.

Committed library changes are saved before context state is published. Folder scans can publish temporary progress state before the final save. Read/write failures are logged; the loader falls back to an empty library if loading fails.


## Shared asset cache

Folder discovery and media preloading are separate operations. Each scanner progress update is published to the Library tree immediately; file references are then scheduled with `audioAssetCache.scheduleLibraryPreload()` for bounded background preparation. The UI never waits for metadata extraction or Blob creation. For playable local audio, metadata and the playback Blob are prepared from the same file read. File fingerprints are retained in Library items so later Queue imports resolve to the same cache key without another stat call.

The cache scheduler deduplicates jobs by the same URL-and-fingerprint key used by Queue. If Queue requests an asset that has not started preloading, it removes that pending background job and prepares it as foreground Queue work. If the Library is already preparing that exact asset, Queue joins the in-flight preparation. Background preloads remain evictable under the LRU memory budget; Queue leases protect assets until tracks are removed or Queue is cleared. Cache diagnostics expose file reads, warm hits, in-flight joins, evictions, and background queue depth.
