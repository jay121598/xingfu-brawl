import { session } from "../session.js";
import { rhFx } from "./chelsea-zhizhi.js";
import { inputReset } from "../engine/input.js";
import { NET } from "../network/session.js";
import { sfx } from "../audio/voices.js";
import { FONT, H, W, cv } from "../engine/base.js";
import { ULT_CUT } from "../graphics/specials.js";
import { damage, floatT } from "./combat.js";
import { cx } from "./state.js";
export { RH, RH_END, drawRH, rhFinish };

const RH_LEAD = 2.6;

const RH_SONG = 8;

const RH_END = 11.6;

const RH = { id: null, t0: 0, notes: [], hits: 0, judge: [], res: null, press: {} };

const RH_COL = [
  "#c24cf6",
  "#00ffff",
  "#12fa05",
  "#f9393f",
  "#ff9a3a",
  "#ffd23f",
  "#ff6ad8",
  "#7ad7ff",
  "#b8ff7a",
  "#ffffff",
];

const RH_SYM4 = ["←", "↓", "↑", "→"];

const RH_KEYS4 = [
  ["ArrowLeft", "KeyD"],
  ["ArrowDown", "KeyF"],
  ["ArrowUp", "KeyJ"],
  ["ArrowRight", "KeyK"],
];

const RH_KEYS10 = ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon"];

