# Track Import and File Resources

The public import API is provided by `useTracks()`. The internal `useTrackImporter()`, batch importer, and file helpers are composed by `TracksProvider` and should not be called by interface code directly.

## Consumer API

`addFile()` opens the Acode file picker. `addFolder()` opens the folder picker, scans supported files, and imports them. Both return `Promise<void>` and update `isLoading` and `error` in the tracks context. `addFileToQueue(file)` accepts one file reference, `addFilesToQueue(files)` accepts an existing list of file references, and `addFolderToQueue(folderUrl)` scans a supplied folder URL. These methods skip the picker. All methods add to the in-memory queue rather than the saved Library. Prefer `addFilesToQueue()` when a caller already has a loaded Library tree so the folder is not scanned again.

```tsx
import type React from "react";
import { useTracks } from "src/context";

function ImportToolbar(): React.JSX.Element {
  const { addFile, addFolder, isLoading, error } = useTracks();

  return (
    <section>
      <button
        type="button"
        disabled={isLoading}
        onClick={() => void addFile()}>
        Choose audio file
      </button>
      <button
        type="button"
        disabled={isLoading}
        onClick={() => void addFolder()}>
        Scan music folder
      </button>
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
```

The Library route's Add File and Add Folder buttons save entries through `useMusicLibrary()`; they do not add them directly to the queue. Its tree provides separate actions: files use `addFileToQueue()`, while a loaded folder is flattened into file references and passed to `addFilesToQueue()`. An unloaded folder falls back to `addFolderToQueue()`. See [Music Library Context](./MusicLibraryContext.md) for the persistent-library flow.

Direct queue-import methods can be used when a file reference or folder URL is already available:

```tsx
import type React from "react";
import { useTracks } from "src/context";

function AddExistingItems(): React.JSX.Element {
  const { addFileToQueue, addFolderToQueue } = useTracks();
  const file = { name: "track.mp3", url: "file:///music/track.mp3" };
  const folderUrl = "file:///music";

  return (
    <section>
      <button onClick={() => void addFileToQueue(file)}>Add file to queue</button>
      <button onClick={() => void addFolderToQueue(folderUrl)}>Add folder to queue</button>
    </section>
  );
}
```

## Import workflow

`TrackImport.ts` handles picker state and loading. `TrackImportBatch.ts` deduplicates files and acquires Queue-owned assets. `AudioScanner.ts` owns directory traversal, `AudioFormatRegistry.ts` owns the unified extension registry, and `AudioAssetCache.ts` owns metadata, playback Blobs, and leases.

```mermaid
flowchart TD
    USER[User action] --> PICKER[Acode file or folder picker]
    PICKER --> SELECTED[Selected file or folder]
    SELECTED --> SCAN[Scan supported audio files]
    SCAN --> DEDUPE[Deduplicate existing and pending URLs]
    DEDUPE --> ORDER[Resolve Queue ordering metadata]
    ORDER --> SORT[Sort file-reference array]
    SORT --> NEXT[Take next file in sorted order]
    NEXT --> PREP[Prepare playback asset and parse metadata]
    PREP --> TRACK[Build MusicTrack with filename fallback]
    TRACK --> ART[Create optional artwork URL]
    ART --> OWN[Provider owns artwork URL]
    OWN --> ADD[Append this track to Queue]
    ADD --> STATE[Update current selection and context state]
    STATE --> MORE{More files?}
    MORE -- Yes --> NEXT
    MORE -- No --> DONE[Finish import]

    classDef user fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef process fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef resource fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
    classDef state fill:#183153,stroke:#4472c4,color:#ffffff,stroke-width:2px;

    class USER,SELECTED user;
    class PICKER,SCAN,DEDUPE,ORDER,SORT,NEXT,PREP,TRACK,MORE,DONE process;
    class ART,OWN resource;
    class ADD,STATE state;
```

## Supported files and scanning

Library and Queue share one case-insensitive extension registry in `src/media/AudioFormatRegistry.ts`. It retains the union of formats previously recognized by either feature. Formats marked `html-audio` can enter Queue; formats marked `metadata-only` remain recognizable in Library but are not sent to HTML audio playback because browser codec support is not assumed.

Queue folder scanning uses the shared breadth-first scanner only when a caller supplies a folder URL without an already-loaded Library tree. Concurrent requests for the same normalized folder URL join one active scan and share its directory listings and file fingerprints. A loaded Library folder is flattened and passed to `addFilesToQueue()`, so Queue does not call `lsDir()` for that folder again. Repeated directory URLs are skipped and symbolic links are not followed. A root-folder failure is reported to the caller; a child-folder failure is counted and scanning continues with the other directories. Partial results can still be imported.

Tracks are deduplicated by their source URL, including URLs already reserved by another concurrent import. Before playback preparation starts, the importer resolves the configured Queue ordering and sorts the file-reference array. Title/artist modes read cached metadata through the metadata-only cache path; date modes use each file's modification time; Randomize shuffles the references without reading audio metadata. This ordering phase does not create playback Blobs or Queue leases.

