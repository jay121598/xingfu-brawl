import { drawRH } from "../game/rhythm.js";
import { session } from "../session.js";
import { $, GRAV, GROUND_Y, H, W, WORLD_W, mk, pcircle } from "../engine/base.js";
import { auInit } from "../audio/effects.js";
import { sfx } from "../audio/voices.js";
import { playMusic } from "../audio/music.js";
import { CHARS } from "../game/characters.js";
import { baseBody, cx } from "../game/state.js";
import { floatT, part } from "../game/combat.js";
import { drawDummy, drawStars, drawStatus, drawTeacher, txt } from "../graphics/characters.js";
import {
  HUD2,
  banner2,
  card,
  comboFx,
  drawActor,
  enBar2,
  lowHpFx,
  meMarker,
  pxBox,
} from "../graphics/hud.js";
import { drawCourt, drawCut } from "../graphics/specials.js";
import { s2t } from "../engine/loop.js";
import { show } from "../screens/menu.js";
import { UNL, unlockChar } from "./unlocks.js";
import { PROLOGUE, STORY } from "./chapters.js";
import { chapterOpen, newStoryGame, setBossForm, storyFight } from "./battle.js";
import { chsDrag } from "../screens/actions.js";
import { esc } from "../network/account.js";
import { drawEmote, drawUltFx } from "../game/cosmetics.js";
export {
  buildStory,
  drawFighter,
  drawFogSky,
  drawStoryHUD,
  drawStoryWorld,
  redEyes,
  scSkip,
  scTap,
  sceneUpdate,
  setBtnLabels,
  storyEnd,
  storyPost,
};

let SPK;

function storyStart(ci) {
  auInit();
  newStoryGame(ci);
  const S = STORY[ci];
  session.SC = { steps: [...(ci === 0 ? PROLOGUE : []), ...S.pre], i: -1 };
  session.state = "scene";
  show(null);
  $("#ctrl").classList.remove("show");
  playMusic("none");
  $("#dlg").style.display = "block";
  scNext();
}

function storyPost() {
  const S = session.G.story,
    p = session.G.player,
    b = S.boss;
  S.fighting = 0;
  session.state = "scene";
  $("#ctrl").classList.remove("show");
  for (const k of ["court", "exec", "domain", "cut", "pool", "crash"]) session.G[k] = null;
  for (const k of [
    "fogs",
    "projs",
    "terrains",
    "swords",
    "hands",
    "foams",
    "mkts",
    "booths",
    "waves",
    "pillars",
  ])
    session.G[k] = [];
  session.G.fighters = [p, b];
  for (const f of [p, b]) {
    Object.assign(f, {
      koT: 0,
      stun: 0,
      kbT: 0,
      foamT: 0,
      pinT: 0,
      jailT: 0,
      rootT: 0,
      silenceT: 0,
      atkT: 0,
      cast: 0,
      channel: null,
      pp: null,
      dash: null,
      essay: null,
      soup: null,
      pounce: null,
      cling: null,
      swimD: null,
      smash: null,
      vx: 0,
      vy: 0,
      invT: 0,
      hurt: 0,
      slowT: 0,
      weakT: 0,
      inWater: false,
    });
    f.y = GROUND_Y - f.h;
    f.onGround = true;
  }
  b.hp = b.maxHp;
  p.hp = Math.max(p.hp, 1);
  b.x = Math.max(260, Math.min(WORLD_W - 260, cx(p) + 40));
  p.x = b.x - 60;
  p.face = 1;
  b.face = -1;
  session.SC = { steps: S.S.post, i: -1 };
  playMusic("none");
  $("#dlg").style.display = "block";
  scNext();
}

function scSpk(s) {
  if (s === "b") {
    const b = session.G.story.boss;
    return { n: session.G.story.S.id === "guoshi" ? "士士" : b.char.name, c: "#ff9a9a", e: b };
  }
  const o = SPK[s] || SPK.nar;
  return Object.assign({}, o, s === "mn" ? { e: session.G.player } : {});
}

