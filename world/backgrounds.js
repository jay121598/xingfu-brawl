import { FONT, GROUND_Y, H, MW, W, WORLD_W, bands, mk, pcircle, ridge, rng } from "../engine/base.js";
export { BG };
// ================= 背景：興附校園 =================
function buildSchool() {
  // ---- 天空（晴天） ----
  const [far, f] = mk(W, H);
  bands(f, W, H, ["#2f7fd6", "#3c8ee0", "#4d9de8", "#62adef", "#7cbdf4", "#98cdf7", "#b6dcf9"]);
  pcircle(f, 250, 62, 14, "#fff3b8");
  pcircle(f, 250, 62, 10, "#fffbe8");
  const cl = (x, y, s) => {
    pcircle(f, x, y, 7 * s, "#ffffff");
    pcircle(f, x + 10 * s, y - 3 * s, 9 * s, "#ffffff");
    pcircle(f, x + 22 * s, y, 7 * s, "#ffffff");
    f.fillStyle = "#d6ebfa";
    f.fillRect(x - 7 * s, y + 4 * s, 36 * s, 2 * s);
  };
  cl(40, 40, 1);
  cl(200, 26, 1.2);
  cl(380, 52, 1);
  cl(470, 30, 0.8);

  // ---- 教學大樓（正立面、完全平面） ----
  const [mid, m] = mk(MW, H);
  const r = rng(17);
  const BR = "#c4683a",
    BRD = "#a9552d",
    BRL = "#d27a4a",
    BE = "#ddd0b0",
    BED = "#c2b591",
    BEL = "#ece3cb",
    GL = "#3e4c58",
    GLL = "#7d93a3",
    WF = "#f2efe6",
    ARC = "#2f2a27";
  const roofY = 106,
    floorH = 26,
    arcTop = 190,
    bot = 226;
  const brick = (x, y, w, h) => {
    m.fillStyle = BR;
    m.fillRect(x, y, w, h);
    for (let yy = y; yy < y + h; yy += 3) {
      m.fillStyle = BRD;
      m.fillRect(x, yy + 2, w, 1);
      for (let xx = x + (((yy - y) / 3) % 2 ? 0 : 3); xx < x + w; xx += 6) m.fillRect(xx, yy, 1, 2);
    }
    for (let i = 0; i < (w * h) / 90; i++) {
      m.fillStyle = BRL;
      m.fillRect(x + Math.floor(r() * w), y + Math.floor(r() * h), 2, 1);
    }
  };
  const win = (x, y, w, h, ac) => {
    m.fillStyle = WF;
    m.fillRect(x - 1, y - 1, w + 2, h + 2);
    m.fillStyle = GL;
    m.fillRect(x, y, w, h);
    m.fillStyle = GLL;
    m.fillRect(x, y, w, Math.floor(h / 3));
    m.fillStyle = WF;
    m.fillRect(x + Math.floor(w / 2), y, 1, h);
    m.fillRect(x, y + Math.floor(h / 2), w, 1);
    m.fillStyle = BED;
    m.fillRect(x - 2, y + h + 1, w + 4, 1);
    if (ac) {
      m.fillStyle = "#f4f4f4";
      m.fillRect(x + w + 2, y + h - 7, 6, 5);
      m.fillStyle = "#bdbdbd";
      m.fillRect(x + w + 3, y + h - 6, 4, 1);
      m.fillRect(x + w + 3, y + h - 4, 4, 1);
    }
  };
  // 建築分段：[起點, 寬度, 種類]  brick=紅磚翼、tower=米色樓梯塔、center=中央大樓
  const segs = [
    [0, 150, "brick"],
    [150, 34, "tower"],
    [184, 150, "brick"],
    [334, 70, "center"],
    [404, 150, "brick"],
    [554, 34, "tower"],
    [588, 150, "brick"],
    [738, 68, "brick"],
  ];
  for (const [x0, w, k] of segs) {
    if (k === "brick") {
      brick(x0, roofY, w, arcTop - roofY);
      m.fillStyle = BE;
      m.fillRect(x0, roofY - 6, w, 6);
      m.fillStyle = BEL;
      m.fillRect(x0, roofY - 6, w, 1);
      m.fillStyle = BED;
      m.fillRect(x0, roofY - 1, w, 1);
      for (let fl = 0; fl < 3; fl++) {
        const fy = roofY + fl * floorH;
        if (fl > 0) {
          m.fillStyle = BE;
          m.fillRect(x0, fy - 2, w, 3);
          m.fillStyle = BED;
          m.fillRect(x0, fy + 1, w, 1);
        }
        for (let x = x0 + 8; x + 18 < x0 + w - 4; x += 34) {
          win(x, fy + 7, 16, 12, r() < 0.55);
          if (x + 34 + 18 < x0 + w - 4) {
          }
        }
      }
      m.fillStyle = BE;
      m.fillRect(x0, roofY, 3, arcTop - roofY);
      m.fillRect(x0 + w - 3, roofY, 3, arcTop - roofY);
    } else if (k === "tower") {
      m.fillStyle = BE;
      m.fillRect(x0, roofY - 24, w, arcTop - roofY + 24);
      m.fillStyle = BED;
      m.fillRect(x0 + w - 3, roofY - 24, 3, arcTop - roofY + 24);
      m.fillStyle = BEL;
      m.fillRect(x0, roofY - 24, w, 2);
      m.fillStyle = "#b9ab88";
      m.fillRect(x0 - 2, roofY - 27, w + 4, 3);
      for (let fl = 0; fl < 4; fl++) {
        const fy = roofY - 18 + fl * floorH;
        m.fillStyle = GL;
        m.fillRect(x0 + 10, fy + 4, w - 20, 14);
        m.fillStyle = GLL;
        m.fillRect(x0 + 10, fy + 4, w - 20, 4);
        m.fillStyle = WF;
        m.fillRect(x0 + Math.floor(w / 2), fy + 4, 1, 14);
      }
    } else {
      m.fillStyle = BE;
      m.fillRect(x0, roofY - 40, w, arcTop - roofY + 40);
      m.fillStyle = BED;
      m.fillRect(x0 + w - 3, roofY - 40, 3, arcTop - roofY + 40);
      m.fillStyle = BEL;
      m.fillRect(x0, roofY - 40, w, 2);
      m.fillStyle = "#b9ab88";
      m.fillRect(x0 - 3, roofY - 44, w + 6, 4);
      m.fillStyle = BE;
      m.fillRect(x0 + 14, roofY - 56, w - 28, 12);
      m.fillStyle = BED;
      m.fillRect(x0 + 14, roofY - 56, w - 28, 2);
      m.fillStyle = BEL;
      m.fillRect(x0 + 6, roofY - 30, w - 12, 16);
      m.fillStyle = "#2f55a8";
      m.font = "11px " + FONT;
      m.textAlign = "center";
      m.textBaseline = "middle";
      m.fillText("興大附中", x0 + w / 2, roofY - 22);
      for (let fl = 0; fl < 3; fl++) {
        const fy = roofY + fl * floorH;
        for (let x = x0 + 8; x + 14 < x0 + w - 6; x += 20) win(x, fy + 6, 12, 14, false);
      }
    }
  }
  // 一樓拱廊（米色牆＋深色拱門）
  m.fillStyle = BE;
  m.fillRect(0, arcTop, MW, bot - arcTop);
  m.fillStyle = BEL;
  m.fillRect(0, arcTop, MW, 2);
  m.fillStyle = BED;
  m.fillRect(0, arcTop + 2, MW, 1);
  for (let x = 6; x < MW - 20; x += 30) {
    const aw = 20,
      ah = bot - arcTop - 6,
      ax = x,
      ay = arcTop + 6;
    m.fillStyle = ARC;
    m.fillRect(ax, ay + 6, aw, ah - 6);
    for (let i = 0; i < 6; i++) {
      const hw = Math.round(((Math.sqrt(Math.max(0, 36 - (6 - i) * (6 - i))) / 6) * aw) / 2);
      m.fillRect(ax + aw / 2 - hw, ay + i, hw * 2, 1);
    }
    m.fillStyle = "#4a423c";
    m.fillRect(ax + 2, ay + ah - 4, aw - 4, 4);
    m.fillStyle = BED;
    m.fillRect(ax - 2, ay + 6, 1, ah - 6);
    m.fillRect(ax + aw + 1, ay + 6, 1, ah - 6);
  }
  m.fillStyle = "#9a9a9a";
  m.fillRect(0, bot - 1, MW, 1);
  // 棕櫚樹
  const palm = (x, h) => {
    for (let y = 0; y < h; y++) {
      m.fillStyle = y % 5 === 0 ? "#6d6458" : "#8a7f70";
      m.fillRect(x + Math.round(Math.sin(y * 0.05) * 1), bot + 8 - y, 3, 1);
    }
    const tx = x + 1,
      ty = bot + 8 - h;
    const fr = [
      [-14, -4],
      [-12, 4],
      [-6, 8],
      [6, 8],
      [12, 4],
      [14, -4],
      [-8, -8],
      [8, -8],
      [0, -10],
    ];
    for (const [dx, dy] of fr) {
      const n = Math.max(Math.abs(dx), Math.abs(dy));
      for (let i = 0; i <= n; i++) {
        const k = i / n,
          xx = Math.round(tx + dx * k),
          yy = Math.round(ty + dy * k + (dy >= 0 ? k * k * 4 : k * k * 3));
        m.fillStyle = i % 3 === 0 ? "#2f6b2f" : "#3f8a3a";
        m.fillRect(xx, yy, 2, 2);
      }
    }
    m.fillStyle = "#4f9a44";
    m.fillRect(tx - 2, ty - 2, 5, 4);
  };
  for (let x = 24; x < MW; x += 58 + Math.floor(r() * 14)) palm(x, 46 + Math.floor(r() * 18));
  // 圍籬、球網柱、矮樹叢
  m.fillStyle = "#4f7a3a";
  m.fillRect(0, bot, MW, 10);
  for (let x = 0; x < MW; x += 4) {
    m.fillStyle = r() < 0.5 ? "#5f8f46" : "#3f6a30";
    m.fillRect(x, bot + Math.floor(r() * 3), 3, 2);
  }
  m.fillStyle = "#c9c9c9";
  for (let x = 0; x < MW; x += 8) m.fillRect(x, bot - 6, 1, 16);
  m.fillRect(0, bot - 6, MW, 1);

  // ---- 地面：紅色 PU 跑道＋綠色球場（平面） ----
  const [gr, gg] = mk(WORLD_W, H - GROUND_Y);
  const r2 = rng(23);
  gg.fillStyle = "#b14a36";
  gg.fillRect(0, 0, WORLD_W, H);
  gg.fillStyle = "#f4efe6";
  gg.fillRect(0, 0, WORLD_W, 2);
  gg.fillStyle = "#3c8a5c";
  gg.fillRect(0, 12, WORLD_W, 28);
  gg.fillStyle = "#f4f4f0";
  gg.fillRect(0, 12, WORLD_W, 1);
  gg.fillRect(0, 39, WORLD_W, 1);
  for (let x = 60; x < WORLD_W; x += 180) {
    gg.fillRect(x, 12, 1, 28);
    gg.fillRect(x + 90, 20, 1, 12);
    gg.fillRect(x + 60, 25, 60, 1);
  }
  for (let i = 0; i < 900; i++) {
    const y = Math.floor(r2() * (H - GROUND_Y));
    gg.fillStyle =
      y >= 12 && y < 40 ? (r2() < 0.5 ? "#367d53" : "#459866") : r2() < 0.5 ? "#9f4230" : "#c25a44";
    gg.fillRect(Math.floor(r2() * WORLD_W), y, 1, 1);
  }
  return { far, mid, ground: gr, plat: ["#8a5a2b", "#c08a4c", "#3b2616"] };
}
// ================= 背景：大里杙（領域） =================
function buildDali() {
  const [far, f] = mk(W, H);
  bands(f, W, H, ["#24183f", "#3d2560", "#61306e", "#8f3d6f", "#c25668", "#e57d5a", "#f6a95a"]);
  pcircle(f, 370, 176, 30, "#ffcf73");
  f.fillStyle = "#f6a95a";
  for (let i = 0; i < 5; i++) f.fillRect(330, 168 + i * 6, 80, 1 + (i >> 1));
  ridge(f, W, 200, 56, "#4a2a52", 8);
  ridge(f, W, 214, 34, "#2e1b3a", 9);
  f.fillStyle = "#1a1024";
  for (const [x, y] of [
    [90, 60],
    [104, 54],
    [118, 62],
    [260, 40],
    [272, 46],
  ]) {
    f.fillRect(x, y, 3, 1);
    f.fillRect(x + 3, y - 1, 3, 1);
    f.fillRect(x - 3, y - 1, 3, 1);
  }
  const [mid, m] = mk(MW, H);
  const r = rng(31);
  m.fillStyle = "#2b4a72";
  m.fillRect(0, 194, MW, GROUND_Y - 194);
  for (let i = 0; i < 260; i++) {
    m.fillStyle = r() < 0.6 ? "#4a6f99" : "#f2a65a";
    m.fillRect(Math.floor(r() * MW), 196 + Math.floor(r() * 38), 3 + Math.floor(r() * 6), 1);
  }
  for (let x = 10; x < MW; x += 74) {
    const hw = 58,
      top = 132 + Math.floor(r() * 10);
    m.fillStyle = "#9a4a33";
    m.fillRect(x, top, hw, 192 - top);
    m.fillStyle = "#7d3a28";
    for (let y = top + 2; y < 192; y += 3) {
      m.fillRect(x, y, hw, 1);
      for (let bx = x + ((y / 3) % 2 ? 0 : 3); bx < x + hw; bx += 6) m.fillRect(bx, y - 2, 1, 2);
    }
    m.fillStyle = "#2e2b36";
    m.fillRect(x - 5, top - 8, hw + 10, 8);
    m.fillStyle = "#45414f";
    m.fillRect(x - 5, top - 8, hw + 10, 2);
    m.fillRect(x - 7, top - 10, 3, 3);
    m.fillRect(x + hw + 4, top - 10, 3, 3);
    m.fillStyle = "#4a2c1a";
    m.fillRect(x + hw / 2 - 6, 170, 12, 22);
    m.fillStyle = "#e8c27a";
    m.fillRect(x + 6, 152, 12, 10);
    m.fillRect(x + hw - 18, 152, 12, 10);
    m.fillStyle = "#7d3a28";
    m.fillRect(x + 12, 152, 1, 10);
    m.fillRect(x + hw - 12, 152, 1, 10);
    m.fillRect(x + 6, 157, 12, 1);
    m.fillRect(x + hw - 18, 157, 12, 1);
    pcircle(m, x + 4, top + 8, 3, "#e03c31");
    m.fillStyle = "#ffd27a";
    m.fillRect(x + 4, top + 7, 1, 2);
    pcircle(m, x + hw - 4, top + 8, 3, "#e03c31");
    m.fillRect(x + hw - 4, top + 7, 1, 2);
  }
  m.fillStyle = "#6b6470";
  m.fillRect(0, 192, MW, 3);
  m.fillStyle = "#8a8494";
  m.fillRect(0, 192, MW, 1);
  const sx = Math.round(MW / 2) - 44;
  m.fillStyle = "#4a2c1a";
  m.fillRect(sx, 100, 4, 92);
  m.fillRect(sx + 84, 100, 4, 92);
  m.fillStyle = "#2e2b36";
  m.fillRect(sx - 8, 94, 104, 6);
  m.fillStyle = "#6b4423";
  m.fillRect(sx + 10, 104, 68, 22);
  m.fillStyle = "#c9a23f";
  m.fillRect(sx + 10, 104, 68, 1);
  m.fillRect(sx + 10, 125, 68, 1);
  m.fillStyle = "#f3d27a";
  m.font = "14px " + FONT;
  m.textAlign = "center";
  m.textBaseline = "middle";
  m.fillText("大里杙", sx + 44, 115);
  for (let x = 30; x < MW; x += 46) {
    m.fillStyle = "#5a3a22";
    m.fillRect(x, 200, 3, 30);
    m.fillStyle = "#8a6038";
    m.fillRect(x, 200, 3, 2);
    m.fillStyle = "#c9b28a";
    if (r() < 0.5) m.fillRect(x + 3, 206, 20, 1);
  }
  for (const bx of [180, 560]) {
    m.fillStyle = "#7a5230";
    m.fillRect(bx, 214, 40, 5);
    m.fillRect(bx + 3, 219, 34, 2);
    m.fillRect(bx - 3, 212, 4, 3);
    m.fillRect(bx + 39, 212, 4, 3);
    m.fillStyle = "#c9b28a";
    m.fillRect(bx + 12, 206, 14, 8);
    m.fillStyle = "#5a3a22";
    m.fillRect(bx + 18, 196, 1, 10);
  }
  const [gr, gg] = mk(WORLD_W, H - GROUND_Y);
  const r2 = rng(41);
  gg.fillStyle = "#5f5c68";
  gg.fillRect(0, 0, WORLD_W, H);
  gg.fillStyle = "#8a8794";
  gg.fillRect(0, 0, WORLD_W, 2);
  for (let y = 3; y < H - GROUND_Y; y += 7) {
    let x = -Math.floor(r2() * 10);
    while (x < WORLD_W) {
      const w = 10 + Math.floor(r2() * 10);
      gg.fillStyle = r2() < 0.5 ? "#6d6a77" : "#64616e";
      gg.fillRect(x + 1, y + 1, w - 1, 5);
      gg.fillStyle = "#46434f";
      gg.fillRect(x, y, 1, 7);
      gg.fillRect(x, y + 6, w, 1);
      x += w;
    }
  }
  return { far, mid, ground: gr, plat: ["#5a3a22", "#8a6038", "#2a1a10"] };
}

