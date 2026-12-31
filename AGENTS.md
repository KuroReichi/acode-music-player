## Non-Negotiable

1. **No redundant code.** If functionality already exists as a component or common function,
   reuse it. Never duplicate logic.

2. **No `_` prefixed variable names.** No `_temp`, `_private`, `_internal`, etc.
   Use proper descriptive names.

3. **No `_` prefixes for file or folder names.** No `_var.scss`, `_features.scss`, etc.
   Use proper descriptive names.

4. **Don't use small caps to first letter file names with more than one word.** No `nameName.*`,
   for example: `getName.*` or `_getName.*`, etc.
   Use capital for first letter in file names that have more than one word, for example:
   `SidebarFunction.*`, `GitServices.*`, `FloatingWindow.*`, etc.
   Or keep small caps if the file name just containing one descriptive names, for example: `features.*`, `location.*`.

5. **Functions at the bottom.** All function definitions go after the main
   component/class logic, at file or closure scope. Never interleave function
   declarations with execution code.

6. **Maintainable and readable.** Prefer clarity over cleverness. Split files if they
   exceed ~500 lines. Use descriptive, self-documenting names.

7. **No unnecessary comments.** Comments only when the code itself can't explain _why_.
   Never comment _what_ the code does — it should be obvious from the names and structure.

## Styling

1. Use `@kuro/css` (tsconfig) base located at `src/stylesheet/index.ts` instead.
2. Don't make an inline order for `*.sass` or `*.scss` styling.
   Use Nested Style to make it readable, and maintainable.

## Import Order

1. Non-JS imports first (SCSS, CSS, images, fonts)
2. Then library/package imports (React, third-party)
3. Then local imports from `"src"` root
4. Then same-directory relative imports (`./`)

Concrete example:

```typescript
import "./App.scss"; // 1. non-JS at top
import "res/icons/style.css";
import { useState } from "react"; // 2. packages
import Page from "components/Page";
import store from "lib/store"; // 3. src/ root imports
import localHelper from "./utils"; // 4. same-directory
```

## Conventions (match existing codebase)

- `export default function/class/const` — default exports everywhere
- Imports from `"src"` root — webpack resolves `src/` as a module root
- React components: `export default function ComponentName()`
- Classes: `export default class ClassName` with `#private` fields
- Types: `interface` over `type`, named exports from `src/types/`
- SCSS: one `.scss` per component, co-located
- `const` everywhere, `let` only when reassignment is required
- `async/await` over raw Promises
- `try/catch` with `console.error` for errors

## TypeScript and Acode API typings

This repository uses `acode-plugin-types` as a development dependency. Do not spend time
searching `node_modules` or guessing where Acode's declarations live. Start at these exact
locations:

| Purpose                                                                        | File                                             |
| ------------------------------------------------------------------------------ | ------------------------------------------------ |
| Package declaration entry point                                                | `node_modules/acode-plugin-types/index.d.ts`     |
| Global `Acode` namespace, `acode` object, `Acode.Require`, and `Acode.Modules` | `node_modules/acode-plugin-types/src/acode.d.ts` |
| Declaration reference barrel                                                   | `node_modules/acode-plugin-types/src/index.d.ts` |
| Additional Acode API declarations                                              | `node_modules/acode-plugin-types/src/`           |
| Additional ambient declarations (Ace, `require`, xterm, HTML tags)             | `node_modules/acode-plugin-types/types/`         |

The package's `package.json` points its `types` field to `index.d.ts`. That entry file
references `src/index.d.ts` and the ambient declarations under `types/`. To understand a
specific `acode.require("...")` module:

1. Open `node_modules/acode-plugin-types/src/acode.d.ts`.
2. Find the requested module key in `Acode.Modules` and inspect its mapped type.
3. Follow the referenced interface/type to its declaration file under `src/`.
4. Check the installed version in `package-lock.json` before relying on an upstream type
   definition; this repository currently locks `acode-plugin-types` to `1.13.8`.

If the package is not installed, run `npm ci` before investigating. Do not edit files inside
`node_modules`; they are installed dependencies and will be replaced. Do not duplicate an
existing declaration locally, invent API members, or silence a missing type with `any` or an
unnecessary cast. If the installed package genuinely lacks a declaration, report that gap and
check the matching upstream package source:
https://github.com/Acode-Foundation/plugin-types

