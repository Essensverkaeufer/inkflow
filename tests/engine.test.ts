import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { zipSync, unzipSync } from "fflate";
import {
  create,
  profile,
  library,
  initial,
  makeProfile,
  example,
  type Sample,
} from "../src/model";
import { pt, random, generate, normalize, smooth } from "../src/engine";
import { join, real } from "../src/goodnotes/wire";
import { native, journalPair } from "../src/goodnotes/export";
import { pdf } from "../src/pdf";
import { svg, standard } from "../src/vector";
const p = makeProfile("Test");
function stroke(coords: number[][]) {
  return {
    type: "pen",
    id: crypto.randomUUID(),
    points: coords.map(([x, y], time) => ({
      x,
      y,
      time,
      pressure: null,
      tiltX: null,
      tiltY: null,
    })),
  };
}
const sample: Sample = {
  id: "a",
  base: 176,
  width: 1,
  scale: 1,
  strokes: [
    stroke([
      [50, 176],
      [60, 100],
      [70, 176],
    ]),
    stroke([[62, 82]]),
  ],
};
p.glyphs.a = [sample];
const note = create(p.id, "a");
describe("InkFlow", () => {
  it("physical conversion and reproducible random sequence", () => {
    expect(pt(25.4)).toBeCloseTo(72);
    expect(random(88)()).toEqual(random(88)());
  });
  it("preserves the baseline, dots, raw points and widths", () => {
    const r = normalize(sample, 0, false);
    expect(r.paths[0].points).toEqual([
      [0, 0],
      [50, -380],
      [100, 0],
    ]);
    expect(r.paths[1].points).toEqual([[60, -470]]);
    expect(smooth(sample.strokes[0].points, 1)[1].y).toBeGreaterThan(100);
    expect(sample.strokes[0].points[1].y).toBe(100);
  });
  it("preserves German, combining marks, emoji and UTF-16 offsets", () => {
    const d = create(
      "demo",
      "Die soziale Marktwirtschaft verbindet wirtschaftliche Freiheit mit sozialer Absicherung. ä ö ü Ä Ö Ü ß ẞ € § a\u0308 🧑‍🎓",
    );
    const r = generate(d);
    expect(r.unsupported).toEqual(["🧑‍🎓"]);
    expect(r.pages[0].at(-1)!.end).toBe(d.text.indexOf(" 🧑"));
    expect(generate({ ...note, text: "aß" }, p).missing).toEqual(["ß"]);
  });
  it("selects real variants deterministically and preserves source ranges", () => {
    const q = { ...p, glyphs: { a: [sample, { ...sample, width: 2 }] } };
    const d = { ...note, text: "a".repeat(40) };
    const r = generate(d, q);
    expect(new Set(r.pages[0].map((g) => g.paths[0].d)).size).toBe(2);
    expect(generate(d, q)).toEqual(r);
    expect(generate({ ...d, seed: 99 }, q)).not.toEqual(r);
  });
  it("wraps whole words, breaks long words, handles CRLF and paginates", () => {
    const r = generate(
      create("demo", "a\r\n\na " + "hello ".repeat(400) + "x".repeat(500)),
    );
    expect(r.pages[0][1].line).toBe(2);
    expect(r.pages.length).toBeGreaterThan(1);
    for (const page of r.pages)
      for (const g of page) {
        expect(g.y).toBeLessThan(r.h);
        expect(g.x + g.width).toBeLessThan(r.w);
      }
    expect(generate(create()).count).toBe(0);
  });
  it("validates versioned backups and rejects invalid points and references", () => {
    expect(profile.parse(JSON.parse(JSON.stringify(p)))).toEqual(p);
    const bad = structuredClone(p);
    bad.glyphs.a[0].strokes[0].points[0].x = Infinity;
    expect(profile.safeParse(bad).success).toBe(false);
    expect(library.safeParse({ ...initial(), v: 2 }).success).toBe(false);
    expect(library.safeParse({ ...initial(), active: "invalid" }).success).toBe(
      false,
    );
  });
  it("writes and reads a vector multipage PDF with page dimensions", async () => {
    const d = create("demo", example.repeat(2));
    const r = generate(d);
    const bytes = await pdf(r, d, [0, 1], standard);
    const parsed = await PDFDocument.load(bytes);
    expect(parsed.getPageCount()).toBe(2);
    expect(parsed.getPage(1).getHeight()).toBeCloseTo(pt(297));
    expect(svg(r, d.style, 0)).toContain(r.pages[0][0].paths[0].d);
  });
  it("encodes native samples with separate strokes and rejects demo outlines", async () => {
    const bytes = await native(generate(note, p), note, [0]);
    const members = unzipSync(bytes);
    expect(members["schema.pb"]).toEqual(Uint8Array.of(8, 35));
    expect(
      Object.keys(members).filter((k) => k.startsWith("notes/")),
    ).toHaveLength(1);
    await expect(
      native(generate(create("demo", "a")), note, [0]),
    ).rejects.toThrow();
    const d = { ...note, text: "a" + "\n".repeat(21) + "a" };
    writeFileSync(
      "/tmp/multi.goodnotes",
      await native(generate(d, p), d, [0, 1]),
    );
    const line = generate(note, p);
    line.pages[0][0] = {
      ...line.pages[0][0],
      x: 90 / pt(1),
      y: 120 / pt(1),
      sx: 1 / pt(1),
      sy: 1 / pt(1),
      weight: 4 / pt(1),
      paths: [
        {
          points: [
            [0, 0],
            [90, 0],
            [180, 0],
          ],
          fill: false,
          factor: 1,
          d: "M0 0L90 0L180 0",
        },
      ],
    };
    const probe = unzipSync(
      await native(
        line,
        {
          ...note,
          name: "InkFlow Test 2",
          style: { ...note.style, color: "#0000ff" },
        },
        [0],
      ),
    );
    const key = Object.keys(probe).find((k) => k.startsWith("notes/"))!;
    // Extract first header device ID from protobuf field 8.
    const page = probe[key];
    const deviceOffset = 1 + 38 + 2 + page[40];
    expect(page[deviceOffset]).toBe(64);
    let device = 0,
      shift = 1;
    for (const value of page.slice(deviceOffset + 1)) {
      device += (value & 127) * shift;
      if (value < 128) break;
      shift *= 128;
    }
    const orange = join(real(1, 1), real(2, 0.35), real(3, 0), real(4, 1));
    const ref = Buffer.from(
      readFileSync("tests/reference.txt", "utf8"),
      "base64",
    );
    probe[key] = join(page, ...journalPair(device, 1, ref, orange));
    writeFileSync("/tmp/probe2.goodnotes", zipSync(probe));
  });
});
it("applies profile spacing within words and preserves word boundaries", () => {
  const d = { ...note, text: "aa a" };
  const a = generate(d, p).pages[0],
    b = generate(d, { ...p, pairGaps: { aa: 30 } }).pages[0];
  expect(b[0].width).toBeCloseTo(a[0].width - a[0].weight - 60 * a[0].sx);
  expect(b[1].width).toBe(a[1].width);
  expect(b[2].x - b[1].x).toBeCloseTo(a[2].x - a[1].x);
});
import { letters, writingStyle } from "../src/model";
import { substitute } from "../src/substitutes";
it("covers the calibration set with explicit studio pen paths", async () => {
  for (const c of letters) {
    const glyph = substitute(c);
    expect(glyph, c).toBeDefined();
    for (const path of glyph!.paths)
      expect(path.points.flat().every(Number.isFinite), c).toBe(true);
  }
  const d = create(p.id, letters);
  d.style = writingStyle({ ...p, natural: true }, d.style);
  const l = generate(d, p);
  expect(l.nativeReady).toBe(true);
  expect(l.unsupported).toEqual([]);
  expect(l.missing).not.toContain("a");
  expect(l.missing).toContain("ß");
  expect(l.count).toBe(Array.from(letters).length);
  await native(l, d, [0]);
  const bad = generate({ ...d, text: "Gruß 🦄" }, p);
  expect(bad.nativeReady).toBe(false);
  await expect(native(bad, d, [0])).rejects.toThrow();
});
import { pageSelection } from "../src/pages";
it("validates page selections and removes overlaps", () => {
  expect(pageSelection("3, 1-3, 5", 5)).toEqual([0, 1, 2, 4]);
  for (const bad of ["0", "5-2", "4,", "1.2", "2-6", ""])
    expect(pageSelection(bad, 5)).toEqual([]);
});