After sorting, the importer prepares files sequentially: once one file's playback asset and metadata are ready, that track is appended to Queue immediately before the next file starts. The importer yields to the event loop between additions so the interface can render each update instead of batching the whole folder into one visible change. Bulk Library folder scans remain discovery-only: they do not read file bytes, parse metadata, prepare playback Blobs, or enqueue media preloads. An explicit single-file Library addition may schedule one background preload. If Queue requests that same file while its single-file preload is waiting or in flight, Queue promotes or joins the work and acquires its lease before awaiting preparation. The shared asset cache defaults metadata parsing, source preparation, and any explicit single-file background preload concurrency to one. For a local playable file without a warm or in-flight cached asset, one file read supplies both `music-metadata` parsing and the retained playback Blob.

## Queue ordering

Queue ordering is selected by the `queueOrdering` player preference. Supported modes are:

| Stored value | Ordering |
| --- | --- |
| `title-asc` | Title (A–Z) |
| `title-desc` | Title (Z–A) |
| `artist-asc` | Artist (A–Z) |
| `artist-desc` | Artist (Z–A) |
| `newest` | Newest file modification time first |
| `oldest` | Oldest file modification time first |
| `random` | Randomized file-reference order |

The helper in `src/context/lib/QueueOrdering.ts` compares titles and artists naturally (numeric-aware and case-insensitive). Artist entries without a tag sort after tracks with a known artist. Date modes use `modifiedDate`; missing dates are treated as zero. Randomize uses Fisher–Yates on a copied array, so the caller's array is not mutated.

For title/artist ordering, `sortImportFiles()` reads only the metadata required to establish the order. It does not prepare playback assets. After the references have been sorted, the normal import loop calls `prepareQueueAsset()`, appends each track to context state, and yields before taking the next file. This keeps Queue ordering deterministic without losing incremental rendering.

## Metadata and artwork

The importer reads file bytes with Acode’s filesystem API and uses the browser-compatible `music-metadata` parser. It extracts title, artist, album, and an optional embedded picture. It does not use Node-only file APIs or add a second metadata parser.

- A non-empty embedded title is used; otherwise the title falls back to the file name without its extension.
- Artist and album are optional.
- Missing, invalid, or unreadable artwork does not reject an otherwise playable track.
- Metadata failures are logged and fall back to partial metadata or the file name.
- Artwork is created as a runtime object URL and is never persisted.

```mermaid
flowchart LR
    FILE[Acode file reference] --> BYTES[ArrayBuffer bytes]
    BYTES --> PARSER[Browser music-metadata parser]
    PARSER --> TAGS[Title, artist, album]
    PARSER --> PICTURE{Usable embedded image?}
    PICTURE -- Yes --> URL[Owned artwork object URL]
    PICTURE -- No --> OPTIONAL[Artwork remains undefined]
    TAGS --> RECORD[MusicTrack record]
    URL --> RECORD
    OPTIONAL --> RECORD
    RECORD --> COLLECTION[Provider collection]

    classDef file fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef parser fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef decision fill:#f1eaff,stroke:#8064a2,color:#38264f,stroke-width:1.5px;
    classDef resource fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
    classDef state fill:#183153,stroke:#4472c4,color:#ffffff,stroke-width:2px;

    class FILE,BYTES file;
    class PARSER,TAGS parser;
    class PICTURE decision;
    class URL,OPTIONAL resource;
    class RECORD,COLLECTION state;
```

## Resource ownership and cancellation

- The provider owns artwork object URLs. Removing a track revokes its URL only when no retained track still references it.
- `clearTracks()` invalidates the current import generation, clears pending reservations, releases owned artwork, stops playback, clears selection and collection, and clears the context error.
- A result from an older import generation cannot repopulate the cleared collection.
- Duplicate or stale artwork URLs that are not adopted by a track are released immediately.
- The cached audio Blob is shared by Library and Queue through `AudioAssetCache`; Library preloads are warm, evictable entries, while Queue leases protect assets for as long as a track is queued.
- A Library refresh invalidates cached data before rescanning. Merely expanding an unloaded folder does not invalidate shared cache entries.
- The audio element receives a per-play object URL. Detaching playback revokes that object URL, not the cached Blob.

## Failure behavior

| Situation                                  | Result                                                                         |
| ------------------------------------------ | ------------------------------------------------------------------------------ |
| User cancels a picker                      | No track is added; no cancellation error is shown.                             |
| Selected file has an unsupported extension | Import stops and the context reports an unsupported-file error.                |
| Root folder cannot be scanned              | The folder operation reports an error.                                         |
| Some child folders cannot be read          | Scan continues; successful results remain importable and failures are counted. |
| One file’s metadata cannot be parsed       | The track can still be added with filename fallback.                           |
| Folder has no supported audio files        | The context reports an empty/unsupported folder message.                       |

## Implementation checklist

1. Call queue-import methods from a component under `TracksProvider`.
2. Use the context’s `isLoading` and `error` for interaction feedback.
3. Use `useMusicLibrary()` for persistent library entries; do not treat saved library items as queue state.
4. Do not create or revoke artwork URLs from page components.
5. Use `removeTrack()` or `clearTracks()` so the provider can clean up resources.

## Queue import API

```ts
addFileToQueue(file: AudioFileReference): Promise<void>;
addFilesToQueue(files: AudioFileReference[], preserveInputOrder?: boolean): Promise<void>;
addFolderToQueue(folderUrl: string): Promise<void>;
```

Use `addFilesToQueue()` whenever a caller already owns a completed scan result, especially from a loaded Library folder. Use `addFolderToQueue()` for an external or unloaded folder only.
