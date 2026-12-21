# Contributing

## Local setup

```sh
npm install
npm run check
```

Load the project folder or `dist/` as an unpacked extension in Chrome. Refresh Colab after rebuilding so the updated content script is injected.

## Change guidance

- Keep notebook-specific DOM access in `src/content/index.ts`.
- Keep browser orchestration and trusted input in `src/background/index.ts`.
- Keep the popup focused on duration and run status.
- Keep bundled Python snippets local, self-contained, bounded, and free of network or filesystem side effects.
- Update both `manifest.json` and `public/manifest.json` when changing extension metadata or permissions.
- Bump package and extension versions together for a release.

## Pull requests

Describe the user-visible change, affected Chrome/Colab behavior, and checks run. For Colab adapter changes, include the Colab UI state and Chrome version used to verify the workflow. Do not include notebook contents, browser profiles, access tokens, or other private data.