function scDrawPortrait(s) {
  const c = $("#dlgP"),
    g = c.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, c.width, c.height);
  if (s === "nar") {
    c.style.display = "none";
    return;
  }
  c.style.display = "";
  if (s === "fog") {
    drawFogFace(g, 20, 22, 9, session.G.t);
    return;
  }
  const sp = scSpk(s);
  if (sp.e) drawActor(g, sp.e, 20, 70, s === "mn" ? 1 : -1, 1.6, { hurt: 0 });
}

function scLine(st) {
  const sp = scSpk(st.s);
  session.SC.typ = { t: 0, full: st.t };
  $("#dlgN").textContent = sp.n;
  $("#dlgN").style.color = sp.c;
  $("#dlgT").textContent = "";
  $("#dlg").classList.toggle("nar", st.s === "nar");
  $("#dlg").classList.toggle("fogv", st.s === "fog");
  $(".dbox").style.visibility = "";
  scDrawPortrait(st.s);
  if (st.rim) {
    session.SC.rim = 0.55;
  }
  sfx("talk");
}

function scNext() {
  if (!session.SC) return;
  session.SC.i++;
  const st = session.SC.steps[session.SC.i];
  if (!st) return;
  session.SC.st = st;
  session.SC.t = 0;
  session.SC.typ = null;
  if (!st.fx) return scLine(st);
  $(".dbox").style.visibility = "hidden";
  const S = session.G.story,
    b = S.boss;
  if (st.fx === "transform") {
    session.SC.dur = 3;
    sfx("doom");
    playMusic(S.S.song);
  } else if (st.fx === "revert") {
    session.SC.dur = 1.8;
    sfx("summon");
  } else if (st.fx === "boss") {
    session.SC.dur = 2.4;
    sfx("cutIn");
    session.G.shake = 6;
  } else if (st.fx === "mem") {
    S.mem = st.on;
    S.memLabel = st.label || "～ 回憶 ～";
    S.memHide = !!st.hide;
    S.bg = st.on ? st.bg || S.S.bg || null : S.S.bg || null;
    if (st.on) {
      S.memX = b.x;
      b.x = session.G.camX + W / 2 - b.w / 2;
      b.face = 1;
    } else {
      b.x = S.memX;
      b.face = -1;
    }
    sfx("swap");
    scNext();
  } else if (st.fx === "fight") {
    storyFight();
  } else if (st.fx === "clear") {
    storyClear(st);
  }
}

function scFinishFx(st) {
  const b = session.G.story.boss;
  if (st.fx === "transform") {
    setBossForm(b, 1);
    b.redEye = 1;
  } else if (st.fx === "revert") {
    setBossForm(b, 0);
    b.redEye = 0;
  }
}

function scTap() {
  if (!session.SC || session.state !== "scene" || !session.SC.st) return;
  const st = session.SC.st;
  if (st.fx) return;
  if (session.SC.typ && session.SC.typ.t * 36 < session.SC.typ.full.length) {
    session.SC.typ.t = 99;
    $("#dlgT").textContent = session.SC.typ.full;
    return;
  }
  scNext();
}

function scSkip() {
  if (!session.SC || session.state !== "scene") return;
  let i = session.SC.i;
  if (
    session.SC.st &&
    session.SC.st.fx &&
    (session.SC.st.fx === "transform" || session.SC.st.fx === "revert")
  )
    scFinishFx(session.SC.st);
  for (i = session.SC.i + 1; i < session.SC.steps.length; i++) {
    const st = session.SC.steps[i];
    if (st.fx === "fight" || st.fx === "clear") break;
    if (st.fx === "transform" || st.fx === "revert") scFinishFx(st);
    if (st.fx === "mem") {
      const S = session.G.story,
        b = S.boss;
      S.mem = st.on;
      S.memLabel = st.label || "～ 回憶 ～";
      S.memHide = !!st.hide;
      S.bg = st.on ? st.bg || S.S.bg || null : S.S.bg || null;
      if (!st.on && S.memX != null) {
        b.x = S.memX;
        b.face = -1;
      }
    }
  }
  session.SC.i = i - 1;
  session.SC.rim = 0;
  scNext();
}

