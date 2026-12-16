/** Draws the sample images in /public/images. Run again with: npx tsx scripts/make-art.mts */
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const OUT = "public/images";
mkdirSync(OUT, { recursive: true });

const [W, H] = [1600, 1000];
const C = { night: "#211b3f", dusk: "#3a2a5c", maroon: "#6d1a2d", wine: "#4b1124", gold: "#dc9424", pale: "#f3d9a4", paper: "#f6ead2", leaf: "#2f4a3f" };
const polar = (cx: number, cy: number, r: number, deg: number) => [cx + r * Math.cos((deg * Math.PI) / 180), cy + r * Math.sin((deg * Math.PI) / 180)];
const times = <T,>(n: number, fn: (i: number) => T) => Array.from({ length: n }, (_, i) => fn(i));

/** Small fixed-seed generator, so the files come out the same each time. */
function rng(seed: number) {
  return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
}
const stars = (seed: number, n: number, color = C.pale) => {
  const r = rng(seed);
  return times(n, () => `<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * H).toFixed(0)}" r="${(0.8 + r() * 2.2).toFixed(1)}" fill="${color}" opacity="${(0.25 + r() * 0.6).toFixed(2)}"/>`).join("");
};
const petals = (cx: number, cy: number, r1: number, r2: number, n: number, attrs: string) =>
  times(n, (i) => {
    const a = (360 / n) * i;
    const w = 180 / n;
    const [x0, y0] = polar(cx, cy, r1, a - w);
    const [x1, y1] = polar(cx, cy, r1, a + w);
    const [tx, ty] = polar(cx, cy, r2, a);
    const [c0x, c0y] = polar(cx, cy, r1 + (r2 - r1) * 0.75, a - w * 0.95);
    const [c1x, c1y] = polar(cx, cy, r1 + (r2 - r1) * 0.75, a + w * 0.95);
    return `<path d="M${x0} ${y0}Q${c0x} ${c0y} ${tx} ${ty}Q${c1x} ${c1y} ${x1} ${y1}" ${attrs}/>`;
  }).join("");
const ring = (cx: number, cy: number, r: number, extra = "") => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" ${extra}/>`;
const kundli = (x: number, y: number, s: number, attrs: string) =>
  `<g fill="none" ${attrs}><path d="M${x} ${y}h${s}v${s}h${-s}z"/><path d="M${x} ${y}l${s} ${s}M${x + s} ${y}l${-s} ${s}"/><path d="M${x + s / 2} ${y}l${s / 2} ${s / 2}l${-s / 2} ${s / 2}l${-s / 2} ${-s / 2}z"/></g>`;
const bg = (a: string, b: string) =>
  `<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#b)"/>`;

