import type { Theme } from "@/lib/validations/settings";

type Rgb = [number, number, number];
const toRgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const toHex = (rgb: Rgb) => `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;

export function mix(a: string, b: string, weightOfB: number) {
  const [x, y] = [toRgb(a), toRgb(b)];
  return toHex(x.map((c, i) => c + (y[i] - c) * weightOfB) as Rgb);
}

function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The indigo of the handwriting in the Instagram posts. */
const INK = "#2b2152";
const PAPER = "#fffaf0";
const readableOn = (bg: string) => (contrast(PAPER, bg) >= contrast(INK, bg) ? PAPER : INK);

/** Nudges a colour toward black or white until text in it is readable (WCAG AA) on `bg`. */
export function ensureReadable(color: string, bg: string, ratio = 4.5) {
  const target = luminance(bg) > 0.35 ? "#000000" : "#ffffff";
  let result = color;
  for (let step = 1; step <= 20 && contrast(result, bg) < ratio; step++) result = mix(color, target, step * 0.05);
  return result;
}

function palette(t: Theme, dark: boolean): Record<string, string> {
  // A light band colour needs more black before light text is readable on it.
  const light = luminance(t.deep) > 0.3;
  const bg = dark ? mix(t.deep, "#0b090d", light ? 0.88 : 0.72) : t.background;
  const deep = dark ? mix(t.deep, "#000000", light ? 0.62 : 0.35) : t.deep;
  const fg = dark ? "#f3ece0" : readableOn(bg) === INK ? INK : PAPER;
  // The admin may choose a dark background for the light theme too. Its cards then stay dark, under light text.
  const onDark = dark || fg === PAPER;
  const card = mix(bg, "#ffffff", onDark ? 0.05 : 0.6);
  const muted = mix(bg, fg, dark ? 0.1 : 0.05);
  const secondary = mix(bg, t.accent, dark ? 0.16 : 0.18);
  // Also used for links, so it has to be readable on the tinted sections too
  const primary = ensureReadable(dark ? mix(t.primary, "#ffffff", 0.3) : t.primary, secondary);
  return {
    background: bg,
    foreground: fg,
    card,
    "card-foreground": fg,
    popover: card,
    "popover-foreground": fg,
    primary,
    "primary-foreground": readableOn(primary),
    secondary,
    "secondary-foreground": fg,
    muted,
    "muted-foreground": ensureReadable(mix(fg, bg, 0.32), muted, 5),
    accent: mix(bg, t.accent, 0.14),
    "accent-foreground": fg,
    border: mix(bg, fg, dark ? 0.16 : 0.13),
    input: mix(bg, fg, dark ? 0.36 : 0.42),
    ring: ensureReadable(t.accent, bg, 3),
    gold: t.accent,
    "gold-foreground": readableOn(t.accent),
    "gold-text": ensureReadable(t.accent, muted),
    deep,
    "deep-foreground": readableOn(deep),
    "deep-gold": ensureReadable(t.accent, deep),
    destructive: onDark ? ensureReadable("#f2867c", card) : "#b3261e",
  };
}

const declare = (vars: Record<string, string>) => Object.entries(vars).map(([k, v]) => `--${k}:${v}`).join(";");

/** Values are safe to inline: every colour was validated as #rrggbb. */
export function themeCss(t: Theme) {
  const fonts = `--font-heading-family:var(--font-${t.headingFont});--font-body-family:var(--font-${t.bodyFont})`;
  return `:root{${declare(palette(t, false))};${fonts}}.dark{${declare(palette(t, true))}}`;
}