function sceneUpdate(dt) {
  if (!session.G || !session.SC) return;
  session.G.t += dt;
  session.SC.t += dt;
  const st = session.SC.st,
    S = session.G.story,
    b = S.boss,
    p = session.G.player;
  S.lift = (S.lift || 0) + (40 - (S.lift || 0)) * Math.min(1, dt * 4);
  for (const q of session.G.parts) {
    q.life -= dt;
    if (!q.ring) {
      q.vy += q.grav * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
  }
  session.G.parts = session.G.parts.filter((q) => q.life > 0);
  for (const f of session.G.floats) {
    f.life -= dt;
    f.y += f.vy * dt;
    f.vy *= 0.96;
  }
  session.G.floats = session.G.floats.filter((f) => f.life > 0);
  if (session.G.banner) {
    session.G.banner.t -= dt;
    if (session.G.banner.t <= 0) session.G.banner = null;
  }
  session.G.shake = Math.max(0, session.G.shake - dt * 20);
  for (const f of session.G.fighters) {
    f.hurt = Math.max(0, f.hurt - dt);
    if (!f.onGround) {
      f.vy = Math.min(f.vy + GRAV * dt, 620);
      f.y += f.vy * dt;
      if (f.y + f.h >= GROUND_Y) {
        f.y = GROUND_Y - f.h;
        f.vy = 0;
        f.onGround = true;
      }
    }
  }
  const mid = S.mem ? cx(b) : (cx(p) + cx(b)) / 2,
    tg = Math.max(0, Math.min(WORLD_W - W, mid - W / 2));
  session.G.camX += (tg - session.G.camX) * Math.min(1, dt * 4);
  if (session.SC.rim != null && session.SC.rim > 0) {
    session.SC.rim -= dt;
    if (session.SC.rim <= 0) {
      session.SC.rim = 0;
      sfx("rim");
      floatT(cx(p) + 14, p.y - 30, "咚 咚 吃～", "#ffd23f", 12, 1.6, -14);
    }
  }
  if (S.mem && S.S.id === "cangge" && Math.random() < dt * 1.4)
    floatT(
      cx(b) + (Math.random() < 0.5 ? -10 : 10),
      b.y - 8,
      Math.random() < 0.5 ? "6～" : "7～",
      "#ffe8a8",
      10,
      1,
      -25,
    );
  if (session.SC.typ) {
    session.SC.typ.t += dt;
    const n = Math.min(session.SC.typ.full.length, Math.floor(session.SC.typ.t * 36));
    const s = [...session.SC.typ.full].slice(0, n).join("");
    if ($("#dlgT").textContent !== s && session.SC.typ.t < 99) $("#dlgT").textContent = s;
  }
  if (!st || !st.fx) return;
  const k = session.SC.t / session.SC.dur;
  if (st.fx === "transform") {
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2,
        r = 60 + Math.random() * 60;
      session.G.parts.push({
        x: cx(b) + Math.cos(a) * r,
        y: b.y - 40 + Math.sin(a) * r * 0.5,
        vx: -Math.cos(a) * r * 1.4,
        vy: -Math.sin(a) * r * 0.7 + 40,
        col: Math.random() < 0.6 ? "#2a1a3a" : "#7a3aa8",
        life: 0.7,
        max: 0.7,
        size: 2,
        grav: 0,
      });
    }
    const g = Math.max(0, Math.min(1, (k - 0.3) / 0.45));
    setBossForm(b, g * g * (3 - 2 * g));
    session.G.shake = Math.max(session.G.shake, k > 0.3 && k < 0.8 ? 3 : 1);
    if (k >= 0.55 && !b.redEye) {
      b.redEye = 1;
      sfx("cutIn");
      session.G.shake = 8;
      floatT(cx(b), b.y - 14, "！！", "#ff3030", 14, 1, -20);
    }
    if (k >= 1) {
      scFinishFx(st);
      scNext();
    }
  } else if (st.fx === "revert") {
    if (Math.random() < 0.8)
      part(
        b.x + Math.random() * b.w,
        b.y + Math.random() * b.h,
        (Math.random() - 0.5) * 30,
        -80 - Math.random() * 60,
        Math.random() < 0.6 ? "#2a1a3a" : "#7a3aa8",
        0.9,
        2,
        -40,
      );
    setBossForm(b, 1 - Math.min(1, k / 0.7));
    if (k > 0.5) b.redEye = 0;
    if (k >= 1) {
      scFinishFx(st);
      scNext();
    }
  } else if (st.fx === "boss") {
    if (k >= 1) scNext();
  }
}

