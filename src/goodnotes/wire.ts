// Adapted from cable729/inkterop (MIT, public/inkterop-LICENSE.txt).
import { strToU8 } from "fflate";
export type Bytes = Uint8Array;
export function join(...parts: Bytes[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}
function varint(n: number) {
  if (!Number.isSafeInteger(n) || n < 0) throw Error("Invalid wire integer");
  const bytes = [];
  while (n > 127) {
    bytes.push((n % 128) + 128);
    n = Math.floor(n / 128);
  }
  return Uint8Array.of(...bytes, n);
}
export const integer = (n: number, v: number) => join(varint(n * 8), varint(v));
export const record = (...parts: Bytes[]) => {
  const b = join(...parts);
  return join(varint(b.length), b);
};
export const field = (n: number, ...parts: (Bytes | string)[]) =>
  join(
    varint(n * 8 + 2),
    record(...parts.map((p) => (typeof p === "string" ? strToU8(p) : p))),
  );
export function real(n: number, v: number, double = false) {
  const b = new Uint8Array(double ? 8 : 4);
  if (double) new DataView(b.buffer).setFloat64(0, v, true);
  else new DataView(b.buffer).setFloat32(0, v, true);
  return join(varint(n * 8 + (double ? 1 : 5)), b);
}
function u32(n: number) {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, n, true);
  return b;
}
export function geometry(values: number[]) {
  if (!values.length || values.length % 3 || !values.every(Number.isFinite))
    throw Error("Invalid stroke");
  // Observed schema-35 ballpoint representation: move anchor, then
  // quadratic control/end pairs. Adjacent midpoints keep the path smooth.
  if (values.length === 3) values.push(values[0] + 0.05, values[1], values[2]);
  const count = values.length / 3,
    flags = new Uint8Array(count * 2),
    points = new Uint8Array((count - 1) * 16);
  const data = new DataView(points.buffer);
  for (let i = 1; i < count; i++) {
    flags[2 * i] = 1;
    for (let axis = 0; axis < 2; axis++) {
      const end = values[3 * i + axis],
        start = values[3 * i - 3 + axis];
      const offset = (i - 1) * 16 + axis * 4;
      data.setFloat32(offset, (start + end) / 2, true);
      data.setFloat32(offset + 8, end, true);
    }
  }
  const header = new Uint8Array(12),
    floats = new DataView(header.buffer);
  floats.setFloat32(0, values[2], true);
  floats.setFloat32(4, values[0], true);
  floats.setFloat32(8, values[1], true);
  const body = join(
    strToU8("vuA(v)A(S(uu))A(S(uuuu))vA(f)\0"),
    Uint8Array.of(2, 0),
    header.slice(0, 4),
    u32(count),
    flags,
    u32(1),
    header.slice(4),
    u32(count - 1),
    points,
    Uint8Array.of(1, 0),
    u32(0),
  );
  const tpl = join(strToU8("tpl\0"), u32(body.length + 8), body);
  const blocks: Bytes[] = [];
  for (let i = 0; i < tpl.length; i += 65536) {
    const part = tpl.subarray(i, i + 65536);
    blocks.push(strToU8("bv4-"), u32(part.length), part);
  }
  return join(...blocks, strToU8("bv4$"));
}
