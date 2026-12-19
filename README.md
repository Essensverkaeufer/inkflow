# InkFlow

Local-first handwriting studio for Safari on iPad. Try the Caveat demo, capture a personal alphabet, paste English or German notes, then export vector pages. The PDF works as a page background. Native Goodnotes writing is experimental and may fail to import or edit.

## On iPad

1. Open the HTTPS app in Safari. In portrait tap **Text**. Use **Create handwriting profile**, or tap the current profile to import a JSON backup.
2. Write each character on the solid baseline with Apple Pencil. Use Review characters to jump, or paste your text first and tap missing characters. Use Quick for one sample, High quality for three. Use Save & add another for variants. Accept each sample before leaving. Under Adjust metrics correct base, width and scale.
3. Paste your notes. Select **Studio strokes** for explicitly marked synthetic substitutes, **Demo fallback** for Caveat outlines, or **Stop export** for strict personal output. Use **Write missing characters** to cover just the current document, or **Finish alphabet** for the remaining Latin and German letters. Unsupported characters without a fallback block export unless you explicitly select Skip. Change the seed with Regenerate variation. Tap words to move, vary, replace or delete. Editing text reflows the document and clears offsets.
4. For pen strokes choose **Export → Prepare Goodnotes (experimental)** and download or share the file into a fresh notebook. The native option requires pen paths for every rendered character and excludes font outlines. Choose up to 10 pages at a time. For a page background choose **Export → Prepare PDF → Download PDF**. Open the download in Files and use Share → Goodnotes. Use the share button directly if available. SVG covers the current page. For the native experiment read [the compatibility notes](docs/goodnotes-format.md) first.
5. The document name opens the library. Use the star in Profiles for new documents. Settings includes dark mode, import, full backup and deletion. Save JSON backups to Files regularly. For standalone mode use Safari Share → Add to Home Screen. Installed apps can have a separate storage area. Restore a backup there if needed.

## School profile

Import the separately supplied personal JSON file via **Text → Import profile**, or **Profiles → Import backup**. This creates a separate sample document, selects the imported profile as the default, and uses the approved natural size and spacing. Paste over the sample or open the document menu for a new page. This profile starts with Studio strokes enabled for missing characters. The text panel and export dialog flag substitutions. To use only personal ink select Stop export. Profiles and user notebooks are excluded from the application archive.

## Build and deployment

Use Node 24 and npm. Run `npm ci`, then `npm run dev` for local development. Run `npm test` and `npm run build` for strict type checking, production output in dist, offline manifest and a self-contained source + build ZIP. Serve dist with `python3 -m http.server 3000 --directory dist`. Run `npm run browser` with that server active and Chromium at /usr/bin/chromium. Run `npm run benchmark` for CPU layout timings.

For durable hosting, serve the contents of dist at an HTTPS directory ending in a slash on a trusted private static host with correct JS MIME types, file downloads, same-origin workers, IndexedDB and service workers permitted. No database server, API key, Xcode or paid service is needed. Opening index.html directly from Files is unsupported. Changing host or clearing browser data requires restoring your backup. GitHub Pages hosts a static build. Other projects under the same Pages domain share a browser origin, so use a separate trusted domain for stronger storage isolation.

## Limits

English controls. German and English input. The demo uses Caveat outlines under the SIL OFL with a supplemental capital sharp S. Personal strokes use captured paths, with pressure averaged per stroke. No native PencilKit integration, recognition, handwriting synthesis model or full Markdown/LaTeX parser. The Markdown toggle supports basic hash headings, paired double asterisks and hyphen list markers. Keep exact source formatting in plain mode. Extremely long documents may need splitting. PDF and native exports support page ranges like 1-3, 5. Manual spacing and unusually scaled writing need visual review.

See [architecture](docs/architecture.md), [engine](docs/handwriting-engine.md), [privacy](docs/privacy.md), [testing](docs/testing.md) and [Goodnotes](docs/goodnotes-format.md).

## GitHub Pages

Use the main branch for source and the gh-pages branch for built assets. In Settings → Pages select Deploy from a branch, gh-pages, / (root). The Vite build uses relative asset URLs for hosting at /inkflow/. Include a .nojekyll file at the root of the deployed branch. Serve the app over HTTPS.

For subdirectory checks set INKFLOW_URL to the full local URL ending with a slash before running npm run browser. The browser test uses a new profile and synthetic handwriting only. Never commit private profiles, notebook exports or backups.
