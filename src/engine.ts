import { substitute } from "./substitutes";
import demo from "./demo.json" with { type: "json" };
import type { Doc, Profile, Sample, Stroke } from "./model";
export const pt = (mm: number) => (mm * 72) / 25.4;
export const random = (s: number) => () =>
  (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
const segmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
export const segment = (s: string) =>
  segmenter
    ? Array.from(segmenter.segment(s), (a) => a.segment)
    : Array.from(s);
type Path = { points?: number[][]; d: string; fill: boolean; factor: number };
export function smooth(points: Stroke["points"], amount: number) {
  return points.map((p, i) => {
    const a = points[i - 1],
      b = points[i + 1];
    if (!a || !b) return p;
    const k =
      amount *
      Math.min(
        0.25,
        2 /
          (Math.hypot(a.x - p.x, a.y - p.y) +
            Math.hypot(b.x - p.x, b.y - p.y) || 1),
      );
    return {
      ...p,
      x: p.x + k * (a.x + b.x - 2 * p.x),
      y: p.y + k * (a.y + b.y - 2 * p.y),
    };
  });
}
export function normalize(s: Sample, amount: number, pressure: boolean) {
  let l = 400,
    r = 0,
    t = 240,
    b = 0;
  for (const line of s.strokes)
    for (const p of line.points) {
      l = Math.min(l, p.x);
      r = Math.max(r, p.x);
      t = Math.min(t, p.y);
      b = Math.max(b, p.y);
    }
  // Preserve guide-relative position. Limit oversized samples uniformly.
  const k = Math.min(
    5 * s.scale,
    800 / Math.max(1, s.base - t),
    290 / Math.max(1, b - s.base),
    1400 / Math.max(1, (r - l) * s.width),
  );
  const paths = s.strokes.map((line) => {
    const ps = smooth(line.points, amount);
    const values = ps.flatMap((p) => (p.pressure ? [p.pressure] : []));
    const factor =
      pressure && values.length
        ? 0.6 + (0.8 * values.reduce((a, b) => a + b)) / values.length
        : 1;
    return {
      points: ps.map((p) => [
        Math.round((p.x - l) * k * s.width),
        Math.round((p.y - s.base) * k),
      ]),
      d:
        ps
          .map(
            (p, i) =>
              (i ? "L" : "M") +
              Math.round((p.x - l) * k * s.width) +
              " " +
              Math.round((p.y - s.base) * k),
          )
          .join("") + "l0.1 0",
      fill: false,
      factor,
    };
  });
  return { paths, width: (r - l) * k * s.width + 90 };
}
function outline(c: string): { paths: Path[]; width: number } | undefined {
  const pair = (demo as unknown as Record<string, [string, number]>)[c];
  if (pair)
    return { paths: [{ d: pair[0], fill: true, factor: 1 }], width: pair[1] };
  if (c === "ẞ")
    return {
      paths: [
        {
          d: "M50 0L100 -430Q180 -720 480 -550L300 -320Q590 -190 390 -30Q290 35 200 -60",
          fill: false,
          factor: 1,
        },
      ],
      width: 580,
    };
}
export type Glyph = {
  paths: Path[];
  x: number;
  y: number;
  sx: number;
  sy: number;
  skew: number;
  weight: number;
  start: number;
  end: number;
  word: number;
  until: number;
  width: number;
  line: number;
};
export function generate(doc: Doc, profile?: Profile) {
  const s = doc.style;
  let [w, h] = {
    A4: [210, 297],
    A5: [148, 210],
    Letter: [215.9, 279.4],
    Custom: [s.w, s.h],
  }[s.page];
  if (s.landscape) [w, h] = [h, w];
  const pages: Glyph[][] = [[]],
    missing = new Set<string>(),
    unsupported = new Set<string>(),
    cache = new Map<Sample, ReturnType<typeof normalize>>();
  const size = Math.min(
    s.size,
    (w - s.left - s.right) / 2,
    (h - s.top - s.bottom) / 2,
  );
  const step = Math.max(s.line, size * (s.markdown ? 1.52 : 1.26)),
    first = s.top + size;
  let generatedPoints = 0;
  let x = s.left,
    y = first,
    line = 0,
    count = 0;
  const next = (extra = 0) => {
    x = s.left;
    y += step + extra;
    line++;
    if (y + size * 0.4 > h - s.bottom) {
      pages.push([]);
      y = first;
    }
  };
  const rnd = random(doc.seed),
    v = s.variation;
  const combos =
    profile && s.connected
      ? Object.keys(profile.glyphs)
          .filter((k) => k.length > 1 && profile.glyphs[k].length)
          .sort((a, b) => b.length - a.length)
      : [];
  let heading = false,
    bold = false;
  for (const m of doc.text.matchAll(/\r\n|[\r\n]|[^\S\r\n]+|\S+/gu)) {
    let str = m[0],
      pos = m.index!;
    if (/^[\r\n]/.test(str)) {
      next(s.paragraph ? step : 0);
      heading = false;
      bold = false;
      continue;
    }
    if (/^\s/.test(str)) {
      x +=
        str.replaceAll("\t", "    ").length *
        s.word *
        (1 + (rnd() - 0.5) * v * 0.22);
      continue;
    }
    if (s.markdown && x === s.left && /^#{1,6}$/.test(str)) {
      heading = true;
      continue;
    }
    const edit = doc.edits[pos],
      rand = random((doc.seed + pos * 3571 + (edit?.seed || 0)) >>> 0);
    const word: Glyph[] = [],
      slope = (rand() - 0.5) * 0.12 * v;
    let total = 0;
    const chars = segment(str);
    for (let i = 0; i < chars.length;) {
      let c = chars[i++];
      if (s.markdown && c === "*" && chars[i] === "*") {
        bold = !bold;
        i++;
        pos += 2;
        continue;
      }
      if (s.markdown && c === "-" && str === "-" && x === s.left) c = "•";
      const combo = combos.find(
        (k) =>
          str.startsWith(k, pos - m.index!) &&
          chars.slice(i - 1, i - 1 + Array.from(k).length).join("") === k,
      );
      if (combo) {
        c = combo;
        i += Array.from(c).length - 1;
      }
      const start = pos;
      pos += c.length;
      c = c.normalize();
      const samples = profile?.glyphs[c];
      let shape;
      if (samples?.length) {
        const sample =
          samples[rand() < 0.35 ? 0 : Math.floor(rand() * samples.length)];
        shape = cache.get(sample) ?? normalize(sample, s.smoothing, s.pressure);
        cache.set(sample, shape);
      } else {
        if (profile) missing.add(c);
        shape = s.missing === "Studio strokes" ? substitute(c) : outline(c);
        if (!shape) {
          unsupported.add(c);
          missing.add(c);
          continue;
        }
        if (profile && (s.missing === "Skip" || s.missing === "Stop export"))
          continue;
      }
      for (const path of shape.paths)
        generatedPoints += path.points?.length || 0;
      if (generatedPoints > 5000000) throw Error("Stroke budget exceeded");
      const sy =
          (size * (1 + (rand() - 0.5) * v * 0.14) * (heading ? 1.18 : 1)) /
          1000,
        sx = sy * (1 + (rand() - 0.5) * v * 0.16);
      const weight =
        s.weight *
        (1 + (rand() - 0.5) * v * 0.25) *
        (bold || heading ? 1.45 : 1);
      const width =
        shape.width * sx + s.spacing + (shape.paths[0].fill ? 0 : weight);
      // Reference gaps measure the distance between centerline bounds in
      // thousandths of the writing size. Preserve the word boundary advance.
      const prev = word.at(-1);
      if (
        prev &&
        prev.end === start &&
        samples?.length &&
        prev.paths[0].points
      ) {
        const pair = doc.text.slice(prev.start, pos).normalize();
        const gap =
          profile?.pairGaps?.[pair] ??
          (profile?.natural && segment(pair).length === 2 ? 52 : undefined);
        if (typeof gap === "number") {
          const advance = Math.max(
            prev.weight,
            prev.width - prev.weight + (gap - 90) * prev.sx,
          );
          total += advance - prev.width;
          prev.width = advance;
        }
      }
      word.push({
        paths: shape.paths,
        x: 0,
        y: (rand() - 0.5) * v * size * 0.07,
        sx,
        sy,
        skew:
          Math.tan((s.slant * Math.PI) / 180) +
          slope +
          (rand() - 0.5) * 0.08 * v,
        weight,
        start,
        end: pos,
        word: m.index!,
        until: m.index! + str.length,
        width,
        line,
      });
      total += width;
      if (++count > 100000)
        throw Error(
          "Split this document into sections of under 100,000 glyphs.",
        );
    }
    if (x > s.left && x + total > w - s.right) next();
    const moveX =
      total > w - s.left - s.right
        ? 0
        : Math.min(w - 5 - total - x, Math.max(5 - x, edit?.dx || 0));
    for (const g of word) {
      if (x > s.left && x + g.width > w - s.right) next();
      g.line = line;
      g.x = Math.max(2, Math.min(w - g.width - 2, x + moveX));
      g.y = Math.max(
        size + 1,
        Math.min(
          h - size * 0.4 - 1,
          y +
            g.y +
            Math.sin(x / 35 + line) * size * 0.032 * v +
            (edit?.dy || 0),
        ),
      );
      pages.at(-1)!.push(g);
      x += g.width;
    }
  }
  return {
    nativeReady:
      count > 0 &&
      !unsupported.size &&
      (!missing.size || s.missing === "Studio strokes") &&
      pages.every((pg) =>
        pg.every((g) => g.paths.every((p) => !p.fill && !!p.points)),
      ),
    pages,
    w,
    h,
    first,
    step,
    missing: [...missing],
    unsupported: [...unsupported],
    count,
    seed: doc.seed,
  };
}
export type Layout = ReturnType<typeof generate>;
export function rules(l: Layout, paper: string) {
  let d = "";
  if (paper === "Blank") return d;
  const pitch = paper === "Ruled" ? l.step : l.step / 2;
  for (let y = l.first % pitch; y < l.h; y += pitch) d += "M0 " + y + "H" + l.w;
  if (paper === "Grid")
    for (let x = pitch; x < l.w; x += pitch) d += "M" + x + " 0V" + l.h;
  return d;
}
