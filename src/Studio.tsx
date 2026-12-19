import { useEffect, useRef, useState } from "react";
import { Undo2, Trash2, ArrowRight, ChevronLeft, Star } from "lucide-react";
import {
  letters,
  pairs,
  uid,
  type Stroke,
  type Profile,
  type Sample,
} from "./model";
import { normalize } from "./engine";
import { Icon, Range } from "./controls";
function Pad({
  strokes,
  commit,
  finger,
  guides,
}: {
  strokes: Stroke[];
  commit: (s: Stroke) => void;
  finger: boolean;
  guides: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    onCommit = useRef(commit);
  onCommit.current = commit;
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext("2d")!;
    let active: Stroke | undefined,
      id = -1;
    function draw(p: Stroke["points"][0], last?: typeof p) {
      ctx.beginPath();
      ctx.moveTo(last?.x ?? p.x, last?.y ?? p.y);
      ctx.lineTo(p.x + 0.01, p.y);
      ctx.stroke();
    }
    function repaint() {
      canvas.width = Math.round(canvas.clientWidth * devicePixelRatio);
      canvas.height = Math.round(canvas.clientHeight * devicePixelRatio);
      ctx.setTransform(canvas.width / 400, 0, 0, canvas.height / 240, 0, 0);
      ctx.lineCap = "round";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#204790";
      for (const s of strokes)
        s.points.forEach((p, i) => draw(p, s.points[i - 1]));
    }
    function cancel() {
      active = undefined;
      id = -1;
      repaint();
    }
    const observer = new ResizeObserver(cancel);
    observer.observe(canvas);
    repaint();
    function add(e: PointerEvent) {
      if (!active || id !== e.pointerId) return;
      const r = canvas.getBoundingClientRect();
      for (const a of [...(e.getCoalescedEvents?.() || []), e]) {
        const x = Math.min(
            400,
            Math.max(0, ((a.clientX - r.left) * 400) / r.width),
          ),
          y = Math.min(
            240,
            Math.max(0, ((a.clientY - r.top) * 240) / r.height),
          );
        const last = active.points.at(-1);
        if ((last?.x === x && last.y === y) || active.points.length >= 20000)
          continue;
        const pen = a.pointerType === "pen";
        const p = {
          x,
          y,
          time: a.timeStamp,
          pressure: pen && a.pressure > 0 ? a.pressure : null,
          tiltX: pen ? (a.tiltX ?? null) : null,
          tiltY: pen ? (a.tiltY ?? null) : null,
        };
        active.points.push(p);
        draw(p, last);
      }
    }
    canvas.onpointerdown = (e) => {
      if (
        strokes.length >= 100 ||
        active ||
        e.button !== 0 ||
        (!finger && e.pointerType !== "pen" && e.pointerType !== "mouse")
      )
        return;
      canvas.setPointerCapture(e.pointerId);
      id = e.pointerId;
      active = { type: e.pointerType, id: uid(), points: [] };
      add(e);
    };
    canvas.onpointermove = add;
    canvas.onpointerup = (e) => {
      if (active && id === e.pointerId) {
        add(e);
        onCommit.current(active);
        active = undefined;
        id = -1;
      }
    };
    canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
      if (e.pointerId === id) cancel();
    };
    return () => observer.disconnect();
  }, [strokes, finger]);
  return (
    <canvas
      className={guides ? "guided" : ""}
      ref={ref}
      aria-label="Write here with pen or mouse"
    />
  );
}
export function Mini({ sample }: { sample?: Sample }) {
  return sample ? (
    <svg width="66" height="48" viewBox="-50 -850 1500 1200">
      {normalize(sample, 0.3, false).paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          stroke="currentColor"
          strokeWidth="52"
          strokeLinecap="round"
          fill="none"
        />
      ))}
    </svg>
  ) : null;
}
export function Studio({
  queue,
  p,
  save,
  done,
}: {
  queue: string[];
  p: Profile;
  save: (p: Profile) => void;
  done: () => void;
}) {
  const [lines, set] = useState<Stroke[]>([]),
    [finger, touch] = useState(false),
    [guides, guide] = useState(true),
    [quality, hq] = useState(false),
    [review, show] = useState(false);
  const keys = queue.length
      ? [...new Set([...queue, p.cursor])]
      : [...new Set([...letters, ...p.extras, ...pairs, p.cursor])],
    c = p.cursor,
    index = keys.indexOf(c),
    next = keys[index + 1],
    list = p.glyphs[c] || [],
    goal = quality ? 3 : 1;
  const complete = keys.filter(
    (k) => (p.glyphs[k]?.length || 0) >= goal,
  ).length;
  function update(samples: Sample[], cursor = c) {
    save({
      ...p,
      cursor,
      extras: [
        ...new Set([
          ...p.extras,
          ...[c, cursor].filter(
            (k) => !letters.includes(k) && !pairs.includes(k),
          ),
        ]),
      ].slice(0, 500),
      glyphs: { ...p.glyphs, [c]: samples },
    });
  }
  function accept(stay: boolean) {
    const ys = lines.flatMap((line) => line.points.map((p) => p.y));
    const top = ys.reduce((a, b) => Math.min(a, b), 240),
      bottom = ys.reduce((a, b) => Math.max(a, b), 0);
    // Auto-fit unaccented letters with a known baseline. Keep the guides
    // for marks, descenders, ligatures and punctuation.
    const plain = /^[aceimnorsuvwxzA-PR-Z0-9]$/.test(c);
    const height = /^[acemnorsuvwxz]$/.test(c) ? 74 : 136;
    const scale =
      plain && bottom - top > 10
        ? Math.max(0.65, Math.min(1.7, height / (bottom - top)))
        : 1;
    const s = {
      id: uid(),
      strokes: lines,
      base: plain && bottom >= 30 && bottom <= 230 ? bottom : 176,
      width: 1,
      scale,
    };
    update([...list, s], stay || list.length + 1 < goal || !next ? c : next);
    set([]);
    if (!stay && !next && list.length + 1 >= goal) {
      if (queue.length) done();
      else show(true);
    }
  }
  function jump(k: string) {
    if (lines.length && !confirm("Discard unfinished strokes?")) return;
    set([]);
    save({ ...p, cursor: k });
    show(false);
  }
  function custom() {
    const k = prompt("Enter one character or a short combination")
      ?.trim()
      .normalize();
    if (!k) return;
    if (
      k.length > 24 ||
      /\s/.test(k) ||
      k in Object.prototype ||
      p.extras.length >= 500
    )
      return alert(
        "Use up to 24 non-space characters and at most 500 custom entries.",
      );
    if (lines.length) return alert("Accept or clear your strokes first.");
    save({
      ...p,
      cursor: k,
      extras: keys.includes(k) ? p.extras : [k, ...p.extras],
    });
    show(false);
  }
  return (
    <>
      <div className="row">
        <strong>{p.name}</strong>
        <button onClick={() => hq(!quality)}>
          {quality ? "High quality · 3" : "Quick · 1"}
        </button>
      </div>
      {queue.length > 0 && (
        <small>
          Write each missing character once to add it to this profile.
        </small>
      )}
      <progress max={keys.length} value={complete} />
      <div className="row">
        <small>
          {complete} / {keys.length} complete
        </small>
        <button className="link" onClick={() => show(!review)}>
          {review ? "Write" : "Review characters"}
        </button>
      </div>
      {review ? (
        <div className="keys">
          {keys.map((k) => (
            <button
              key={k}
              className={p.glyphs[k]?.length ? "active" : ""}
              onClick={() => jump(k)}
            >
              {k} <small>{p.glyphs[k]?.length || 0}</small>
            </button>
          ))}
        </div>
      ) : (
        <>
          <div className="row">
            <Icon
              title="Previous"
              action={() => jump(keys[index - 1])}
              disabled={!index}
            >
              <ChevronLeft />
            </Icon>
            <b className="target">{c}</b>
            <button disabled={!next} onClick={() => jump(next)}>
              Skip to {next}
              <ArrowRight />
            </button>
          </div>
          <small>Use Pencil or mouse. Write on the solid baseline.</small>
          <Pad
            strokes={lines}
            commit={(s) => set([...lines, s])}
            finger={finger}
            guides={guides}
          />
          <div className="row">
            <label>
              <input
                type="checkbox"
                checked={guides}
                onChange={() => guide(!guides)}
              />
              Guides
            </label>
            <label>
              <input
                type="checkbox"
                checked={finger}
                onChange={() => touch(!finger)}
              />
              Allow finger
            </label>
            <Icon title="Undo stroke" action={() => set(lines.slice(0, -1))}>
              <Undo2 />
            </Icon>
            <button onClick={() => set([])}>Clear</button>
          </div>
          <div className="row">
            {[true, false].map((stay) => (
              <button
                key={String(stay)}
                disabled={
                  !lines.length || lines.length > 100 || list.length >= 50
                }
                className={stay ? "" : "primary"}
                onClick={() => accept(stay)}
              >
                {stay ? "Save & add another" : "Accept"}
              </button>
            ))}
          </div>
          <h3>{list.length} saved samples</h3>
          {list.map((s, i) => (
            <div key={s.id}>
              <div className="row">
                <Mini sample={s} />
                <Icon
                  title={i ? "Prefer sample" : "Preferred"}
                  action={() => update([s, ...list.filter((a) => a !== s)])}
                >
                  <Star fill={i ? "none" : "currentColor"} />
                </Icon>
                <Icon
                  title="Delete sample"
                  action={() =>
                    confirm("Delete this sample?") &&
                    update(list.filter((a) => a !== s))
                  }
                >
                  <Trash2 />
                </Icon>
              </div>
              <details>
                <summary>Adjust metrics</summary>
                {(["base", "width", "scale"] as const).map((k) => (
                  <Range
                    key={k}
                    label={k}
                    value={+s[k].toFixed(2)}
                    min={k === "base" ? 30 : 0.4}
                    max={k === "base" ? 230 : 2}
                    step={k === "base" ? 1 : 0.05}
                    change={(v) =>
                      update(list.map((a) => (a === s ? { ...a, [k]: v } : a)))
                    }
                  />
                ))}
              </details>
            </div>
          ))}
        </>
      )}
      <div className="row">
        <button onClick={custom}>Custom character</button>
        <button
          onClick={() => {
            if (!lines.length || confirm("Discard unfinished strokes?")) done();
          }}
        >
          Done
        </button>
      </div>
    </>
  );
}
