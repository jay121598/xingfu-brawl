import { drawRH } from "../game/rhythm.js";
import { session } from "../session.js";
import { FONT, H, W } from "../engine/base.js";
import { NET } from "../network/session.js";
import { cx } from "../game/state.js";
import { EN_MAX } from "../game/skills.js";
import { drawDummy, drawTeacher, enBar, hpBar, hpCol, pxPanel, txt } from "./characters.js";
import { drawCourt, drawCut } from "./specials.js";
import { STOCKS, TEAMCOL } from "../network/config.js";
import { p2pOpenTo } from "../network/transport.js";
import { ME } from "../network/account.js";
export {
  HUD2,
  banner2,
  card,
  comboFx,
  drawActor,
  drawOnlineHUD2,
  drawSoloHUD2,
  enBar2,
  lowHpFx,
  meMarker,
  pxBox,
};
// ===================== 新版對戰 UI（預覽） =====================
let HUD2;

function pxBox(g, x, y, w, h, fill, edge) {
  g.fillStyle = "#14121f";
  g.fillRect(x + 1, y - 1, w - 2, h + 2);
  g.fillRect(x - 1, y + 1, w + 2, h - 2);
  g.fillRect(x, y, w, h);
  g.fillStyle = edge || "#4a5cb0";
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.fillStyle = fill || "#27306a";
  g.fillRect(x + 2, y + 2, w - 4, h - 4);
}

function portrait(g, e, x, y, sz, col, face) {
  pxBox(g, x, y, sz, sz, "#1c2252", col);
  g.save();
  g.beginPath();
  g.rect(x + 2, y + 2, sz - 4, sz - 4);
  g.clip();
  g.fillStyle = "rgba(255,255,255,.08)";
  g.fillRect(x + 2, y + 2, sz - 4, (sz - 4) / 2);
  if (e && (e.char || e.kind === "dummy"))
    drawActor(
      g,
      e,
      x + sz / 2,
      y + Math.round(((e.scale ? 34 : e.h) || 34) * 1.25) + (e.kind === "dummy" ? -4 : 1),
      face || 1,
      1.25,
      { hurt: e.hurt > 0 ? e.hurt : 0 },
    );
  g.restore();
  if (e && (e.alive === false || e.out)) {
    g.fillStyle = "rgba(20,18,31,.7)";
    g.fillRect(x + 2, y + 2, sz - 4, sz - 4);
    txt(g, "KO", x + sz / 2, y + sz / 2 - 5, "#ff6a6a", 9, "center");
  }
}

function hpBar2(g, e, x, y, w, h) {
  const k = Math.max(0, Math.min(1, e.hp / e.maxHp));
  if (e._tk == null || k > e._tk) e._tk = k;
  if (session.G.t - (e._hitT || -9) > 0.45) e._tk = Math.max(k, e._tk - HUD2.dt * 0.55);
  if (k < (e._lk ?? k)) e._hitT = session.G.t;
  e._lk = k;
  g.fillStyle = "#14121f";
  g.fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle = "#151a44";
  g.fillRect(x, y, w, h);
  g.fillStyle = "#ffffff";
  g.fillRect(x, y, Math.round(w * e._tk), h);
  let col = hpCol(k);
  if (k <= 0.2 && k > 0 && Math.floor(session.G.t * 6) % 2) col = "#ff9a8a";
  g.fillStyle = col;
  g.fillRect(x, y, Math.round(w * k), h);
  g.fillStyle = "rgba(255,255,255,.4)";
  g.fillRect(x, y, Math.round(w * k), 1);
  g.fillStyle = "rgba(0,0,0,.25)";
  g.fillRect(x, y + h - 1, Math.round(w * k), 1);
  for (let i = 1; i < 10; i++) {
    g.fillStyle = "rgba(20,18,31,.35)";
    g.fillRect(x + Math.round((w * i) / 10), y, 1, h);
  }
  const hp = Math.max(0, Math.ceil(e.hp));
  g.font = "8px " + FONT;
  g.textBaseline = "middle";
  g.textAlign = "right";
  g.fillStyle = "#000";
  g.fillText(hp, x + w - 1, y + h / 2 + 1);
  g.fillStyle = "#fff";
  g.fillText(hp, x + w - 2, y + h / 2);
}

