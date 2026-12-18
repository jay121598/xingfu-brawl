import { session } from "../session.js";
import { FONT, GROUND_Y, H, W } from "../engine/base.js";
import { cx } from "./state.js";
import { lsGet, lsSet } from "../network/account.js";
export {
  COS,
  SHOP_CATS,
  SHOP_DEMO,
  SHOP_ITEMS,
  applyCos,
  cosFromProfile,
  cosSaveDemo,
  drawEmote,
  drawTitleTag,
  drawUltFx,
  emoteText,
  itemById,
  myCos,
  nameCol,
  ncolOf,
  skinPal,
};
// ---------- 金幣商店（造型／大招特效／稱號與名字顏色／勝利動作） ----------
const SHOP_DEMO = false;

let SHOP_ITEMS;

let SHOP_CATS;

let COS;

function cosLoadDemo() {
  const d = lsGet("xfb_cos_demo", null) || { owned: [], eq: {}, coins: 800 };
  COS.owned = new Set(d.owned);
  COS.eq = d.eq || {};
  COS.coins = d.coins;
}

function cosSaveDemo() {
  lsSet("xfb_cos_demo", { owned: [...COS.owned], eq: COS.eq, coins: COS.coins });
}

function cosFromProfile(p) {
  if (SHOP_DEMO) return;
  COS.owned = new Set(Array.isArray(p.items) ? p.items : []);
  COS.eq = p.equip && typeof p.equip === "object" ? p.equip : {};
  COS.coins = p.coins | 0;
}

function myCos() {
  const q = COS.eq || {},
    ok = (k) => (q[k] && COS.owned.has(k + ":" + q[k]) ? q[k] : null);
  return { skin: ok("skin"), fx: ok("fx"), title: ok("title"), ncol: ok("ncol"), emote: ok("emote") };
}

function itemById(id) {
  return SHOP_ITEMS.find((i) => i.id === id);
}

function ncolOf(id) {
  const it = itemById("ncol:" + id);
  return it ? it.col : null;
}
// 造型調色
let SKIN_RAMP;

function skinPal(c, st) {
  if (!st || !SKIN_RAMP[st] || !c) return c && c.pal;
  c._sk = c._sk || {};
  if (c._sk[st]) return c._sk[st];
  const R = SKIN_RAMP[st],
    o = {};
  for (const k in c.pal) {
    const v = c.pal[k];
    if (
      /skin|eye|mouth|teeth|lens|hair|blush/i.test(k) ||
      typeof v !== "string" ||
      v[0] !== "#" ||
      v.length < 7
    ) {
      o[k] = v;
      continue;
    }
    const r = parseInt(v.slice(1, 3), 16),
      g = parseInt(v.slice(3, 5), 16),
      b = parseInt(v.slice(5, 7), 16),
      L = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    o[k] = R[Math.max(0, Math.min(4, Math.round(L * 4.6)))];
  }
  return (c._sk[st] = o);
}

function applyCos(f, c) {
  if (!f || !c) return;
  f.skin = c.skin || null;
  f.ttl = c.title || null;
  f.ncol = c.ncol || null;
  f.ufxId = c.fx || null;
  f.emoId = c.emote || null;
  if (f.skin && f.char) f.pal = skinPal(f.char, f.skin);
}

function nameCol(e, t) {
  if (e && e.ncol) {
    const c = ncolOf(e.ncol);
    if (c === "rainbow") return "hsl(" + Math.floor(((t || 0) * 160) % 360) + ",100%,65%)";
    if (c) return c;
  }
  return e === (session.G && session.G.player) ? "#ffd23f" : "#fff";
}