function storyClear(st) {
  const S = session.G.story,
    id = S.S.id,
    ci = S.ci,
    c = CHARS.find((x) => x.id === id);
  const fresh = unlockChar(id);
  $("#dlg").style.display = "none";
  session.SC = null;
  session.state = "over";
  playMusic("menu");
  $("#seT").textContent = st.end || S.S.ch + " 通關！";
  $("#seI").innerHTML =
    "成功把<b>" +
    c.name +
    "（" +
    c.sub +
    "）</b>從黑霧中救回來了！" +
    (st.next ? "<br><br><b>" + st.next + "</b>" : "");
  spriteTo($("#seC"), CHARS.indexOf(c), false);
  $("#seC").style.display = "";
  $("#bSeNext").style.display = ci + 1 < STORY.length ? "" : "none";
  $("#bSeNext").textContent = "下一章";
  $("#bSeNext").onclick = () => storyStart(ci + 1);
  show("stEnd");
  if (fresh) sfx("bell");
}

function storyEnd(win) {
  const S = session.G.story,
    ci = S.ci;
  session.SC = null;
  session.state = "over";
  $("#dlg").style.display = "none";
  $("#ctrl").classList.remove("show");
  playMusic("menu");
  $("#seT").textContent = "貓娘倒下了…";
  $("#seI").innerHTML =
    S.S.ch +
    "「" +
    S.S.name +
    "」挑戰失敗<br>再試一次吧！提示：躲開地上的黑霧標記，大招能量滿了就放「喵星大軍」。";
  $("#seC").style.display = "none";
  $("#bSeNext").style.display = "";
  $("#bSeNext").textContent = "重新挑戰";
  $("#bSeNext").onclick = () => storyStart(ci);
  show("stEnd");
}
// ---------- 繪圖 ----------
function drawFogFace(g, x, y, r, t) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 0.8;
    pcircle(
      g,
      Math.round(x + Math.cos(a) * r * 0.6),
      Math.round(y + Math.sin(a) * r * 0.4),
      Math.round(r * 0.7),
      "#2a1a3a",
    );
  }
  pcircle(g, x, y, r, "#14081c");
  const bl = Math.floor(t * 1.5) % 5 === 0 && (t * 1.5) % 1 < 0.25;
  g.fillStyle = "#ff2a3a";
  if (!bl) {
    g.fillRect(x - 5, y - 2, 3, 2);
    g.fillRect(x + 3, y - 2, 3, 2);
  } else {
    g.fillRect(x - 5, y - 1, 3, 1);
    g.fillRect(x + 3, y - 1, 3, 1);
  }
  g.fillStyle = "#7a3aa8";
  g.fillRect(x - 3, y + 4, 7, 1);
}

