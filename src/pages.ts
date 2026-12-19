/** Human page numbers become ordered zero-based indices, with no silent clamping. */
export function pageSelection(text: string, count: number) {
  if (text.length > 2000) return [];
  const selected = new Set<number>();
  for (const term of text.split(",")) {
    const match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/.exec(term);
    if (!match) return [];
    const first = Number(match[1]),
      last = Number(match[2] ?? match[1]);
    if (first < 1 || last > count || last < first) return [];
    for (let i = first; i <= last; i++) selected.add(i - 1);
  }
  return [...selected].sort((a, b) => a - b);
}
