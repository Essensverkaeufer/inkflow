# Stroke pipeline

A 400 × 240 logical pad maps the client rectangle independently of physical canvas pixels. Touch drawing requires opt-in. Mouse and pen are accepted. Coalesced samples use event timestamps and duplicate positions are dropped. Canceled strokes are discarded. Captures include pointer type, nullable pressure and tilt, boundaries and stable IDs. Browsers can expose default values when no hardware readings are available. No Pencil Pro gestures are assumed.

Normalization retains the raw samples. The guide baseline is 176. Simple letters can use their lower bound and a 74 or 136 unit target height. Descenders and accents remain guide relative. Manual scale, width and baseline corrections apply before a uniform safety cap. A local three-point filter damps jitter with a bounded displacement and leaves endpoints alone. Single taps use round caps. Paths store numeric coordinates in 1000-unit local space. The tiny SVG terminal segment makes isolated taps visible. Native triplets pad short strokes to three points.

Text uses grapheme segmentation when available and Unicode normalization for lookup only. Source ranges are UTF-16 indices. Longest captured combinations take precedence. Seeded sample selection weights the first sample, then varies width, height, word slope, spacing, baseline and thickness. Font fallback can be disabled. Word offsets use source start indices and survive export. Manual moves can overlap nearby words. Changing source clears offsets.

Layout uses millimeters and a top-left origin. Minimum line height depends on writing size. Ruling follows the effective pitch. Words wrap before individual glyphs. PDF applies a 72/25.4 scale, inverts the baseline and maps SVG local coordinates to PDF using a per-glyph transform. SVG, PDF and the experimental writer share placements. Rendering limits are 150,000 input code units, 100,000 glyphs and five million placed pen points. The active document reflows as a whole.

## Natural spacing and substitutions

Profiles can store pairGaps in thousandths of the writing size. These specify horizontal distances between the pen centerline bounds of adjacent glyphs. Profiles marked natural use a compact default gap of 52 units for unseen single-letter combinations. This estimate is adjustable through letter spacing. New school documents use 6.5 mm size, 11 mm pitch and 0.26 mm ink. Imported historical stroke samples have no measured timing or pressure where unavailable. A zero time in the extracted profile denotes unknown timing.

The Studio strokes option uses an original compact pen alphabet with explicit pen lifts. Studio strokes fill only uncovered positions. The app lists their characters before export. They are separate from personal samples and never added to calibration. A saved personal sample takes precedence. Choosing Stop export disables substitution. Unsupported graphemes are reported.
