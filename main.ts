// Deny Everything: The Golden Retriever Sofa Cushion Contest
// Editorial cartoon drawn programmatically. Node stdlib only, deterministic.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 1024, H = 1024, S = 2; // supersample x2, downsampled for AA
const BW = W * S, BH = H * S;
const buf = new Uint8Array(BW * BH * 3);

type C = [number, number, number];
const hex = (h: string): C => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// palette
const INK = hex("#38220f");
const WALL = hex("#2f6a66"), WALL_D = hex("#275a56"), WALL_L = hex("#3a7a74");
const FLOOR = hex("#9a6538"), FLOOR_D = hex("#7d4f28"), FLOOR_L = hex("#b07c46");
const RUG = hex("#7e2f3a"), RUG_D = hex("#65242e"), RUG_L = hex("#9c4552"), CREAM = hex("#f3e3c2");
const SOFA = hex("#b5542f"), SOFA_D = hex("#93401f"), SOFA_L = hex("#c96a3e");
const CUSH = hex("#4a7a9b"), CUSH_D = hex("#38617f"), CUSH_L = hex("#6392b3");
const GOLD = hex("#e3a94e"), GOLD_D = hex("#c07f2e"), GOLD_DD = hex("#9a621e");
const GOLD_L = hex("#f0be6a"), GOLD_XL = hex("#f7d58e"), MUZZ = hex("#f6dfae");
const FLUFF = hex("#ffffff"), FLUFF_S = hex("#d9e2ea"), FLUFF_D = hex("#b9c9d6");
const RED = hex("#c0392b"), RED_D = hex("#96281b");
const LEAF = hex("#3e7d44"), LEAF_D = hex("#2c5c33");
const SKY = hex("#bfe3ee"), SKY_D = hex("#8fc7dd");

// deterministic rng
let seed = 20261215;
function rnd(): number {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (a: number, b: number) => a + rnd() * (b - a);

function px(x: number, y: number, c: C, a = 1): void {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= BW || y >= BH) return;
  const i = (y * BW + x) * 3;
  if (a >= 1) { buf[i] = c[0]; buf[i + 1] = c[1]; buf[i + 2] = c[2]; }
  else {
    buf[i] = buf[i] * (1 - a) + c[0] * a;
    buf[i + 1] = buf[i + 1] * (1 - a) + c[1] * a;
    buf[i + 2] = buf[i + 2] * (1 - a) + c[2] * a;
  }
}
const X = (v: number) => v * S;

function rect(x: number, y: number, w: number, h: number, c: C, a = 1): void {
  const x0 = Math.max(0, Math.floor(X(x))), x1 = Math.min(BW - 1, Math.ceil(X(x + w)));
  const y0 = Math.max(0, Math.floor(X(y))), y1 = Math.min(BH - 1, Math.ceil(X(y + h)));
  for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) px(xx, yy, c, a);
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: C, a = 1, rot = 0): void {
  const R = Math.max(rx, ry);
  const x0 = Math.max(0, Math.floor(X(cx - R))), x1 = Math.min(BW - 1, Math.ceil(X(cx + R)));
  const y0 = Math.max(0, Math.floor(X(cy - R))), y1 = Math.min(BH - 1, Math.ceil(X(cy + R)));
  const cos = Math.cos(-rot), sin = Math.sin(-rot);
  for (let yy = y0; yy <= y1; yy++) {
    const dy = yy / S - cy;
    for (let xx = x0; xx <= x1; xx++) {
      const dx = xx / S - cx;
      const u = dx * cos - dy * sin, v = dx * sin + dy * cos;
      if ((u * u) / (rx * rx) + (v * v) / (ry * ry) <= 1) px(xx, yy, c, a);
    }
  }
}

type Pt = [number, number];
function poly(pts: Pt[], c: C, a = 1): void {
  let minY = 1e9, maxY = -1e9;
  for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  const y0 = Math.max(0, Math.floor(X(minY))), y1 = Math.min(BH - 1, Math.ceil(X(maxY)));
  const n = pts.length;
  for (let yy = y0; yy <= y1; yy++) {
    const y = yy / S;
    const xs: number[] = [];
    for (let i = 0; i < n; i++) {
      const [x1, y1p] = pts[i], [x2, y2p] = pts[(i + 1) % n];
      if ((y1p <= y && y2p > y) || (y2p <= y && y1p > y)) xs.push(x1 + ((y - y1p) / (y2p - y1p)) * (x2 - x1));
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const xa = Math.max(0, Math.floor(X(xs[k]))), xb = Math.min(BW - 1, Math.ceil(X(xs[k + 1])));
      for (let xx = xa; xx <= xb; xx++) px(xx, yy, c, a);
    }
  }
}

function stamp(cx: number, cy: number, r: number, c: C, a = 1): void {
  const x0 = Math.max(0, Math.floor(X(cx - r))), x1 = Math.min(BW - 1, Math.ceil(X(cx + r)));
  const y0 = Math.max(0, Math.floor(X(cy - r))), y1 = Math.min(BH - 1, Math.ceil(X(cy + r)));
  for (let yy = y0; yy <= y1; yy++) {
    const dy = yy / S - cy;
    for (let xx = x0; xx <= x1; xx++) {
      const dx = xx / S - cx;
      if (dx * dx + dy * dy <= r * r) px(xx, yy, c, a);
    }
  }
}

function stroke(pts: Pt[], w: number, c: C, a = 1, closed = false): void {
  const list = closed ? [...pts, pts[0]] : pts;
  for (let i = 0; i + 1 < list.length; i++) {
    const [x1, y1] = list[i], [x2, y2] = list[i + 1];
    const d = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(d / 1.6));
    for (let k = 0; k <= steps; k++) stamp(x1 + ((x2 - x1) * k) / steps, y1 + ((y2 - y1) * k) / steps, w / 2, c, a);
  }
}

function dashStroke(pts: Pt[], w: number, c: C, dash = 14, gap = 10, a = 1): void {
  let acc = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
    const d = Math.hypot(x2 - x1, y2 - y1);
    const steps = Math.max(1, Math.ceil(d / 2));
    for (let k = 0; k <= steps; k++) {
      const t = acc + (d * k) / steps;
      if (t % (dash + gap) < dash) stamp(x1 + ((x2 - x1) * k) / steps, y1 + ((y2 - y1) * k) / steps, w / 2, c, a);
    }
    acc += d;
  }
}