function enBar2(g, e, x, y, w, h) {
  const v = Math.max(0, Math.min(EN_MAX, e.en || 0)),
    k = v / EN_MAX,
    full = k >= 1,
    seg = 4,
    sw = (w - (seg - 1)) / seg;
  for (let i = 0; i < seg; i++) {
    const sx = Math.round(x + i * (sw + 1)),
      f = Math.max(0, Math.min(1, k * seg - i));
    g.fillStyle = "#14121f";
    g.fillRect(sx - 1, y - 1, Math.round(sw) + 2, h + 2);
    g.fillStyle = "#2a1838";
    g.fillRect(sx, y, Math.round(sw), h);
    g.fillStyle = full
      ? Math.floor(session.G.t * 8) % 2
        ? "#ffffff"
        : "#ff7ac0"
      : f >= 1
        ? "#ff7ac0"
        : "#c4508f";
    g.fillRect(sx, y, Math.round(sw * f), h);
    if (f > 0) {
      g.fillStyle = "rgba(255,255,255,.45)";
      g.fillRect(sx, y, Math.round(sw * f), 1);
    }
  }
  if (full) {
    g.globalAlpha = 0.55 + 0.45 * Math.sin(session.G.t * 10);
    g.fillStyle = "#ff7ac0";
    g.fillRect(x - 2, y - 2, w + 4, 1);
    g.fillRect(x - 2, y + h + 1, w + 4, 1);
    g.globalAlpha = 1;
  }
}

function stocks2(g, n, x, y, col, right) {
  for (let i = 0; i < STOCKS; i++) {
    const X = right ? x - i * 8 : x + i * 8,
      on = i < n;
    g.fillStyle = "#14121f";
    g.fillRect(X, y + 1, 7, 4);
    g.fillRect(X + 1, y, 2, 6);
    g.fillRect(X + 4, y, 2, 6);
    g.fillRect(X + 3, y + 5, 1, 2);
    g.fillStyle = on ? col : "#3a3550";
    g.fillRect(X + 1, y + 1, 2, 3);
    g.fillRect(X + 4, y + 1, 2, 3);
    g.fillRect(X + 2, y + 3, 3, 2);
    g.fillRect(X + 3, y + 5, 1, 1);
    if (on) {
      g.fillStyle = "rgba(255,255,255,.6)";
      g.fillRect(X + 1, y + 1, 1, 1);
    }
  }
}

function card(g, e, x, y, w, o) {
  const col = o.col,
    R = o.right,
    ps = 22;
  pxBox(g, x, y, w, 32, "#27306a", col);
  g.fillStyle = col;
  g.fillRect(x + 2, y + 2, w - 4, 1);
  const px = R ? x + w - ps - 3 : x + 3;
  portrait(g, e, px, y + 5, ps, col, R ? -1 : 1);
  const bx = R ? x + 4 : x + ps + 7,
    bw = w - ps - 12;
  txt(g, o.name, R ? bx + bw : bx, y + 4, o.me ? "#ffd23f" : "#ffffff", 8, R ? "right" : "left");
  const ultOk = e && (e.en || 0) >= EN_MAX && !e.out;
  if (ultOk) {
    o = Object.assign({}, o, { tag: "大招 OK" });
    o.tagCol = Math.floor(session.G.t * 6) % 2 ? "#ffffff" : "#ff7ac0";
  }
  let tw = 0;
  if (o.tag) {
    g.font = "7px " + FONT;
    tw = g.measureText(o.tag).width + 4;
    const tx = R ? bx : bx + bw - tw;
    g.fillStyle = o.tagCol || col;
    g.fillRect(tx, y + 4, tw, 9);
    g.fillStyle = "#14121f";
    g.textAlign = "left";
    g.textBaseline = "top";
    g.fillText(o.tag, tx + 2, y + 5);
  }
  if (o.stocks != null) {
    const sw = STOCKS * 8;
    stocks2(g, o.stocks, R ? bx + tw + 4 : bx + bw - tw - 4 - sw, y + 5, col, false);
  }
  if (e && !e.out) {
    hpBar2(g, e, bx, y + 15, bw, 7);
    enBar2(g, e, bx, y + 25, bw, 3);
  } else txt(g, "出局", bx, y + 15, "#ff8a8a", 8);
}

