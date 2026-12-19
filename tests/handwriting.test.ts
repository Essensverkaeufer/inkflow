import { it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { create, makeProfile } from "../src/model";
import { generate } from "../src/engine";
import { native } from "../src/goodnotes/export";
import { svg } from "../src/vector";
// Authored centerlines. Each slash lifts the pen.
const paths = {
  H: "24 38 16 91 5 176/118 37 108 88 95 175/7 115 56 107 120 102",
  a: "73 115 61 102 35 103 16 119 6 149 10 169 26 176 50 165 65 139 76 101 65 158 69 175 85 168",
  l: "10 134 34 99 48 59 44 38 32 41 18 80 7 134 9 166 19 176 39 163",
  o: "59 106 39 101 16 113 6 141 11 167 29 176 54 168 71 142 68 116 52 104 37 111",
  "!": "28 39 13 107 10 138/6 171 6 176",
  G: "121 69 112 46 88 38 52 49 24 78 7 117 9 153 30 174 61 175 90 159 110 124 64 129",
  r: "15 104 8 153 5 176 18 138 37 108 53 101 64 111",
  ü: "17 103 6 148 9 170 25 176 51 158 71 104 62 159 69 175 82 169/25 70 24 77/66 70 65 77",
  ß: "4 193 16 93 29 53 51 38 77 41 86 59 77 84 54 102 79 116 92 141 83 165 60 176 38 164",
  e: "9 145 39 138 61 121 60 107 46 101 23 111 8 135 9 161 25 176 49 173 70 157",
};
it("renders German handwriting as separate editable candidates", async () => {
  const profile = makeProfile("Synthetic test");
  for (const [char, lines] of Object.entries(paths)) {
    profile.glyphs[char] = [
      {
        id: crypto.randomUUID(),
        base: 176,
        width: 1,
        scale: 1,
        strokes: lines.split("/").map((line) => {
          const a = line.split(" ").map(Number);
          return {
            id: crypto.randomUUID(),
            type: "synthetic",
            points: Array.from({ length: a.length / 2 }, (_, i) => ({
              x: a[2 * i],
              y: a[2 * i + 1],
              time: i,
              pressure: null,
              tiltX: null,
              tiltY: null,
            })),
          };
        }),
      },
    ];
  }
  const d = create(profile.id, "Hallo!\nGrüße!");
  d.name = "InkFlow Test 3";
  Object.assign(d.style, {
    size: 14,
    line: 22,
    weight: 0.7,
    paper: "Blank",
    top: 30,
    left: 30,
  });
  const l = generate(d, profile);
  expect(l.missing).toEqual([]);
  expect(l.pages[0].flatMap((g) => g.paths)).toHaveLength(18);
  writeFileSync("/tmp/InkFlow-Test-3.goodnotes", await native(l, d, [0]));
  writeFileSync("/tmp/test3.svg", svg(l, d.style, 0));
});