// cubic bezier sampled points
function bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 36): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return out;
}
const cat = (...parts: Pt[][]): Pt[] => parts.flat();
function shape(pts: Pt[], fill: C, outlineW = 0, a = 1): void {
  poly(pts, fill, a);
  if (outlineW > 0) stroke(pts, outlineW, INK, 1, true);
}
function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, w: number, c: C, alpha = 1): void {
  const pts: Pt[] = [];
  const n = Math.max(8, Math.ceil(Math.abs(a1 - a0) * 40));
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n;
    pts.push([cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]);
  }
  stroke(pts, w, c, alpha);
}
function rrect(x: number, y: number, w: number, h: number, r: number, c: C, outlineW = 0, a = 1): void {
  const pts: Pt[] = [];
  const corners: [number, number, number][] = [
    [x + w - r, y + r, -Math.PI / 2], [x + w - r, y + h - r, 0],
    [x + r, y + h - r, Math.PI / 2], [x + r, y + r, Math.PI],
  ];
  for (const [cx, cy, a0] of corners)
    for (let i = 0; i <= 10; i++) {
      const t = a0 + (i / 10) * (Math.PI / 2);
      pts.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]);
    }
  shape(pts, c, outlineW, a);
}
function blobPts(cx: number, cy: number, rx: number, ry: number, jag: number, n = 26): Pt[] {
  const pts: Pt[] = [];
  const ph = rr(0, 6.28);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const k = 1 + Math.sin(t * 5 + ph) * jag + (rnd() - 0.5) * jag;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return pts;
}

// a puff of stuffing: shadow crescent, white lobes, soft outline arcs, inner curls
function puff(cx: number, cy: number, r: number, outline = true): void {
  const lobes = 6;
  for (let i = 0; i < lobes; i++) {
    const t = (i / lobes) * Math.PI * 2 + rr(-0.3, 0.3);
    ellipse(cx + Math.cos(t) * r * 0.52, cy + Math.sin(t) * r * 0.42 + r * 0.14, r * 0.58, r * 0.5, FLUFF_S);
  }
  ellipse(cx, cy + r * 0.16, r * 0.95, r * 0.62, FLUFF_S);
  for (let i = 0; i < lobes; i++) {
    const t = (i / lobes) * Math.PI * 2 + rr(-0.3, 0.3);
    ellipse(cx + Math.cos(t) * r * 0.52, cy + Math.sin(t) * r * 0.42, r * 0.58, r * 0.5, FLUFF);
  }
  ellipse(cx, cy, r * 0.8, r * 0.62, FLUFF);
  ellipse(cx - r * 0.25, cy - r * 0.28, r * 0.42, r * 0.3, hex("#ffffff"));
  // inner curls
  for (let i = 0; i < 6; i++) {
    const a0 = rr(0, 6.28);
    arc(cx + rr(-0.4, 0.4) * r, cy + rr(-0.25, 0.3) * r, r * rr(0.22, 0.4), r * rr(0.16, 0.3), a0, a0 + rr(2.2, 3.6), Math.max(2.6, r * 0.09), FLUFF_D, 0.95);
  }
  if (outline) {
    // broken soft outline: a few arcs around the silhouette
    for (let i = 0; i < 4; i++) {
      const a0 = rr(0, 6.28);
      arc(cx, cy, r * 1.02, r * 0.82, a0, a0 + rr(0.7, 1.4), Math.max(2.4, r * 0.08), hex("#8fa8ba"), 0.85);
    }
  }
}
function furStrokes(cx: number, cy: number, rx: number, ry: number, count: number, c: C, len = 26, dir = 1.35): void {
  for (let i = 0; i < count; i++) {
    const t = rr(0, Math.PI * 2), rad = Math.sqrt(rnd());
    const x = cx + Math.cos(t) * rx * rad, y = cy + Math.sin(t) * ry * rad;
    const a = dir + rr(-0.45, 0.45), l = len * rr(0.6, 1.25);
    const mx = x + Math.cos(a) * l * 0.5 + rr(-4, 4), my = y + Math.sin(a) * l * 0.5;
    stroke(bez([x, y], [mx, my], [mx, my], [x + Math.cos(a) * l, y + Math.sin(a) * l], 8), rr(2.6, 3.8), c, 0.72);
  }
}
function speckles(x: number, y: number, w: number, h: number, count: number, c: C, a = 0.35, rMax = 2.6): void {
  for (let i = 0; i < count; i++) stamp(rr(x, x + w), rr(y, y + h), rr(1, rMax), c, a);
}

/* ============================== ROOM ============================== */
// wall with vertical gradient bands + wallpaper diamonds
for (let y = 0; y < 612; y += 6) {
  const t = y / 612;
  rect(0, y, W, 6, [WALL[0] + (WALL_D[0] - WALL[0]) * t, WALL[1] + (WALL_D[1] - WALL[1]) * t, WALL[2] + (WALL_D[2] - WALL[2]) * t]);
}
for (let gx = 0; gx < W; gx += 64) rect(gx, 0, 30, 612, WALL_L, 0.16);
for (let gy = 30; gy < 600; gy += 44)
  for (let gx = 26 + ((gy / 44) % 2) * 22; gx < W; gx += 44) {
    poly([[gx, gy - 10], [gx + 8, gy], [gx, gy + 10], [gx - 8, gy]], WALL_L, 0.65);
    stamp(gx, gy, 2, WALL_D, 0.7);
    stamp(gx, gy - 22, 1.6, hex("#e0a83c"), 0.35);
  }
rect(0, 588, W, 10, hex("#1e4441")); // picture rail / skirting shadow line
rect(0, 598, W, 14, hex("#e8dcc0")); // skirting board
stroke([[0, 598], [W, 598]], 3, INK, 0.7);

// floor planks with grain
rect(0, 612, W, H - 612, FLOOR);
for (let i = 0; i < 7; i++) {
  const y = 612 + i * 62;
  rect(0, y, W, 30, i % 2 ? FLOOR_L : FLOOR, 0.55);
  stroke([[0, y], [W, y]], 4, FLOOR_D, 0.9);
  for (let g = 0; g < 34; g++) {
    const gy = y + rr(8, 54), gx = rr(-40, 900), gl = rr(90, 260);
    stroke(bez([gx, gy], [gx + gl * 0.3, gy + rr(-4, 4)], [gx + gl * 0.7, gy + rr(-4, 4)], [gx + gl, gy + rr(-3, 3)], 14), 2.2, FLOOR_D, 0.45);
  }
  for (let kn = 0; kn < 5; kn++) {
    const kx = rr(30, 990), ky = y + rr(14, 50);
    ellipse(kx, ky, rr(7, 12), rr(4, 6), FLOOR_D, 0.75);
    ellipse(kx, ky, 3.4, 2.2, hex("#5a3a20"), 0.9);
  }
  const seam = ((i * 379) % 900) + 60;
  stroke([[seam, y], [seam - 14, y + 62]], 3.5, FLOOR_D, 0.8);
  stroke([[seam + 470, y], [seam + 456, y + 62]], 3.5, FLOOR_D, 0.8);
}