function timerBadge(g, t, cx0) {
  const tm = Math.max(0, Math.ceil(t)),
    s = Math.floor(tm / 60) + ":" + String(tm % 60).padStart(2, "0"),
    warn = tm <= 20;
  pxBox(
    g,
    cx0 - 24,
    3,
    48,
    18,
    warn && Math.floor(session.G.t * 4) % 2 ? "#5a1a2a" : "#1c2252",
    warn ? "#ff6a6a" : "#ffd23f",
  );
  txt(g, s, cx0 + 3, 6, warn ? "#ff8a8a" : "#ffffff", 11, "center");
}

function comboFx(g) {
  const C = HUD2.combo;
  if (session.G.combo > 1 && session.G.combo !== C.n) {
    C.n = session.G.combo;
    C.pop = 1;
    C.t = 1.3;
  }
  if (session.G.combo <= 1 && C.t <= 0) C.n = 0;
  C.t -= HUD2.dt;
  C.pop = Math.max(0, C.pop - HUD2.dt * 5);
  if (C.n > 1 && C.t > 0) {
    const a = Math.min(1, C.t * 3),
      sc = 1 + C.pop * 0.5,
      big = C.n >= 10;
    g.save();
    g.globalAlpha = a;
    g.translate(16, 92);
    g.scale(sc, sc);
    g.rotate(-0.06);
    txt(g, String(C.n), 0, -14, big ? "#ff7ac0" : "#ffd23f", 22);
    g.font = "22px " + FONT;
    const w = g.measureText(String(C.n)).width;
    txt(g, "HIT", w + 4, -6, "#ffffff", 10);
    txt(g, big ? "超神連擊！" : "連擊", 2, 10, big ? "#ff9ad0" : "#ffcf73", 8);
    g.restore();
  }
}

function lowHpFx(g, p) {
  if (!p || p.alive === false || p.out) return;
  const k = p.hp / p.maxHp;
  if (k > 0.25 || k <= 0) return;
  const a = ((0.25 - k) / 0.25) * 0.35 + 0.1 * (0.5 + 0.5 * Math.sin(session.G.t * 6));
  const gr = g.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.62);
  gr.addColorStop(0, "rgba(255,0,40,0)");
  gr.addColorStop(1, "rgba(255,0,40," + a.toFixed(3) + ")");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
}

function meMarker(g, e, col) {
  if (!e || e.alive === false) return;
  const X = Math.round(cx(e) - Math.round(session.G.camX)),
    Y = Math.round(e.y) - 25 + Math.round(Math.sin(session.G.t * 5) * 1.5);
  g.fillStyle = "#14121f";
  g.fillRect(X - 4, Y - 1, 9, 2);
  g.fillRect(X - 3, Y + 1, 7, 1);
  g.fillRect(X - 2, Y + 2, 5, 1);
  g.fillRect(X - 1, Y + 3, 3, 1);
  g.fillStyle = col;
  g.fillRect(X - 3, Y, 7, 1);
  g.fillRect(X - 2, Y + 1, 5, 1);
  g.fillRect(X - 1, Y + 2, 3, 1);
}

function ultBadge(g, label, t, max, col, y) {
  pxBox(g, W / 2 - 60, y, 120, 16, "#1c2252", col);
  txt(g, label + " " + Math.max(0, t).toFixed(1) + "s", W / 2, y + 3, col, 8, "center");
  g.fillStyle = "#14121f";
  g.fillRect(W / 2 - 55, y + 12, 110, 2);
  g.fillStyle = col;
  g.fillRect(W / 2 - 55, y + 12, Math.round(110 * Math.max(0, t / max)), 2);
}

