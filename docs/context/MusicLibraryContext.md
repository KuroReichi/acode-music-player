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
| **isLoading**                 | True while the saved Library is being loaded from persistent storage.                                      |
| **scanningFolderCount**       | Number of folder additions currently being scanned.                                                        |
| **addLibraryItem(type)**      | Opens Acode's file or folder picker and adds a supported file or scanned folder to the saved library.      |
| **toggleLibraryFolder(url)**  | Opens/closes a folder; an unloaded folder is scanned when first opened.                                    |
| **refreshLibraryFolder(url)** | Rescans a saved folder and retains its prior expansion state where possible.                               |
| **removeLibraryItem(item)**   | Removes a matching root entry by its type and URL. This operation targets roots, not nested child entries. |

A library item has a **name**, a **type** (**"file"** or **"folder"**), and an Acode file **url**. Folders can also hold **children**, **isOpen**, and **isLoaded** state. The type is defined in [LibraryItem.d.ts](../../src/types/LibraryItem.d.ts).

## Adding and scanning entries

**addLibraryItem("file")** opens Acode's file picker. Unsupported files and duplicate root entries with the same type and URL are ignored; unsupported files produce a warning. **addLibraryItem("folder")** recursively discovers supported audio file references and retains the folder only when supported audio is found.

Folder discovery is deliberately lightweight. The scanner batches directory entries and yields between batches, but it does not call **stat()** for every audio file, read audio bytes, parse metadata, or preload playback Blobs. Those operations are deferred until a selected file is added to the queue. This prevents folder discovery from competing with the Library UI for filesystem, memory, and JavaScript-thread time. File fingerprints are resolved on demand by **audioAssetCache.getFileReference()** when Queue preparation requires them.

The visible Library tree is virtualized. It flattens only expanded branches and renders a small window around the current scroll position rather than creating a DOM element for every discovered file. Tree construction links directories bottom-up in linear time. During folder addition, the UI shows a lightweight scanning status and publishes the completed tree once instead of rebuilding the whole tree after every scan batch.

Folder exclusions follow Acode's **excludeFolders** setting, symbolic links are skipped, and repeated directory URLs are not rescanned. Partial directory failures produce a warning while successful files remain available.

Library and Queue share the case-insensitive extension registry in **src/media/AudioFormatRegistry.ts**. It preserves the union of formats previously recognized by either feature and marks each format as **html-audio** or **metadata-only**. Library can recognize metadata-only formats; Queue only accepts formats marked **html-audio**.

## Library and queue are separate

Saving a file or folder in the Library does not add it to the playback queue. The Library tree offers separate queue actions: a file is added through **addFileToQueue(file)**, while a loaded folder is flattened into cached file references and passed to **addFilesToQueue(files)**. **addFolderToQueue(url)** remains the fallback for an unloaded or external folder. All three methods come from **useTracks()** and do not alter the saved library tree. See [Tracks Context](./TracksContext.md) and [Track Import](./TrackImport.md).

Queue preparation resolves the file fingerprint, reads the audio bytes, and extracts metadata when the user actually queues the file. Concurrent requests for the same file share the cache preparation when applicable; Queue leases protect prepared playback sources until tracks are removed or Queue is cleared.

## Persistence

The Library tree is stored asynchronously in IndexedDB so serializing and writing a large folder tree does not block the UI thread through synchronous localStorage operations. Existing **music-library** and **music-player:library:v1** localStorage values are migrated to IndexedDB on first load. If IndexedDB is unavailable, the implementation falls back to the legacy database storage.

The provider loads the stored tree asynchronously and exposes **isLoading** so Library actions are disabled until initialization is complete. Committed library changes are published to React immediately and persisted in a serialized background write queue.

## Shared asset cache

**src/media/AudioAssetCache.ts** owns metadata cache entries, playback Blobs, object-source references, background preload scheduling, Queue leases, and memory-budget eviction. Explicit single-file Library additions may warm the cache. Bulk folder scans do not preload media; Queue preparation is on-demand and shares an in-flight preparation when one exists. Background preload entries remain evictable under the LRU memory budget. Cache diagnostics expose file reads, warm hits, in-flight joins, evictions, and background queue depth.
