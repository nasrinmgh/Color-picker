export const INK = "#16150f";
export const CREAM = "#fffdf7";

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function normalizeHex(value) {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^#?([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!match) return null;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }
  return `#${hex.toUpperCase()}`;
}

export function hexToRgb(hex) {
  const normalized = normalizeHex(hex) || "#000000";
  const value = parseInt(normalized.slice(1), 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

export function rgbToHex(r, g, b) {
  const channel = (n) =>
    Math.round(clamp(n, 0, 255))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r)}${channel(g)}${channel(b)}`.toUpperCase();
}

/** Returns hue 0–360, saturation 0–100 and value 0–100. */
export function rgbToHsv(r, g, b) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;

  let h = 0;
  if (delta !== 0) {
    if (max === red) h = 60 * (((green - blue) / delta) % 6);
    else if (max === green) h = 60 * ((blue - red) / delta + 2);
    else h = 60 * ((red - green) / delta + 4);
  }
  if (h < 0) h += 360;

  return {
    h,
    s: max === 0 ? 0 : (delta / max) * 100,
    v: max * 100,
  };
}

export function hexToHsv(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsv(r, g, b);
}

export function hsvToRgb(h, s, v) {
  const hue = ((h % 360) + 360) % 360;
  const saturation = clamp(s, 0, 100) / 100;
  const value = clamp(v, 0, 100) / 100;

  const chroma = value * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = value - chroma;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) [r, g, b] = [chroma, x, 0];
  else if (hue < 120) [r, g, b] = [x, chroma, 0];
  else if (hue < 180) [r, g, b] = [0, chroma, x];
  else if (hue < 240) [r, g, b] = [0, x, chroma];
  else if (hue < 300) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];

  return {
    r: (r + m) * 255,
    g: (g + m) * 255,
    b: (b + m) * 255,
  };
}

export function hsvToHex(hsv) {
  const { r, g, b } = hsvToRgb(hsv.h, hsv.s, hsv.v);
  return rgbToHex(r, g, b);
}

export function rgbToHsl(r, g, b) {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * lightness - 1));
    if (max === red) h = 60 * (((green - blue) / delta) % 6);
    else if (max === green) h = 60 * ((blue - red) / delta + 2);
    else h = 60 * ((red - green) / delta + 4);
  }

  return { h: (h + 360) % 360, s: s * 100, l: lightness * 100 };
}

export function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

export function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360;
  const saturation = clamp(s, 0, 100) / 100;
  const lightness = clamp(l, 0, 100) / 100;

  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - chroma / 2;

  let r = 0;
  let g = 0;
  let b = 0;

  if (hue < 60) [r, g, b] = [chroma, x, 0];
  else if (hue < 120) [r, g, b] = [x, chroma, 0];
  else if (hue < 180) [r, g, b] = [0, chroma, x];
  else if (hue < 240) [r, g, b] = [0, x, chroma];
  else if (hue < 300) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];

  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/**
 * A darker, calmer version of a chip colour for thin marks (underlines,
 * sparkles, notes). Pale pastels stay legible on the paper background
 * while deep colours are left untouched.
 */
export function accentOn(hex) {
  const normalized = normalizeHex(hex) || hex;
  const { h, s, l } = hexToHsl(normalized);

  if (l <= 58) return normalized;
  if (s < 8) return "#857e72";
  return hslToHex(h, clamp(s, 55, 80), 58);
}

export function formatRgb(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `${r} · ${g} · ${b}`;
}

export function formatHsl(hex) {
  const { h, s, l } = hexToHsl(hex);
  return `${Math.round(h)}° · ${Math.round(s)}% · ${Math.round(l)}%`;
}

function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value) => {
    const c = value / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Picks ink or cream, whichever has the stronger contrast on a chip. */
export function contrastOn(hex) {
  const background = relativeLuminance(hex);
  const dark = relativeLuminance(INK);
  const light = relativeLuminance(CREAM);

  const contrastWithDark =
    (Math.max(background, dark) + 0.05) / (Math.min(background, dark) + 0.05);
  const contrastWithLight =
    (Math.max(background, light) + 0.05) / (Math.min(background, light) + 0.05);

  return contrastWithDark >= contrastWithLight ? INK : CREAM;
}

function parseAlpha(value) {
  if (value == null) return 1;
  if (value.endsWith("%")) return clamp(parseFloat(value) / 100, 0, 1);
  return clamp(parseFloat(value), 0, 1);
}

/**
 * Resolves hex codes, rgb()/hsl(), and CSS colour names into #RRGGBB.
 * Alpha is composited over the paper-white background so chips stay opaque.
 */
export function parseCssColor(input) {
  let value = String(input ?? "").trim();
  if (!value || value.length > 48) return null;

  if (/^[0-9a-f]{3}$|^[0-9a-f]{6}$/i.test(value)) value = `#${value}`;

  // Keywords that don't describe an actual pigment.
  if (
    /(var|env|attr|currentcolor|inherit|initial|unset|revert|transparent)\s*\(?/i.test(
      value,
    )
  ) {
    return null;
  }

  if (
    typeof window === "undefined" ||
    typeof window.CSS === "undefined" ||
    typeof window.CSS.supports !== "function" ||
    !window.CSS.supports("color", value)
  ) {
    return null;
  }

  const probe = document.createElement("span");
  probe.style.cssText =
    "position:absolute;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;";
  probe.style.color = value;
  document.body.appendChild(probe);
  const computed = window.getComputedStyle(probe).color;
  probe.remove();

  let channels = null;
  let alpha = 1;

  const rgbMatch = computed.match(
    /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i,
  );

  if (rgbMatch) {
    channels = [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
    alpha = parseAlpha(rgbMatch[4]);
  } else {
    // Newer colour spaces resolve to color(srgb r g b / a).
    const srgbMatch = computed.match(
      /^color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i,
    );
    if (srgbMatch) {
      channels = [
        Number(srgbMatch[1]) * 255,
        Number(srgbMatch[2]) * 255,
        Number(srgbMatch[3]) * 255,
      ];
      alpha = parseAlpha(srgbMatch[4]);
    }
  }

  if (!channels || channels.some((n) => Number.isNaN(n))) return null;

  const overWhite = (channel) => channel * alpha + 255 * (1 - alpha);
  return rgbToHex(overWhite(channels[0]), overWhite(channels[1]), overWhite(channels[2]));
}

export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }

  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;top:-999px;left:-999px;opacity:0;";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  } catch {
    return false;
  }
}