function rhRand(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rhChart(F) {
  const r = rhRand(F.seed),
    n = F.lanes === 10 ? 30 : 22,
    notes = [];
  let last = -1;
  for (let i = 0; i < n; i++) {
    let L = Math.floor(r() * F.lanes);
    if (L === last) L = (L + 1) % F.lanes;
    last = L;
    notes.push({ t: RH_LEAD + 0.3 + (i * (RH_SONG - 0.6)) / n + (r() - 0.5) * 0.08, lane: L, st: 0 });
  }
  return notes;
}

function rhLocalT() {
  return (performance.now() - RH.t0) / 1000;
}

function rhMine(F) {
  const me = session.G.player;
  return me && F.parts && F.parts.includes(me.id);
}

function rhSyncLocal() {
  const F = rhFx();
  if (!F) {
    if (RH.id != null) {
      RH.id = null;
      rhPad(false);
    }
    return null;
  }
  if (RH.id !== F.id) {
    RH.id = F.id;
    RH.t0 = performance.now() - F.t * 1000;
    RH.notes = rhChart(F);
    RH.hits = 0;
    RH.res = null;
    RH.judge = [];
    RH.lanes = F.lanes;
    inputReset();
  }
  if (session.G.online && !NET.host) {
    const drift = F.t - rhLocalT();
    if (Math.abs(drift) > 0.25) RH.t0 -= drift * 1000;
  }
  const lt = rhLocalT();
  if (rhMine(F)) {
    for (const nn of RH.notes)
      if (!nn.st && lt - nn.t > 0.16) {
        nn.st = 2;
        RH.judge.push({ txt: "MISS", col: "#ff6a6a", t: lt, lane: nn.lane });
      }
    if (lt >= RH_LEAD + RH_SONG + 0.2 && !RH.res) {
      RH.res = { id: F.id, hits: RH.hits, n: RH.notes.length };
    }
    rhPad(lt >= RH_LEAD - 0.6 && lt < RH_LEAD + RH_SONG + 0.3);
  }
  return F;
}

function rhHit(L) {
  const F = rhFx();
  if (!F || !rhMine(F) || RH.res) return;
  const lt = rhLocalT();
  let best = null,
    bd = 0.15;
  for (const nn of RH.notes)
    if (!nn.st && nn.lane === L && Math.abs(nn.t - lt) < bd) {
      bd = Math.abs(nn.t - lt);
      best = nn;
    }
  RH.press[L] = lt;
  if (!best) return;
  best.st = 1;
  RH.hits++;
  RH.judge.push({
    txt: bd < 0.06 ? "PERFECT" : "GOOD",
    col: bd < 0.06 ? "#ffd23f" : "#7ad7ff",
    t: lt,
    lane: L,
  });
  sfx("rim");
}

function rhPad(on) {
  let el = document.getElementById("rhPad");
  if (!on) {
    if (el) el.style.display = "none";
    document.body.classList.remove("rhOn");
    return;
  }
  if (!el) {
    el = document.createElement("div");
    el.id = "rhPad";
    document.body.appendChild(el);
  }
  if (el.dataset.n !== String(RH.lanes)) {
    el.dataset.n = RH.lanes;
    el.innerHTML = "";
    for (let i = 0; i < RH.lanes; i++) {
      const b = document.createElement("div");
      b.className = "rhb";
      b.style.setProperty("--c", RH_COL[i]);
      b.textContent = RH.lanes === 4 ? RH_SYM4[i] : String((i + 1) % 10);
      b.addEventListener("pointerdown", (ev) => {
        ev.preventDefault();
        b.classList.add("on");
        rhHit(i);
      });
      ["pointerup", "pointercancel", "pointerleave"].forEach((k) =>
        b.addEventListener(k, () => b.classList.remove("on")),
      );
      el.appendChild(b);
    }
  }
  const cr = cv.getBoundingClientRect();
  el.style.left = Math.round(cr.left) + "px";
  el.style.right = "auto";
  el.style.width = Math.round(cr.width) + "px";
  el.style.display = "flex";
  document.body.classList.add("rhOn");
}

function drawRH(g, t) {
  const F = rhSyncLocal();
  if (!F) return;
  const lt = rhLocalT();
  if (lt < ULT_CUT - 0.1) return;
  const k = Math.min(1, (lt - ULT_CUT + 0.1) / 0.3);
  g.save();
  g.globalAlpha = 0.88 * k;
  g.fillStyle = "#12061e";
  g.fillRect(0, 0, W, H);
  g.globalAlpha = k;
  g.fillStyle = "#8a1a2a";
  g.fillRect(0, 0, 34, H);
  g.fillRect(W - 34, 0, 34, H);
  for (let x = 0; x < 34; x += 6) {
    g.fillStyle = "#a8243a";
    g.fillRect(x, 0, 2, H);
    g.fillRect(W - 34 + x, 0, 2, H);
  }
  g.fillStyle = "#6a0e1e";
  g.fillRect(0, 0, W, 14);
  for (let i = 0; i < 3; i++) {
    g.globalAlpha = k * 0.1;
    g.fillStyle = "#fff6c0";
    g.beginPath();
    g.moveTo(W * (0.25 + i * 0.25) - 6, 0);
    g.lineTo(W * (0.25 + i * 0.25) + 6, 0);
    g.lineTo(W * (0.25 + i * 0.25) + 50, H);
    g.lineTo(W * (0.25 + i * 0.25) - 50, H);
    g.fill();
  }
  g.globalAlpha = k;
  const L = F.lanes,
    mine = rhMine(F),
    spd = 150;
  // 跟下方按鈕對齊：用按鈕在畫面上的位置換算成畫布座標
  let lanes = null,
    ry = H - 24;
  const pad = document.getElementById("rhPad");
  if (pad && pad.style.display !== "none" && pad.children.length === L) {
    const cr = cv.getBoundingClientRect(),
      sx = W / cr.width,
      sy = H / cr.height;
    lanes = [...pad.children].map((b) => {
      const r = b.getBoundingClientRect();
      return [(r.left - cr.left) * sx, r.width * sx];
    });
    ry = Math.min(H - 6, (pad.getBoundingClientRect().top - cr.top) * sy - 8);
  }
  if (!lanes) {
    const lw = L === 4 ? 40 : 22,
      x0 = W / 2 - (L * lw) / 2;
    lanes = [...Array(L)].map((_, i) => [x0 + i * lw, lw]);
  }
  g.font = "10px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "top";
  g.fillStyle = "#ffd23f";
  g.fillText(F.ten ? "隱藏版・十鍵音樂劇" : "音樂劇開演！", W / 2, 16);
  if (!mine) {
    g.fillStyle = "#fff";
    g.fillText("觀賞中……", W / 2, H / 2);
    g.restore();
    return;
  }
  const sym = (i) => (L === 4 ? RH_SYM4[i] : String((i + 1) % 10));
  for (let i = 0; i < L; i++) {
    const [lx, lw] = lanes[i],
      pr = RH.press[i] != null && lt - RH.press[i] < 0.12;
    g.fillStyle = "rgba(255,255,255,.05)";
    g.fillRect(Math.round(lx) + 1, 0, Math.round(lw) - 2, ry + 6);
    g.globalAlpha = k * (pr ? 1 : 0.6);
    g.strokeStyle = RH_COL[i];
    g.lineWidth = 2;
    g.strokeRect(Math.round(lx) + 3, ry - 8, Math.round(lw) - 6, 14);
    g.globalAlpha = k;
  }
  for (const nn of RH.notes) {
    if (nn.st === 1) continue;
    const y = ry - (nn.t - lt) * spd;
    if (y < -20 || y > ry + 24) continue;
    const [lx, lw] = lanes[nn.lane],
      w = Math.min(lw - 6, 40),
      X = Math.round(lx + lw / 2 - w / 2);
    g.globalAlpha = k * (nn.st === 2 ? 0.3 : 1);
    g.fillStyle = "#1a1424";
    g.fillRect(X - 1, Math.round(y) - 8, w + 2, 15);
    g.fillStyle = RH_COL[nn.lane];
    g.fillRect(X, Math.round(y) - 7, w, 13);
    g.font = (L === 4 ? "12px " : "8px ") + FONT;
    g.textBaseline = "middle";
    g.fillStyle = "#1a1424";
    g.fillText(sym(nn.lane), X + w / 2, Math.round(y));
  }
  g.globalAlpha = k;
  for (const j of RH.judge)
    if (lt - j.t < 0.5) {
      const [lx, lw] = lanes[j.lane];
      g.font = "10px " + FONT;
      g.textBaseline = "middle";
      g.fillStyle = j.col;
      g.fillText(j.txt, lx + lw / 2, ry - 20 - (lt - j.t) * 30);
    }
  const tot = RH.notes.length,
    pc = Math.round((RH.hits / tot) * 100);
  g.font = "10px " + FONT;
  g.textAlign = "left";
  g.textBaseline = "top";
  g.fillStyle = "#fff";
  g.fillText("命中 " + RH.hits + " / " + tot, 44, 30);
  g.fillStyle = RH.hits / tot >= 0.8 ? "#7dff9a" : "#ffd23f";
  g.fillText("需要 80%（" + Math.ceil(tot * 0.8) + "）", 44, 44);
  if (lt < RH_LEAD) {
    g.textAlign = "center";
    g.font = "16px " + FONT;
    g.fillStyle = "#ffd23f";
    g.fillText(lt < RH_LEAD - 0.8 ? "READY…" : "GO!", W / 2, H / 2);
  }
  if (RH.res) {
    g.textAlign = "center";
    g.font = "14px " + FONT;
    g.fillStyle = pc >= 80 ? "#7dff9a" : "#ff6a6a";
    g.fillText((pc >= 80 ? "成功！" : "失敗…") + " " + pc + "%", W / 2, H / 2 - 10);
  }
  g.restore();
}

function rhResultOf(F, f) {
  if (f === session.G.player && (!session.G.online || NET.host)) {
    return RH.res && RH.res.id === F.id ? RH.res : { hits: RH.hits, n: RH.notes.length || 22 };
  }
  if (f.netUid && session.G.online) {
    const d = NET.inputs && NET.inputs[f.netUid];
    if (d && d.rh && d.rh.id === F.id) return d.rh;
    return { hits: 0, n: F.lanes === 10 ? 30 : 22 };
  }
  const n = F.lanes === 10 ? 30 : 22;
  return { hits: Math.round(n * (0.55 + Math.random() * 0.45)), n };
}

function rhFinish(F) {
  const own = session.G.fighters.find((f) => f.id === F.owner);
  session.G.freeze = 0;
  for (const id of F.parts) {
    const f = session.G.fighters.find((x) => x.id === id);
    if (!f || f.alive === false) continue;
    const r = rhResultOf(F, f),
      miss = Math.max(0, r.n - r.hits),
      ok = r.hits / r.n >= 0.8;
    floatT(
      cx(f),
      f.y - 34,
      r.hits + "/" + r.n + (ok ? " 成功" : " 失敗"),
      ok ? "#7dff9a" : "#ff6a6a",
      10,
      1.6,
      -16,
    );
    if (own && f.team === own.team) {
      if (ok) {
        if (F.ten) {
          f.invT = 7;
          floatT(cx(f), f.y - 46, "無敵 7 秒！", "#ffd23f", 11, 1.6, -14);
        } else {
          f.zzBuffT = 10;
          floatT(cx(f), f.y - 46, "速度、傷害 ×1.5", "#ff8ac8", 10, 1.6, -14);
        }
      }
    } else if (own)
      damage(own, f, 200 + 20 * miss, { raw: 1, ult: 1, big: true, col: "#ff8ac8", stop: 0.05 });
  }
  F.life = 0;
  F.type = "rhdone";
  sfx("boom");
  session.G.shake = 6;
}

export function initRhythm() {
  addEventListener(
    "keydown",
    (ev) => {
      const F = rhFx();
      if (!F || !rhMine(F)) return;
      let L = -1;
      if (F.lanes === 4) {
        RH_KEYS4.forEach((ks, i) => {
          if (ks.includes(ev.code)) L = i;
        });
      } else L = RH_KEYS10.indexOf(ev.code);
      if (L >= 0) {
        ev.preventDefault();
        if (!ev.repeat) rhHit(L);
      }
    },
    true,
  );
}