function buildPool() {
  const [far, f] = mk(W, H);
  f.fillStyle = "#d7ecf3";
  f.fillRect(0, 0, W, H);
  f.fillStyle = "#eef7fa";
  f.fillRect(0, 0, W, 26);
  for (let x = 0; x < W; x += 40) {
    f.fillStyle = "#c4dde6";
    f.fillRect(x, 0, 6, 26);
    f.fillStyle = "#ffffff";
    f.fillRect(x + 16, 22, 10, 3);
  }
  for (let x = 10; x < W; x += 62) {
    f.fillStyle = "#9fc3d0";
    f.fillRect(x, 40, 50, 92);
    f.fillStyle = "#8fd2f5";
    f.fillRect(x + 3, 43, 44, 86);
    f.fillStyle = "#b9e5fa";
    f.fillRect(x + 3, 43, 44, 30);
    f.fillStyle = "#9fc3d0";
    f.fillRect(x + 24, 43, 2, 86);
    f.fillRect(x + 3, 86, 44, 2);
    f.fillStyle = "#ffffff";
    f.fillRect(x + 6, 46, 6, 2);
  }
  f.fillStyle = "#bcd8e2";
  f.fillRect(0, 132, W, 6);
  const [mid, m] = mk(MW, H);
  const r = rng(55);
  for (let x = 0; x < MW; x += 26) {
    const cols = ["#e2443a", "#2a7fd0", "#f2c230", "#ffffff"];
    for (let i = 0; i < 4; i++) {
      m.fillStyle = cols[(x / 26 + i) % 4];
      const bx = x + i * 6;
      for (let k = 0; k < 5; k++) m.fillRect(bx + k / 2, 62 + k, 5 - k, 1);
    }
  }
  m.fillStyle = "#55636f";
  m.fillRect(0, 61, MW, 1);
  for (let i = 0; i < 5; i++) {
    m.fillStyle = i % 2 ? "#9aa8b4" : "#b3c0ca";
    m.fillRect(0, 148 + i * 10, MW, 10);
    m.fillStyle = "#7d8a96";
    m.fillRect(0, 157 + i * 10, MW, 1);
  }
  for (let x = 8; x < MW; x += 14) {
    if (r() < 0.35) {
      m.fillStyle = ["#e2443a", "#2a7fd0", "#f2c230", "#3aa05a"][Math.floor(r() * 4)];
      m.fillRect(x, 140 + Math.floor(r() * 4) * 10, 6, 8);
      m.fillStyle = "#f0c9a8";
      m.fillRect(x + 1, 136 + Math.floor(r() * 1), 4, 4);
    }
  }
  const sx = Math.round(MW / 2) - 40;
  m.fillStyle = "#1f4a7a";
  m.fillRect(sx, 96, 80, 26);
  m.fillStyle = "#ffffff";
  m.fillRect(sx + 2, 98, 76, 22);
  m.fillStyle = "#1f4a7a";
  m.font = "13px " + FONT;
  m.textAlign = "center";
  m.textBaseline = "middle";
  m.fillText("游 泳 池", sx + 40, 109);
  m.fillStyle = "#f4f8fa";
  m.fillRect(0, 198, MW, 26);
  for (let x = 0; x < MW; x += 10) {
    m.fillStyle = "#dbe6ec";
    m.fillRect(x, 198, 1, 26);
  }
  m.fillStyle = "#dbe6ec";
  m.fillRect(0, 210, MW, 1);
  m.fillStyle = "#1f6fb5";
  m.fillRect(0, 222, MW, 2);
  for (const lx of [120, 420, 700]) {
    m.fillStyle = "#c9d2d8";
    m.fillRect(lx, 186, 2, 38);
    m.fillRect(lx + 10, 186, 2, 38);
    m.fillRect(lx, 186, 12, 2);
    m.fillRect(lx + 2, 200, 8, 1);
    m.fillRect(lx + 2, 212, 8, 1);
  }
  const [gr, gg] = mk(WORLD_W, H - GROUND_Y);
  const r2 = rng(66);
  for (let y = 0; y < H - GROUND_Y; y++) {
    const k = y / (H - GROUND_Y);
    gg.fillStyle = k < 0.2 ? "#3aa2e0" : k < 0.5 ? "#2a88cc" : "#1d6fb3";
    gg.fillRect(0, y, WORLD_W, 1);
  }
  for (let x = 40; x < WORLD_W; x += 120) {
    gg.fillStyle = "#14508a";
    gg.fillRect(x, 24, 60, 3);
    gg.fillRect(x + 28, 14, 3, 22);
  }
  for (let i = 0; i < 500; i++) {
    gg.fillStyle = r2() < 0.5 ? "#5cc0f0" : "#7fd3f7";
    gg.fillRect(
      Math.floor(r2() * WORLD_W),
      Math.floor(r2() * (H - GROUND_Y)),
      2 + Math.floor(r2() * 4),
      1,
    );
  }
  return { far, mid, ground: gr, plat: ["#f4f4f4", "#ffffff", "#2a8ad0"] };
}

let BG;
export function initWorldBackgrounds() {
  BG = { school: buildSchool(), dali: buildDali(), pool: buildPool() };
}