function drawFogSky(g, ox, t) {
  const S = session.G.story;
  if (S.mem) return;
  g.fillStyle = "rgba(30,8,44,.34)";
  g.fillRect(0, 0, W, 130);
  g.fillStyle = "rgba(30,8,44,.16)";
  g.fillRect(0, 130, W, 50);
  const sx = ox * 0.15;
  for (let x = 0; x < W; x += 2) {
    const y1 = Math.round(
        30 + Math.sin((x + sx) * 0.045 + t * 0.6) * 8 + Math.sin((x + sx) * 0.13 - t * 0.9) * 3,
      ),
      y2 = Math.round(y1 + 16 + Math.sin((x + sx) * 0.07 + t * 0.4) * 6);
    g.fillStyle = "rgba(16,4,26,.6)";
    g.fillRect(x, 0, 2, y1);
    g.fillStyle = "rgba(56,16,76,.38)";
    g.fillRect(x, y1, 2, y2 - y1);
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.round((((i * 53 + t * (8 + (i % 5) * 3) - sx) % W) + W) % W),
      y = Math.round(20 + ((i * 29) % 60) + Math.sin(t + i) * 4);
    g.fillStyle = i % 3 ? "rgba(120,60,160,.5)" : "rgba(10,2,16,.6)";
    g.fillRect(x, y, 2, 2);
  }
}

function drawStoryWorld(g, ox, t) {
  const S = session.G.story,
    b = S && S.boss;
  if (b && b.boss && b.boss.weakT > 0) {
    const X = Math.round(cx(b) - ox),
      Y = Math.round(b.y + b.h * 0.45),
      r = 10 + Math.round(Math.sin(t * 10) * 2);
    g.fillStyle = Math.floor(t * 8) % 2 ? "#ffd23f" : "#ff5a3a";
    g.fillRect(X - r, Y, r - 4, 2);
    g.fillRect(X + 5, Y, r - 4, 2);
    g.fillRect(X, Y - r, 2, r - 4);
    g.fillRect(X, Y + 5, 2, r - 4);
    for (const [a, c] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      g.fillRect(X + a * r - (a < 0 ? 0 : 2), Y + c * r - (c < 0 ? 0 : 2), 3, 2);
      g.fillRect(X + a * r - (a < 0 ? 0 : 1), Y + c * r - (c < 0 ? 0 : 3), 2, 3);
    }
    txt(g, "弱點", X + 1, Math.round(b.y) - 14, "#ffd23f", 9, "center");
  }
  if (!session.G.fogs) return;
  for (const f of session.G.fogs) {
    const x = Math.round(f.x - ox);
    if (f.t < 0.9) {
      const a = 0.4 + 0.4 * Math.abs(Math.sin(f.t * 14));
      g.globalAlpha = a;
      g.fillStyle = "#c08aff";
      g.fillRect(x - 18, GROUND_Y - 2, 36, 2);
      g.fillStyle = "#2a1a3a";
      g.fillRect(x - 14, GROUND_Y - 1, 28, 1);
      txt(g, "!", x, GROUND_Y - 16, "#ff4a6a", 12, "center");
      g.globalAlpha = 1;
    } else {
      const k = (f.t - 0.9) / 0.5,
        h = Math.round(150 * Math.min(1, k * 4)),
        w = Math.round(30 * (1 - k * 0.6));
      g.globalAlpha = 1 - k * 0.7;
      g.fillStyle = "#14081c";
      g.fillRect(x - w / 2 - 2, GROUND_Y - h, w + 4, h);
      g.fillStyle = "#4a1a6a";
      g.fillRect(x - w / 2, GROUND_Y - h, w, h);
      g.fillStyle = "#c08aff";
      g.fillRect(x - 2, GROUND_Y - h, 4, h);
      g.globalAlpha = 1;
    }
  }
}

function drawFighter(g, e, ox, t) {
  let sf = e.face,
    sy = e.y,
    dn = e.emoT > 0 && e.emoId === "dance";
  if (dn) {
    e.y -= Math.round(Math.abs(Math.sin(t * 9)) * 6);
    e.face = Math.floor(t * 3) % 2 ? 1 : -1;
  }
  try {
    drawFighter0(g, e, ox, t);
  } finally {
    if (dn) {
      e.face = sf;
      e.y = sy;
    }
  }
  drawUltFx(g, e, ox, t);
  drawEmote(g, e, ox, t);
}