**Important distinction:** `acode-plugin-types` describes Acode's host/plugin APIs. It does
not define this application's React hooks or its music-player context. For `useTracks()`,
`TracksProvider`, `setRepeatState`, and related player state, inspect this repository's
`src/context/` implementation and `docs/context/`. React hook and dispatch types come from
React's type declarations (`@types/react`), not from `acode-plugin-types`.

## Playback repeat behavior

Before modifying repeat controls, playback progression, or `useTracks()`, read
[`docs/context/PlayerPreferences.md`](./docs/context/PlayerPreferences.md) and
[`docs/context/AudioPlayback.md`](./docs/context/AudioPlayback.md). Queue progression wraps by
default; the repeat toggle means **repeat the current song**. Do not reuse the old
queue-boundary boolean logic for the repeat toggle.

## Code Style (Prettier)

See `.prettierrc.json` first.

Or use default if the config isn't exist.

```json
{
	"$schema": "https://www.schemastore.org/prettierrc.json",
	"printWidth": 100,
	"tabWidth": 4,
	"useTabs": true,
	"semi": true,
	"singleQuote": false,
	"quoteProps": "preserve",
	"trailingComma": "none",
	"bracketSpacing": true,
	"jsxSingleQuote": false,
	"bracketSameLine": true,
	"arrowParens": "always",
	"requirePragma": false,
	"insertPragma": false,
	"proseWrap": "preserve",
	"htmlWhitespaceSensitivity": "css",
	"vueIndentScriptAndStyle": false,
	"endOfLine": "lf",
	"embeddedLanguageFormatting": "auto",
	"singleAttributePerLine": true,
	"objectWrap": "preserve"
}
```

Default Style(s):

- Indent: Tab (4 width)
- Use Double Quote

## Acode Plugin Docs

### Introduction

- Docs Reference: https://docs.acode.app/docs/
- Understanding Plugins: https://docs.acode.app/docs/getting-started/understanding-plugin

### Essentials

- Manifest: https://docs.acode.app/docs/plugin-essentials/manifest
- Core: https://docs.acode.app/docs/plugin-essentials/core-file
- Context: https://docs.acode.app/docs/plugin-essentials/plugin-context

### Capabilities

- CodeMirror6 (CM6) & Legacy Ace: https://docs.acode.app/docs/global-apis/ace

### Global APIs

- Acode: https://docs.acode.app/docs/global-apis/acode
- Added Folder: https://docs.acode.app/docs/global-apis/added-folder
- EditorManager: https://docs.acode.app/docs/global-apis/editor-manager
- Other: https://docs.acode.app/docs/global-apis/global-utilities

### UI Components

- Dialogs
    - Alert: https://docs.acode.app/docs/ui-components/dialogs/alert
    - Confirm: https://docs.acode.app/docs/ui-components/dialogs/confirm
    - Color Picker: https://docs.acode.app/docs/ui-components/dialogs/color-picker
    - Loader: https://docs.acode.app/docs/ui-components/dialogs/loader
    - Multi Prompt: https://docs.acode.app/docs/ui-components/dialogs/multi-prompt
    - Prompt: https://docs.acode.app/docs/ui-components/dialogs/prompt
    - Select: https://docs.acode.app/docs/ui-components/dialogs/select
    - Custom Dialog: https://docs.acode.app/docs/ui-components/dialogs/custom-dialog
- Toast: https://docs.acode.app/docs/ui-components/toast
- Tutorial: https://docs.acode.app/docs/ui-components/tutorial
- Selection Menu: https://docs.acode.app/docs/ui-components/selection-menu

### Utilities

- File System(fs): https://docs.acode.app/docs/utilities/fs
- URL: https://docs.acode.app/docs/utilities/url
- Project: https://docs.acode.app/docs/utilities/projects
- Commands: https://docs.acode.app/docs/utilities/commands
- CodeMirror6 (CM6) Packages: https://docs.acode.app/docs/utilities/codemirror
- Editor Language: https://docs.acode.app/docs/utilities/ace-modes
- Editor Themes: https://docs.acode.app/docs/utilities/editor-themes
- File Icons: https://docs.acode.app/docs/utilities/file-icons
- Code Highlight: https://docs.acode.app/docs/utilities/code-highlight
- Encoding: https://docs.acode.app/docs/utilities/encoding
- Open Folder: https://docs.acode.app/docs/utilities/open-folder
- Keyboard: https://docs.acode.app/docs/utilities/keyboard
    - Create Keyboard Event: https://docs.acode.app/docs/utilities/keyboard-event
