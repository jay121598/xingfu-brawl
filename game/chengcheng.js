import { sfx } from "../audio/voices.js";
import { burst, damage, floatT, part } from "./combat.js";
import { cx, enemiesOf, ov, surfaceBelow } from "./state.js";
import { session } from "../session.js";
import { ULT_CUT } from "../graphics/specials.js";
import { tqEnemies } from "./tim-xiaoqi.js";
import { WORLD_W } from "../engine/base.js";
export { CC_T, ccDmg, ccPost, ccPre, ccProj, ccSkill, ccTick };

const CC_T = new Set(["enzyme"]);

function ccSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    // 膝跳反射
    e.cast = 0.3;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    e.reflexT = 1.5;
    sfx("chime");
    floatT(cx(e), e.y - 16, "反射弧準備！", "#9fffb0", 9, 0.6, -25);
    return true;
  }
  if (n === 2) {
    // 消化酵素
    e.cast = 0.3;
    e.castType = 2;
    e.cd[2] = cd[2];
    e.atkT = 0;
    sfx("throw");
    session.G.projs.push({
      type: "enzyme",
      x: cx(e) + e.face * 8 - 4,
      y: e.y + 6,
      w: 8,
      h: 8,
      vx: e.face * 230,
      vy: -230,
      land: 0,
      acc: 0,
      life: 4,
      owner: e,
    });
    return true;
  }
  if (n === 3) {
    // 腎上腺素
    e.cast = 0.25;
    e.castType = 3;
    e.cd[3] = cd[3];
    e.atkT = 0;
    e.adrT = 4;
    sfx("refill");
    session.G.parts.push({ ring: 1, x: cx(e), y: e.y + e.h / 2, life: 0.3, max: 0.3 });
    floatT(cx(e), e.y - 18, "腎上腺素！", "#ff6a6a", 10, 0.9, -25);
    return true;
  }
  if (n === 4) {
    // 普斯普斯起床起床
    e.cast = 0.9;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    session.G.cut = { id: "chengcheng", t: ULT_CUT };
    sfx("cutIn");
    sfx("cc_ult");
    session.G.banner = { text: "普斯普斯～起床起床！", t: 2 };
    for (const t of tqEnemies(e)) {
      t.sleepyT = t.boss ? 2.5 : 5;
      t.revT = Math.max(t.revT || 0, t.sleepyT);
      floatT(cx(t), t.y - 26, "Zzz…", "#bfe8ff", 11, 1.4, -16);
    }
    return true;
  }
  return false;
}

function ccTick(e, dt) {
  for (const k of ["reflexT", "adrT", "sleepyT"]) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.sleepyT > 0 && Math.random() < 0.04) floatT(cx(e) + 6, e.y - 6, "z", "#bfe8ff", 8, 0.8, -30);
}

function ccPre(src, tgt, dmg, o) {
  if (!(tgt.reflexT > 0) || !src || src === tgt || o.raw || o.wake || src.team === tgt.team)
    return false;
  tgt.reflexT = 0;
  tgt.cast = 0;
  const s = src.isClone && src.owner ? src.owner : src;
  floatT(cx(tgt), tgt.y - 24, "膝跳反射！", "#9fffb0", 11, 1, -20);
  sfx("heavy");
  session.G.shake = Math.max(session.G.shake, 4);
  burst(cx(tgt), tgt.y + 14, 12, ["#9fffb0", "#ffffff"], 120, 0.35);
  if (s.alive !== false && !(s.koT > 0))
    damage(tgt, s, 45, {
      kb: 200,
      up: 130,
      dir: cx(s) >= cx(tgt) ? 1 : -1,
      stun: 0.5,
      big: true,
      col: "#9fffb0",
      stop: 0.06,
    });
  return true;
}

function ccDmg(A, o) {
  let m = 1;
  if (A.adrT > 0 && o && o.melee) m *= 1.25;
  return m;
}

function ccPost(src, tgt, dmg, o) {
  if (tgt.sleepyT > 0 && src && src.team !== tgt.team && !o.wake && dmg > 0) {
    tgt.sleepyT = 0;
    tgt.revT = 0;
    floatT(cx(tgt), tgt.y - 34, "驚醒！", "#ffd23f", 12, 1.2, -18);
    damage(src, tgt, 100, { raw: 1, wake: 1, big: true, col: "#ffd23f", stop: 0.05 });
  }
  const A = src && src.isClone && src.owner ? src.owner : src;
  if (A && A.char && A.char.id === "chengcheng" && o.melee && dmg > 0) {
    if (A.hp < A.maxHp * 0.5) {
      const v = Math.max(1, Math.round(dmg * 0.1));
      A.hp = Math.min(A.maxHp, A.hp + v);
    }
    if (session.G.t - (A.ccV == null ? -9 : A.ccV) > 4 && Math.random() < 0.35) {
      A.ccV = session.G.t;
      sfx("cc_atk");
    }
  }
}

function ccProj(p, dt) {
  if (p.type !== "enzyme") return;
  if (!p.land) {
    p.vy += 800 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (!p.hit)
      for (const t of enemiesOf(p.owner))
        if (t.alive !== false && !(t.koT > 0) && ov(p, t)) {
          p.hit = 1;
          damage(p.owner, t, 14, { col: "#c8ff5a" });
          p.vx = 0;
          p.vy = Math.max(p.vy, 120);
          break;
        }
    const sy = surfaceBelow(p.x + p.w / 2, p.y);
    if (p.vy > 0 && p.y + p.h >= sy) {
      p.land = 1;
      const c = p.x + p.w / 2;
      p.x = c - 34;
      p.w = 68;
      p.y = sy - 8;
      p.h = 8;
      p.life = 3.2;
      sfx("splash");
      burst(c, sy - 2, 12, ["#c8ff5a", "#7ad04a", "#ffffff"], 90, 0.4);
    }
    if (p.x < -40 || p.x > WORLD_W + 40) p.life = 0;
    return;
  }
  p.acc += dt;
  const zone = { x: p.x, y: p.y - 26, w: p.w, h: p.h + 26 };
  for (const t of enemiesOf(p.owner))
    if (t.alive !== false && !(t.koT > 0) && ov(zone, t)) {
      t.slowT = Math.max(t.slowT || 0, 0.3);
      if (p.acc >= 0.5) damage(p.owner, t, 8, { col: "#c8ff5a" });
    }
  if (p.acc >= 0.5) p.acc -= 0.5;
  if (Math.random() < 0.3)
    part(
      p.x + Math.random() * p.w,
      p.y + 2,
      0,
      -30,
      Math.random() < 0.5 ? "#c8ff5a" : "#ffffff",
      0.5,
      1,
      0,
    );
}
