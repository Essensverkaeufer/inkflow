# Goodnotes compatibility

**Status — experimental.** The app writes a schema 35 candidate from personal and original Studio pen paths. The first schema 24 test opened with no visible blue line on the user’s iPad. The user's iPad screenshot shows both revision 2 marks in their expected positions on grid paper. The user confirmed independent lasso movement, partial erasing and persistence after reopening Test 2. Versions and exact import route are unknown. Test 3 below adds short handwriting evidence. A reader round trip cannot establish import compatibility or native editability. Keep original backups. Always import to a new notebook.

## Sources and evidence

- [Goodnotes Support, Import files into Goodnotes](https://support.goodnotes.com/hc/en-us/articles/7353717816463-Import-files-into-Goodnotes) lists PDF and Goodnotes documents. It supplies no third-party writing specification or guarantee that PDF paths become ink.
- [goodparse](https://github.com/franzthiemann/goodparse) ships a GPLv3 license file, a Python reader, sample notebooks and PDF comparisons. Its output targets Xournal++, Excalidraw and PDF. No native writer, import test or comprehensive version matrix was identified. Its research describes ZIP, page protobuf object logs, document indexes, attachments and Apple LZ4-framed tpl sections, including widths, pressure and tilt. The old and new object layouts are not interchangeable. No source was copied.
- [inkterop](https://github.com/cable729/inkterop) and [format notes](https://cable729.github.io/inkterop/docs/formats/goodnotes/) describe Goodnotes 6 Mac. The README support table omits writing, but the [MIT writer](https://github.com/cable729/inkterop/blob/main/core/src/inkterop/formats/goodnotes/writer.py) includes an experimental encoder. The docs report a successful Mac round trip for existing data with journal replay. That result does not establish compatibility of newly synthesized strokes. Schema 25 uses paired journal records and can depend on opaque per-pen payloads. The CC0 gn-mac-mixed-pens.goodnotes fixture was inspected read-only. Six pen records decoded on one page. Other content such as shape objects may not round trip.
- [TypedHand](https://typedhand.com/goodnotes-handwriting-font) advertises native A4 output. This is a product claim with no open writer, reusable license, public schema or version-specific test established here.
- [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) and [PencilKit](https://developer.apple.com/documentation/pencilkit) distinguish the browser capture model from native Apple drawing APIs.

## Implementation and uncertainties

src/goodnotes uses a TypeScript adaptation of inkterop’s MIT event and journal logic with a schema 35 ballpoint encoder based on iPad observations (repository tree observed at f16eb8d2a425637aab629e6cc90c00a18f17009f, license in public). It builds fresh UUIDs, a ZIP with deflated members, schema.pb, document.info.pb, thumbnail, search entries, attachment and note indexes, blank PDF paper, per-page notes and index.events.pb. Each pen has a journal header and ballpoint payload sharing a UUID and version bytes. Little-endian tpl sections carry per-stroke width, node commands, an anchor and control/endpoint pairs in points. Raw bv4- blocks are capped at 64 KiB with a bv4$ terminator.

The event field numbers, template ID, page/entity ID relationship and size interpretation are reverse-engineered hypotheses. The writer creates fresh journal entries. It does not import history, deleted strokes or device identifiers. Goodnotes might reject the archive, choose another paper, render incorrect widths or show blank pages. The writer checks captured paths, bounds and limits, then decompresses and compares its own archive members. It never edits an input notebook. Native output omits ruling, custom backgrounds and page numbers. Missing glyphs block this option unless fully represented by Studio strokes. Demo outlines and skipped characters disable native export.

For research, put inkterop core/src on PYTHONPATH with Python 3.12 and its dependencies. Run `python research/probe.py public/InkFlow-Test-2.goodnotes` for member listing, CRC, required indexes, UUIDs, record counts, LZ4 markers and reader validation. Without an argument the script creates a separate upstream comparison file with exclusive creation. Use trusted lab samples only. The bundled probe comes from the InkFlow TypeScript writer via npm test.

## Alternatives

| Route | Goodnotes | Stroke / pressure behavior | Requirements |
|---|---|---|---|
| Vector PDF | Documented import | Fixed page marks, pressure appearance baked in | Most stable path via Files |
| SVG | Direct notebook import unverified | Paths editable in a vector editor, no native pressure channels | External vector editor |
| InkFlow JSON | No direct import | Preserves original points and pressure, supports regeneration and word edits | Restore in InkFlow |
| Xournal++ or InkML | No documented native ink bridge found | Other apps can represent individual strokes and width or pressure | Separate app and conversion, outside this release |
| PencilKit | No automatic Goodnotes conversion | Native capture could provide richer stroke data | SwiftUI, PKCanvasView, PKDrawing, signing and typically macOS/Xcode. Still requires a Goodnotes writer |

## Revision 2

A read-only comparison with an iPad export found archive schema 35, per-record version 24, paired headers and ballpoint payloads. Revision 1 had flat records and an empty command array. Either difference may matter. A successful decode alone is insufficient. Revision 2 includes a generated blue line and an orange reference curve. tests/reference.txt is only the base64 geometry of the CC0 ballpoint stroke in inkterop’s gn-mac-mixed-pens fixture. No user sample is distributed. The reference keeps original compression and geometry but receives new journal IDs and color. The generated blue path uses raw Apple LZ4 blocks. The comparison tests visibility, not a single isolated variable.

## Test 3

The iPad user confirmed editing the generated words Hallo! and Grüße!, including moving a letter and erasing a single umlaut dot. This sample used 18 synthetic strokes. Personal handwriting fidelity, multipage import and exact app versions remain unverified.