function drawFighter0(g, e, ox, t) {
  if (session.G.story && session.G.story.mem && (e === session.G.player || session.G.story.memHide))
    return;
  if (e.scale) {
    g.save();
    g.translate(Math.round(cx(e) - ox), Math.round(e.y + e.h));
    g.scale(e.scale, e.scale);
    const s = { x: e.x, y: e.y, w: e.w, h: e.h };
    e.w = 14;
    e.h = 34;
    e.x = -7;
    e.y = -34;
    try {
      drawTeacher(g, e, 0, t);
      drawStars(g, e, 0, t);
      drawStatus(g, e, 0, t);
    } finally {
      Object.assign(e, s);
    }
    g.restore();
    return;
  }
  if (e.kind === "dummy") drawDummy(g, e, ox, t);
  else drawTeacher(g, e, ox, t);
  drawStars(g, e, ox, t);
  drawStatus(g, e, ox, t);
}

function redEyes(g, e, ox, t) {
  const f = e.face,
    X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h),
    moving = e.onGround && Math.abs(e.vx) > 15,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const u =
      moving && e.atkT <= 0 && e.cast <= 0
        ? wf % 2 === 0
          ? 1
          : 0
        : !moving && e.onGround && e.atkT <= 0 && e.cast <= 0 && Math.floor(t * 2.2) % 2
          ? 1
          : 0,
    ln = moving && e.atkT <= 0 && e.cast <= 0 ? 1 : 0;
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx + ln : X - dx - w - ln, by + dy, w, h);
  };
  g.globalAlpha = 0.4 + 0.2 * Math.sin(t * 8);
  R(0, -31 + u, 3, 3, "#ff2020");
  R(3, -31 + u, 3, 3, "#ff2020");
  g.globalAlpha = 1;
  R(1, -30 + u, 1, 1, "#ff3030");
  R(4, -30 + u, 1, 1, "#ff3030");
}

