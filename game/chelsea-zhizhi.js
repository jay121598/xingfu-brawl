import { session } from "../session.js";
import { sfx } from "../audio/voices.js";
import { nearestEnemy } from "./skills.js";
import { PLATS, cx, enemiesOf, fixOverlap, ov } from "./state.js";
import { burst, damage, floatT, part } from "./combat.js";
import { ULT_CUT } from "../graphics/specials.js";
import { GROUND_Y, PX0, WORLD_W } from "../engine/base.js";
import { RH_END, rhFinish } from "./rhythm.js";
import { ccDmg } from "./chengcheng.js";
export {
  CZ_T,
  chSkill,
  chTransfer,
  czDmg,
  czProj,
  czSpd,
  czTick,
  czWorld,
  partyClampX,
  partyOn,
  partySync,
  rhFx,
  zzSkill,
};

const CZ_T = new Set(["wcard", "note"]);

const CH_WORDS = [
  "apple",
  "grammar",
  "vocab",
  "tense",
  "idiom",
  "verb",
  "spell",
  "phrase",
  "noun",
  "quiz",
];

const CH_HIST = new WeakMap();

const partyOn = () =>
  session.G && session.G.fx && session.G.fx.find((f) => f.type === "party" && !f.ended);

const rhFx = () => session.G && session.G.fx && session.G.fx.find((f) => f.type === "rhythm");

function chSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    // 紅筆訂正
    e.cd[1] = cd[1] * 0.9;
    e.atkT = 0;
    e.cast = 0;
    sfx("slash");
    const tg = nearestEnemy(e, 260);
    if (tg && Math.abs(cx(tg) - cx(e)) > 6) e.face = Math.sign(cx(tg) - cx(e));
    e.rpen = { t: 0, dir: e.face, x0: cx(e), y: e.y + e.h / 2, hit: [] };
    floatT(cx(e), e.y - 16, "紅筆批改！", "#ff6a6a", 10, 0.7, -25);
    return true;
  }
  if (n === 2) {
    // 單字卡
    e.cast = 0.28;
    e.castType = 2;
    e.cd[2] = cd[2] * 0.9;
    e.atkT = 0;
    sfx("throw");
    for (const vy of [-130, 0, 130]) {
      const w = CH_WORDS[Math.floor(Math.random() * CH_WORDS.length)];
      session.G.projs.push({
        type: "wcard",
        x: e.face > 0 ? e.x + e.w : e.x - 18,
        y: e.y + 8,
        w: 18,
        h: 11,
        vx: e.face * 330,
        vy,
        word: w,
        life: 1,
        owner: e,
      });
    }
    return true;
  }
  if (n === 3) {
    // 過去式
    const H = CH_HIST.get(e) || [];
    if (H.length < 3) {
      return false;
    }
    const old = H[0];
    e.cast = 0.25;
    e.castType = 3;
    e.cd[3] = cd[3] * 0.9;
    e.atkT = 0;
    sfx("tele");
    session.G.fx.push({
      type: "rewind",
      pts: H.map((h) => [h[0], h[1]]),
      w: e.w,
      h: e.h,
      life: 0.6,
      max: 0.6,
    });
    e.x = old[0];
    e.y = old[1];
    e.vx = 0;
    e.vy = 0;
    if (old[2] > e.hp) {
      floatT(cx(e), e.y - 30, "+" + Math.round(old[2] - e.hp), "#7dff9a", 10, 1, -20);
      e.hp = Math.min(e.maxHp, old[2]);
    }
    e.stun = 0;
    e.rootT = 0;
    e.virus = null;
    e.xjDot = null;
    e.invT = Math.max(e.invT || 0, 0.3);
    fixOverlap(e);
    CH_HIST.set(e, []);
    floatT(cx(e), e.y - 16, "Past tense: -ed", "#9fd8ff", 10, 1, -25);
    return true;
  }
  if (n === 4) {
    // 找趴呢
    e.cast = 0.9;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    session.G.cut = { id: "chelsea", t: ULT_CUT };
    sfx("cutIn");
    partyStart(e);
    return true;
  }
  return false;
}

