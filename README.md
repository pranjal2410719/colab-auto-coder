# Colab Auto Coder

A Chrome Manifest V3 extension that types local Python practice snippets into Google Colab, runs them, clears their source, and continues for a selected duration.

> **Status:** MVP. Colab’s editor and execution UI can change. Test the extension in a disposable notebook before using it in important work.

## Features

- Set a run duration from 0.1 to 24 hours.
- Type code character by character with randomized delays and pauses between lines.
- Run each snippet, monitor for completion, and clear source while leaving output in place.
- Skip a snippet after an error or timeout when Colab is no longer running that cell.
- Cycle through 100 local dataset entries, then restart at the first entry.
- Show the current status, remaining time, completed executions, and failures.
- Keep the dataset and notebook content local; the extension has no application server.

The 100 entries are generated from 20 self-contained snippet examples across Python topics, with five labeled practice rounds per example. This is a small built-in practice dataset, not 100 independently authored problems.

## Requirements

- Google Chrome with Manifest V3 support.
- Node.js and npm for building from source.
- A Google Colab notebook open at `https://colab.research.google.com/`.

## Build from source

```sh
npm install
npm run check
```

`npm run check` performs TypeScript checking and creates the production extension in `dist/`.

## Install in Chrome

1. Run the build commands above.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Choose **Load unpacked**.
4. Select the project folder or its generated `dist/` folder.
5. Open or refresh a Colab notebook, open the extension, choose a duration, and start.

The project root manifest points to `dist/`; build first if loading the project root. The `dist/` directory is generated and ignored by Git.

## Permissions

| Permission | Purpose |
| --- | --- |
| `storage` | Persist timer and run progress across popup closure and worker suspension. |
| `alarms` | Stop the run at its saved deadline. |
| `activeTab`, `tabs` | Find and message the active Colab notebook. |
| `debugger` | Send trusted keyboard input to the active Colab tab so its editor accepts typing and keyboard shortcuts. |
| Colab host access | Run the content script only on Colab notebook pages. |

Chrome displays a sensitive permission warning for `debugger`. The extension uses it only for the active Colab tab during automation.

## User controls

- **Start** begins a new run and resets the counters.
- **Stop** stops typing and prevents another problem from starting. An already-running cell may finish first.
- **Duration** controls the absolute deadline. The content loop checks it between problems, and a Chrome alarm provides a background stop signal.

The extension searches for an empty code cell and may add one using Colab’s **+ Code** control. It avoids typing over existing source. If it cannot reliably identify a cell, type into it, detect execution, or safely clean up, it stops and reports the issue.

## Troubleshooting

### Popup is blank

Run `npm run build`, reload the extension in `chrome://extensions`, and refresh the Colab tab.

### “Could not connect to Colab”

Confirm the active tab is a Colab notebook, reload the extension, and refresh the notebook page.

### Debugger not attached

The browser may have detached the debugger, the tab may have navigated, or another debugging session may own the tab. Close DevTools for that tab, reload the extension and notebook, and start again.

### Cell execution timed out

The monitor did not observe a completion signal before the snippet timeout. If Colab is still running the cell, the extension attempts to stop it and waits before continuing. If it cannot confirm the cell is stopped, automation pauses to avoid overlapping runs.

## Project documentation

- [Architecture](docs/architecture.md)
- [Contributing](CONTRIBUTING.md)
- [Security and privacy](SECURITY.md)

## License

No license has been selected yet. Until a license is added, standard copyright restrictions apply to reuse and redistribution.
