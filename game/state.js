import { session } from "../session.js";
import { GROUND_Y, WORLD_W } from "../engine/base.js";
import { CHARS } from "./characters.js";
import { floatT, part } from "./combat.js";
export {
  PLATS,
  alliesOf,
  baseBody,
  cx,
  enemiesOf,
  fixOverlap,
  heal,
  initPassives,
  makeTeacher,
  newGame,
  ov,
  solids,
  surfaceBelow,
  terrPush,
};

let PLATS;

let STATIC;

let FID;

function baseBody(o) {
  return Object.assign(
    {
      id: ++FID,
      vx: 0,
      vy: 0,
      face: 1,
      onGround: false,
      jumps: 2,
      stun: 0,
      kbT: 0,
      hurt: 0,
      cast: 0,
      castType: 0,
      cd: [0, 0, 0, 0, 0],
      en: 0,
      ultLock: 0,
      rootT: 0,
      foamT: 0,
      weakT: 0,
      essay: null,
      silenceT: 0,
      pinT: 0,
      jailT: 0,
      channel: null,
      dmgFrom: null,
      pp: null,
      swimD: null,
      smash: null,
      inWater: false,
      ppSwing: 0,
      koT: 0,
      punchT: 0,
      atkCd: 1,
      dash: null,
      atkT: 0,
      atkDur: 0,
      combo: 0,
      comboWin: 0,
      queued: false,
      hitSet: null,
      walkT: 0,
      dmgMul: 1,
      isClone: false,
      alive: true,
    },
    o,
  );
}

function makeTeacher(ci, x, team) {
  const c = CHARS[ci];
  return baseBody({
    kind: "teacher",
    char: c,
    name: c.name,
    x,
    y: GROUND_Y - 34,
    w: 14,
    h: 34,
    hp: c.hp,
    maxHp: c.hp,
    team,
    pal: c.pal,
  });
}

function makeDummy(x) {
  return baseBody({
    kind: "dummy",
    name: "人機",
    x,
    y: GROUND_Y - 40,
    w: 18,
    h: 40,
    hp: 3000,
    maxHp: 3000,
    team: 2,
    homeX: x,
    sinceHit: 9,
    koT: 0,
    face: -1,
  });
}

function newGame() {
  enemiesByTeam.clear();
  solidList = [];
  session.G = {
    t: 0,
    fighters: [],
    projs: [],
    terrains: [],
    parts: [],
    floats: [],
    fx: [],
    foams: [],
    swords: [],
    pillars: [],
    hands: [],
    court: null,
    exec: null,
    pool: null,
    waves: [],
    domain: null,
    freeze: 0,
    shake: 0,
    camX: 0,
    combo: 0,
    comboT: 0,
    maxCombo: 0,
    total: 0,
    paused: false,
    banner: null,
  };
  session.G.booths = [];
  session.G.mkts = [];
  session.G.crash = null;
  const p = makeTeacher(session.selChar, 220, 1);
  session.G.player = p;
  const d = makeDummy(560);
  session.G.dummy = d;
  session.G.fighters.push(p, d);
  session.G.camX = 0;
  initPassives();
}

const ov = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// Callers only iterate these lists. Check membership on every access because a skill
// can change terrain, add a clone or KO a fighter in the middle of a physics step.
let solidList = [];

function solids() {
  const terrain = session.G.terrains;
  if (!terrain.length) return STATIC;
  let i = STATIC.length;
  for (const t of terrain) {
    if (t.solid && t.h > 1 && solidList[i++] !== t) return rebuildSolids(terrain);
  }
  if (i === STATIC.length) return STATIC;
  return i === solidList.length ? solidList : rebuildSolids(terrain);
}

function rebuildSolids(terrain) {
  solidList = STATIC.slice();
  for (const t of terrain) if (t.solid && t.h > 1) solidList.push(t);
  return solidList;
}

function surfaceBelow(x, y) {
  let best = GROUND_Y;
  for (const p of PLATS) if (x >= p.x && x <= p.x + p.w && p.y >= y - 2 && p.y < best) best = p.y;
  for (const t of session.G.terrains)
    if (t.solid && x >= t.x && x <= t.x + t.w && t.y >= y - 2 && t.y < best) best = t.y;
  return best;
}

function fixOverlap(e) {
  const surfaces = solids();
  for (let i = 0; i < 4; i++) {
    let moved = false;
    for (const s of surfaces)
      if (ov(e, s)) {
        moved = true;
        if (s.h > 500) {
          e.x = e.x < 0 ? 0 : WORLD_W - e.w;
        } else if (s.fullH && s.t >= 0.25) {
          terrPush(e, s);
        } else e.y = s.y - e.h;
      }
    if (!moved) break;
  }
  e.x = Math.max(0, Math.min(WORLD_W - e.w, e.x));
}

