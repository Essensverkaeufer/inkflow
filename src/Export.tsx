import { useEffect, useRef, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Doc } from "./model";
import type { Layout } from "./engine";
import { safe, download, svg, standard } from "./vector";
import { pageSelection } from "./pages";
import { Select } from "./controls";
export function Export({
  doc,
  layout,
  page,
}: {
  doc: Doc;
  layout: Layout;
  page: number;
}) {
  const eligible = layout.nativeReady;
  const [format, choose] = useState(
      eligible && layout.pages.length <= 10
        ? "Goodnotes (experimental)"
        : "PDF",
    ),
    [options, set] = useState(standard),
    [custom, selectPages] = useState("1"),
    [range, pages] = useState("All pages"),
    [file, ready] = useState<File>(),
    [status, say] = useState(""),
    worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);
  const experimental = format === "Goodnotes (experimental)";

  const single = format === "SVG" || range === "Current page";
  const indices = single
    ? [page]
    : range === "Choose pages"
      ? pageSelection(custom, layout.pages.length)
      : layout.pages.map((_, i) => i);
  const invalid = !indices.length || (experimental && indices.length > 10);
  function prepare() {
    const suffix = single
      ? "_p" + (page + 1)
      : range === "Choose pages"
        ? "_p" + safe(custom).slice(0, 32)
        : "";
    const name =
      safe(doc.name).slice(0, 80) +
      suffix +
      "_" +
      new Date().toISOString().slice(0, 10);
    if (format === "SVG") {
      ready(
        new File([svg(layout, doc.style, page, options)], name + ".svg", {
          type: "image/svg+xml",
        }),
      );
      return;
    }

    function failure() {
      worker.current?.terminate();
      worker.current = null;
      say(
        experimental
          ? "Native encoding failed. Try a shorter page without moved words, or export PDF."
          : "PDF failed. Try one page or use SVG.",
      );
    }
    try {
      const w = new Worker(new URL("./worker.ts", import.meta.url), {
        type: "module",
      });
      worker.current = w;
      say("Preparing file…");
      w.onerror = failure;
      w.onmessage = ({ data }) => {
        if (data.error) return failure();
        if (data.n) say("Page " + data.n + " of " + indices.length);
        if (data.bytes) {
          ready(
            new File(
              [data.bytes],
              name + (experimental ? "_experimental.goodnotes" : ".pdf"),
              {
                type: experimental
                  ? "application/octet-stream"
                  : "application/pdf",
              },
            ),
          );
          say("");
          w.terminate();
          worker.current = null;
        }
      };
      // Do not clone the full document for a partial export.
      const selected = new Set(indices);
      const subset = {
        ...layout,
        pages: layout.pages.map((p, i) => (selected.has(i) ? p : [])),
      };
      w.postMessage({ experimental, layout: subset, doc, indices, options });
    } catch {
      failure();
    }
  }
  return (
    <>
      <p>
        {experimental
          ? "Goodnotes exports individual pen strokes. Paper, ruling and page numbers are excluded."
          : "PDF imports as page artwork. SVG saves a vector image."}
        {!eligible &&
          " For editable ink, capture missing characters or choose Studio strokes in the text panel."}
        {experimental && layout.missing.length > 0 && (
          <strong>
            {" "}
            Includes substitute strokes for {layout.missing.join(" ")}.
          </strong>
        )}
        {experimental &&
          doc.profile === "demo" &&
          " Uses the synthetic stroke alphabet."}
      </p>
      {file ? (
        <>
          <h3>{file.name}</h3>
          <button className="primary full" onClick={() => download(file)}>
            <Download />
            Download {format}
          </button>
          {navigator.canShare?.({ files: [file] }) && (
            <button
              className="full"
              onClick={() =>
                navigator
                  .share({ files: [file] })
                  .catch(() =>
                    say("Sharing canceled or unavailable. Use Download."),
                  )
              }
            >
              <Share2 />
              Share file
            </button>
          )}
          <p>
            {experimental
              ? "Tests 2 and 3 supported editing on one iPad. Check your own export before relying on it."
              : format === "PDF"
                ? "In Files, open the PDF and choose Share → Goodnotes."
                : "Save your SVG to Files."}
          </p>
          <button onClick={() => ready(undefined)}>Change options</button>
        </>
      ) : worker.current ? (
        <button
          onClick={() => {
            worker.current?.terminate();
            worker.current = null;
            say("Canceled");
          }}
        >
          Cancel
        </button>
      ) : (
        <>
          <Select
            label="Format"
            value={format}
            change={choose}
            options={
              eligible
                ? ["PDF", "SVG", "Goodnotes (experimental)"]
                : ["PDF", "SVG"]
            }
          />
          {format !== "SVG" ? (
            <Select
              label="Pages"
              value={range}
              change={pages}
              options={["All pages", "Current page", "Choose pages"]}
            />
          ) : (
            <p>Current page only</p>
          )}
          {range === "Choose pages" && !single && (
            <label>
              Pages 1–{layout.pages.length}
              <input
                className="page-range"
                aria-label="Page numbers"
                placeholder="1-3, 5"
                value={custom}
                onChange={(e) => selectPages(e.target.value)}
              />
            </label>
          )}
          {invalid && (
            <p role="alert">
              {!indices.length
                ? "Enter a valid selection, such as 1-3, 5."
                : "Select up to 10 pages at a time for Goodnotes."}
            </p>
          )}
          {experimental ? (
            <p>
              Up to 10 pages per file. Test in a new notebook. Keep your backup.
            </p>
          ) : (
            (Object.keys(options) as (keyof typeof options)[]).map((k, i) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={options[k]}
                  onChange={() => set({ ...options, [k]: !options[k] })}
                />
                {["Paper background", "Ruling", "Page numbers"][i]}
              </label>
            ))
          )}
          <button disabled={invalid} className="primary full" onClick={prepare}>
            Prepare {format}
          </button>
        </>
      )}
      <p role="status">{status}</p>
      <details>
        <summary>Native Goodnotes · experimental</summary>
        <p>
          Handwritten paths and Studio strokes support native export. Font
          outlines and skipped characters disable it. This second test contains
          a blue line and an orange reference curve. Import into a new notebook,
          check position, lasso, move, erase and reopen. The iPad tester
          confirmed lasso movement, partial erasing and persistence after
          reopening Test 2. Test 3 also passed letter movement and individual
          umlaut dot erasing.
        </p>
        <a download href="./InkFlow-Test-2.goodnotes">
          Download experimental test file
        </a>
      </details>
    </>
  );
}
