// TypeScript adaptation of the schema-35 subset of cable729/inkterop.
// Copyright (c) 2026 Caleb (cable729), MIT. See public/inkterop-LICENSE.txt.
import { zipSync, unzipSync } from "fflate";
import { PDFDocument } from "pdf-lib";
import { pt, type Layout } from "../engine";
import type { Doc } from "../model";
import {
  field as f,
  integer as v,
  real,
  record,
  join,
  geometry,
  type Bytes,
} from "./wire";
import { id, events } from "./events";
import { thumb } from "./thumb";
export async function native(
  l: Layout,
  doc: Doc,
  indices: number[],
  progress = (n: number) => {
    void n;
  },
) {
  if (!indices.length || indices.length > 10 || !l.nativeReady)
    throw Error("Requires 1–10 pages of stroke-only text");
  const device = crypto.getRandomValues(new Uint32Array(1))[0],
    attachment = id(),
    pages = indices.map(id),
    w = pt(l.w),
    h = pt(l.h);
  const paper = await PDFDocument.create();
  paper.addPage([w, h]);
  const blank = await paper.save({ useObjectStreams: false });
  const index = (dir: string, key: string, flag = false) =>
    record(f(1, key), f(2, dir + "/" + key), ...(flag ? [v(3, 1)] : []));
  const archive: Record<string, Bytes> = {
    "schema.pb": v(1, 35),
    "document.info.pb": new Uint8Array(),
    "index.attachments.pb": index("attachments", attachment),
    ["attachments/" + attachment]: blank,
    "thumbnail.jpg": thumb,
    "index.search.pb": index("search", attachment, true),
    ["search/" + attachment]: record(v(2, 1), f(3)),
    "index.notes.pb": join(...pages.map((key) => index("notes", key))),
    "index.events.pb": events(
      doc.name,
      pages,
      attachment,
      blank.length,
      w,
      h,
      device,
    ),
  };
  const color = join(
    ...[1, 3, 5].map((n, i) =>
      real(i + 1, parseInt(doc.style.color.slice(n, n + 2), 16) / 255),
    ),
    real(4, 1),
  );
  let total = 0;
  for (const [i, n] of indices.entries()) {
    const key = pages[i],
      records: Bytes[] = [];
    for (const g of l.pages[n])
      for (const path of g.paths) {
        if (!path.points || path.fill)
          throw Error("Only centerline strokes can be exported");
        const triplets: number[] = [];
        for (const [x, y] of path.points) {
          const a = pt(g.x + x * g.sx - y * g.sy * g.skew),
            b = pt(g.y + y * g.sy);
          if (a < 0 || a > w || b < 0 || b > h || ++total > 1000000)
            throw Error("Stroke outside page or point limit exceeded");
          triplets.push(a, b, pt(g.weight * path.factor));
        }
        const idx = records.length / 2;
        if (idx >= 20000) throw Error("Too many strokes");
        records.push(...journalPair(device, idx, geometry(triplets), color));
      }
    archive["notes/" + key] = join(...records);
    progress(i + 1);
  }
  if (!total) throw Error("No ink");
  const bytes = zipSync(archive),
    back = unzipSync(bytes);
  for (const [key, data] of Object.entries(archive))
    if (
      back[key]?.length !== data.length ||
      !data.every((b, i) => back[key][i] === b)
    )
      throw Error("Archive check failed");
  return bytes;
}

// The journal header and its pen payload share both identity and version.
export function journalPair(
  device: number,
  idx: number,
  blob: Bytes,
  color: Bytes,
) {
  const uid = id(),
    [seq, nonce] = crypto.getRandomValues(new Uint32Array(2));
  const version = join(v(1, 2), v(2, seq));
  return [
    record(
      f(1, uid),
      f(2, version),
      v(8, device),
      v(9, idx + 1),
      v(14, 5381),
      v(16, 24),
    ),
    record(
      f(
        7,
        f(1, uid),
        f(2, blob),
        f(4, color),
        f(6),
        f(7, f(1, ...(idx ? [v(1, idx)] : []), v(2, nonce))),
        f(9),
        f(15, version),
        f(20),
        v(21, 24),
      ),
    ),
  ];
}