// rug: layered ovals + diamond pattern
ellipse(512, 872, 492, 158, RUG_D);
ellipse(512, 866, 492, 158, RUG);
ellipse(512, 866, 448, 136, RUG_L);
ellipse(512, 866, 420, 124, RUG);
for (let gy = 770; gy < 970; gy += 42)
  for (let gx = 110; gx < 930; gx += 52) {
    const u = (gx - 512) / 420, v = (gy - 866) / 124;
    if (u * u + v * v < 0.92) {
      poly([[gx, gy - 11], [gx + 9, gy], [gx, gy + 11], [gx - 9, gy]], CREAM, 0.5);
      stamp(gx, gy, 2.4, hex("#e0a83c"), 0.8);
    }
  }
arc(512, 866, 470, 147, 0, Math.PI * 2, 5, CREAM, 0.75);
for (let i = 0; i < 72; i++) {
  const t = (i / 72) * Math.PI * 2;
  stamp(512 + Math.cos(t) * 458, 866 + Math.sin(t) * 142, 4.4, hex("#e0a83c"), 0.85);
  if (Math.sin(t) > 0.25)
    stroke([[512 + Math.cos(t) * 490, 866 + Math.sin(t) * 156], [512 + Math.cos(t) * 504, 874 + Math.sin(t) * 164]], 3.4, CREAM, 0.8);
}
speckles(60, 730, 900, 270, 2600, RUG_D, 0.32, 2.2);
speckles(60, 730, 900, 270, 1200, RUG_L, 0.3, 2);

/* ---- wall decor ---- */
// bookshelf left
rrect(28, 84, 158, 372, 8, hex("#6b4226"), 6);
rect(42, 98, 130, 344, hex("#54331d"));
const bookCols = ["#c0392b", "#e0a83c", "#4a7a9b", "#3e7d44", "#7e2f3a", "#e8dcc0", "#8e5aa8", "#d97b36"];
for (let shelf = 0; shelf < 3; shelf++) {
  const sy = 112 + shelf * 116;
  let bx = 50;
  while (bx < 158) {
    const bw = rr(13, 22), bh = rr(72, 96);
    rrect(bx, sy + 96 - bh, bw, bh, 3, hex(bookCols[(rnd() * bookCols.length) | 0]), 3);
    rect(bx + 3, sy + 96 - bh + 10, bw - 6, 4, CREAM, 0.8);
    rect(bx + 3, sy + 96 - bh + 22, bw - 6, 3, CREAM, 0.55);
    rect(bx + 3, sy + 78, bw - 6, 4, hex("#38220f"), 0.45);
    stamp(bx + bw / 2, sy + 96 - bh + 40, 3, hex("#e0a83c"), 0.9);
    bx += bw + rr(2, 6);
    if (rnd() < 0.14) bx += 16;
  }
  rect(42, sy + 96, 130, 10, hex("#6b4226"));
  stroke([[42, sy + 96], [172, sy + 96]], 3, INK, 0.8);
}
// framed bone picture (the dog's portrait gallery)
rrect(228, 92, 168, 138, 6, hex("#8a5a2b"), 6);
rect(242, 106, 140, 110, hex("#f3e3c2"));
ellipse(312, 161, 46, 34, hex("#e8d9b8"));
stroke([[282, 178], [342, 144]], 17, hex("#ffffff"));
for (const [bx, by] of [[276, 168], [288, 186], [336, 136], [348, 154]] as Pt[]) ellipse(bx, by, 13, 13, hex("#ffffff"));
stroke([[282, 178], [342, 144]], 3, FLUFF_D, 0.9);
// small framed paw print
rrect(228, 256, 104, 104, 6, hex("#8a5a2b"), 6);
rect(240, 268, 80, 80, hex("#dcebe4"));
ellipse(280, 322, 19, 15, hex("#2f6a66"));
for (const [tx, ty] of [[254, 298], [272, 288], [292, 288], [308, 300]] as Pt[]) ellipse(tx, ty, 8, 10, hex("#2f6a66"));
// framed landscape between clock and window
rrect(548, 96, 142, 104, 6, hex("#8a5a2b"), 6);
rect(560, 108, 118, 80, SKY);
ellipse(648, 130, 15, 15, hex("#ffd964"));
poly([[560, 188], [606, 138], [640, 172], [664, 146], [678, 188]], LEAF);
poly([[560, 188], [592, 156], [622, 188]], LEAF_D);
for (const [bx, by] of [[588, 128], [612, 118]] as Pt[]) {
  arc(bx - 8, by, 9, 6, Math.PI * 1.15, Math.PI * 1.95, 3, INK, 0.85);
  arc(bx + 8, by, 9, 6, Math.PI * 1.05, Math.PI * 1.85, 3, INK, 0.85);
}
// wall clock
ellipse(452, 138, 52, 52, hex("#8a5a2b"));
ellipse(452, 138, 45, 45, hex("#f7efdb"));
arc(452, 138, 45, 45, 0, Math.PI * 2, 5, INK);
for (let i = 0; i < 12; i++) {
  const t = (i / 12) * Math.PI * 2;
  stamp(452 + Math.cos(t) * 36, 138 + Math.sin(t) * 36, i % 3 === 0 ? 4 : 2.2, INK);
}
stroke([[452, 138], [452, 108]], 6, INK);
stroke([[452, 138], [476, 150]], 6, INK);
stamp(452, 138, 6, RED);
// window right with curtains + daylight
rrect(716, 70, 252, 318, 10, hex("#e8dcc0"), 6);
rect(732, 86, 220, 286, SKY);
ellipse(896, 140, 34, 34, hex("#ffd964"));
arc(896, 140, 44, 44, 0, Math.PI * 2, 4, hex("#f0b93c"), 0.8);
for (const [cx, cy, s] of [[790, 150, 1], [858, 210, 0.8], [776, 262, 0.7]] as [number, number, number][]) {
  ellipse(cx, cy, 42 * s, 17 * s, hex("#ffffff"), 0.95);
  ellipse(cx - 26 * s, cy + 5 * s, 28 * s, 13 * s, hex("#ffffff"), 0.95);
  ellipse(cx + 28 * s, cy + 5 * s, 30 * s, 13 * s, hex("#ffffff"), 0.95);
}
poly([[732, 372], [820, 300], [900, 348], [952, 312], [952, 372]], LEAF, 0.85); // hills
for (let i = 0; i < 26; i++) { // tree canopy blobs outside the window
  const tx = rr(736, 948), ty = rr(292, 366);
  ellipse(tx, ty, rr(13, 26), rr(9, 17), i % 2 ? LEAF_D : hex("#4c9455"), 0.85);
}
for (const [bx, by] of [[776, 116], [806, 102], [764, 196]] as Pt[]) {
  arc(bx - 9, by, 10, 6, Math.PI * 1.15, Math.PI * 1.95, 3.2, hex("#2c4a56"), 0.9);
  arc(bx + 9, by, 10, 6, Math.PI * 1.05, Math.PI * 1.85, 3.2, hex("#2c4a56"), 0.9);
}
stroke([[842, 86], [842, 372]], 9, hex("#e8dcc0"));
stroke([[732, 228], [952, 228]], 9, hex("#e8dcc0"));
stroke([[732, 86], [952, 86], [952, 372], [732, 372]], 5, INK, 0.8, true);
// curtains
for (const side of [0, 1]) {
  const x0 = side ? 952 : 716, dir = side ? -1 : 1;
  const pts = cat(
    bez([x0, 58], [x0 + dir * 58, 66], [x0 + dir * 44, 180], [x0 + dir * 52, 300]),
    bez([x0 + dir * 52, 300], [x0 + dir * 30, 360], [x0 + dir * 18, 388], [x0, 396]),
  );
  shape(pts, hex("#c96a3e"), 5);
  for (let f = 0; f < 7; f++)
    stroke(bez([x0 + dir * (6 + f * 8), 70], [x0 + dir * (10 + f * 7), 190], [x0 + dir * (9 + f * 7), 300], [x0 + dir * (5 + f * 6), 384], 20), 3.6, f % 2 ? SOFA_D : hex("#e08a5c"), 0.7);
}
stroke([[700, 56], [984, 56]], 8, hex("#6b4226"));
stamp(700, 56, 11, hex("#8a5a2b")); stamp(984, 56, 11, hex("#8a5a2b"));
// floor lamp left, shade glowing above sofa arm
stroke([[206, 640], [206, 392]], 9, hex("#4a3421"));
ellipse(206, 648, 40, 11, hex("#4a3421"));
ellipse(206, 330, 86, 66, hex("#ffd964"), 0.22);
shape([[160, 392], [252, 392], [232, 300], [180, 300]], hex("#f2c14e"), 6);
stroke([[168, 362], [244, 362]], 5, hex("#d99a26"), 0.9);
stamp(206, 292, 8, hex("#8a5a2b"));
// plant right corner
shape([[896, 640], [972, 640], [958, 556], [910, 556]], hex("#b5542f"), 6);
rect(904, 540, 60, 20, hex("#93401f"));
for (let i = 0; i < 17; i++) {
  const a = -Math.PI / 2 + rr(-0.95, 0.95), l = rr(90, 178);
  const ex = 934 + Math.cos(a) * l, ey = 548 + Math.sin(a) * l;
  const mx = 934 + Math.cos(a) * l * 0.55 + rr(-16, 16), my = 548 + Math.sin(a) * l * 0.55;
  stroke(bez([934, 548], [mx, my], [mx, my], [ex, ey], 16), 7, LEAF_D);
  ellipse(ex, ey, rr(17, 27), rr(9, 14), i % 2 ? LEAF : hex("#4c9455"), 1, a + 0.5);
}

