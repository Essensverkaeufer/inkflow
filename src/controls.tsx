import { useEffect, useRef, type ReactNode } from "react";
import { X, Check, Plus, ChevronDown } from "lucide-react";
import { defaults, type Style } from "./model";
export function Icon({
  title,
  action,
  children,
  disabled = false,
}: {
  title: string;
  action: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      className="icon"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={action}
    >
      {children}
    </button>
  );
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      aria-label={title}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="row">
        <h2>{title}</h2>
        <Icon title="Close" action={close}>
          <X />
        </Icon>
      </div>
      {children}
    </dialog>
  );
}
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  change,
  unit = "",
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  change: (v: number) => void;
  unit?: string;
}) {
  return (
    <div className="range">
      <div className="row">
        {label}
        <span>
          <input
            aria-label={label + " value"}
            type="number"
            key={value}
            min={min}
            max={max}
            step={step}
            defaultValue={value}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            onBlur={(e) => {
              const n = e.target.valueAsNumber;
              if (n >= min && n <= max) change(n);
              else e.target.value = String(value);
            }}
          />
          {unit}
        </span>
      </div>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{
          background:
            "linear-gradient(to right,var(--accent) " +
            ((value - min) / (max - min)) * 100 +
            "%, var(--track) 0) center / 100% 4px no-repeat",
        }}
        onChange={(e) => change(+e.target.value)}
      />
    </div>
  );
}
export function Select({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: readonly string[];
  value: string;
  change: (s: string) => void;
}) {
  return (
    <label className="select">
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      >
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown />
    </label>
  );
}
const presets: Record<string, Partial<Style>> = {
  Natural: {},
  Neat: { variation: 0.1, slant: -4 },
  Compact: { size: 7, line: 9, spacing: 0, word: 2 },
  Relaxed: { word: 5, spacing: 0.55, variation: 0.75 },
  "Exam notes": { size: 8, line: 11, weight: 0.7, variation: 0.2 },
};
export function Settings({
  s,
  set,
  paper,
}: {
  s: Style;
  set: (p: Partial<Style>) => void;
  paper: boolean;
}) {
  function range(
    k: keyof Style,
    label: string,
    min: number,
    max: number,
    step = 1,
    unit = " mm",
  ) {
    return (
      <Range
        key={k}
        {...{ label, min, max, step, unit }}
        value={s[k] as number}
        change={(v) => set({ [k]: v })}
      />
    );
  }
  function select(k: keyof Style, label: string, options: string[]) {
    return (
      <Select
        {...{ label, options }}
        value={String(s[k])}
        change={(v) => set({ [k]: v })}
      />
    );
  }
  if (paper)
    return (
      <>
        <h3>Page setup</h3>
        {select("page", "Size", ["A4", "A5", "Letter", "Custom"])}
        {s.page === "Custom" && (
          <>
            {range("w", "Width", 90, 500)}
            {range("h", "Height", 90, 500)}
          </>
        )}
        <label>
          <input
            type="checkbox"
            checked={s.landscape}
            onChange={() => set({ landscape: !s.landscape })}
          />
          Landscape
        </label>
        {select("paper", "Ruling", ["Blank", "Ruled", "Grid", "Dotted"])}
        <label>
          Paper color{" "}
          <input
            type="color"
            value={s.bg}
            onChange={(e) => set({ bg: e.target.value })}
          />
        </label>
        {range("line", "Line spacing", 5, 25, 0.5)}
        <h3>Margins</h3>
        {(["left", "right", "top", "bottom"] as const).map((k) =>
          range(k, k[0].toUpperCase() + k.slice(1), 5, 35),
        )}
      </>
    );
  return (
    <>
      <h3>Handwriting</h3>
      <Select
        label="Style preset"
        options={Object.keys(presets)}
        value={s.preset}
        change={(p) =>
          set({
            size: 9,
            word: 3.7,
            line: 12,
            spacing: 0.25,
            variation: 0.45,
            weight: 0.55,
            slant: 0,
            ...presets[p],
            preset: p,
          })
        }
      />
      {range("size", "Size", 3, 14, 0.5)}
      {range("slant", "Slant", -20, 20, 1, "°")}
      <Range
        label="Variation"
        min={0}
        max={100}
        unit="%"
        value={Math.round(s.variation * 100)}
        change={(v) => set({ variation: v / 100 })}
      />
      <hr />
      <h3>Ink</h3>
      <div className="swatches">
        {["#22232b", "#204790", "#3668eb", "#176453", "#bf3949"].map((c, i) => (
          <button
            key={c}
            aria-label={["Black", "Navy", "Blue", "Green", "Red"][i]}
            style={{ background: c }}
            className={s.color === c ? "chosen" : ""}
            onClick={() => set({ color: c })}
          >
            {s.color === c && <Check />}
          </button>
        ))}
        <label title="Custom ink">
          <Plus />
          <input
            type="color"
            aria-label="Custom ink"
            value={s.color}
            onChange={(e) => set({ color: e.target.value })}
          />
        </label>
      </div>
      {range("weight", "Thickness", 0.2, 1.4, 0.05)}
      <details>
        <summary>Spacing</summary>
        {range("spacing", "Letter spacing", 0, 4, 0.05)}
        {range("word", "Word spacing", 1, 12, 0.1)}
        {range("line", "Line spacing", 5, 25, 0.5)}
        <label>
          <input
            type="checkbox"
            checked={!!s.paragraph}
            onChange={() => set({ paragraph: s.paragraph ? 0 : 12 })}
          />
          Extra paragraph line
        </label>
      </details>
      <details>
        <summary>Advanced</summary>
        <label>
          Ink hex
          <input
            key={s.color}
            defaultValue={s.color}
            onBlur={(e) => {
              if (/^#[0-9a-f]{6}$/i.test(e.target.value))
                set({ color: e.target.value });
              else e.target.value = s.color;
            }}
          />
        </label>
        {range("smoothing", "Smoothing", 0, 1, 0.05, "")}
        {(["pressure", "connected", "markdown"] as const).map((k, i) => (
          <label key={k}>
            <input
              type="checkbox"
              checked={s[k]}
              onChange={() => set({ [k]: !s[k] })}
            />
            {["Pressure by stroke", "Use captured joins", "Basic Markdown"][i]}
          </label>
        ))}
        {select("missing", "Missing characters", [
          "Demo fallback",
          "Studio strokes",
          "Stop export",
          "Skip",
        ])}
      </details>
      <button className="link" onClick={() => set(defaults)}>
        Reset all settings
      </button>
    </>
  );
}
