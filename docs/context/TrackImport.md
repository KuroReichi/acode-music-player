# Track Import and File Resources

The public import API is provided by `useTracks()`. The internal `useTrackImporter()`, batch importer, and file helpers are composed by `TracksProvider` and should not be called by interface code directly.

## Consumer API

`addFile()` opens the Acode file picker. `addFolder()` opens the folder picker, scans supported files, and imports them. Both return `Promise<void>` and update `isLoading` and `error` in the tracks context. `addFileToQueue(file)` accepts a file reference with `name` and `url`, while `addFolderToQueue(folderUrl)` scans a supplied folder URL; these methods skip the picker. All four methods add to the in-memory queue rather than the saved Library.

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

The Library route's Add File and Add Folder buttons save entries through `useMusicLibrary()`; they do not add them directly to the queue. Its tree provides separate actions that use `addFileToQueue()` or `addFolderToQueue()`. See [Music Library Context](./MusicLibraryContext.md) for the persistent-library flow.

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

`TrackImport.ts` handles picker state and loading. `TrackImportBatch.ts` deduplicates and processes files. `TrackFiles.ts` owns Acode filesystem access and metadata/source helpers.

```mermaid
flowchart TD
    USER[User action] --> PICKER[Acode file or folder picker]
    PICKER --> SELECTED[Selected file or folder]
    SELECTED --> SCAN[Scan supported audio files]
    SCAN --> DEDUPE[Deduplicate existing and pending URLs]
    DEDUPE --> LIMIT[Acquire metadata concurrency slot]
    LIMIT --> PARSE[Read bytes and parse browser metadata]
    PARSE --> TRACK[Build MusicTrack with filename fallback]
    TRACK --> ADD[Add track to provider collection]
    PARSE --> ART[Create optional artwork URL]
    ART --> OWN[Provider owns artwork URL]
    ADD --> STATE[Update current selection and context state]

    classDef user fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
    classDef process fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
    classDef resource fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
    classDef state fill:#183153,stroke:#4472c4,color:#ffffff,stroke-width:2px;

    class USER,SELECTED user;
    class PICKER,SCAN,DEDUPE,LIMIT,PARSE,TRACK process;
    class ART,OWN resource;
    class ADD,STATE state;
```

## Supported files and scanning

The queue importer accepts AAC, FLAC, M4A, MP3, OGA, OGG, Opus, WAV, WEBA, WEBM, WMA, and 3GP. File names are compared case-insensitively. The saved Library uses a separate, broader extension allowlist; see [Music Library Context](./MusicLibraryContext.md).

Queue folder scanning uses breadth-first traversal. Repeated directory URLs are skipped and symbolic links are not followed. A root-folder failure is reported to the caller; a child-folder failure is counted and scanning continues with the other directories. Partial results can still be imported.

Tracks are deduplicated by their source URL, including URLs already reserved by another concurrent import. Metadata parsing is limited to four active jobs per `TracksProvider`, even when multiple import requests overlap. This caps simultaneous file reads and parser memory use.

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
- The audio source URL is a separate resource owned by the audio player, not the importer.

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