function banner2(g) {
  if (!session.G.banner) return;
  const k = session.G.banner.t,
    a = Math.min(1, k * 2),
    slide = Math.max(0, 1 - (2.2 - k) * 6);
  g.globalAlpha = a;
  const y = H / 2 - 30;
  g.fillStyle = "#14121f";
  g.fillRect(0, y - 2, W, 36);
  g.fillStyle = "#3a50c2";
  g.fillRect(0, y, W, 32);
  g.fillStyle = "#7593f5";
  g.fillRect(0, y, W, 13);
  g.fillStyle = "rgba(255,255,255,.45)";
  g.fillRect(0, y, W, 2);
  for (let i = -1; i < W / 16 + 1; i++) {
    g.fillStyle = "rgba(255,255,255,.07)";
    g.fillRect(((i * 16 + session.G.t * 60) % (W + 16)) - 16, y, 8, 32);
  }
  txt(g, session.G.banner.text, W / 2 + slide * W, y + 6, "#ffd23f", 20, "center");
  g.globalAlpha = 1;
}

function drawSoloHUD2(g) {
  const p = session.G.player,
    dm = session.G.dummy;
  meMarker(g, p, "#ffd23f");
  lowHpFx(g, p);
  card(g, p, 5, 4, 176, { col: "#f7c23a", name: p.name, tag: p.char.sub, me: true });
  card(g, dm, W - 181, 4, 176, {
    col: "#f6a5b8",
    name: session.dummyAtk ? "人機・會攻擊" : "人機・訓練",
    right: true,
  });
  pxBox(g, W - 181, 40, 176, 14, "#1c2252", "#4a5cb0");
  txt(g, "總傷害 " + session.G.total, W - 176, 42, "#cfd2f5", 8);
  txt(g, "最高 " + session.G.maxCombo + " 連擊", W - 10, 42, "#ffcf73", 8, "right");
  comboFx(g);
  const d = session.G.domain;
  if (session.G.pool) ultBadge(g, "游泳池", session.G.pool.t, 12, "#7fd3f7", d ? 66 : 46);
  if (d) ultBadge(g, "地理實察", d.t, 10, "#ffcf73", 46);
  banner2(g);
  drawRH(g, session.G.t);
  if (session.G.court) drawCourt(g, session.G.court);
  if (session.G.cut) drawCut(g, session.G.cut);
}

