## Non-Negotiable

1. **No redundant code.** If functionality already exists as a component or common function,
   reuse it. Never duplicate logic.

2. **No `_` prefixed variable names.** No `_temp`, `_private`, `_internal`, etc.
   Use proper descriptive names.

3. **No `_` prefixes for file or folder names.** No `_var.scss`, `_features.scss`, etc.
   Use proper descriptive names.

4. **Don't use small caps to first letter file names with more than one word.** No `nameName.*`, for example: `getName.*` or `_getName.*`, etc.
   Use capital for first letter in file names that have more than one word, for example: `SidebarFunction.*`, `GitServices.*`, `FloatingWindow.*`, etc.
   Or keep small caps if the file name just containing one descriptive names, for example: `features.*`, `location.*`.

5. **Functions at the bottom.** All function definitions go after the main
   component/class logic, at file or closure scope. Never interleave function
   declarations with execution code.

6. **Maintainable and readable.** Prefer clarity over cleverness. Split files if they
   exceed ~200 lines. Use descriptive, self-documenting names.

7. **No unnecessary comments.** Comments only when the code itself can't explain *why*.
   Never comment *what* the code does — it should be obvious from the names and structure.

## Styling

1. Use `@emotion/css` instead when styling become complicated.
2. Don't make an inline order for `*.sass` or `*.scss` styling.
   Use Nested Style to make it readable, and maintainable.
   
## Import Order

1. Non-JS imports first (SCSS, CSS, images, fonts)
2. Then library/package imports (React, third-party)
3. Then local imports from `"src"` root
4. Then same-directory relative imports (`./`)

Concrete example:
```typescript
import "./App.scss";         // 1. non-JS at top
import "res/icons/style.css";
import { useState } from "react";  // 2. packages
import Page from "components/Page";
import store from "lib/store";     // 3. src/ root imports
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

## Code Style (Prettier)
See ``.prettierrc.json`` first.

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
	"jsxSingleQuote": false,
	"trailingComma": "none",
	"bracketSpacing": true,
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
  + Alert: https://docs.acode.app/docs/ui-components/dialogs/alert
  + Confirm: https://docs.acode.app/docs/ui-components/dialogs/confirm
  + Color Picker: https://docs.acode.app/docs/ui-components/dialogs/color-picker
  + Loader: https://docs.acode.app/docs/ui-components/dialogs/loader
  + Multi Prompt: https://docs.acode.app/docs/ui-components/dialogs/multi-prompt
  + Prompt: https://docs.acode.app/docs/ui-components/dialogs/prompt
  + Select: https://docs.acode.app/docs/ui-components/dialogs/select
  + Custom Dialog: https://docs.acode.app/docs/ui-components/dialogs/custom-dialog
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
  + Create Keyboard Event: https://docs.acode.app/docs/utilities/keyboard-event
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