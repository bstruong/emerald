# Emerald review UI wireframes

**Search result (2026-12-07):** No prior wireframes, Figma, Excalidraw, SVG mocks, or `apps/web` design files existed in this repo. Only the Phase 4 Vite SPA (`packages/ui`) and synthetic PDFs under `fixtures/synthetic/` were present. These mocks were added to document the intended Vault review flow.

Synthetic data only (`SYNTHETIC Payroll`, `[SSN_1]`, fake Springfield address).

## Index

| Screen | Lo-fi | Hi-fi | Hi-fi PNG | Lo-fi PNG |
|--------|-------|-------|-----------|-----------|
| App shell / nav | [lo-fi#lo-shell](lo-fi.html#lo-shell) | [hi-fi#hi-shell](hi-fi.html#hi-shell) | [01-shell.png](png/01-shell.png) | [11-lo-shell.png](png/11-lo-shell.png) |
| Upload | [lo-upload](lo-fi.html#lo-upload) | [hi-upload](hi-fi.html#hi-upload) | [02-upload.png](png/02-upload.png) | [12-lo-upload.png](png/12-lo-upload.png) |
| Redacted preview | [lo-preview](lo-fi.html#lo-preview) | [hi-preview](hi-fi.html#hi-preview) | [03-preview.png](png/03-preview.png) | [13-lo-preview.png](png/13-lo-preview.png) |
| Field approve / edit | [lo-fields](lo-fi.html#lo-fields) | [hi-fields](hi-fi.html#hi-fields) | [04-fields.png](png/04-fields.png) | [14-lo-fields.png](png/14-lo-fields.png) |
| Return summary | [lo-summary](lo-fi.html#lo-summary) | [hi-summary](hi-fi.html#hi-summary) | [05-summary.png](png/05-summary.png) | [15-lo-summary.png](png/15-lo-summary.png) |
| Sign-off | [lo-signoff](lo-fi.html#lo-signoff) | [hi-signoff](hi-fi.html#hi-signoff) | [06-signoff.png](png/06-signoff.png) | [16-lo-signoff.png](png/16-lo-signoff.png) |
| PDF packet | [lo-packet](lo-fi.html#lo-packet) | [hi-packet](hi-fi.html#hi-packet) | [07-packet.png](png/07-packet.png) | [17-lo-packet.png](png/17-lo-packet.png) |

Open the HTML files in a browser (self-contained CSS, no build step).

## Gaps vs shipped UI (`packages/ui`)

Closed: confidence/source, Vault vs frontier preview, labelled federal+CA summary, packet nav + checklist, blank-field report, second-opinion flags with ack, 37signals-style tokens and shell.

Hi-fi mocks track the shipped warm-paper look: chunky borders, offset shadows, Upload/Preview/Fields/Summary/Sign-off/Packet nav, and report cards on Sign-off and Packet.

Mocks remain the design reference for the review UI; the SPA is the running Vault review path.