- Window Resize: https://docs.acode.app/docs/utilities/window-resize
- Fullscreen & Orientation: https://docs.acode.app/docs/utilities/fullscreen-orientation

### Editor Components

- File Browser: https://docs.acode.app/docs/editor-components/file-browser
- Editor File: https://docs.acode.app/docs/editor-components/editor-file
- File List: https://docs.acode.app/docs/editor-components/file-list
- File Index: https://docs.acode.app/docs/editor-components/file-index
- Page: https://docs.acode.app/docs/editor-components/page
- Palette: https://docs.acode.app/docs/editor-components/palette
- Settings: https://docs.acode.app/docs/editor-components/settings

### Helpers

- Input Hints: https://docs.acode.app/docs/helpers/input-hints
- Fonts: https://docs.acode.app/docs/helpers/fonts
- Themes: https://docs.acode.app/docs/helpers/themes
- Theme Builder: https://docs.acode.app/docs/helpers/theme-builder
- Color: https://docs.acode.app/docs/helpers/color

### Interface APIs

- Sidebar Apps: https://docs.acode.app/docs/interface-apis/sidebar-apps
- Side Button: https://docs.acode.app/docs/interface-apis/side-buttons
- Context Menu: https://docs.acode.app/docs/interface-apis/context-menu
- QuickTools Adapter: https://docs.acode.app/docs/interface-apis/quicktools-adapter

### Advanced APIs

- Terminal: https://docs.acode.app/docs/advanced-apis/terminal
- Executor: https://docs.acode.app/docs/advanced-apis/executor
- System: https://docs.acode.app/docs/advanced-apis/system
- LSP: https://docs.acode.app/docs/advanced-apis/lsp
- File Handlers: https://docs.acode.app/docs/advanced-apis/file-handlers
- Action Stack: https://docs.acode.app/docs/advanced-apis/action-stack
- Intent: https://docs.acode.app/docs/advanced-apis/intent
- WebView: https://docs.acode.app/docs/advanced-apis/webview


## Shared audio media architecture

- src/media/AudioScanner.ts is the single directory traversal implementation and coalesces concurrent scans for the same normalized folder URL.
- src/media/AudioFormatRegistry.ts is the single source of truth for recognized audio extensions and playback capability.
- src/media/AudioAssetCache.ts owns metadata cache entries, playback Blobs, object-source references, background preload scheduling, Queue leases, and memory-budget eviction.
- Folder discovery must remain lightweight: do not read audio bytes, parse metadata, preload playback Blobs, or call stat() for every discovered file. Resolve fingerprints on demand through audioAssetCache.getFileReference() when Queue preparation needs them.
- Bulk folder scans must not schedule Library media preloads. Explicit single-file Library additions may still schedule one preload. Queue preparation must share matching in-flight work and acquire a Queue lease before awaiting preparation.
- The Library tree must remain virtualized. Do not render an unbounded number of discovered files into the DOM, and do not rebuild the complete tree on every scanner progress batch.
- A loaded Library folder must be flattened and passed to useTracks().addFilesToQueue(). Do not call addFolderToQueue(url) for a folder whose cached tree is already loaded.
- Queue imports must use prepareQueueAsset() so metadata and local playback Blob preparation share one file read. Queue requests must join matching in-flight work. Acquire the Queue lease before awaiting preparation and release it on every failure, duplicate, removal, and clear path.
- Local playable audio is retained as a Blob in the shared cache. Per-play object URLs are disposable and must not be confused with the Queue-owned Blob.
- Keep cache implementation details out of UI components. Components use useTracks() and useMusicLibrary().

## Documentation synchronization

When a Context API, ownership rule, cache lifecycle, scanner workflow, or `MusicTrack` field changes, update the affected files under `docs/context/` in the same change. Remove references to retired paths or behavior instead of leaving contradictory instructions.