function drawTitleTag(g, ttl, X, y) {
  g.font = "7px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const s = "「" + ttl + "」";
  g.fillStyle = "#000";
  g.fillText(s, X + 1, y + 1);
  g.fillStyle = "#ffcf73";
  g.fillText(s, X, y);
}
// 大招特效（由計時器決定畫面，連線時每台手機畫出來都一樣）
function drawUltFx(g, e, ox, t) {
  if (!(e.ufxT > 0) || !e.ufxId) return;
  const k = 1 - e.ufxT / 1.8,
    X = Math.round(cx(e) - ox),
    Y = Math.round(e.y),
    id = e.ufxId;
  g.save();
  if (id === "fire") {
    for (let b = 0; b < 4; b++) {
      const st = b * 0.32,
        q = (k * 1.8 - st) / 0.7;
      if (q < 0 || q > 1) continue;
      const bx = X + [-30, 26, -8, 40][b],
        by = Y - 40 - [10, 22, 34, 6][b],
        r = 4 + q * 26,
        cols = ["#ff5a5a", "#ffd23f", "#5fe0ff", "#ff8ac8"];
      g.globalAlpha = 1 - q;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        g.fillStyle = cols[(i + b) % 4];
        g.fillRect(Math.round(bx + Math.cos(a) * r), Math.round(by + Math.sin(a) * r + q * q * 8), 2, 2);
      }
      g.fillStyle = "#fff";
      if (q < 0.2) g.fillRect(bx - 2, by - 2, 4, 4);
    }
  } else if (id === "bolt") {
    const fl = [0, 0.28, 0.55];
    for (const s0 of fl) {
      const q = (k * 1.8 - s0) / 0.22;
      if (q < 0 || q > 1) continue;
      g.globalAlpha = 1 - q;
      if (q < 0.35) {
        g.fillStyle = "rgba(255,255,255,.35)";
        g.fillRect(0, 0, W, H);
      }
      let x = X + (((s0 * 97) % 30) - 15),
        y = 0;
      g.fillStyle = "#fff6a0";
      while (y < Y) {
        const nx = x + (((y * 13 + s0 * 50) % 17) - 8),
          ny = y + 10;
        for (let i = 0; i <= 10; i++) {
          g.fillRect(Math.round(x + ((nx - x) * i) / 10) - 1, Math.round(y + i), 3, 1);
        }
        x = nx;
        y = ny;
      }
      g.fillStyle = "#ffffff";
      g.fillRect(X - 6, Y - 4, 12, 4);
    }
  } else if (id === "petal" || id === "coin") {
    const n = id === "petal" ? 26 : 22;
    for (let i = 0; i < n; i++) {
      const sd = ((i * 73) % 97) / 97,
        px = X + (sd * 180 - 90) + Math.sin(k * 6 + i) * 8,
        py = -10 + ((k * 1.8 * (60 + sd * 50) + i * 29) % (GROUND_Y + 20));
      g.globalAlpha = Math.min(1, (1 - k) * 2.5);
      if (id === "petal") {
        g.fillStyle = i % 3 ? "#ffb0cc" : "#ffe4ee";
        g.fillRect(Math.round(px), Math.round(py), 3, 2);
        g.fillRect(Math.round(px) + 1, Math.round(py) + 2, 1, 1);
      } else {
        const w = Math.max(1, Math.round(Math.abs(Math.cos(k * 12 + i)) * 4));
        g.fillStyle = "#c8962a";
        g.fillRect(Math.round(px) - (w >> 1), Math.round(py), w, 5);
        g.fillStyle = "#ffd84a";
        g.fillRect(Math.round(px) - (w >> 1), Math.round(py), Math.max(1, w - 1), 4);
      }
    }
  }
  g.restore();
}
// 勝利動作
function emoteText(id, t) {
  const k = t * 6;
  return id === "67"
    ? [Math.floor(k) % 2 ? "6～" : "7～", "#c02a6a"]
    : id === "thumb"
      ? ["讚啦！", "#2a6a2a"]
      : id === "dance"
        ? ["♪ ～ ♫", "#7a3aa8"]
        : id === "taunt"
          ? ["就這？", "#c02a2a"]
          : null;
}