const LINE = `fill="none" stroke="${C.gold}" stroke-width="3"`;
const scenes: Record<string, string> = {
  // A kundli on paper
  "course-foundations": bg(C.paper, "#ecd5a8") + ring(1180, 500, 560, `stroke="${C.gold}" stroke-width="2" opacity=".5"`) + petals(1180, 500, 430, 560, 24, `fill="none" stroke="${C.maroon}" stroke-width="2" opacity=".35"`) + `<rect x="830" y="150" width="700" height="700" fill="${C.paper}"/>` + kundli(830, 150, 700, `stroke="${C.maroon}" stroke-width="7"`) + `<circle cx="1180" cy="325" r="44" fill="${C.gold}"/><path d="M905 475a42 42 0 1 0 60 58 50 50 0 0 1-60-58z" fill="${C.night}"/>` + times(5, (i) => `<rect x="110" y="${330 + i * 78}" width="${[560, 480, 530, 400, 250][i]}" height="10" rx="5" fill="${C.maroon}" opacity=".28"/>`).join(""),
  // Planets on their orbits
  "course-prediction": bg(C.night, C.dusk) + stars(7, 160) + times(6, (i) => `<ellipse cx="800" cy="560" rx="${220 + i * 135}" ry="${90 + i * 62}" ${LINE} opacity="${0.75 - i * 0.09}" transform="rotate(-14 800 560)"/>`).join("") + `<circle cx="800" cy="560" r="105" fill="${C.gold}"/>` + ([[1010, 470, 24, C.pale], [455, 560, 34, "#b8552f"], [1190, 300, 46, C.paper], [330, 850, 60, "#c98a4b"], [1385, 590, 38, "#8d7bb8"]] as const).map(([x, y, r, f]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join(""),
  // Rising sun over a day divided in hours
  "course-muhurat": bg(C.maroon, "#a3472a") + times(25, (i) => { const [x0, y0] = polar(800, 1000, 480, 180 + i * 7.5); const [x1, y1] = polar(800, 1000, i % 4 ? 760 : 900, 180 + i * 7.5); return `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${C.gold}" stroke-width="${i % 4 ? 4 : 9}" stroke-linecap="round" opacity="${i % 4 ? 0.5 : 0.95}"/>`; }).join("") + `<circle cx="800" cy="1000" r="400" fill="${C.gold}"/>` + petals(800, 1000, 210, 345, 24, `fill="none" stroke="${C.maroon}" stroke-width="4"`) + ring(800, 1000, 190, `stroke="${C.maroon}" stroke-width="4"`),
  // Moon among the nakshatras
  "blog-nakshatra": bg("#171331", C.night) + stars(21, 260) + times(27, (i) => { const [x, y] = polar(800, 500, 400, i * (360 / 27)); return `<circle cx="${x}" cy="${y}" r="${i % 3 ? 7 : 12}" fill="${C.gold}"/>`; }).join("") + ring(800, 500, 400, `stroke="${C.gold}" stroke-width="1.5" opacity=".5"`) + `<path d="M870 260a245 245 0 1 0 130 400 205 205 0 0 1-130-400z" fill="${C.pale}"/>`,
  // Twelve houses as a wheel of petals
  "blog-houses": bg("#f2dfb6", "#e6bd79") + petals(800, 500, 150, 470, 12, `fill="${C.maroon}" opacity=".88"`) + petals(800, 500, 150, 320, 12, `fill="${C.gold}"`) + `<circle cx="800" cy="500" r="130" fill="${C.night}"/>` + kundli(735, 435, 130, `stroke="${C.pale}" stroke-width="4"`),
  // Two charts, side by side
  "blog-matching": bg(C.wine, C.maroon) + petals(800, 500, 520, 640, 36, `fill="none" stroke="${C.gold}" stroke-width="2" opacity=".4"`) + kundli(330, 270, 460, `stroke="${C.pale}" stroke-width="6"`) + kundli(810, 270, 460, `stroke="${C.gold}" stroke-width="6"`),
  // A lamp for the profile photo
  astrologer: bg(C.dusk, C.night) + ring(800, 430, 360, `stroke="${C.gold}" stroke-width="2" opacity=".6"`) + petals(800, 430, 360, 440, 32, `fill="none" stroke="${C.gold}" stroke-width="2" opacity=".45"`) + kundli(600, 230, 400, `stroke="${C.gold}" stroke-width="2" opacity=".35"`) + `<path d="M800 265c74 92 92 148 92 200a92 92 0 0 1-184 0c0-52 18-108 92-200z" fill="${C.gold}"/><path d="M800 380c34 44 42 70 42 94a42 42 0 0 1-84 0c0-24 8-50 42-94z" fill="${C.paper}"/><path d="M520 560h560c-18 120-120 190-280 190s-262-70-280-190z" fill="#b5652b"/><path d="M700 750h200l40 60H660z" fill="#8d4a20"/>`,
  // Vastu: a plan with a compass
  "gallery-vastu": bg("#e9ddc4", C.paper) + times(9, (i) => `<rect x="${470 + (i % 3) * 220}" y="${170 + Math.floor(i / 3) * 220}" width="212" height="212" fill="${[C.leaf, C.gold, C.maroon, C.gold, C.paper, C.gold, C.maroon, C.gold, C.leaf][i]}" opacity=".9"/>`).join("") + ring(800, 496, 64, `stroke="${C.maroon}" stroke-width="5"`) + `<path d="M800 440l16 56-16 56-16-56z" fill="${C.maroon}"/>`,
  // Yantra
  "gallery-yantra": bg(C.gold, "#c5761c") + petals(800, 500, 330, 450, 16, `fill="${C.maroon}"`) + petals(800, 500, 250, 345, 8, `fill="${C.paper}" stroke="${C.maroon}" stroke-width="4"`) + `<circle cx="800" cy="500" r="255" fill="${C.paper}" stroke="${C.maroon}" stroke-width="5"/>` + [230, 180, 130].map((r, i) => `<g fill="none" stroke="${C.maroon}" stroke-width="5"><path d="M${polar(800, 500, r, -90)}L${polar(800, 500, r, 30)}L${polar(800, 500, r, 150)}Z"/><path d="M${polar(800, 500, r - 12 * i, 90)}L${polar(800, 500, r - 12 * i, 210)}L${polar(800, 500, r - 12 * i, 330)}Z"/></g>`).join("") + `<circle cx="800" cy="500" r="10" fill="${C.maroon}"/>`,
};

for (const [name, body] of Object.entries(scenes)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${body}</svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 82 }).toFile(`${OUT}/${name}.webp`);
}

// Social sharing image and browser icon
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="200 30 1200 630" width="1200" height="630">${bg(C.night, C.dusk)}${stars(3, 160)}${petals(800, 345, 290, 400, 32, `fill="none" stroke="${C.gold}" stroke-width="2" opacity=".4"`)}${kundli(590, 135, 420, `stroke="${C.gold}" stroke-width="5"`)}</svg>`;
await sharp(Buffer.from(og)).jpeg({ quality: 86 }).toFile(`${OUT}/og.jpg`);
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256"><rect width="64" height="64" rx="12" fill="${C.maroon}"/>${kundli(13, 13, 38, `stroke="${C.gold}" stroke-width="3" stroke-linejoin="round"`)}</svg>`;
await sharp(Buffer.from(icon)).png().toFile(`${OUT}/icon.png`);
console.log("Images written to", OUT);
