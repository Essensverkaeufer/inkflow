import {
  PDFDocument,
  rgb,
  pushGraphicsState,
  popGraphicsState,
  concatTransformationMatrix,
  LineCapStyle,
  setLineJoin,
  LineJoinStyle,
} from "pdf-lib";
import { pt, rules, type Layout } from "./engine";
import type { Doc } from "./model";
import { width, type Options } from "./vector";
const color = (hex: string) =>
  rgb(
    ...([1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [
      number,
      number,
      number,
    ]),
  );
export async function pdf(
  l: Layout,
  doc: Doc,
  indices: number[],
  o: Options,
  progress = (n: number) => {
    void n;
  },
) {
  const file = await PDFDocument.create(),
    s = doc.style;
  file.setTitle(doc.name);
  for (const [i, n] of indices.entries()) {
    const p = file.addPage([pt(l.w), pt(l.h)]);
    if (o.background)
      p.drawRectangle({
        width: p.getWidth(),
        height: p.getHeight(),
        color: color(s.bg),
      });
    if (o.ruling && s.paper !== "Blank")
      p.drawSvgPath(rules(l, s.paper), {
        x: 0,
        y: p.getHeight(),
        scale: pt(1),
        borderWidth: s.paper === "Dotted" ? 0.58 : 0.23,
        borderColor: color("#b8cadb"),
        borderDashArray:
          s.paper === "Dotted" ? [0.1, l.step / 2 - 0.1] : undefined,
        borderLineCap: LineCapStyle.Round,
      });
    if (o.numbers)
      p.drawText(String(n + 1), { x: pt(l.w / 2), y: pt(2), size: pt(3) });
    const ink = color(s.color);
    for (const g of l.pages[n]) {
      // drawSvgPath flips local y. Translate the glyph baseline into PDF space.
      p.pushOperators(
        pushGraphicsState(),
        concatTransformationMatrix(
          pt(g.sx),
          0,
          pt(g.skew * g.sy),
          pt(g.sy),
          pt(g.x),
          pt(l.h - g.y),
        ),
        setLineJoin(LineJoinStyle.Round),
      );
      for (const path of g.paths)
        p.drawSvgPath(path.d, {
          x: 0,
          y: 0,
          color: path.fill ? ink : undefined,
          borderColor: ink,
          borderWidth: width(g, path.fill, path.factor),
          borderLineCap: LineCapStyle.Round,
        });
      p.pushOperators(popGraphicsState());
    }
    progress(i + 1);
    await new Promise((r) => setTimeout(r, 0));
  }
  return file.save();
}