function drawEmote(g, e, ox, t, noTxt) {
  if (!(e.emoT > 0) || !e.emoId) return;
  const X = Math.round(cx(e) - ox),
    top = Math.round(e.y) - (e.name ? 22 : 12) - (e.ttl ? 9 : 0),
    id = e.emoId,
    k = t * 6;
  const bub = (txt0, col) => {
    if (noTxt) return;
    g.font = "9px " + FONT;
    const w = Math.ceil(g.measureText(txt0).width) + 10;
    g.fillStyle = "#14121f";
    g.fillRect(X - w / 2 - 1, top - 15, w + 2, 14);
    g.fillStyle = "#fff";
    g.fillRect(X - w / 2, top - 14, w, 12);
    g.fillRect(X - 2, top - 2, 4, 2);
    g.fillStyle = col;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(txt0, X, top - 8);
  };
  if (id === "67") {
    const up = Math.floor(k) % 2;
    g.fillStyle = (e.pal && e.pal.skin) || "#e8b58b";
    g.fillRect(X - 12, Math.round(e.y) + 8 - (up ? 6 : 0), 4, 4);
    g.fillRect(X + 8, Math.round(e.y) + 8 - (up ? 0 : 6), 4, 4);
    bub(up ? "6～" : "7～", "#c02a6a");
  } else if (id === "thumb") {
    const y = top - 26 + Math.round(Math.sin(t * 8) * 2);
    g.fillStyle = "#14121f";
    g.fillRect(X - 7, y, 14, 12);
    g.fillStyle = "#f2c49a";
    g.fillRect(X - 6, y + 4, 9, 7);
    g.fillRect(X - 3, y + 1, 3, 4);
    g.fillStyle = "#3a6ad8";
    g.fillRect(X + 3, y + 4, 3, 7);
    bub("讚啦！", "#2a6a2a");
  } else if (id === "dance") {
    bub("♪ ～ ♫", "#7a3aa8");
  } else if (id === "taunt") {
    bub("就這？", "#c02a2a");
  }
}
export function initGameCosmetics() {
  SHOP_ITEMS = [
    { id: "skin:gold", cat: "skin", name: "金色傳說", price: 300, desc: "全身衣服變成閃亮的金色" },
    { id: "skin:ice", cat: "skin", name: "冰霜", price: 150, desc: "冰藍色系，看起來很冷靜" },
    { id: "skin:shadow", cat: "skin", name: "暗影", price: 150, desc: "深紫色，像被黑霧附身" },
    { id: "skin:sakura", cat: "skin", name: "櫻花", price: 150, desc: "粉紅色系，春天限定感" },
    { id: "fx:fire", cat: "fx", name: "煙火大會", price: 200, desc: "放大招時頭上炸開煙火" },
    { id: "fx:bolt", cat: "fx", name: "雷霆萬鈞", price: 200, desc: "放大招時天降閃電" },
    { id: "fx:petal", cat: "fx", name: "櫻吹雪", price: 150, desc: "放大招時櫻花漫天飄落" },
    { id: "fx:coin", cat: "fx", name: "金幣雨", price: 250, desc: "放大招時下起金幣雨" },
    { id: "title:地理大師", cat: "title", name: "地理大師", price: 80 },
    { id: "title:Bao粉", cat: "title", name: "Bao粉", price: 80 },
    { id: "title:作文高手", cat: "title", name: "作文高手", price: 80 },
    { id: "title:公民之光", cat: "title", name: "公民之光", price: 80 },
    { id: "title:體育健將", cat: "title", name: "體育健將", price: 80 },
    { id: "title:經濟學人", cat: "title", name: "經濟學人", price: 80 },
    { id: "title:貓奴", cat: "title", name: "貓奴", price: 120 },
    { id: "title:興附傳說", cat: "title", name: "興附傳說", price: 200 },
    { id: "ncol:gold", cat: "ncol", name: "金色", price: 100, col: "#ffd23f" },
    { id: "ncol:pink", cat: "ncol", name: "粉紅", price: 100, col: "#ff8ac8" },
    { id: "ncol:cyan", cat: "ncol", name: "青藍", price: 100, col: "#5fe0ff" },
    { id: "ncol:red", cat: "ncol", name: "火紅", price: 100, col: "#ff5a5a" },
    { id: "ncol:rainbow", cat: "ncol", name: "彩虹", price: 300, col: "rainbow" },
    { id: "emote:67", cat: "emote", name: "6～7～", price: 150, desc: "勝利時雙手上下比 67" },
    { id: "emote:thumb", cat: "emote", name: "讚啦！", price: 100, desc: "勝利時比一個大大的讚" },
    { id: "emote:dance", cat: "emote", name: "勝利之舞", price: 150, desc: "勝利時原地跳舞轉圈" },
    { id: "emote:taunt", cat: "emote", name: "就這？", price: 150, desc: "勝利時嘲諷一下對手" },
  ];
  SHOP_CATS = [
    ["skin", "角色造型"],
    ["fx", "大招特效"],
    ["title", "稱號"],
    ["ncol", "名字顏色"],
    ["emote", "勝利動作"],
  ];
  COS = { owned: new Set(), eq: {}, coins: 0 };

  if (SHOP_DEMO) cosLoadDemo();
  SKIN_RAMP = {
    gold: ["#3a2600", "#8a6410", "#d4a51c", "#ffd84a", "#fff2a8"],
    ice: ["#0f2a44", "#2a6a9a", "#58b4e0", "#a8e4ff", "#eafaff"],
    shadow: ["#120a1c", "#2a1640", "#4a2a6e", "#7a4aa8", "#b48ae0"],
    sakura: ["#5a1a34", "#a83a6a", "#e66a9a", "#ffa8c8", "#ffe4ee"],
  };
}