/* ============================== SOFA ============================== */
ellipse(512, 716, 452, 42, hex("#000000"), 0.18); // ground shadow
// legs
for (const lx of [168, 828]) { rect(lx, 676, 26, 52, hex("#5a3a20")); stroke([[lx, 676], [lx, 728], [lx + 26, 728], [lx + 26, 676]], 4, INK, 0.8); }
// backrest
rrect(118, 318, 788, 300, 74, SOFA, 7);
rrect(142, 338, 740, 262, 60, SOFA_L, 0, 0.55);
// back cushions (left/right) with tuft buttons + stitching
for (const cx of [318, 706]) {
  rrect(cx - 168, 344, 336, 238, 52, SOFA, 6);
  rrect(cx - 146, 362, 292, 202, 44, SOFA_L, 0, 0.5);
  dashStroke([[cx - 146, 388], [cx - 146, 540], [cx + 146, 540], [cx + 146, 388]], 3.4, CREAM, 13, 9, 0.55);
  for (const [bx, by] of [[-82, 420], [0, 404], [82, 420], [-82, 500], [0, 516], [82, 500]] as Pt[]) {
    stamp(cx + bx, by, 8, SOFA_D); stamp(cx + bx - 2, by - 2, 3, SOFA_L);
    arc(cx + bx, by, 17, 13, 0.4, 2.7, 3, SOFA_D, 0.7);
  }
}
speckles(140, 340, 740, 260, 1500, SOFA_D, 0.28, 2.2);
speckles(140, 340, 740, 260, 700, hex("#e08a5c"), 0.3, 2);
// woven crosshatch on the back cushions (short dashes kept inside the cushion)
for (const cx of [318, 706])
  for (let gy = 372; gy < 548; gy += 24)
    for (let gx = cx - 138; gx < cx + 126; gx += 24) {
      stroke([[gx, gy], [gx + 15, gy + 15]], 2.4, SOFA_D, 0.22);
      stroke([[gx + 15, gy], [gx, gy + 15]], 2.4, hex("#e08a5c"), 0.18);
    }
// arms (big scrolls)
for (const side of [0, 1]) {
  const ax = side ? 782 : 62;
  rrect(ax, 452, 180, 262, 66, SOFA, 7);
  ellipse(ax + 90, 478, 86, 52, SOFA_L);
  arc(ax + 90, 478, 86, 52, Math.PI, Math.PI * 2, 6, INK, 0.85);
  arc(ax + 90, 486, 52, 30, Math.PI * 0.9, Math.PI * 2.05, 5, SOFA_D, 0.9);
  arc(ax + 90, 492, 26, 16, Math.PI * 0.8, Math.PI * 2.1, 4.5, SOFA_D, 0.9);
  dashStroke([[ax + 26, 540], [ax + 26, 680]], 3.4, CREAM, 13, 9, 0.5);
  speckles(ax + 14, 470, 150, 230, 420, SOFA_D, 0.28, 2.2);
  for (let gy = 548; gy < 688; gy += 24)
    for (let gx = ax + 22; gx < ax + 146; gx += 24) {
      stroke([[gx, gy], [gx + 14, gy + 14]], 2.4, SOFA_D, 0.24);
      stroke([[gx + 14, gy], [gx, gy + 14]], 2.4, hex("#e08a5c"), 0.18);
    }
}
// seat base + surviving seat cushions, MISSING middle cushion (bare slats + spring)
rrect(196, 580, 632, 128, 34, SOFA_D, 7);
for (const cx of [322, 702]) {
  rrect(cx - 128, 556, 256, 92, 30, SOFA_L, 6);
  rrect(cx - 108, 568, 216, 54, 24, hex("#d97b4a"), 0, 0.55);
  dashStroke([[cx - 108, 596], [cx + 108, 596]], 3.4, CREAM, 13, 9, 0.6);
  speckles(cx - 120, 564, 240, 76, 320, SOFA_D, 0.35, 2.2);
}
// the empty slot: wooden slats, a sprung spring, stray fluff
rect(452, 566, 120, 76, hex("#6b4226"));
for (let i = 0; i < 4; i++) rect(458 + i * 30, 570, 20, 68, hex("#8a5a2b"));
stroke([[452, 566], [572, 566], [572, 642], [452, 642]], 5, INK, 0.9, true);
{
  const spring: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    spring.push([512 + Math.sin(t * Math.PI * 7) * 20, 640 - t * 62]);
  }
  stroke(spring, 5, hex("#9aa7b1"));
  stroke(spring, 2, hex("#5f6d78"));
}
puff(478, 560, 24); puff(548, 556, 20);
// throw pillows: teal patterned left (askew), mustard right (fallen against arm)
{
  const pts = blobPts(268, 512, 86, 80, 0.05, 20).map(([x, y]): Pt => {
    const dx = x - 268, dy = y - 512, a = -0.32;
    return [268 + dx * Math.cos(a) - dy * Math.sin(a), 512 + dx * Math.sin(a) + dy * Math.cos(a)];
  });
  shape(pts, hex("#2f6a66"), 6);
  for (let i = 0; i < 30; i++) stamp(rr(210, 326), rr(456, 566), 5, hex("#e0a83c"), 0.85);
  for (let i = 0; i < 20; i++) stamp(rr(214, 322), rr(460, 562), 3, CREAM, 0.7);
  stamp(268, 512, 9, hex("#1e4441"));
}
{
  const pts = blobPts(762, 540, 80, 74, 0.05, 20).map(([x, y]): Pt => {
    const dx = x - 762, dy = y - 540, a = 0.42;
    return [762 + dx * Math.cos(a) - dy * Math.sin(a), 540 + dx * Math.sin(a) + dy * Math.cos(a)];
  });
  shape(pts, hex("#e0a83c"), 6);
  arc(762, 540, 44, 40, 0, Math.PI * 2, 4, hex("#b97f1e"), 0.8);
  arc(762, 540, 62, 56, 0, Math.PI * 2, 3.4, hex("#b97f1e"), 0.6);
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2;
    stamp(762 + Math.cos(t) * 53, 540 + Math.sin(t) * 48, 3.6, hex("#fff3d6"), 0.85);
  }
  stamp(762, 540, 9, hex("#b97f1e"));
}
// fluff already colonising the sofa
puff(196, 452, 30); puff(838, 446, 34); puff(300, 586, 26); puff(724, 590, 24);
puff(150, 596, 22); puff(880, 600, 24);