function drawStoryHUD(g) {
  const S = session.G.story,
    p = session.G.player,
    b = S.boss;
  if (S.mem) {
    g.save();
    g.globalCompositeOperation = "color";
    g.fillStyle = "rgba(176,138,90,.85)";
    g.fillRect(0, 0, W, H);
    g.restore();
    g.fillStyle = "rgba(30,20,10,.35)";
    g.fillRect(0, 0, W, 10);
    g.fillRect(0, H - 10, W, 10);
    g.fillRect(0, 0, 14, H);
    g.fillRect(W - 14, 0, 14, H);
    drawFogFace(g, W / 2, 64, 22, session.G.t);
    txt(g, S.memLabel || "～ 回憶 ～", W / 2, 22, "#f2e2c0", 10, "center");
  }
  if (session.state === "scene") {
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, 16);
    g.fillRect(0, H - 16, W, 16);
    const st = session.SC && session.SC.st;
    if (st && st.fx === "transform") {
      const k = session.SC.t / session.SC.dur;
      g.fillStyle = "rgba(20,6,30," + Math.min(0.5, k * 0.9) + ")";
      g.fillRect(0, 16, W, H - 32);
      if (k > 0.55 && k < 0.62) {
        g.fillStyle = "rgba(255,255,255,.7)";
        g.fillRect(0, 0, W, H);
      }
    }
    if (st && st.fx === "boss") {
      const k = session.SC.t / session.SC.dur,
        sl = Math.max(0, 1 - k * 5),
        a = k > 0.85 ? (1 - k) / 0.15 : 1;
      g.globalAlpha = a;
      const y = H / 2 - 34;
      g.fillStyle = "#14121f";
      g.fillRect(0, y - 4, W, 76);
      g.fillStyle = "#4a0d1a";
      g.fillRect(0, y, W, 68);
      for (let i = -1; i < W / 12 + 1; i++) {
        const xx = ((i * 12 + session.G.t * 80) % (W + 12)) - 12;
        g.fillStyle = "#ffd23f";
        g.fillRect(xx, y, 6, 4);
        g.fillRect(W - xx - 6, y + 64, 6, 4);
      }
      txt(g, "WARNING ・ BOSS", W / 2 - sl * W, y + 10, "#ff5a5a", 10, "center");
      txt(g, S.S.title, W / 2 + sl * W, y + 24, "#ffffff", 20, "center");
      txt(g, S.S.ch + "「" + S.S.name + "」", W / 2 - sl * W, y + 50, "#ffcf73", 9, "center");
      g.globalAlpha = 1;
    }
    banner2(g);
    return;
  }
  meMarker(g, p, "#ffd23f");
  lowHpFx(g, p);
  card(g, p, 5, 4, 176, { col: "#f7c23a", name: p.name, tag: p.char.sub, me: true, stocks: p.stocks });
  const bx = 280,
    bw = W - bx - 6;
  pxBox(
    g,
    bx,
    4,
    bw,
    32,
    "#2a0f2a",
    b.boss && b.boss.ph2 ? (Math.floor(session.G.t * 4) % 2 ? "#ff3a5a" : "#c08aff") : "#c02a4a",
  );
  txt(g, S.S.title, bx + 6, 7, "#ffb0c0", 8);
  if (S.S.id === "guoshi" && !(b.boss && b.boss.weakT > 0))
    txt(g, "領域常駐・分身會出現", bx + 6, 27, "#ffcf73", 7);
  if (b.boss && b.boss.weakT > 0)
    txt(
      g,
      "弱點出現！傷害 ×2",
      bx + bw - 6,
      27,
      Math.floor(session.G.t * 6) % 2 ? "#ffd23f" : "#ffffff",
      8,
      "right",
    );
  if (b.boss && b.boss.ph2) txt(g, "狂暴", bx + bw - 6, 7, "#ff5a7a", 8, "right");
  const k = Math.max(0, b.hp / b.maxHp);
  if (b._tk == null || k > b._tk) b._tk = k;
  b._tk += (k - b._tk) * Math.min(1, HUD2.dt * 3);
  const hx = bx + 6,
    hw = bw - 12;
  g.fillStyle = "#14121f";
  g.fillRect(hx - 1, 17, hw + 2, 9);
  g.fillStyle = "#3a1424";
  g.fillRect(hx, 18, hw, 7);
  g.fillStyle = "#ffffff";
  g.fillRect(hx, 18, Math.round(hw * b._tk), 7);
  g.fillStyle = k > 0.5 ? "#d8304a" : "#a03ad8";
  g.fillRect(hx, 18, Math.round(hw * k), 7);
  g.fillStyle = "rgba(255,255,255,.35)";
  g.fillRect(hx, 18, Math.round(hw * k), 2);
  g.fillStyle = "#14121f";
  g.fillRect(hx + Math.round(hw / 2), 17, 1, 9);
  if (S.S.enR) enBar2(g, b, hx, 29, hw, 3);
  comboFx(g);
  banner2(g);
  drawRH(g, session.G.t);
  if (session.G.court) drawCourt(g, session.G.court);
  if (session.G.cut) drawCut(g, session.G.cut);
}

function spriteTo(cv, ci, lock) {
  const g = cv.getContext("2d");
  g.imageSmoothingEnabled = false;
  g.clearRect(0, 0, cv.width, cv.height);
  const c = CHARS[ci];
  const [pc, pg] = mk(24, 40);
  drawTeacher(
    pg,
    baseBody({
      kind: "teacher",
      char: c,
      name: "",
      x: 5,
      y: 4,
      w: 14,
      h: 34,
      pal: c.pal,
      face: 1,
      onGround: true,
    }),
    0,
    0,
  );
  if (lock) {
    pg.globalCompositeOperation = "source-atop";
    pg.fillStyle = "#14121f";
    pg.fillRect(0, 0, 24, 40);
  }
  g.drawImage(pc, 0, 0, cv.width, cv.height);
}

