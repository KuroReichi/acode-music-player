# Persistence and Plugin Database

The project uses two persistence layers with different responsibilities:

- The `Database` wrapper in `src/database/index.ts` stores small plugin-scoped JSON records in `localStorage`.
- The Library store in `src/database/MusicLibraryStorage.ts` stores the saved folder tree in IndexedDB, with the wrapper and an older unscoped key as fallback/migration sources.

The playback Queue itself is runtime state. Only Queue file references are persisted when the Queue-saving preference is enabled.

## Plugin-scoped Database API

The wrapper scopes each logical key to the plugin ID from `plugin.json`. The current ID is `kuro.music.player`, so a logical key named `shuffle` is stored as:

```text
miawdb?kuro.music.player:shuffle
```

| Method | Behavior |
| --- | --- |
| `set(name, value)` | Stores JSON containing `data` and `type: typeof value`. |
| `get(name)` | Returns the parsed envelope, or `null` if absent or malformed. |
| `has(name)` | Checks whether the raw key exists; it does not validate the JSON. |
| `delete(name)` | Removes one plugin-scoped record. |
| `clear()` | Removes every record with this plugin's wrapper prefix. |

The accepted values are strings, numbers, booleans, objects, and `null`. JavaScript reports `typeof null` as `"object"`. The wrapper parses the JSON envelope but does not validate its `data` or `type` fields; consumers validate the payload they expect. Storage, serialization, and write/delete/clear failures are not caught by the wrapper itself.

## Usage

The wrapper is a low-level persistence utility. Context and database services should own reads and writes so UI components do not construct storage keys or depend on storage details.

```ts
import Database from "src/database";

const database = new Database();

database.set("examplePreference", true);

const record = database.get("examplePreference");
const enabled = typeof record?.data === "boolean" ? record.data : false;

if (database.has("examplePreference")) {
  database.delete("examplePreference");
}
```

## Current localStorage records

| Logical key | Payload | Owner | Notes |
| --- | --- | --- | --- |
| `rememberShuffle` | Boolean | Player preferences | Whether the Shuffle state should be remembered. |
| `shuffle` | Boolean | Player preferences | Written only while `rememberShuffle` is enabled. |
| `rememberRepeatOne` | Boolean | Player preferences | Whether Repeat One should be remembered. |
| `repeatOne` | Boolean | Player preferences | Written only while `rememberRepeatOne` is enabled. |
| `preventQueueTrackSwitch` | Boolean | Player preferences | Blocks normal taps on other Queue rows while playback is active. |
| `shuffleOnlyUnplayedTracks` | Boolean | Player preferences | Enables once-per-cycle shuffle behavior. |
| `autoPlayFirstTrackAdded` | Boolean | Player preferences | Starts playback after the first user-added track enters an empty Queue. |
| `notifyNextSong` | Boolean | Player preferences | Enables automatic next-track notifications. |
| `queueOrdering` | String | Player preferences | One of the seven supported Queue ordering values. |
| `saveQueueTracks` | String | Player preferences | One of `all`, `favorites`, or `disabled`. |
| `artworkSeekEnabled` | Boolean | Player preferences | Enables artwork double-tap seek. |
| `artworkSeekSeconds` | Number | Player preferences | One of 3, 5, 10, or 15 seconds. |
| `playbackSpeed` | Number | Player preferences | One of 0.5, 0.75, 1, 1.25, 1.5, 1.75, or 2. |
| `artworkHoldBoostEnabled` | Boolean | Player preferences | Enables press-and-hold speed boost. |
| `artworkHoldDurationMs` | Number | Player preferences | Clamped to 500–5000 ms. |
| `artworkHoldPlaybackRate` | Number | Player preferences | One of 1.25, 1.5, 1.75, 2, 2.5, 3, or 4. |
| `favoriteTrackIds` | String array | Tracks provider | Favorite source URLs. IDs are retained independently of whether a track is currently in Queue. |
| `savedQueueTracks` | File-reference array | Tracks provider | Restorable file names/URLs and optional fingerprints; absent when Queue saving is disabled. |
| `music-library` | Library item array | Library migration/fallback | Fallback for IndexedDB, not the normal primary Library store. |

Preference defaults and validation rules are documented in [Player Preferences](../context/PlayerPreferences.md). Invalid preference values use their configured fallback rather than being trusted as-is.

## Queue restoration and favorites

When `saveQueueTracks` is `all`, the provider stores file references for every Queue track. When it is `favorites`, only tracks whose `isFavorite` flag is true are stored. When it is `disabled`, the provider deletes `savedQueueTracks`.