const enemiesByTeam = new Map();

function enemiesOf(e) {
  const fighters = session.G.fighters;
  const cached = enemiesByTeam.get(e.team);
  if (cached) {
    let i = 0;
    for (const f of fighters) {
      if (f.alive && f.team !== e.team && cached[i++] !== f) {
        i = -1;
        break;
      }
    }
    if (i === cached.length) return cached;
  }
  const enemies = fighters.filter((f) => f.alive && f.team !== e.team);
  enemiesByTeam.set(e.team, enemies);
  return enemies;
}

function alliesOf(e, self) {
  return session.G.fighters.filter(
    (f) => f.alive && f.kind === "teacher" && !f.isClone && f.team === e.team && (self || f !== e),
  );
}

function heal(t, amt) {
  if (!t || !t.alive || t.koT > 0 || t.out) return 0;
  const v = Math.max(0, Math.min(Math.round(amt), t.maxHp - t.hp));
  t.hp += v;
  if (v >= 1) {
    floatT(cx(t) + (Math.random() - 0.5) * 6, t.y - 14, "+" + v, "#5dff8a", 9, 0.9, -30);
    for (let i = 0; i < 4; i++)
      part(
        cx(t) + (Math.random() - 0.5) * 12,
        t.y + 10 + Math.random() * 16,
        0,
        -30 - Math.random() * 20,
        "#7dff9a",
        0.6,
        1,
        0,
      );
  }
  return v;
}

function initPassives() {
  const T = session.G.fighters.filter((f) => f.kind === "teacher" && !f.isClone);
  for (const e of T) {
    const al = T.filter((f) => f !== e && f.team === e.team),
      id = e.char.id;
    if (id === "cangge" && al.some((f) => f.char.id === "shishi")) {
      e.coupleAtk = 1;
      floatT(cx(e), e.y - 26, "夫妻同心！攻擊 +10%", "#ff9ad0", 9, 2, -12);
    }
    if (id === "shishi" && al.some((f) => f.char.id === "cangge")) {
      e.maxHp = Math.round(e.maxHp * 1.1);
      e.hp = e.maxHp;
      floatT(cx(e), e.y - 26, "夫妻同心！血量 +10%", "#ff9ad0", 9, 2, -12);
    }
  }
  for (const e of T)
    if (e.char.id === "yingzhu") {
      for (const f of session.G.fighters) {
        if (f.isClone) continue;
        if (f.team === e.team && f.kind === "teacher") f.yzBuffT = 10;
        else if (f.team !== e.team) f.yzDebuffT = 10;
      }
      floatT(cx(e), e.y - 34, "小朋友們開工！", "#ffd23f", 10, 2, -12);
    }
}

function cx(e) {
  return e.x + e.w / 2;
}
export function initGameState() {
  session.G = null;
  session.state = "menu";
  session.selChar = 0;
  session.dummyAtk = false;

  try {
    session.dummyAtk = localStorage.getItem("xfb_datk") === "1";
  } catch (_) {}
  PLATS = [
    { x: 170, y: 178, w: 110 },
    { x: 480, y: 150, w: 140 },
    { x: 820, y: 178, w: 110 },
  ];
  STATIC = [
    { x: -100, y: GROUND_Y, w: WORLD_W + 200, h: 200 },
    { x: -60, y: -600, w: 60, h: 1200 },
    { x: WORLD_W, y: -600, w: 60, h: 1200 },
  ];
  FID = 0;
}

function terrPush(e, t) {
  const pl = e.x + e.w - t.x,
    pr = t.x + t.w - e.x,
    pt = e.y + e.h - t.y;
  if ((t.t != null && t.t < 0.25) || pt <= Math.min(pl, pr) + 1) {
    e.y = t.y - e.h;
    if (e.vy > 0) e.vy = 0;
    e.onGround = true;
    return true;
  }
  e.x = pl < pr ? t.x - e.w : t.x + t.w;
  if (e.x < 0 || e.x > WORLD_W - e.w) {
    e.x = Math.max(0, Math.min(WORLD_W - e.w, e.x));
    e.y = t.y - e.h;
    if (e.vy > 0) e.vy = 0;
    e.onGround = true;
  }
  if (e.kbT > 0) e.vx = 0;
  return false;
}
