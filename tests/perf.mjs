import { generate } from "../src/engine.ts";
import { create } from "../src/model.ts";
for (const n of [1, 17, 85, 360, 1500]) {
  const d = create("demo", "The quick brown fox.\n".repeat(n).trim());
  const start = performance.now();
  const l = generate(d);
  console.log(
    n,
    l.pages.length,
    l.count,
    Math.round(performance.now() - start),
  );
}
