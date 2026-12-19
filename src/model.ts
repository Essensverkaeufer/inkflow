import { z } from "zod";
const num = (a: number, b: number) => z.number().min(a).max(b),
  unit = num(0, 1),
  id = z.string().min(1).max(100),
  name = z.string().trim().min(1).max(100);
export const uid = () => crypto.randomUUID();
const point = z.object({
  x: num(0, 400),
  y: num(0, 240),
  time: num(0, 1e15),
  pressure: unit.nullable(),
  tiltX: num(-90, 90).nullable(),
  tiltY: num(-90, 90).nullable(),
});
const stroke = z.object({
  id,
  type: z.string().max(20),
  points: z.array(point).min(1).max(20000),
});
const sample = z.object({
  id,
  strokes: z.array(stroke).min(1).max(100),
  base: num(30, 230),
  width: num(0.4, 2),
  scale: num(0.4, 2),
});
export type Sample = z.infer<typeof sample>;
export type Stroke = z.infer<typeof stroke>;
export const letters =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789äöüÄÖÜßẞ.,:;!?'\"()[]{}+-×÷=<>%/\\@#&€$°§_π√∞≈≠≤≥±²•–“”";
export const pairs = "th he er in an en ch sch st ei ie au de re".split(" ");
const key = z
  .string()
  .min(1)
  .max(24)
  .refine((k) => !(/\s/.test(k) || k in Object.prototype));
export const profile = z.object({
  v: z.literal(1),
  id,
  name,
  created: z.number(),
  updated: z.number(),
  natural: z.boolean().optional(),
  pairGaps: z.record(key, num(-100, 300)).optional(),
  glyphs: z.record(key, z.array(sample).max(50)),
  extras: z.array(key).max(500),
  cursor: key,
});
export type Profile = z.infer<typeof profile>;
export const makeProfile = (name: string): Profile => ({
  v: 1,
  id: uid(),
  name,
  glyphs: {},
  created: Date.now(),
  updated: Date.now(),
  extras: [],
  cursor: "a",
});
const hex = z.string().regex(/^#[\da-f]{6}$/i);
const style = z.object({
  size: num(3, 14),
  slant: num(-20, 20),
  spacing: num(0, 4),
  word: num(1, 12),
  line: num(5, 25),
  variation: unit,
  smoothing: unit,
  color: hex,
  weight: num(0.2, 1.4),
  pressure: z.boolean(),
  connected: z.boolean(),
  page: z.enum(["A4", "A5", "Letter", "Custom"]),
  landscape: z.boolean(),
  w: num(90, 500),
  h: num(90, 500),
  left: num(5, 35),
  right: num(5, 35),
  top: num(5, 35),
  bottom: num(5, 35),
  paper: z.enum(["Ruled", "Grid", "Dotted", "Blank"]),
  bg: hex,
  markdown: z.boolean(),
  missing: z.enum(["Demo fallback", "Studio strokes", "Skip", "Stop export"]),
  preset: z.string().max(30),
  paragraph: num(0, 12),
});
export type Style = z.infer<typeof style>;
export const defaults: Style = {
  size: 9,
  slant: 0,
  spacing: 0.25,
  word: 3.7,
  line: 12,
  variation: 0.45,
  smoothing: 0.4,
  color: "#204790",
  weight: 0.55,
  pressure: false,
  connected: true,
  page: "A4",
  landscape: false,
  w: 210,
  h: 297,
  left: 22,
  right: 16,
  top: 18,
  bottom: 15,
  paper: "Ruled",
  bg: "#fffdf7",
  markdown: false,
  missing: "Demo fallback",
  preset: "Natural",
  paragraph: 0,
};
export const example = `The art of slow living

Slow living is about being intentional with
our time and enjoying the little things
that often go unnoticed.

A few things to try this week:

• Start the day without a screen
• Take a walk in the fresh air
• Make time to read a good book
• Write down three things I'm grateful for

Small moments make a big difference.`;
const doc = z.object({
  v: z.literal(1),
  id,
  name,
  created: z.number(),
  updated: z.number(),
  text: z.string().max(150000),
  profile: id,
  style,
  seed: z.number().int(),
  edits: z.record(
    z.string().regex(/^\d+$/),
    z.object({
      dx: num(-500, 500),
      dy: num(-500, 500),
      seed: z.number().int(),
    }),
  ),
});
export type Doc = z.infer<typeof doc>;
export const create = (profile = "demo", text = ""): Doc => ({
  v: 1,
  id: uid(),
  name: text ? "Slow living" : "Untitled notes",
  text,
  profile,
  style: text ? { ...defaults, size: 10.5, line: 14 } : defaults,
  seed: 42,
  created: Date.now(),
  updated: Date.now(),
  edits: {},
});
export const library = z
  .object({
    v: z.literal(1),
    profiles: z.array(profile).max(100),
    docs: z.array(doc).min(1).max(500),
    active: id,
    preferred: id,
    dark: z.boolean(),
  })
  .superRefine((l, c) => {
    const ids = ["demo", ...l.profiles.map((p) => p.id)];
    if (
      new Set(ids).size !== ids.length ||
      !ids.includes(l.preferred) ||
      l.docs.some((d) => !ids.includes(d.profile)) ||
      new Set(l.docs.map((d) => d.id)).size !== l.docs.length ||
      !l.docs.some((d) => d.id === l.active)
    )
      c.addIssue({ code: "custom", message: "Invalid references" });
  });
export type Library = z.infer<typeof library>;
export function initial(): Library {
  const d = create("demo", example);
  return {
    v: 1,
    profiles: [],
    docs: [d],
    active: d.id,
    preferred: "demo",
    dark: false,
  };
}

// Profile-local defaults measured against the approved school-note sample.
export function writingStyle(p: Profile | undefined, style: Style): Style {
  if (!p?.natural) return style;
  return {
    ...style,
    size: 6.5,
    line: 11,
    weight: 0.26,
    color: "#171822",
    word: 1.75,
    spacing: 0,
    variation: 0.12,
    smoothing: 0,
    connected: true,
    missing: "Studio strokes",
    preset: "Natural",
  };
}
