import { useRef, useState, useEffect, useMemo } from "react";
import {
  Maximize,
  Minimize,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  GalleryVerticalEnd,
  MoveHorizontal,
  Scan,
  Shuffle,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from "lucide-react";
import type { Doc } from "./model";
import type { Layout } from "./engine";
import { svg } from "./vector";
import { Icon } from "./controls";
export function Preview({
  doc,
  l,
  page,
  go,
  focus,
  toggle,
  update,
}: {
  doc: Doc;
  l: Layout;
  page: number;
  go: (n: number) => void;
  focus: boolean;
  toggle: () => void;
  update: (d: Partial<Doc>) => void;
}) {
  const [zoom, set] = useState(1),
    [wide, fit] = useState(false),
    [thumbs, list] = useState(false),
    [selected, select] = useState(-1),
    [width, resize] = useState(0);
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      resize(
        Math.max(
          80,
          Math.min(
            e.contentRect.width - 44,
            wide ? Infinity : ((e.contentRect.height - 22) * l.w) / l.h,
          ),
        ),
      ),
    );
    observer.observe(el.current!);
    return () => observer.disconnect();
  }, [l.w, l.h, wide]);
  useEffect(() => select(-1), [page, doc.text, doc.id]);
  const g = l.pages[page].find((g) => g.word === selected);
  const html = useMemo(
    () => svg(l, doc.style, page, undefined, selected),
    [l, doc.style, page, selected],
  );
  function adjust(dx: number, dy: number, seed = 0) {
    const prev = doc.edits[selected] || { dx: 0, dy: 0, seed: 0 };
    update({
      edits: {
        ...doc.edits,
        [selected]: {
          dx: Math.min(500, Math.max(-500, dx + prev.dx)),
          dy: Math.min(500, Math.max(-500, dy + prev.dy)),
          seed: seed + prev.seed,
        },
      },
    });
  }
  return (
    <section className="viewer">
      <div className="tools row">
        <div className="row">
          <Icon title="Page thumbnails" action={() => list(!thumbs)}>
            <GalleryVerticalEnd />
          </Icon>
          <span>
            {doc.style.page} · {+l.w.toFixed(1)} × {+l.h.toFixed(1)} mm
          </span>
        </div>
        <div className="row">
          <Icon
            title="Fit width"
            action={() => {
              fit(true);
              set(1);
            }}
          >
            <MoveHorizontal />
          </Icon>
          <Icon
            title="Fit page"
            action={() => {
              fit(false);
              set(1);
            }}
          >
            <Scan />
          </Icon>
          <Icon title="Focus preview" action={toggle}>
            {focus ? <Minimize /> : <Maximize />}
          </Icon>
        </div>
      </div>
      <div className="scroll" ref={el}>
        <div
          className="sheet"
          style={{ width: width * zoom }}
          onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect(),
              x = ((e.clientX - r.left) * l.w) / r.width,
              y = ((e.clientY - r.top) * l.h) / r.height;
            select(
              l.pages[page].find(
                (a) =>
                  a.x - 1 < x &&
                  a.x + a.width + 1 > x &&
                  y > a.y - a.sy * 800 &&
                  y < a.y + a.sy * 300,
              )?.word ?? -1,
            );
          }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
      {thumbs && (
        <div className="thumbs">
          {l.pages.slice(Math.max(page - 5, 0), page + 6).map((_, i) => {
            const n = Math.max(page - 5, 0) + i;
            return (
              <button
                key={n}
                onClick={() => {
                  go(n);
                  list(false);
                }}
              >
                <div
                  dangerouslySetInnerHTML={{ __html: svg(l, doc.style, n) }}
                />
                {n + 1}
              </button>
            );
          })}
        </div>
      )}
      {g && (
        <div className="floater row">
          <button
            onClick={() => {
              const s = prompt(
                "Replace word or leave empty to delete. Text reflows and clears position edits.",
                doc.text.slice(g.word, g.until),
              );
              if (s !== null)
                update({
                  text: doc.text.slice(0, g.word) + s + doc.text.slice(g.until),
                });
            }}
          >
            Edit
          </button>
          {[
            [0, -1],
            [0, 1],
            [-1, 0],
            [1, 0],
            [0, 0],
          ].map(([x, y], i) => (
            <Icon
              key={i}
              title={["Up", "Down", "Left", "Right", "Vary word"][i]}
              action={() => adjust(x, y, i === 4 ? 1 : 0)}
            >
              {
                [
                  <ArrowUp />,
                  <ArrowDown />,
                  <ArrowLeft />,
                  <ArrowRight />,
                  <Shuffle />,
                ][i]
              }
            </Icon>
          ))}
        </div>
      )}
      <div className="bottom row">
        <div className="pill row">
          <Icon
            title="Previous page"
            disabled={!page}
            action={() => go(page - 1)}
          >
            <ChevronLeft />
          </Icon>
          {page + 1} / {l.pages.length}
          <Icon
            title="Next page"
            disabled={page + 1 === l.pages.length}
            action={() => go(page + 1)}
          >
            <ChevronRight />
          </Icon>
        </div>
        <div className="pill row">
          <Icon
            title="Zoom out"
            disabled={zoom <= 0.5}
            action={() => set(zoom - 0.25)}
          >
            <Minus />
          </Icon>
          {zoom * 100}%
          <Icon
            title="Zoom in"
            disabled={zoom >= 4}
            action={() => set(zoom + 0.25)}
          >
            <Plus />
          </Icon>
        </div>
      </div>
    </section>
  );
}
