# Plugin Database

The database wrapper in **src/database/index.ts** stores JSON values in the browser's **localStorage**. It scopes wrapper-managed keys to this plugin ID, **kuro.music.player**.

## Key format and API

A logical name is stored under **miawdb?<plugin.id>:<name>**. For example, the current **shuffle** preference uses **miawdb?kuro.music.player:shuffle**. Use the wrapper instead of constructing storage keys in callers.

| Method               | Behavior                                                                                                         |
| -------------------- | ---------------------------------------------------------------------------------------------------------------- |
| **set(name, value)** | JSON-encodes an object containing **data: value** and **type: typeof value**, then writes the plugin-scoped key. |
| **get(name)**        | Returns the parsed wrapper value, or **null** when the key is absent or its JSON cannot be parsed.               |
| **has(name)**        | Checks whether the raw storage key exists; it does not validate JSON or the stored data type.                    |
| **delete(name)**     | Removes one plugin-scoped key.                                                                                   |
| **clear()**          | Removes every localStorage key beginning with this plugin's **miawdb?kuro.music.player:** prefix.                |

The wrapper accepts strings, numbers, booleans, objects, and **null**. JavaScript reports **typeof null** as **"object"**, so that is the recorded type for a null value. **get()** parses JSON but does not validate the parsed envelope or its **type** field; callers must validate **data** before using it. A malformed JSON key makes **get()** return **null** while **has()** still returns **true**.

Storage access, serialization, and write/delete/clear failures are not caught by the wrapper. Callers that need recovery should handle those failures at their own boundary. The preference hook logs storage errors and uses **false** for unreadable or non-boolean preferences; the music-library loader logs errors and falls back to an empty in-memory library.

## Current records

| Logical key       | Value             | Owner and behavior                                                                                             |
| ----------------- | ----------------- | -------------------------------------------------------------------------------------------------------------- |
| **shuffle**       | Boolean           | Shuffle preference used by **useTracks()**. Missing or invalid data defaults to **false**.                     |
| **repeatOne**     | Boolean           | Repeat-current-track preference. The legacy **repeat** queue-repeat value is deleted, not reinterpreted.       |
| **music-library** | **LibraryItem[]** | Saved library roots and their folder children. See [Music Library Context](../context/MusicLibraryContext.md). |

The playback queue and selected track are runtime state; the current track list is not restored from the database. Artwork and audio object URLs are also runtime resources, not persisted values.

## Library data migration

**MusicLibrary** first reads the wrapper key **music-library**. If its **data** is not an array, the library loader checks the older unscoped localStorage key **music-player:library:v1**. Valid legacy data is normalized and saved under the current wrapper key. The old unscoped key is not deleted.

Normalization drops malformed entries and unsupported audio files, recursively normalizes folder children, and removes folders already marked loaded when they contain no valid children. The persisted item shape is defined in [LibraryItem.d.ts](../../src/types/LibraryItem.d.ts).

**clear()** only removes keys with this plugin's wrapper prefix. It does not remove **music-player:library:v1** because that legacy key is unscoped. The application does not currently call **clear()**.

## Legacy key cleanup

The player preference hook writes current preferences using **shuffle** and **repeatOne**. It deletes the old plugin-scoped **repeat** key because it represented queue wrapping, and removes the obsolete **playing** key on mount because playback state is event-driven and is not persisted.

## Related documentation

- [Player preferences](../context/PlayerPreferences.md)
- [Music library context](../context/MusicLibraryContext.md)
- [Tracks context](../context/TracksContext.md)
