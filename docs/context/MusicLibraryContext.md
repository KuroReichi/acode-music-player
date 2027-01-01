# Music Library Context

`MusicLibraryProvider` owns the saved Library tree exposed by `useMusicLibrary()`. It is separate from the in-memory playback Queue exposed by `useTracks()`. Library entries are persistent file/folder references; Queue entries are prepared playback tracks for the current session.

## Provider setup

The application mounts the Library provider inside the tracks provider and below the page provider in `src/interface/SidebarApp.tsx`:

```tsx
<PageProvider>
  <TracksProvider>
    <MusicLibraryProvider>
      <AppBar />
      <AppContent />
      <AppNav />
    </MusicLibraryProvider>
  </TracksProvider>
</PageProvider>
```

Both `MusicLibraryProvider` and `useMusicLibrary()` are exported from `src/context`. Calling the hook outside its provider throws an error.

## Public API

| Value | Behavior |
| --- | --- |
| `libraryItems` | Root `LibraryItem[]` entries displayed in the Library tree. |
| `isLoading` | True while the saved Library is loaded from IndexedDB or fallback storage. |
| `scanningFolderCount` | Number of folder additions currently being scanned. |
| `addLibraryItem("file" or "folder")` | Opens the Acode picker and saves a supported file or scanned folder reference. |
| `toggleLibraryFolder(url)` | Opens/closes a folder; an unloaded folder is scanned when first opened. |
| `refreshLibraryFolder(url)` | Rescans a saved folder and preserves expansion state where possible. |
| `removeLibraryItem(item)` | Removes a matching root entry by type and URL. It does not remove nested children independently. |

A Library item has a `name`, `type` (`"file"` or `"folder"`), and Acode file `url`. File references can also store `size`, `modifiedDate`, and `statResolved`. Folders can hold `children`, `isOpen`, and `isLoaded`. See [LibraryItem.d.ts](../../src/types/LibraryItem.d.ts).

## Consumer example

Use `useMusicLibrary()` for saved Library operations. Adding a saved entry does not add it to Queue.

```tsx
import type React from "react";
import { useMusicLibrary } from "src/context";

function LibraryActions(): React.JSX.Element {
  const { addLibraryItem, isLoading, scanningFolderCount } = useMusicLibrary();

  return (
    <section>
      <button
        type="button"
        disabled={isLoading}
        onClick={() => void addLibraryItem("folder")}>
        Add folder to Library
      </button>
      <button
        type="button"
        disabled={isLoading}
        onClick={() => void addLibraryItem("file")}>
        Add file to Library
      </button>
      {scanningFolderCount > 0 && (
        <p role="status">Scanning {scanningFolderCount} folder(s)…</p>
      )}
    </section>
  );
}
```

To play a saved Library item, use Queue methods from `useTracks()`. A loaded folder can be flattened into file references and passed to `addFilesToQueue()`; an unloaded folder can use `addFolderToQueue()`. The Library route follows this split so it does not scan an already-loaded folder again.

```tsx
import type React from "react";
import { useTracks } from "src/context";
import type { AudioFileReference } from "src/media/AudioFileReference";
import type { LibraryItem } from "src/types/LibraryItem";

function QueueLibraryItem({ item }: { item: LibraryItem }): React.JSX.Element {
  const tracks = useTracks();

  const addToQueue = () => {
    if (item.type === "file") {
      void tracks.addFileToQueue(item);
    } else if (item.isLoaded) {
      void tracks.addFilesToQueue(collectFiles(item));
    } else {
      void tracks.addFolderToQueue(item.url);
    }
  };

  return (
    <button type="button" onClick={addToQueue}>
      Add {item.name} to Queue
    </button>
  );
}

function collectFiles(item: LibraryItem): AudioFileReference[] {
  if (item.type === "file") {
    return [{
      name: item.name,
      url: item.url,
      size: item.size,
      modifiedDate: item.modifiedDate,
      statResolved: item.statResolved
    }];
  }

  return (item.children ?? []).flatMap(collectFiles);
}
```

## Scanning and tree construction

`MusicLibrary.scanFolder()` delegates directory discovery to `AudioScanner`. The scanner:

- Traverses directories breadth-first and skips symbolic links.
- Respects Acode's `excludeFolders` setting.
- Avoids scanning the same directory URL more than once.
- Counts child-directory failures while retaining successfully discovered files.
- Does not stat every file, read audio bytes, parse metadata, or prepare playback Blobs during a bulk folder scan.

The tree builder links directories bottom-up and stores each folder's discovered children. Explicit single-file additions can resolve a file fingerprint and schedule a background asset preload; bulk folder additions stay discovery-only.

Library and Queue share the case-insensitive extension registry in `src/media/AudioFormatRegistry.ts`. Library recognizes supported audio formats, including formats marked `metadata-only`; Queue only accepts formats marked `html-audio`.

```mermaid
flowchart TD
  MOUNT[MusicLibraryProvider mounts] --> LOAD[Load saved roots]
  LOAD --> IDB{IndexedDB record found?}
  IDB -- Yes --> STATE[Publish libraryItems]
  IDB -- No or unavailable --> FALLBACK[Read legacy/fallback storage]
  FALLBACK --> STATE
  PICKER[addLibraryItem] --> TYPE{Selected item type?}
  TYPE -- File --> CHECK[Validate supported format]
  CHECK --> FINGERPRINT[Resolve file reference]
  FINGERPRINT --> PRELOAD[Schedule one-file background preload]
  PRELOAD --> COMMIT[Publish and persist root item]
  TYPE -- Folder --> SCAN[Scan folder tree]
  SCAN --> BUILD[Build LibraryItem tree]
  BUILD --> COMMIT
  STATE --> UI[Library UI via useMusicLibrary]
  COMMIT --> UI
  UI --> QUEUE[Explicit Queue action via useTracks]

  classDef state fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
  classDef decision fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
  classDef storage fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
  class MOUNT,LOAD,STATE,UI,QUEUE state;
  class IDB,TYPE,CHECK decision;
  class FALLBACK,FINGERPRINT,PRELOAD,COMMIT,SCAN,BUILD storage;
```

## Persistence

The primary Library store is IndexedDB:

| Setting | Value |
| --- | --- |
| Database | `kuro-music-player` |
| Version | `1` |
| Object store | `libraries` |
| Record key | `music-library` |

The loader checks IndexedDB first. If the record is missing or IndexedDB is unavailable, it checks the plugin database wrapper key `music-library`, then the older unscoped localStorage key `music-player:library:v1`. Valid fallback data is normalized and migrated by saving it to IndexedDB; if IndexedDB writes fail, the plugin database wrapper is used. The older unscoped key is not deleted automatically.

Provider updates are published to React immediately. Writes are serialized by `MusicLibrary` so a slower earlier write cannot overwrite a later Library state.

## Implementation guidance

- Use `useMusicLibrary()` for saved Library roots, folder expansion, refresh, and removal.
- Use `useTracks()` for playback Queue operations; Library and Queue are not the same collection.
- Do not parse metadata or prepare every audio Blob while scanning a whole folder.
- Use `refreshLibraryFolder()` to invalidate metadata for a folder and rescan it.
- Let the Library provider and `MusicLibrary` own persistence; do not write the tree directly from a page component.