/* ============================== EXPLODED CUSHION HALVES ============================== */
function cushionHalf(cx: number, cy: number, dir: number): void {
  // torn fabric shell, jagged edge facing the dog (dir = side of dog)
  const outer = cat(
    bez([cx - dir * 168, cy - 62], [cx - dir * 196, cy + 30], [cx - dir * 150, cy + 104], [cx - dir * 40, cy + 118]),
    bez([cx - dir * 40, cy + 118], [cx + dir * 60, cy + 126], [cx + dir * 128, cy + 96], [cx + dir * 138, cy + 44]),
  );
  const torn: Pt[] = [];
  const teeth = 9;
  for (let i = 0; i <= teeth; i++) {
    const t = i / teeth;
    const bx = cx + dir * 138 + (cx + dir * 96 - (cx + dir * 138)) * t;
    const by = cy + 44 + (cy - 96 - (cy + 44)) * t;
    torn.push([bx + dir * (i % 2 ? -26 : 14) + rr(-5, 5), by + rr(-6, 6)]);
  }
  const top = bez([cx + dir * 96, cy - 96], [cx + dir * 20, cy - 138], [cx - dir * 110, cy - 128], [cx - dir * 168, cy - 62]);
  const shell = cat(outer, torn, top);
  // thickness: darker underside offset below, then the top face
  shape(shell.map(([x, y]): Pt => [x, y + 20]), CUSH_D, 7);
  shape(shell, CUSH, 7);
  ellipse(cx - dir * 30, cy - 52, 118, 52, CUSH_L, 0.4, dir * 0.12);
  // inner lining near torn edge
  const lining = cat(
    torn.map(([x, y]): Pt => [x - dir * 34, y + 6]),
    [...torn].reverse(),
  );
  poly(lining, hex("#e9e2d0"), 0.95);
  stroke(torn, 5, INK, 0.9);
  // fabric pattern dots + shading + piping + burst seam with popped stitches
  speckles(cx - 160, cy - 110, 300, 210, 1300, CUSH_D, 0.4, 2.4);
  speckles(cx - 160, cy - 110, 300, 210, 700, CUSH_L, 0.45, 2.2);
  for (let gy = cy - 96; gy < cy + 104; gy += 22)
    for (let gx = cx - 152; gx < cx + 128; gx += 22) {
      const u = (gx - cx) / 168, v = (gy - cy) / 118;
      if (u * u + v * v < 0.86) stroke([[gx, gy], [gx + 13, gy + 13]], 2.2, CUSH_D, 0.3);
    }
  for (let i = 0; i < 40; i++) {
    const gx = cx - 144 + (i % 7) * 46 + rr(-7, 7), gy = cy - 88 + ((i / 7) | 0) * 44 + rr(-7, 7);
    if (Math.abs(gx - cx) < 150) { stamp(gx, gy, 6, CUSH_L, 0.8); stamp(gx, gy, 2.6, CREAM, 0.9); }
  }
  const seam = bez([cx - dir * 150, cy - 74], [cx - dir * 96, cy + 26], [cx + dir * 30, cy + 58], [cx + dir * 118, cy - 6], 30);
  dashStroke(seam, 4.5, CREAM, 15, 10, 0.95);
  // popped stitch crosses along the burst part of the seam
  for (let i = 16; i < seam.length; i += 4) {
    const [sx, sy] = seam[i];
    stroke([[sx - 9, sy - 9], [sx + 9, sy + 9]], 4, hex("#f2c14e"));
    stroke([[sx - 9, sy + 9], [sx + 9, sy - 9]], 4, hex("#f2c14e"));
  }
  // loose threads curling out of the tear
  for (let i = 0; i < 5; i++) {
    const [tx, ty] = torn[1 + ((rnd() * (teeth - 1)) | 0)];
    const ex = tx + dir * rr(40, 86), ey = ty + rr(-46, 30);
    stroke(bez([tx, ty], [tx + dir * 30, ty - 26], [ex - dir * 24, ey + 22], [ex, ey], 18), 3.2, hex("#f2c14e"), 0.95);
    stamp(ex, ey, 3.4, hex("#f2c14e"));
  }
  // stuffing spilling from the tear
  puff(cx + dir * 128, cy - 30, 40);
  puff(cx + dir * 148, cy + 42, 46);
  puff(cx + dir * 104, cy + 88, 38);
}
// (halves are drawn after the dog so the torn shells flank him in front)

/* ============================== FLUFF FIELD (behind dog) ============================== */
ellipse(512, 902, 360, 74, hex("#000000"), 0.16);
for (let i = 0; i < 42; i++) {
  const a = rr(0, Math.PI * 2), rad = Math.sqrt(rnd());
  puff(512 + Math.cos(a) * 330 * rad, 856 + Math.sin(a) * 78 * rad, rr(30, 58));
}
puff(150, 902, 52); puff(874, 902, 54); puff(96, 806, 36); puff(930, 800, 38);
puff(210, 716, 30); puff(816, 712, 30);

