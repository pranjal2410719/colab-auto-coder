# Architecture

## Components

```text
React popup
   │ runtime messages
Background service worker ── chrome.storage.local / chrome.alarms
   │ runtime messages + Chrome DevTools Protocol input
Colab content script ── Colab editor, execution UI, and output DOM
```

### Popup (`src/popup`)

The React popup accepts the run duration and displays status, remaining time, completed runs, and failures. It communicates with the service worker through `chrome.runtime.sendMessage`.

### Background service worker (`src/background/index.ts`)

The worker validates the active Colab tab, stores the absolute deadline and progress, creates a Chrome alarm, and sends trusted keyboard input through `chrome.debugger`. Before input commands it checks the debugger target and reconnects when the stored run is active and the target has detached.

The `debugger` permission is required because browser-created synthetic keyboard events and direct DOM edits are not reliably accepted by Colab’s editor.

### Content script (`src/content/index.ts`)

The content script locates an empty code cell, focuses its editor, requests character-by-character input, executes with Shift+Enter, monitors execution state and output changes, and clears source after terminal execution. The same cell is reused when possible.

If the execution monitor cannot observe completion before the timeout, the script tries to stop the cell. It skips the item only after the cell is no longer reported as active. If that cannot be confirmed, it pauses to avoid starting work in a cell that may still be running.

### Dataset (`src/data/problems.ts`)

The dataset exports 100 entries generated from 20 local examples. Entries include an id, title, category, description, Python source, expected output, and timeout. The content script currently bundles the same dataset logic because it is built as a standalone content script.

## Run state

`chrome.storage.local` stores `running`, `deadline`, `tabId`, `index`, `completed`, `failed`, and `status`. The deadline is an absolute timestamp, so timer display and stop decisions do not depend on a popup staying open.

The dataset index advances after terminal success or a safely skipped execution failure. It wraps to zero after entry 100. A new explicit Start begins a fresh sequence and resets counters.

## Build output

Vite creates `dist/index.html`, `dist/background.js`, `dist/content.js`, popup assets, and a production manifest copied from `public/manifest.json`. The top-level `manifest.json` points into `dist/` so the source folder can also be loaded after a build.

## Known constraints

- Colab does not provide a stable public DOM API for notebook editor internals. UI markup or accessibility label changes may require adapter updates.
- Execution detection combines visible interrupt state, execution count, and output changes. An extension cannot guarantee a signal if Colab changes these UI details.
- The popup is intentionally small. Dataset editing, expected-output comparison, and detailed logs are outside the current MVP.
- Source cleanup preserves output and the Python runtime. Reusing a runtime can cause names from one snippet to remain available to later snippets.