function drawOnlineHUD2(g) {
  const ps = session.G.fighters.filter((f) => f.netUid),
    ox = Math.round(session.G.camX),
    all = session.G.online.players || [],
    st = new Map((session.G.online.st || []).map((a) => [a[0], a]));
  for (const e of ps) {
    if (e.alive === false || e === session.G.player) continue;
    const X = Math.round(cx(e) - ox),
      Y = Math.round(e.y) - 12,
      c = TEAMCOL[e.team] || "#fff";
    g.font = "7px " + FONT;
    const nm = e.name || "";
    const tw = g.measureText(nm).width + 6;
    g.fillStyle = "rgba(20,18,31,.75)";
    g.fillRect(X - tw / 2, Y - 9, tw, 9);
    g.fillStyle = c;
    g.fillRect(X - tw / 2, Y - 1, tw, 1);
    g.textAlign = "center";
    g.textBaseline = "top";
    g.fillStyle = "#fff";
    g.fillText(nm, X, Y - 8);
  }
  meMarker(g, session.G.player, TEAMCOL[session.G.player && session.G.player.team] || "#ffd23f");
  lowHpFx(g, session.G.player);
  const n = all.length,
    hl = Math.ceil(n / 2),
    cw = n <= 2 ? 176 : Math.min(150, Math.floor((W - 64) / 2 / Math.max(1, hl)) - 4);
  all.forEach((pl, i) => {
    const e = ps.find((f) => f.netUid === pl.uid),
      left = i < hl,
      j = left ? i : i - hl,
      c = TEAMCOL[pl.team] || "#fff",
      x = left ? 5 + (n <= 2 ? 0 : 0) : W - 5 - cw,
      y = 4 + j * 36;
    const sk = e ? e.stocks : (st.get(pl.uid) || [0, 0])[1];
    card(g, e, x, y, cw, {
      col: c,
      name: (pl.uid === ME.uid ? "▶ " : "") + pl.name,
      tag: e && e.char ? e.char.sub : "",
      me: pl.uid === ME.uid,
      right: !left,
      stocks: sk,
    });
  });
  timerBadge(g, session.G.online.time || 0, W / 2);
  {
    const pk = Object.keys(NET.peers || {}),
      on = pk.filter((k) => p2pOpenTo(k)).length,
      tot = NET.role === "host" ? Math.max(0, (NET.players || []).length - 1) : 1,
      ok = tot > 0 && on >= tot,
      part = on > 0 && !ok,
      c = ok ? "#5df08a" : part ? "#ffd23f" : "#9aa3c8";
    g.fillStyle = "#14121f";
    g.fillRect(W / 2 - 21, 9, 5, 5);
    g.fillStyle = c;
    g.fillRect(W / 2 - 20, 10, 3, 3);
  }
  const d = session.G.domain;
  if (session.G.pool) ultBadge(g, "游泳池", session.G.pool.t, 12, "#7fd3f7", 46);
  if (d) ultBadge(g, "地理實察", d.t, 10, "#ffcf73", session.G.pool ? 66 : 46);
  banner2(g);
  if (session.G.player && session.G.player.alive === false && !session.G.online.over) {
    pxBox(g, W / 2 - 70, H - 34, 140, 18, "#1c2252", "#9aa3c8");
    txt(g, "你已出局，觀戰中…", W / 2, H - 30, "#cfd2f5", 9, "center");
  }
  if (NET.role === "client" && !session.G.fighters.length)
    txt(g, "等待房主同步…", W / 2, H / 2, "#ffffff", 12, "center");
  drawRH(g, session.G.t);
  if (session.G.court) drawCourt(g, session.G.court);
  if (session.G.cut) drawCut(g, session.G.cut);
}