/* ============================== THE DOG ============================== */
// tail: big feathery plume sweeping right, tip up like a flag of innocence
{
  const tail = cat(
    bez([668, 812], [782, 806], [862, 724], [876, 612]),
    bez([876, 612], [882, 540], [840, 500], [800, 536]),
    bez([800, 536], [764, 570], [772, 640], [734, 700]),
    bez([734, 700], [702, 748], [664, 782], [668, 812]),
  );
  shape(tail, GOLD, 7);
  const tailIn = cat(
    bez([702, 788], [792, 774], [842, 700], [848, 614]),
    bez([848, 614], [850, 562], [826, 542], [804, 570]),
    bez([804, 570], [784, 602], [790, 656], [756, 708]),
    bez([756, 708], [730, 746], [702, 768], [702, 788]),
  );
  poly(tailIn, GOLD_L, 0.9);
  // feathery fringe along the outer edge
  for (let i = 0; i < 9; i++) {
    const t = i / 8, fx = 876 - t * 60, fy = 620 + t * 150;
    stroke(bez([fx - 26, fy], [fx + 6, fy + 8], [fx + 10, fy + 22], [fx - 14, fy + 34], 10), 5, GOLD_D, 0.8);
  }
  furStrokes(806, 668, 52, 104, 60, GOLD_D, 34, -0.7);
  furStrokes(806, 668, 44, 94, 34, GOLD_XL, 30, -0.7);
  // wag motion arcs
  arc(856, 600, 74, 96, -1.15, -0.25, 6, INK, 0.55);
  arc(856, 600, 104, 128, -1.05, -0.35, 6, INK, 0.35);
}
// haunches
for (const side of [0, 1]) {
  const hx = side ? 676 : 348;
  ellipse(hx, 762, 118, 138, GOLD, 1, side ? -0.28 : 0.28);
  arc(hx, 762, 118, 138, side ? -1.5 : 1.65, side ? 1.75 : 4.75, 7, INK, 0.9);
  furStrokes(hx, 770, 86, 104, 52, GOLD_D, 30, 1.5);
  furStrokes(hx, 750, 76, 92, 26, GOLD_L, 26, 1.5);
  // hind paw peeking out at the side, toes up
  ellipse(side ? 742 : 282, 884, 66, 36, GOLD_L, 1, side ? -0.2 : 0.2);
  arc(side ? 742 : 282, 884, 66, 36, 0.15, Math.PI - 0.15, 6, INK, 0.9);
  for (let tI = -1; tI <= 1; tI++)
    stroke([[ (side ? 742 : 282) + tI * 30, 862], [(side ? 742 : 282) + tI * 34, 886]], 4.5, GOLD_DD, 0.9);
}
// body: proud chest, tapered waist
{
  const body = cat(
    bez([404, 486], [356, 610], [344, 760], [386, 862]),
    bez([386, 862], [452, 892], [572, 892], [638, 862]),
    bez([638, 862], [680, 760], [668, 610], [620, 486]),
    bez([620, 486], [556, 448], [468, 448], [404, 486]),
  );
  shape(body, GOLD, 7);
  // side shading
  poly(cat(bez([404, 486], [356, 610], [344, 760], [386, 862]), bez([386, 862], [420, 876], [446, 880], [452, 862]), bez([452, 760], [446, 600], [452, 520], [452, 470]), bez([436, 472], [418, 478], [404, 486], [404, 486])), GOLD_D, 0.45);
  poly(cat(bez([620, 486], [668, 610], [680, 760], [638, 862]), bez([638, 862], [604, 876], [578, 880], [572, 862]), bez([572, 760], [578, 600], [572, 520], [572, 470]), bez([588, 472], [606, 478], [620, 486], [620, 486])), GOLD_D, 0.45);
  // cream chest bib with zigzag fur edge
  const bib: Pt[] = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14, a = Math.PI * (0.08 + t * 0.84);
    const jag = i % 2 ? 0.9 : 1.04;
    bib.push([512 + Math.cos(a + Math.PI) * 0 + Math.sin((t - 0.5) * 2.6) * 118 * jag, 540 + t * 310]);
  }
  const bibPts = cat(
    bez([452, 512], [430, 640], [448, 780], [512, 856]),
    bez([512, 856], [576, 780], [594, 640], [572, 512]),
    bez([572, 512], [540, 540], [484, 540], [452, 512]),
  );
  poly(bibPts, MUZZ, 0.96);
  furStrokes(512, 680, 66, 150, 170, hex("#e8c98d"), 30, 1.57);
  furStrokes(512, 640, 130, 190, 160, GOLD_D, 28, 1.5);
  furStrokes(512, 600, 140, 160, 56, GOLD_L, 26, 1.5);
  void bib;
}
// front legs planted proudly + paws on the fluff pile
for (const side of [0, 1]) {
  const lx = side ? 560 : 398;
  const leg = cat(
    bez([lx + 8, 630], [lx - 2, 720], [lx - 4, 800], [lx + 2, 848]),
    bez([lx + 2, 848], [lx + 22, 862], [lx + 46, 862], [lx + 64, 848]),
    bez([lx + 64, 848], [lx + 70, 800], [lx + 68, 720], [lx + 58, 630]),
    bez([lx + 58, 630], [lx + 40, 618], [lx + 24, 618], [lx + 8, 630]),
  );
  shape(leg, GOLD, 6);
  stroke(bez([lx + 16, 650], [lx + 10, 740], [lx + 12, 810], [lx + 16, 840], 18), 13, GOLD_L, 0.65);
  furStrokes(lx + 33, 740, 22, 92, 26, GOLD_D, 24, 1.57);
  ellipse(lx + 33, 852, 58, 37, GOLD_L);
  arc(lx + 33, 852, 58, 37, 0.1, Math.PI - 0.1, 6, INK, 0.95);
  for (let tI = -1; tI <= 1; tI++)
    stroke([[lx + 33 + tI * 27, 830], [lx + 33 + tI * 31, 860]], 4.5, GOLD_DD, 0.95);
}
// ears: long floppy, darker, behind head
for (const side of [0, 1]) {
  const dir = side ? 1 : -1;
  const ear = cat(
    bez([512 + dir * 118, 232], [512 + dir * 216, 252], [512 + dir * 238, 380], [512 + dir * 214, 500]),
    bez([512 + dir * 214, 500], [512 + dir * 196, 566], [512 + dir * 138, 578], [512 + dir * 118, 520]),
    bez([512 + dir * 118, 520], [512 + dir * 96, 430], [512 + dir * 98, 320], [512 + dir * 118, 232]),
  );
  shape(ear, GOLD_D, 7);
  const earIn = cat(
    bez([512 + dir * 140, 280], [512 + dir * 198, 306], [512 + dir * 206, 410], [512 + dir * 188, 496]),
    bez([512 + dir * 188, 496], [512 + dir * 172, 534], [512 + dir * 140, 532], [512 + dir * 132, 486]),
    bez([512 + dir * 132, 486], [512 + dir * 120, 400], [512 + dir * 124, 326], [512 + dir * 140, 280]),
  );
  poly(earIn, GOLD_DD, 0.55);
  furStrokes(512 + dir * 168, 410, 38, 130, 110, GOLD_DD, 36, 1.57);
  furStrokes(512 + dir * 168, 400, 34, 120, 54, GOLD_L, 32, 1.57);
}
// head
{
  const head = cat(
    bez([512, 188], [628, 188], [700, 262], [694, 372]),
    bez([694, 372], [690, 472], [618, 548], [512, 548]),
    bez([512, 548], [406, 548], [334, 472], [330, 372]),
    bez([330, 372], [324, 262], [396, 188], [512, 188]),
  );
  shape(head, GOLD, 7);
  ellipse(512, 268, 138, 82, GOLD_L, 0.85); // forehead light
  ellipse(392, 430, 62, 84, GOLD_L, 0.6, 0.3); // cheeks
  ellipse(632, 430, 62, 84, GOLD_L, 0.6, -0.3);
  furStrokes(512, 252, 130, 56, 84, GOLD_D, 24, 1.2);
  furStrokes(512, 330, 150, 120, 60, GOLD_D, 24, 1.45);
  furStrokes(384, 420, 40, 80, 30, GOLD_D, 26, 1.7);
  furStrokes(640, 420, 40, 80, 30, GOLD_D, 26, 1.45);
  // soft cheek fur tufts (short strokes, no hard zigzag)
  furStrokes(352, 470, 22, 60, 22, GOLD_D, 30, 1.9);
  furStrokes(672, 470, 22, 60, 22, GOLD_D, 30, 1.25);
}
// muzzle + nose + smug mouth
ellipse(512, 472, 112, 84, MUZZ);
arc(512, 472, 112, 84, 0.25, Math.PI - 0.25, 5, GOLD_D, 0.8);
ellipse(512, 500, 74, 46, hex("#fbeed2"), 0.9);
{
  const nose = cat(
    bez([512, 478], [478, 478], [458, 458], [462, 436]),
    bez([462, 436], [466, 414], [488, 404], [512, 404]),
    bez([512, 404], [536, 404], [558, 414], [562, 436]),
    bez([562, 436], [566, 458], [546, 478], [512, 478]),
  );
  shape(nose, hex("#3a2420"), 5);
  ellipse(488, 428, 17, 10, hex("#ffffff"), 0.85, -0.5);
  ellipse(486, 452, 9, 13, hex("#1d100c"), 0.9, 0.4);
  ellipse(538, 452, 9, 13, hex("#1d100c"), 0.9, -0.4);
}
stroke([[512, 478], [512, 498]], 5, INK, 0.9);
// smug asymmetric smile: calm, pleased with itself, denying everything
stroke(bez([512, 498], [486, 518], [452, 520], [438, 502], 20), 6, INK);
stroke(bez([512, 498], [544, 522], [584, 518], [592, 494], 20), 6.5, INK);
stroke(bez([592, 494], [598, 484], [598, 476], [592, 468], 10), 5, INK); // smirk hook
arc(512, 528, 34, 14, 0.3, Math.PI - 0.3, 4, GOLD_D, 0.8); // chin
for (const [fx, fy] of [[440, 470], [458, 486], [428, 488], [584, 470], [566, 486], [596, 488]] as Pt[])
  stamp(fx, fy, 3, GOLD_DD, 0.7);
