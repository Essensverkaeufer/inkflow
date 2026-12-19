import { pdf } from "./pdf";
import { native } from "./goodnotes/export";
self.onmessage = async ({ data: d }) => {
  try {
    const bytes = d.experimental
      ? await native(d.layout, d.doc, d.indices, (n) => self.postMessage({ n }))
      : await pdf(d.layout, d.doc, d.indices, d.options, (n) =>
          self.postMessage({ n }),
        );
    self.postMessage({ bytes });
  } catch {
    self.postMessage({ error: true });
  }
};
