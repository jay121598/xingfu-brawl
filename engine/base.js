export { $, FONT, GRAV, GROUND_Y, H, MW, PX0, RS, W, WORLD_W, bands, ctx, cv, mk, pcircle, ridge, rng };
// ================= 基本設定 =================
const W = 512;

const H = 288;

const GROUND_Y = 236;

const WORLD_W = 1100;

const GRAV = 900;

let MW;

let cv;

let ctx;

const RS = 2;

const $ = (s) => document.querySelector(s);

const FONT = '"Cubic11","DotGothic16","PingFang TC","Noto Sans TC",monospace';

function rng(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mk(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  return [c, g];
}

function pcircle(g, cx, cy, r, col) {
  g.fillStyle = col;
  for (let dy = -r; dy <= r; dy++) {
    const hw = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(Math.round(cx - hw), Math.round(cy + dy), hw * 2 + 1, 1);
  }
}

function bands(g, w, h, cols) {
  const n = cols.length,
    bh = h / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i];
    g.fillRect(0, Math.floor(i * bh), w, Math.ceil(bh) + 1);
  }
  for (let i = 1; i < n; i++) {
    const y = Math.floor(i * bh);
    g.fillStyle = cols[i];
    for (let x = 0; x < w; x += 2) g.fillRect(x, y - 1, 1, 1);
    g.fillStyle = cols[i - 1];
    for (let x = 1; x < w; x += 2) g.fillRect(x, y, 1, 1);
  }
}

function ridge(g, w, base, amp, col, seed) {
  const r = rng(seed),
    p1 = r() * 9,
    p2 = r() * 9,
    p3 = r() * 9;
  g.fillStyle = col;
  for (let x = 0; x < w; x++) {
    const h =
      amp *
      (0.55 +
        0.25 * Math.sin(x * 0.013 + p1) +
        0.15 * Math.sin(x * 0.041 + p2) +
        0.05 * Math.sin(x * 0.11 + p3));
    g.fillRect(x, Math.round(base - h), 1, Math.round(h) + H);
  }
}

function cloud(g, x, y, s) {
  pcircle(g, x, y, 6 * s, "#ffffff");
  pcircle(g, x + 8 * s, y - 3 * s, 8 * s, "#ffffff");
  pcircle(g, x + 18 * s, y, 6 * s, "#ffffff");
  g.fillStyle = "#d6ecfb";
  g.fillRect(x - 6 * s, y + 3 * s, 30 * s, 3 * s);
}
export function initEngineBase() {
  MW = W + Math.round((WORLD_W - W) * 0.5);
  cv = document.getElementById("game");
  ctx = cv.getContext("2d", { alpha: false });

  cv.width = W * RS;

  cv.height = H * RS;

  ctx.imageSmoothingEnabled = false;

  try {
    document.fonts &&
      ["11px Cubic11", "16px DotGothic16"].forEach((f) =>
        document.fonts.load(f, "興附亂鬥ABC123").catch(() => {}),
      );
  } catch (e) {}
}

const PX0 = Math.round((WORLD_W - W) / 2);