// blush of innocence
ellipse(404, 452, 30, 17, hex("#e8906a"), 0.4, 0.25);
ellipse(620, 452, 30, 17, hex("#e8906a"), 0.4, -0.25);
// eyes: half-lidded, glancing sideways away from the crime scene
for (const side of [0, 1]) {
  const ex = side ? 588 : 436, ey = 356;
  ellipse(ex, ey, 37, 27, hex("#ffffff"));
  arc(ex, ey, 37, 27, 0, Math.PI * 2, 5, INK, 0.95);
  ellipse(ex - 13, ey + 3, 16, 19, hex("#4a2c14")); // pupil glancing left, away
  ellipse(ex - 13, ey + 3, 9, 12, hex("#1d100c"));
  stamp(ex - 18, ey - 4, 5, hex("#ffffff"));
  stamp(ex - 7, ey + 10, 2.6, hex("#ffffff"), 0.9);
  // heavy drooping upper lid = unshakeable calm
  poly(cat(
    bez([ex - 40, ey - 6], [ex - 18, ey - 34], [ex + 20, ey - 34], [ex + 40, ey - 4]),
    bez([ex + 40, ey - 4], [ex + 14, ey - 16], [ex - 16, ey - 16], [ex - 40, ey - 6]),
  ), GOLD_D);
  stroke(bez([ex - 40, ey - 5], [ex - 14, ey - 17], [ex + 16, ey - 17], [ex + 40, ey - 3], 20), 7, INK);
  stroke(bez([ex - 34, ey + 18], [ex, ey + 28], [ex + 34, ey + 18], [ex + 34, ey + 18], 16), 4, GOLD_DD, 0.8);
  // raised innocent brows, high and hopeful
  stroke(bez([ex - 42, ey - 62], [ex - 16, ey - 84], [ex + 22, ey - 84], [ex + 44, ey - 58], 20), 9, GOLD_DD);
  stroke(bez([ex - 42, ey - 62], [ex - 16, ey - 84], [ex + 22, ey - 84], [ex + 44, ey - 58], 20), 4, GOLD_D);
}
// collar + tag (paw print, no text)
{
  const collar = cat(
    bez([398, 520], [462, 562], [562, 562], [626, 520]),
    bez([626, 520], [632, 548], [624, 566], [606, 578]),
    bez([540, 612], [484, 612], [418, 578], [418, 578]),
    bez([400, 566], [392, 548], [398, 520], [398, 520]),
  );
  shape(collar, RED, 6);
  dashStroke(bez([408, 538], [470, 576], [554, 576], [616, 538], 24), 3.6, CREAM, 12, 8, 0.9);
  ellipse(512, 600, 27, 27, hex("#e0a83c"));
  arc(512, 600, 27, 27, 0, Math.PI * 2, 5, INK, 0.95);
  ellipse(512, 608, 10, 8, hex("#8a5a10"));
  for (const [tx, ty] of [[496, 594], [506, 588], [518, 588], [528, 594]] as Pt[]) ellipse(tx, ty, 4.4, 5.6, hex("#8a5a10"));
  stamp(500, 586, 5, hex("#ffffff"), 0.8);
}
// THE silent punchline: one fluff piece worn proudly on the head
puff(522, 192, 47);
puff(470, 206, 27);
puff(572, 204, 29);
stroke(bez([486, 150], [470, 122], [486, 104], [506, 116], 16), 4, FLUFF_D, 0.95); // stray curl
puff(700, 520, 26); // one on the shoulder too, for the road

