import { clamp, hexToHsv, hsvToHex, normalizeHex } from "./color";

export const MAX_CHIPS = 8;
export const MIN_CHIPS = 1;
export const STORAGE_KEY = "hueloom.palette.v3";

/**
 * Two light shades each of blue, green and purple: the house palette people
 * meet on first load. Soft enough to sit lightly on the paper background.
 */
export const DEFAULT_COLORS = [
  "#8FC5FF",
  "#BEDFFF",
  "#86D9BA",
  "#BFEBD7",
  "#B29DF5",
  "#D8CAFF",
];

/**
 * Hand-tuned light sets, ordered so the first n colours work as a palette of n.
 * Set one opens with the default blue / green / purple shades.
 */
export const PALETTE_LIBRARY = [
  [
    "#8FC5FF",
    "#BEDFFF",
    "#86D9BA",
    "#BFEBD7",
    "#B29DF5",
    "#D8CAFF",
    "#6FAEEA",
    "#9C86E0",
  ],
  [
    "#FFB7C5",
    "#FFC9A9",
    "#FFE0A3",
    "#CDE8B5",
    "#A9E3D8",
    "#A8CBFF",
    "#C9C2FF",
    "#F3BDE5",
  ],
  [
    "#FFC1A6",
    "#FFD3A0",
    "#FFE3A6",
    "#F7D9B0",
    "#E9C6D8",
    "#C9B8E8",
    "#A9C7E8",
    "#A9DED2",
  ],
  [
    "#FFB3BA",
    "#FFDFA5",
    "#E4F2A8",
    "#B5EAD7",
    "#A0D8EF",
    "#B8C6FF",
    "#E0C3FC",
    "#FFC4E1",
  ],
  [
    "#F6B8A0",
    "#FFD4A8",
    "#DDE8A5",
    "#B9DDB5",
    "#9FD9CE",
    "#A7D8E8",
    "#B5CBF5",
    "#C9C0EC",
  ],
  [
    "#FFC2D4",
    "#FFD6B0",
    "#FFF0B3",
    "#D4F0B8",
    "#B4E7E0",
    "#B9D4FF",
    "#D3C4FF",
    "#F0C2EE",
  ],
  [
    "#FFB09C",
    "#FFC978",
    "#F5E27C",
    "#A9DE9A",
    "#7FD8C4",
    "#8FC7FF",
    "#A8B4FF",
    "#D0B0FF",
  ],
  [
    "#E8B4A6",
    "#F0CFA6",
    "#E9DFA8",
    "#C3D9B1",
    "#A8D3CD",
    "#AEC2DB",
    "#BFB7D9",
    "#D7B8C8",
  ],
];

let idCounter = 0;

export function makeId() {
  idCounter += 1;
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `chip-${crypto.randomUUID()}`;
  }
  return `chip-${Date.now().toString(36)}-${idCounter}`;
}

export function makeChips(colors) {
  return colors.map((color) => ({ id: makeId(), hex: normalizeHex(color) }));
}

export function defaultDeck() {
  return { palette: makeChips(DEFAULT_COLORS), activeId: null };
}

export function loadInitialState() {
  const fallback = defaultDeck();
  fallback.activeId = fallback.palette[0].id;

  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.palette)) return fallback;

    const seen = new Set();
    const palette = [];
    for (const chip of parsed.palette.slice(0, MAX_CHIPS)) {
      if (!chip || typeof chip !== "object") continue;
      const hex = normalizeHex(chip.hex);
      if (!hex) continue;
      let id = typeof chip.id === "string" && chip.id ? chip.id : makeId();
      if (seen.has(id)) id = makeId();
      seen.add(id);
      palette.push({ id, hex });
    }

    if (palette.length < MIN_CHIPS) return fallback;

    const activeId = palette.some((chip) => chip.id === parsed.activeId)
      ? parsed.activeId
      : palette[0].id;

    return { palette, activeId };
  } catch {
    return fallback;
  }
}

export function saveState(palette, activeId) {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ palette, activeId }),
    );
  } catch {
    // Private browsing or full storage: the studio still works for this visit.
  }
}

export function pickRemixColors(currentHexes, count) {
  const currentKey = currentHexes.join(",");
  const candidates = PALETTE_LIBRARY.filter(
    (set) => set.slice(0, count).join(",") !== currentKey,
  );
  const pool = candidates.length ? candidates : PALETTE_LIBRARY;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  return chosen.slice(0, count);
}

export function makeCompanionHex(palette, activeHex) {
  const used = new Set(palette.map((chip) => chip.hex));
  const offsets = [180, 55, -55, 120, -120, 30, 150, -150];
  const base = hexToHsv(activeHex);

  for (const offset of offsets) {
    const candidate = hsvToHex({
      h: (base.h + offset + 360) % 360,
      s: clamp(base.s, 38, 68),
      v: clamp(base.v, 93, 99),
    });
    if (!used.has(candidate)) return candidate;
  }

  for (let i = 0; i < 12; i += 1) {
    const candidate = hsvToHex({
      h: (base.h + i * 37 + 21) % 360,
      s: 54,
      v: 97,
    });
    if (!used.has(candidate)) return candidate;
  }

  return "#FFB5A0";
}

export function moveItem(list, from, to) {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) {
    return list;
  }
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function buildCssVariables(palette) {
  const lines = palette.map(
    (chip, index) => `  --colour-${String(index + 1).padStart(2, "0")}: ${chip.hex};`,
  );
  return `:root {\n${lines.join("\n")}\n}`;
}
