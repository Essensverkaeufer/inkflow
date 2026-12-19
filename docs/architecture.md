# Architecture

React and TypeScript build with Vite. main.tsx coordinates document selection, undo, redo, dialogs, file handling and debounced IndexedDB writes. The library stores documents and profiles together under inkflow-library. Schema 1 is the initial release. Zod checks versions and references on load. Future schema versions require an explicit migration. Unsupported data is left untouched on load failure until the user restores a valid library or clears storage.

Studio.tsx captures raw Pointer Events into mutable strokes with a high-DPI canvas. engine.ts uses deferred document state and caches normalized samples within a generation. Preview.tsx draws SVG for one page and at most eleven nearby thumbnails. vector.ts constructs SVG from internal geometry and validated colors only. User text never enters the SVG markup. PDF and Goodnotes encoding run in a cancellable dedicated worker, using pdf-lib and fflate. The service worker precaches the built shell and worker assets. Deployment and archive downloads are online operations.

| Output | Type | Constraints |
|---|---|---|
| .pdf | application/pdf | Vector page content. Requires worker and sufficient memory |
| .svg | image/svg+xml | Single page, optional transparent background |
| .goodnotes | application/octet-stream | Experimental schema 35 writer. Centerlines only, 10 pages, 20,000 strokes per page, one million points per file |
| .json | application/json | Profile or library backup. Imports limited to 50 MB |

The demo paths are precompiled by demo.py from Fontsource Caveat with fontTools. Regeneration is optional. Public license notices travel with the build. The experimental writer adapts the MIT-licensed inkterop journal and event logic for schema 35. No goodparse code is included.