function partyStart(e) {
  for (const f of session.G.fighters)
    if (f.isClone && f.alive !== false) {
      f.alive = false;
      f.hp = 0;
    }
  const P = session.G.fighters.filter(
    (f) =>
      f.alive !== false && !(f.koT > 0) && !f.isClone && (f.kind === "teacher" || f.kind === "dummy"),
  );
  session.G.projs = [];
  session.G.terrains = [];
  let wolf = null;
  if (P.length % 2 === 1) {
    wolf = P[Math.floor(Math.random() * P.length)];
  }
  const rest = P.filter((f) => f !== wolf),
    pairs = [];
  while (rest.length) {
    const a = rest.shift();
    let i = rest.findIndex((b) => b.team !== a.team);
    if (i < 0) i = 0;
    const b = rest.splice(i, 1)[0];
    pairs.push(b ? [a, b] : [a]);
  }
  const ar =
    pairs.length <= 1
      ? [[PX0 + 96, PX0 + 416]]
      : [
          [PX0 + 16, PX0 + 240],
          [PX0 + 272, PX0 + 496],
        ];
  const F = {
    type: "party",
    owner: e.id,
    team: e.team,
    life: 10,
    max: 10,
    ar,
    wolf: wolf ? wolf.id : null,
    wolfA: wolf && wolf.team === e.team ? 1 : 0,
    ended: 0,
  };
  pairs.forEach((pr, i) => {
    const A = ar[Math.min(i, ar.length - 1)];
    pr.forEach((f, j) => {
      f.pPrev = [f.x, f.y];
      f.arena = Math.min(i, ar.length - 1);
      f.x = j === 0 ? A[0] + 30 : A[1] - 30 - f.w;
      f.y = GROUND_Y - f.h;
      f.vx = f.vy = 0;
      f.face = j === 0 ? 1 : -1;
      f.dash = null;
      f.tdash = null;
      f.gdive = null;
      f.channel = null;
      f.pp = null;
      f.swimD = null;
    });
  });
  if (wolf) {
    wolf.pPrev = [wolf.x, wolf.y];
    wolf.vx = wolf.vy = 0;
    wolf.dash = null;
    wolf.channel = null;
    wolf.pp = null;
    if (F.wolfA) {
      wolf.wolfA = 1;
      wolf.arena = -1;
      wolf.x = ar[0][0] + (ar[0][1] - ar[0][0]) / 2 - wolf.w / 2;
      wolf.y = GROUND_Y - wolf.h;
      floatT(cx(wolf), wolf.y - 30, "曠野裡的孤狼！", "#ffd23f", 12, 1.8, -16);
    } else {
      wolf.caged = 1;
      wolf.x = PX0 + 256 - wolf.w / 2;
      wolf.y = 96 - wolf.h;
      floatT(cx(wolf), wolf.y - 24, "烙單了……", "#c0a0ff", 11, 1.8, -16);
    }
  }
  session.G.fx.push(F);
  partySync();
  session.G.camX = PX0;
  session.G.banner = { text: "找趴呢！Find a partner!", t: 2 };
  session.G.shake = 4;
  sfx("domain");
}

function partyEnd(F) {
  for (const f of session.G.fighters) {
    if (f.pPrev) {
      f.x = f.pPrev[0];
      f.y = f.pPrev[1];
      f.vx = f.vy = 0;
    }
    f.pPrev = null;
    f.arena = null;
    f.wolfA = 0;
    f.caged = 0;
    if (f.alive !== false) fixOverlap(f);
  }
  F.ended = 1;
  F.life = 0;
  session.G.projs = [];
  partySync();
  sfx("tele");
}

function partySync() {
  const on = !!partyOn();
  if (on && !PLATS._saved) {
    const F = partyOn();
    PLATS._saved = PLATS.splice(0);
    for (const A of F.ar) PLATS.push({ x: Math.round((A[0] + A[1]) / 2 - 40), y: 176, w: 80 });
    if (F.wolf && !F.wolfA) PLATS.push({ x: PX0 + 236, y: 96, w: 40 });
  } else if (!on && PLATS._saved) {
    PLATS.splice(0, PLATS.length, ...PLATS._saved);
    PLATS._saved = null;
  }
}

function partyBounds(e) {
  const F = partyOn();
  if (!F) return null;
  if (e.wolfA) return [PX0 + 12, PX0 + 500 - e.w];
  if (e.caged) return [PX0 + 238, PX0 + 274 - e.w];
  if (e.arena == null) return null;
  const A = F.ar[e.arena] || F.ar[0];
  return [A[0], A[1] - e.w];
}

function partyClampX(e, x) {
  const B = partyBounds(e);
  return B ? Math.max(B[0], Math.min(B[1], x)) : x;
}

function chTransfer(src, tgt, dmg, o) {
  const F = partyOn();
  if (!F || F.wolfA || F.wolf == null || o.raw || !(dmg > 0) || tgt.team !== F.team) return dmg;
  const w = session.G.fighters.find((f) => f.id === F.wolf);
  if (!w || w === tgt || w.alive === false || w.koT > 0) return dmg;
  const tr = dmg * 0.05,
    own = session.G.fighters.find((f) => f.id === F.owner) || src;
  damage(own, w, Math.max(1, Math.round(tr)), { raw: 1, col: "#c0a0ff" });
  return dmg - tr;
}

function zzSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    // Do Re Mi
    e.cast = 0.3;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    sfx("chime");
    [
      ["Do", 6, "#ff8ac8"],
      ["Re", 0, "#ffd23f"],
      ["Mi", -6, "#7ad7ff"],
    ].forEach(([s, dy, c], i) =>
      session.G.projs.push({
        type: "note",
        x: (e.face > 0 ? e.x + e.w : e.x - 9) - e.face * i * 16,
        y: e.y + 10 + dy,
        w: 9,
        h: 9,
        vx: e.face * 300,
        y0: e.y + 10 + dy,
        age: -i * 0.05,
        syl: s,
        col: c,
        life: 1.2,
        owner: e,
      }),
    );
    return true;
  }
  if (n === 2) {
    // 節拍器
    e.cast = 0.2;
    e.castType = 2;
    e.cd[2] = cd[2];
    e.atkT = 0;
    e.metro = { t: 0, beat: 0 };
    sfx("chime");
    floatT(cx(e), e.y - 16, "♩ = 120", "#ffd23f", 10, 0.8, -25);
    return true;
  }
  if (n === 3) {
    // High C
    e.cast = 0.45;
    e.castType = 3;
    e.cd[3] = cd[3];
    e.atkT = 0;
    sfx("bell");
    session.G.shake = Math.max(session.G.shake, 4);
    session.G.fx.push({ type: "hic", x: cx(e), y: e.y + 12, dir: 0, life: 0.6, max: 0.6 });
    for (const t of enemiesOf(e)) {
      if (t.alive === false || t.koT > 0) continue;
      const dx = cx(t) - cx(e),
        dy = t.y + t.h / 2 - (e.y + e.h / 2);
      if (Math.hypot(dx, dy * 1.2) < 160)
        damage(e, t, 45, {
          kb: 260,
          up: 110,
          dir: dx >= 0 ? 1 : -1,
          big: true,
          stop: 0.06,
          col: "#ff8ac8",
        });
    }
    floatT(cx(e), e.y - 18, "High C！", "#ff8ac8", 11, 0.9, -25);
    return true;
  }
  if (n === 4) {
    // 音樂劇開演
    e.cast = 0.9;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    session.G.cut = { id: "zhizhi", t: ULT_CUT };
    sfx("cutIn");
    const ten = Math.random() < 0.01;
    const R = {
      type: "rhythm",
      id: Math.floor(Math.random() * 1e9),
      seed: Math.floor(Math.random() * 1e9),
      lanes: ten ? 10 : 4,
      ten: ten ? 1 : 0,
      owner: e.id,
      team: e.team,
      t: 0,
      life: 99,
      max: 99,
    };
    R.parts = session.G.fighters
      .filter(
        (f) =>
          f.alive !== false &&
          !(f.koT > 0) &&
          !f.isClone &&
          (f.kind === "teacher" || f.kind === "dummy"),
      )
      .map((f) => f.id);
    session.G.fx.push(R);
    session.G.freeze = RH_END + 1;
    session.G.banner = { text: ten ? "隱藏版！十鍵音樂劇！" : "音樂劇開演！", t: 1.8 };
    return true;
  }
  return false;
}

function rpenTick(e, dt) {
  const D = e.rpen;
  if (!D) return;
  if (e.stun > 0 || e.koT > 0) {
    e.rpen = null;
    return;
  }
  D.t += dt;
  e.vx = D.dir * 620;
  e.vy = Math.min(e.vy, 0);
  if (Math.random() < 0.9)
    part(
      cx(e) - D.dir * 6,
      e.y + e.h / 2 + (Math.random() - 0.5) * 6,
      -D.dir * 40,
      0,
      Math.random() < 0.6 ? "#ff3a3a" : "#ffffff",
      0.3,
      2,
      0,
    );
  const hb = { x: e.x - 8, y: e.y - 6, w: e.w + 16, h: e.h + 10 };
  for (const t of enemiesOf(e))
    if (t.alive !== false && !(t.koT > 0) && !D.hit.includes(t.id) && ov(hb, t)) {
      D.hit.push(t.id);
      damage(e, t, 55, { kb: 120, up: 170, dir: D.dir, col: "#ff4a4a", stop: 0.06, big: true });
      t.atkDownT = 4;
      t.markT = 4;
      floatT(cx(t), t.y - 26, "✗ 錯！攻擊↓ 受傷↑", "#ff6a6a", 10, 1.2, -20);
    }
  if (D.t >= 0.24) {
    e.rpen = null;
    e.vx = D.dir * 60;
    session.G.fx.push({ type: "redline", x0: D.x0, x1: cx(e), y: D.y, life: 0.6, max: 0.6 });
  }
}

