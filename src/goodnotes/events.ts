// Experimental schema 35, adapted from inkterop's MIT writer.
// Field meanings inferred upstream. These are not published Goodnotes APIs.
import { field as f, integer as v, real, record, join } from "./wire";
export const id = () => crypto.randomUUID().toUpperCase();
const nonce = () =>
  f(2, v(1, 1), v(2, crypto.getRandomValues(new Uint32Array(1))[0] >>> 1));
const ref = (n: number, s: string) => f(n, f(1, s), nonce());
const dims = (w: number, h: number) => join(real(1, w), real(2, h));
const shade = (n: number) => join(dims(n, n), real(3, n), real(4, 1));
export function events(
  name: string,
  pages: string[],
  attachment: string,
  length: number,
  w: number,
  h: number,
  device: number,
) {
  const doc = id(),
    paper = id(),
    now = Date.now();
  const stamp = () => join(real(10, now, true), f(11, id()));
  const time = (n: number) => join(v(n, device), v(n + 1, now));
  const pitch = 29.33333396911621;
  const records = [
    record(
      f(1, doc),
      f(
        30,
        f(1, doc),
        ref(2, name),
        ref(3, pages[0]),
        ref(6, "P"),
        ref(7, pages[0]),
        f(9, "auto"),
        stamp(),
        time(13),
        f(17),
        f(18),
        f(19, nonce()),
        v(20, 24),
      ),
    ),
    record(
      f(1, attachment),
      f(
        6,
        f(1, attachment),
        f(2, attachment),
        v(5, length),
        f(6, doc),
        stamp(),
        f(12, v(1, 1), v(2, 1)),
        time(14),
        v(16, 24),
      ),
    ),
    record(
      f(1, paper),
      f(
        2,
        f(1, doc),
        f(2, paper),
        f(4, attachment),
        v(5, 1),
        v(6, 1),
        real(7, pitch, true),
        f(8, dims(w, h)),
        f(9, "9FE8F365-4BEE-5057-8573-1A56C77CAC19_standard_1_1 - Yellow"),
        stamp(),
        f(12, real(1, pitch, true), nonce()),
        f(13, v(1, 1), nonce()),
        time(15),
        f(17, v(1, 1), nonce()),
        f(
          18,
          f(1, f(1, dims(44, 58.6666679)), f(2, dims(w - 88, h - 117.33))),
          real(2, 28.4166679),
          real(3, 0.91666669),
          v(5, 1),
        ),
        f(19, nonce()),
        v(21, 24),
      ),
    ),
  ];
  pages.forEach((page, i) => {
    // Schema-specific relationship inferred from Mac fixtures.
    const entity =
      page.slice(0, -12) +
      (parseInt(page.slice(-12), 16) - 1)
        .toString(16)
        .padStart(12, "0")
        .toUpperCase();
    if (!/^[A-F0-9]{12}$/.test(entity.slice(-12))) throw Error("Page ID");
    records.push(
      record(
        f(1, entity),
        f(
          54,
          f(1, doc),
          f(2, entity),
          ref(3, paper),
          ref(4, "43el" + String.fromCharCode(81 + i) + "2"),
          stamp(),
          time(13),
          v(15, 24),
          f(17, f(1, f(2, f(1, shade(0.86666667)), f(2, shade(1)))), nonce()),
        ),
      ),
      record(
        f(1, page),
        f(
          105,
          v(1, i + 1),
          f(2, doc),
          f(4, page),
          f(6, "auto"),
          stamp(),
          time(13),
          v(15, 24),
        ),
      ),
    );
  });
  return join(...records);
}