A saved Queue entry contains:

```ts
interface PersistedQueueTrack {
  name: string;
  url: string;
  size?: number;
  modifiedDate?: number;
}
```

The provider restores these file references during initialization by passing them to the importer with `preserveInputOrder: true`. This retains the stored sequence regardless of the current Queue-ordering preference. Metadata, playback Blobs, audio object URLs, and artwork object URLs are rebuilt at runtime; they are not serialized.

Favorites are stored separately as source URL strings under `favoriteTrackIds`. Marking a track as favorite updates the set and the matching runtime Queue item's `isFavorite` state.

## Library storage and migration

The primary Library backend is IndexedDB:

| Setting | Value |
| --- | --- |
| Database name | `kuro-music-player` |
| Version | `1` |
| Object store | `libraries` |
| Record key | `music-library` |

The loader checks storage in this order:

1. Read the `music-library` record from IndexedDB.
2. If no usable IndexedDB record is available, read the plugin-scoped wrapper record `music-library`.
3. If that record is unavailable, check the older unscoped localStorage key `music-player:library:v1`.
4. Normalize valid entries and save the result through the current Library save path.

Normal Library saves are serialized and written to IndexedDB. If IndexedDB is unavailable or a write fails, the service falls back to the plugin-scoped `music-library` wrapper record. The legacy unscoped `music-player:library:v1` key is not automatically deleted.

The migration normalizer rejects malformed items, keeps supported audio files, recursively normalizes folder children, and preserves folder expansion/load state where possible. See [Music Library Context](../context/MusicLibraryContext.md).

## Legacy preference cleanup

On mount, the preference hook deletes these obsolete records:

- `repeat`: represented the old Queue-wrapping behavior and is not mapped to Repeat One.
- `playing`: playback state is derived from the media element, not persisted.
- `pauseWhenMuted`: removed from the settings and playback implementation.
- `playAudioWhenSelected`: replaced by `preventQueueTrackSwitch`, which has the opposite interaction intent.

The current `repeatOne` record is kept as the Repeat One preference.

## Data flow

```mermaid
flowchart TD
  PROVIDER[TracksProvider / Preferences] --> DB[Plugin Database wrapper]
  DB --> LOCAL[Plugin-scoped localStorage records]
  PROVIDER --> QUEUE[Saved Queue references]
  QUEUE --> DB
  PROVIDER --> FAV[Favorite source URL IDs]
  FAV --> DB
  LIBRARY[MusicLibrary service] --> IDB[IndexedDB libraries store]
  IDB --> PRIMARY[Primary saved Library tree]
  LIBRARY --> FALLBACK[Plugin Database / legacy key]
  FALLBACK --> LOCAL
  RESTORE[Application startup] --> READ[Read Queue references]
  READ --> IMPORT[Rebuild runtime tracks and assets]
  RESTORE --> LOADLIB[Load Library tree]
  LOADLIB --> PRIMARY
  LOADLIB --> FALLBACK

  classDef owner fill:#183153,stroke:#4472c4,color:#fff,stroke-width:2px;
  classDef store fill:#e4f7e8,stroke:#2f855a,color:#17452b,stroke-width:1.5px;
  classDef runtime fill:#d9eafd,stroke:#2680c2,color:#102a43,stroke-width:1.5px;
  classDef fallback fill:#fff2cc,stroke:#c08b00,color:#513b00,stroke-width:1.5px;
  class PROVIDER,LIBRARY owner;
  class DB,LOCAL,IDB,PRIMARY store;
  class QUEUE,FAV,RESTORE,READ,IMPORT,LOADLIB runtime;
  class FALLBACK fallback;
```

## Safety and implementation rules

- Keep storage keys inside the database/service layer; do not construct the plugin prefix in UI components.
- Validate `get(name)?.data` before using it.
- Keep runtime object URLs and audio Blobs out of persistent records.
- Do not use `Database.clear()` for preference reset: it removes every plugin-prefixed record, including favorites and Library fallback data. `resetAllSettings()` resets preferences without clearing favorites, saved Library entries, or the active Queue.
- Treat IndexedDB as the primary Library store and localStorage as fallback/migration storage.
- Update this page whenever a persistent key, schema, or migration path changes.

## Related documentation

- [Context and State Architecture](../Context.md)
- [Player Preferences](../context/PlayerPreferences.md)
- [Tracks Context](../context/TracksContext.md)
- [Music Library Context](../context/MusicLibraryContext.md)