function setBtnLabels(c) {
  const b = c.btn;
  $("#s1t").textContent = b[0];
  $("#s3t").textContent = b[2];
  $("#s4t").textContent = b[3];
  if (typeof s2t !== "undefined" && s2t) s2t.textContent = b[1];
}

function buildStory() {
  const box = $("#chList");
  box.innerHTML = "";
  chsDrag(box);
  const curI = Math.max(
    0,
    STORY.findIndex((S, i) => chapterOpen(i) && !UNL.set.has(S.id)),
  );
  if (buildStory.sel == null || !STORY[buildStory.sel]) buildStory.sel = curI;
  let doneN = 0;
  STORY.forEach((S, i) => {
    const open = chapterOpen(i),
      done = UNL.set.has(S.id),
      c = CHARS.find((x) => x.id === S.id);
    if (done) doneN++;
    const d = document.createElement("button");
    d.className =
      "stn" +
      (open ? "" : " lock") +
      (done ? " done" : "") +
      (open && !done ? " cur" : "") +
      (i === buildStory.sel ? " sel" : "");
    d.innerHTML =
      '<span class="nd">' +
      (done ? "✓" : open ? i + 1 : "🔒") +
      '</span><span class="lb">' +
      (i + 1) +
      " " +
      (open ? esc(S.name) : "？？？") +
      "<i>" +
      (open ? esc(c.name) : "未解鎖") +
      "</i></span>";
    d.onclick = () => {
      if (box._moved) return;
      auInit();
      sfx("ui");
      buildStory.sel = i;
      buildStory();
    };
    box.appendChild(d);
  });
  $("#stProg").textContent = "進度 " + doneN + " / " + STORY.length;
  const i = buildStory.sel,
    S = STORY[i],
    open = chapterOpen(i),
    done = UNL.set.has(S.id),
    c = CHARS.find((x) => x.id === S.id);
  $("#stDet").innerHTML =
    "<em>" +
    esc(S.ch) +
    "</em><b>" +
    (open ? esc(S.name) : "？？？") +
    '</b><div class="stboss"><canvas width="48" height="80" id="stBossCv"></canvas><span>BOSS<i>' +
    (open ? esc(S.title || c.name) : "？？？") +
    "</i></span></div>" +
    "<p>" +
    (done
      ? "已通關！" + esc(c.name) + " 已經在所有模式解鎖，可以再挑戰一次。"
      : open
        ? "Boss 每隔一段時間會露出弱點，抓準時機猛攻。過關後 " + esc(c.name) + " 會在所有模式解鎖。"
        : "先通過" + esc(STORY[i - 1].ch) + "才能挑戰。") +
    "</p>" +
    '<button class="mb' +
    (open ? "" : " ghost") +
    '" id="bStGo"' +
    (open ? "" : " disabled") +
    ">" +
    (done ? "再挑戰一次" : open ? "開始" + esc(S.ch) : "🔒 尚未解鎖") +
    "</button>";
  spriteTo($("#stBossCv"), CHARS.indexOf(c), !open);
  $("#bStGo").onclick = () => {
    if (!open) return;
    auInit();
    sfx("ui");
    storyStart(i);
  };
  const cur = box.children[buildStory.sel];
  requestAnimationFrame(() => {
    if (cur) box.scrollLeft = cur.offsetLeft - (box.clientWidth - cur.offsetWidth) / 2;
  });
}
export function initStoryDialogue() {
  session.SC = null;
  SPK = {
    mn: { n: "貓娘", c: "#ffd23f" },
    nar: { n: "旁白", c: "#cfd2f5" },
    fog: { n: "黑霧", c: "#c08aff" },
  };
}
