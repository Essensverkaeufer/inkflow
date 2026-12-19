import { rules, type Layout, type Glyph } from "./engine";
import type { Style } from "./model";
export const standard = { background: true, ruling: true, numbers: false };
export type Options = typeof standard;
export const width = (g: Glyph, fill: boolean, factor: number) =>
  (g.weight * factor * (fill ? 0.23 : 1)) / g.sy;
export function svg(
  l: Layout,
  s: Style,
  n: number,
  o = standard,
  selected = -1,
) {
  const { w, h } = l;
  const body = l.pages[n]
    .map(
      (g) =>
        `<g data-start="${g.word}" transform="matrix(${g.sx} 0 ${-g.skew * g.sy} ${g.sy} ${g.x} ${g.y})">${g.word === selected ? '<rect x="0" y="-800" width="' + g.width / g.sx + '" height="1100" fill="#90dbbe" stroke="none"/>' : ""}${g.paths.map((p) => `<path d="${p.d}" fill="${p.fill ? s.color : "none"}" stroke-width="${width(g, p.fill, p.factor)}"/>`).join("")}</g>`,
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}">${o.background ? `<rect width="100%" height="100%" fill="${s.bg}"/>` : ""}${o.ruling ? `<path fill="none" stroke="#b8cadb" ${s.paper === "Dotted" ? 'stroke-dasharray=".1 ' + (l.step / 2 - 0.1) + '" stroke-linecap="round" stroke-width=".58"' : 'stroke-width=".23"'} d="${rules(l, s.paper)}"/>` : ""}<g stroke="${s.color}" stroke-linecap="round" stroke-linejoin="round">${body}</g>${o.numbers ? `<text x="${w / 2}" y="${h - 2}" font-size="3">${n + 1}</text>` : ""}</svg>`;
}
export function download(file: File) {
  const a = document.createElement("a");
  a.download = file.name;
  a.href = URL.createObjectURL(file);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export const safe = (s: string) =>
  s.replace(/[^\p{L}\p{N}._-]/gu, "_").replace(/^\.+/, "") || "InkFlow";