function czTick(e, dt) {
  rpenTick(e, dt);
  if (e.markT > 0) e.markT = Math.max(0, e.markT - dt);
  for (const k of ["atkDownT", "zzBuffT"]) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.char && e.char.id === "chelsea") {
    let H = CH_HIST.get(e);
    if (!H) {
      H = [];
      CH_HIST.set(e, H);
    }
    e.hAcc = (e.hAcc || 0) + dt;
    if (e.hAcc >= 0.1) {
      e.hAcc = 0;
      if (e.alive !== false && !(e.koT > 0)) {
        H.push([e.x, e.y, e.hp]);
        if (H.length > 30) H.shift();
      } else H.length = 0;
    }
  }
  if (e.caged) {
    e.x = PX0 + 256 - e.w / 2;
    if (e.y > 96 - e.h) e.y = 96 - e.h;
    e.vx = 0;
    e.atkT = 0;
    e.cast = 0;
  }
  const M = e.metro;
  if (M) {
    M.t += dt;
    if (e.stun > 0 || e.koT > 0) {
      e.metro = null;
      return;
    }
    const beats = [0.15, 0.55, 0.95, 1.35];
    while (M.beat < 4 && M.t >= beats[M.beat]) {
      const side = M.beat % 2 === 0 ? e.face : -e.face;
      M.beat++;
      sfx("rim");
      const hb = { x: side > 0 ? cx(e) - 2 : cx(e) - 62, y: e.y - 26, w: 64, h: e.h + 30 };
      for (const t of enemiesOf(e))
        if (t.alive !== false && !(t.koT > 0) && ov(hb, t))
          damage(e, t, 17, { kb: 240, up: 110, dir: side, col: "#ffd23f", kbT: 0.3 });
      burst(cx(e) + side * 34, e.y + 4, 10, ["#ffd23f", "#ffffff"], 110, 0.3);
      session.G.parts.push({ ring: 1, x: cx(e) + side * 30, y: e.y + 10, life: 0.2, max: 0.2 });
    }
    if (M.t > 1.6) e.metro = null;
  }
}

function czProj(p, dt) {
  if (p.type === "wcard") {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy *= Math.max(0, 1 - dt * 2.5);
    for (const t of enemiesOf(p.owner))
      if (t.alive !== false && !(t.koT > 0) && ov(p, t)) {
        p.life = 0;
        damage(p.owner, t, 24, { kb: 50, up: 30, dir: Math.sign(p.vx) || 1, col: "#9fd8ff" });
        floatT(cx(t), t.y - 20, p.word, "#ffffff", 8, 0.8, -25);
        break;
      }
    if (p.x < -30 || p.x > WORLD_W + 30) p.life = 0;
    return;
  }
  if (p.type === "note") {
    p.age += dt;
    if (p.age < 0) return;
    p.x += p.vx * dt;
    p.y = p.y0 + Math.sin(p.age * 14) * 3;
    for (const t of enemiesOf(p.owner))
      if (t.alive !== false && !(t.koT > 0) && ov(p, t)) {
        p.life = 0;
        damage(p.owner, t, 22, { kb: 40, up: 30, dir: Math.sign(p.vx) || 1, col: p.col });
        burst(p.x + 4, p.y + 4, 5, [p.col, "#ffffff"], 60, 0.3);
        break;
      }
    if (p.x < -30 || p.x > WORLD_W + 30) p.life = 0;
    return;
  }
}

function czWorld(dt) {
  const P = partyOn();
  if (P && P.life <= dt + 0.001) partyEnd(P);
  partySync();
  const R = rhFx();
  if (R) {
    R.t += dt;
    if (R.t >= RH_END + (session.G.online ? 0.6 : 0)) rhFinish(R);
  }
}

function czSpd(e) {
  let m = 1;
  if (e.adrT > 0) m *= 1.35;
  if (e.zzBuffT > 0) m *= 1.5;
  if (e.wolfA) m *= 1.2;
  return m;
}

function czDmg(A, tgt, o) {
  let m = ccDmg(A, o);
  if (tgt && tgt.markT > 0) m *= 1.15;
  if (A.atkDownT > 0) m *= 0.7;
  if (A.zzBuffT > 0) m *= 1.5;
  if (A.wolfA) m *= 1.2;
  if (o && o.melee && A.char && A.char.id === "zhizhi") {
    A.beat = (A.beat || 0) + 1;
    if (A.beat % 4 === 0) {
      m *= 1.5;
      floatT(cx(tgt), tgt.y - 30, "♪ 重拍！", "#ff8ac8", 9, 0.8, -25);
    }
  }
  return m;
}
