# Security and privacy

The extension bundles Python snippets locally and does not send notebook contents to a server. Its content script is restricted to Google Colab pages.

The `debugger` permission is used to send keyboard input to the active Colab tab because Colab’s editor may ignore synthetic DOM keyboard events. Avoid enabling automation on notebooks containing sensitive data. The bundled snippets are intended to be self-contained and avoid network access, filesystem changes, and unbounded loops.

Report security issues privately to the repository maintainer rather than opening a public issue with exploit details. A private contact address can be added here when one is designated.