/* ---- exploded cushion halves flanking the dog, torn edges toward him ---- */
cushionHalf(222, 778, 1);
cushionHalf(802, 778, -1);

/* ============================== FOREGROUND FLUFF + EVIDENCE ============================== */
// tufts overlapping paw bases (paws planted IN the pile)
puff(396, 908, 34); puff(512, 922, 44); puff(632, 908, 34);
puff(318, 916, 44); puff(706, 916, 44);
for (let i = 0; i < 32; i++) puff(rr(70, 954), rr(880, 986), rr(24, 50));
puff(64, 972, 62); puff(960, 972, 64); puff(180, 986, 54); puff(844, 986, 54);
// floating fluff in the air, all around, never over the face
const floaters: [number, number, number][] = [
  [150, 300, 26], [232, 196, 20], [312, 128, 16], [668, 120, 18], [760, 196, 24],
  [862, 300, 28], [120, 470, 30], [906, 470, 30], [196, 610, 24], [836, 616, 24],
  [352, 196, 15], [664, 250, 16], [272, 330, 18], [752, 340, 18], [108, 660, 22],
  [922, 676, 22], [420, 108, 14], [612, 96, 15], [180, 96, 15], [856, 110, 16],
];
for (const [fx, fy, fr] of floaters) puff(fx, fy, fr);
for (let i = 0; i < 68; i++) {
  const fx = rr(40, 984), fy = rr(60, 700);
  if (Math.abs(fx - 512) < 230 && fy > 150 && fy < 580) continue; // keep face clear
  puff(fx, fy, rr(9, 19));
}
// evidence: popped buttons, fabric scraps, tennis ball, chew bone
for (const [bx, by] of [[356, 946], [668, 952], [512, 972]] as Pt[]) {
  ellipse(bx, by, 17, 17, CUSH_D);
  arc(bx, by, 17, 17, 0, Math.PI * 2, 4.5, INK, 0.9);
  for (const [hx, hy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as Pt[]) stamp(bx + hx, by + hy, 3, hex("#1d2c38"));
}
poly([[120, 860], [196, 830], [210, 886], [146, 906]], CUSH, 1);
stroke([[120, 860], [196, 830], [210, 886], [146, 906]], 5, INK, 0.9, true);
dashStroke([[134, 862], [196, 844]], 3.4, CREAM, 11, 8, 0.9);
poly([[904, 852], [838, 880], [858, 928], [922, 902]], CUSH, 1);
stroke([[904, 852], [838, 880], [858, 928], [922, 902]], 5, INK, 0.9, true);
ellipse(104, 716, 38, 38, hex("#b8d93c"));
arc(104, 716, 38, 38, 0, Math.PI * 2, 6, INK, 0.9);
arc(79, 716, 27, 38, -1.2, 1.2, 6, hex("#ffffff"), 0.95);
arc(129, 716, 27, 38, Math.PI - 1.2, Math.PI + 1.2, 6, hex("#ffffff"), 0.95);
{
  // chew bone bottom right
  stroke([[796, 962], [884, 930]], 30, hex("#f3e3c2"));
  for (const [bx, by] of [[788, 950], [796, 976], [876, 916], [892, 942]] as Pt[]) ellipse(bx, by, 19, 19, hex("#f3e3c2"));
  stroke([[796, 962], [884, 930]], 3.5, hex("#d9c49a"), 0.9);
  arc(796, 962, 24, 24, 1.2, 4.4, 5, INK, 0.85);
  arc(884, 930, 24, 24, -1.9, 1.3, 5, INK, 0.85);
}
// soft vignette
for (let i = 0; i < 26; i++) {
  const t = i / 26;
  rect(0, 0, W, 4 + t * 2, hex("#1a0f08"), 0.012);
  rect(0, H - 4 - t * 2, W, 4 + t * 2, hex("#1a0f08"), 0.012);
  rect(0, 0, 4 + t * 2, H, hex("#1a0f08"), 0.012);
  rect(W - 4 - t * 2, 0, 4 + t * 2, H, hex("#1a0f08"), 0.012);
}

/* ============================== ENCODE PNG ============================== */
const raw = new Uint8Array(W * H * 3);
let gseed = 987654321;
const grain = (): number => {
  gseed = (Math.imul(gseed, 1103515245) + 12345) | 0;
  return ((gseed >>> 16) % 3) - 1;
};
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 3, g = grain();
    for (let ch = 0; ch < 3; ch++) {
      let sum = 0;
      for (let dy = 0; dy < S; dy++)
        for (let dx = 0; dx < S; dx++) sum += buf[((y * S + dy) * BW + x * S + dx) * 3 + ch];
      raw[o + ch] = Math.max(0, Math.min(255, Math.round(sum / (S * S)) + g));
    }
  }

const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crcIn = new Uint8Array(4 + data.length);
  crcIn.set(out.subarray(4, 8), 0); crcIn.set(data, 4);
  dv.setUint32(8 + data.length, crc32(crcIn));
  return out;
}
// per-row filter choice (None/Sub/Up/Paeth) by min sum of |signed byte|
const stride = W * 3;
const filtered = new Uint8Array(H * (stride + 1));
for (let y = 0; y < H; y++) {
  const rowOff = y * stride, outOff = y * (stride + 1);
  let bestType = 0, bestScore = Infinity;
  const cand = new Uint8Array(stride);
  let best = new Uint8Array(stride);
  for (const type of [0, 1, 2, 4]) {
    let score = 0;
    for (let i = 0; i < stride; i++) {
      const a = i >= 3 ? raw[rowOff + i - 3] : 0;
      const b = y > 0 ? raw[rowOff - stride + i] : 0;
      const c = y > 0 && i >= 3 ? raw[rowOff - stride + i - 3] : 0;
      let pred = 0;
      if (type === 1) pred = a;
      else if (type === 2) pred = b;
      else if (type === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        pred = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      const v = (raw[rowOff + i] - pred) & 0xff;
      cand[i] = v;
      score += v < 128 ? v : 256 - v;
    }
    if (score < bestScore) { bestScore = score; bestType = type; best = new Uint8Array(cand); }
  }
  filtered[outOff] = bestType;
  filtered.set(best, outOff + 1);
}
const ihdr = new Uint8Array(13);
{
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, W); dv.setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
}
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  Buffer.from(chunk("IHDR", ihdr)),
  Buffer.from(chunk("IDAT", zlib.deflateSync(Buffer.from(filtered), { level: 9 }))),
  Buffer.from(chunk("IEND", new Uint8Array(0))),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "entry.png"), png);
console.log(`entry.png ${W}x${H} ${png.length} bytes -> ${outDir}`);
