# Verification

Run npm test, npm run build and npm run browser with the production server at localhost port 3000. The browser test uses a fresh Chromium context. It writes PDF, SVG, profile JSON and experimental downloads to the system temporary directory. Tests use synthetic data only.

Automated coverage includes unit conversion, seeded selection, smoothing, baseline, dots, wrapping and pagination, Unicode and missing glyphs, schema rejection, multipage PDF parsing and experimental stroke encoding. Browser checks cover 390 × 844, 820 × 1180, 1180 × 820 and 1440 × 1000, demo exports, capture with a mouse, style changes, refresh, profile deletion and restore, German fallback, missing emoji, dark mode and offline reload. Inspected sample PDF with pdfinfo and rasterization (A4, 595.276 × 841.89 pt) and parsed SVG with ElementTree. Upstream inkterop read the first TS probe as one blue pen stroke and a two-page test as two strokes on each page. This is structural evidence only.

One Node 24 Cloud run of npm run benchmark measured 1, 4, 13, 27 and 227 ms for a sentence, 1, 5, 20 and 84 pages respectively. These are isolated generation times for repeated short lines. They exclude React rendering, PDF processing and iPad performance.

## Device checks still needed

1. Open in iPad Safari. Try Apple Pencil dots, umlauts and crossbars. Check palm rejection with finger input off. Rotate between strokes, interrupt a stroke, accept and reload. Check calibration, zoom, missing character warnings and sharing in Safari and standalone mode.
2. Save a full backup to Files. Restore to a separate browser or standalone installation and compare. Test offline after the first full online load. Confirm the hosting layer permits service workers and downloads.
3. Import a PDF from Files into Goodnotes and compare paper dimensions and position. Try adding fresh annotations. Existing PDF paths should be treated as page artwork.
4. For native testing, download InkFlow-Test-2.goodnotes in Settings → Goodnotes test log. Import as a new document. Check one portrait A4 page with a horizontal blue line from about (32,42) to (95,42) mm, about 1.4 mm wide, plus an orange reference curve in the upper right. Record each separately. Lasso only the line, move it, partially erase it, close the notebook and reopen. Check that edits persisted. Record iPadOS and Goodnotes versions and download the local result log.
5. If successful, capture a letter and dot, use only those glyphs and select Goodnotes (experimental) in Export. Retest widths, colors, separate strokes and multiple pages. If import fails, preserve the error and version. A fresh test-only notebook with a straight line, curve, dot and letter exported as a Goodnotes document can help diagnose version differences. Do not send personal notebooks.