function drawOnlineHUD(g) {
  const ps = session.G.fighters.filter((f) => f.netUid),
    n = ps.length,
    ox = Math.round(session.G.camX);
  for (const e of ps) {
    if (e.alive === false) continue;
    const X = Math.round(cx(e) - ox),
      Y = Math.round(e.y) - 50,
      c = TEAMCOL[e.team] || "#fff";
    g.fillStyle = c;
    g.fillRect(X - 3, Y, 7, 2);
    g.fillRect(X - 2, Y + 2, 5, 1);
    g.fillRect(X - 1, Y + 3, 3, 1);
    g.fillRect(X, Y + 4, 1, 1);
    if (e === session.G.player) txt(g, "你", X, Y - 10, c, 8, "center");
  }
  const st = new Map((session.G.online.st || []).map((a) => [a[0], a]));
  const all = session.G.online.players || [];
  const w = Math.min(120, Math.floor((W - 70) / Math.max(1, all.length)) - 4);
  all.forEach((pl, i) => {
    const e = ps.find((f) => f.netUid === pl.uid),
      hl = Math.ceil(all.length / 2),
      x = i < hl ? 6 + i * (w + 4) : W - 6 - (all.length - i) * (w + 4) + 4,
      c = TEAMCOL[pl.team] || "#fff";
    pxPanel(g, x, 3, w, 33, c);
    txt(g, (pl.uid === ME.uid ? "▶" : "") + pl.name, x + 3, 10, c, 8);
    const sk = e ? e.stocks : (st.get(pl.uid) || [0, 0])[1];
    for (let k = 0; k < STOCKS; k++) {
      g.fillStyle = k < sk ? c : "#3a3550";
      g.fillRect(x + w - 6 - k * 6, 11, 4, 4);
    }
    if (e && !e.out) {
      hpBar(g, x + 3, 22, w - 6, 8, e.hp / e.maxHp);
      enBar(g, x + 3, 31, w - 6, 3, e.en || 0);
    } else txt(g, "出局", x + 3, 22, "#ff8a8a", 8);
  });
  const tm = Math.max(0, Math.ceil(session.G.online.time || 0));
  txt(
    g,
    Math.floor(tm / 60) + ":" + String(tm % 60).padStart(2, "0"),
    W / 2,
    40,
    tm <= 20 ? "#ff6a6a" : "#ffffff",
    10,
    "center",
  );
  {
    const pk = Object.keys(NET.peers || {}),
      on = pk.filter((k) => p2pOpenTo(k)).length,
      tot = NET.role === "host" ? Math.max(0, (NET.players || []).length - 1) : 1,
      ok = tot > 0 && on >= tot,
      part = on > 0 && !ok;
    txt(
      g,
      ok ? "● 直連" : part ? "● 部分直連" : "● 伺服器",
      W / 2,
      52,
      ok ? "#5df08a" : part ? "#ffd23f" : "#9aa3c8",
      7,
      "center",
    );
  }
  const d = session.G.domain;
  if (session.G.pool) {
    txt(
      g,
      "游泳池 " + Math.max(0, session.G.pool.t).toFixed(1) + "s",
      W / 2,
      54,
      "#7fd3f7",
      9,
      "center",
    );
  }
  if (d)
    txt(
      g,
      "地理實察 " + Math.max(0, d.t).toFixed(1) + "s",
      W / 2,
      session.G.pool ? 66 : 54,
      "#ffcf73",
      9,
      "center",
    );
  if (session.G.banner) {
    const k = session.G.banner.t;
    g.globalAlpha = Math.min(1, k * 2);
    g.fillStyle = "#14121f";
    g.fillRect(0, H / 2 - 36, W, 34);
    g.fillStyle = "#3a50c2";
    g.fillRect(0, H / 2 - 34, W, 30);
    g.fillStyle = "#7593f5";
    g.fillRect(0, H / 2 - 34, W, 12);
    g.fillStyle = "rgba(255,255,255,.4)";
    g.fillRect(0, H / 2 - 34, W, 2);
    txt(g, session.G.banner.text, W / 2, H / 2 - 30, "#ffd23f", 20, "center");
    g.globalAlpha = 1;
  }
  if (session.G.player && session.G.player.alive === false && !session.G.online.over)
    txt(g, "你已出局，觀戰中…", W / 2, H - 30, "#cfd2f5", 10, "center");
  if (NET.role === "client" && !session.G.fighters.length)
    txt(g, "等待房主同步…", W / 2, H / 2, "#ffffff", 12, "center");
  drawRH(g, session.G.t);
  if (session.G.court) drawCourt(g, session.G.court);
  if (session.G.cut) drawCut(g, session.G.cut);
}

function drawActor(g, ent, px, py, face, sc, extra) {
  const c = Object.assign(
    {},
    ent,
    {
      x: -(ent.scale ? 14 : ent.w) / 2,
      y: -(ent.scale ? 34 : ent.h),
      w: ent.scale ? 14 : ent.w,
      h: ent.scale ? 34 : ent.h,
      vx: 0,
      vy: 0,
      onGround: true,
      atkT: 0,
      cast: 0,
      hurt: 0,
      stun: 0,
      foamT: 0,
      punchT: 0,
      walkT: 0,
      koT: 0,
      channel: null,
      name: "",
      face,
    },
    extra || {},
  );
  g.save();
  g.translate(px, py);
  g.scale(sc, sc);
  if (c.kind === "dummy") {
    const keep = session.G.t;
    drawDummy(g, c, 0, keep);
  } else drawTeacher(g, c, 0, session.G.t);
  g.restore();
}
export function initGraphicsHud() {
  HUD2 = { last: 0, dt: 0, combo: { n: 0, t: 0, pop: 0 }, ko: [] };
}
