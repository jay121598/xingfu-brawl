import { ccPost, ccPre } from "./chengcheng.js";
import { dmgExtra } from "./tim-xiaoqi.js";
import { chTransfer } from "./chelsea-zhizhi.js";
import { session } from "../session.js";
import { sfx } from "../audio/voices.js";
import { cx } from "./state.js";
import { enGain, essayDmg, waterSplash } from "./skills.js";
import { nineLives } from "../story/hero.js";
import { storyBossDown } from "../story/battle.js";
export { burst, damage, floatT, part };
// ================= 特效 =================
function part(x, y, vx, vy, col, life, size = 1, grav = 300) {
  if (session.G.parts.length > 320) return;
  session.G.parts.push({ x, y, vx, vy, col, life, max: life, size, grav });
}

function burst(x, y, n, cols, sp = 120, life = 0.5, size = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2,
      s = sp * (0.3 + Math.random() * 0.7);
    part(
      x,
      y,
      Math.cos(a) * s,
      Math.sin(a) * s - 40,
      cols[i % cols.length],
      life * (0.6 + Math.random() * 0.6),
      size,
    );
  }
}

function floatT(x, y, text, col = "#fff", size = 9, life = 0.8, vy = -40) {
  session.G.floats.push({ x, y, text, col, size, life, max: life, vy });
}

function damage(src, tgt, dmg, o = {}) {
  if (!tgt.alive || tgt.koT > 0 || tgt.invT > 0) return;
  if (ccPre(src, tgt, dmg, o)) return;
  if (tgt.boss && session.G.story) {
    o = Object.assign({}, o);
    if (o.kb) o.kb *= 0.35;
    if (o.up) o.up *= 0.4;
    if (o.stun) o.stun *= 0.4;
    if (o.kbT) o.kbT *= 0.5;
  }
  // 廣順桌球霸體：一般攻擊打不斷（不被擊退、短暫暈眩無效、受傷 -20%），大招或累積受傷 140 才會破
  if (tgt.pp && !tgt.boss && !o.raw) {
    const Q = tgt.pp;
    if (!Q.brk && (o.big || (o.stun || 0) >= 0.6 || (Q.tk || 0) >= 90)) {
      Q.brk = 1;
      floatT(cx(tgt), tgt.y - 24, "霸體破！", "#ff6a6a", 10, 0.9, -25);
    }
    if (!Q.brk) {
      o = Object.assign({}, o);
      delete o.kb;
      delete o.up;
      delete o.kbT;
      if ((o.stun || 0) < 0.6) delete o.stun;
      Q.tk = (Q.tk || 0) + dmg;
      if (session.G.t - (Q.armT || -9) > 0.6) {
        Q.armT = session.G.t;
        floatT(cx(tgt), tgt.y - 24, "霸體", "#ffd23f", 9, 0.6, -25);
      }
    }
  }
  if (
    session.G.exec &&
    !o.raw &&
    !o.splash &&
    tgt === session.G.exec.target &&
    (src === session.G.exec.caster || src.owner === session.G.exec.caster)
  ) {
    const X = session.G.exec;
    session.G.exec = null;
    floatT(cx(tgt), tgt.y - 28, "死刑執行！", "#ff2020", 14, 1.5, -15);
    sfx("doom");
    session.G.shake = 8;
    damage(X.caster, tgt, 999999, { raw: 1, exec: 1, big: true, col: "#ff2020", stop: 0.2 });
    return;
  }
  if (src.essay && src.essay.owner === tgt) {
    const es = src.essay;
    src.essay = null;
    const ed = essayDmg(es.t);
    floatT(cx(src), src.y - 28, "交作文！拖了 " + es.t.toFixed(1) + " 秒", "#ffd23f", 10, 1.4, -22);
    sfx("paper");
    damage(tgt, src, ed, { raw: 1, big: true, col: "#ff5a5a", stop: 0.08, kb: 120, up: 120 });
  }
  if (src.weakT > 0 && !o.melee && !o.raw) dmg *= 0.39;
  if (session.G.pool && !session.G.pool.closing && session.G.pool.owner === src && !o.raw) dmg *= 1.5;
  if (!o.raw) {
    const A = src.isClone && src.owner ? src.owner : src;
    let m = 1;
    if (tgt.devalT > 0) m *= 1.15;
    if (A.coupleAtk) m *= 1.1;
    if (A.char && A.char.id === "guangshun") m *= 1 + 0.1 * Math.max(0, 1 - A.hp / A.maxHp);
    if (A.yzBuffT > 0) m *= 1.05;
    if (A.yzDebuffT > 0) m *= 0.95;
    m *= dmgExtra(A, tgt, o);
    if (o.melee && A.fieldReady) {
      m *= 1.3;
      A.fieldReady = 0;
      o.stun = Math.max(o.stun || 0, 0.4);
      floatT(cx(tgt), tgt.y - 30, "田野調查！", "#8ff0c8", 10, 1, -20);
    }
    if (tgt.shaveT > 0) m *= 0.8;
    if (tgt.boss && tgt.boss.weakT > 0 && session.G.story) {
      m *= 2;
      o.col = "#ffd23f";
      o.big = true;
    }
    dmg *= m;
    dmg = chTransfer(src, tgt, dmg, o);
    ccPost(src, tgt, dmg, o);
    if (tgt.shieldHp > 0) {
      const ab = Math.min(tgt.shieldHp, dmg * (src.dmgMul || 1));
      tgt.shieldHp -= ab;
      dmg -= ab / (src.dmgMul || 1);
      sfx("foamHit");
      if (tgt.shieldHp <= 0) {
        tgt.shieldHp = 0;
        tgt.shieldT = 0;
        floatT(cx(tgt), tgt.y - 22, "護盾破裂", "#9fe8ff", 9, 0.9, -20);
      }
      if (dmg <= 0.5) {
        tgt.hurt = 0.06;
        floatT(cx(tgt), tgt.y - 14, "抵擋", "#9fe8ff", 8, 0.6, -30);
        return;
      }
    }
  }
  dmg = Math.round(dmg * (src.dmgMul || 1));
  if (!tgt.dmgFrom) tgt.dmgFrom = new Map();
  tgt.dmgFrom.set(src, (tgt.dmgFrom.get(src) || 0) + Math.min(dmg, Math.max(0, tgt.hp)));
  tgt.hp -= dmg;
  {
    const at = src && (src.owner || src);
    if (at && at !== tgt && at.netUid) at.dd = (at.dd || 0) + dmg;
  }
  if (tgt.hp <= 0) nineLives(tgt);
  tgt.hurt = 0.16;
  tgt.sinceHit = 0;
  const dir = o.dir || (cx(tgt) >= cx(src) ? 1 : -1);
  if (o.kb) {
    tgt.vx = dir * o.kb;
    tgt.vy = -(o.up || 0);
    if (o.up) tgt.onGround = false;
    tgt.kbT = Math.max(tgt.kbT, o.kbT || 0.22);
  }
  if (o.nonum) sfx("foamHit");
  else sfx(o.big ? "heavy" : "hit");
  if (o.stun) {
    sfx("stun");
    tgt.stun = Math.max(tgt.stun, o.stun);
    floatT(cx(tgt), tgt.y - 12, "暈眩！", "#ff8ad8", 9, 1);
  }
  if (o.sum) o.sum.v += dmg;
  if (
    o.melee &&
    dmg > 0 &&
    tgt.char &&
    tgt.char.id === "xiaojie" &&
    src &&
    src !== tgt &&
    src.kind === "teacher" &&
    src.alive &&
    !(src.koT > 0)
  ) {
    const r = Math.max(1, Math.round(dmg * 0.05));
    damage(tgt, src, r, { raw: 1, col: "#c49bff" });
  }
  {
    const atk = src.isClone && src.owner ? src.owner : src;
    const ultOn =
      (session.G.pool && session.G.pool.owner === atk && !session.G.pool.closing) ||
      (session.G.domain && session.G.domain.owner === atk) ||
      atk.xjGrav > 0;
    if (dmg > 0 && atk !== tgt && !o.exec) {
      if (!ultOn && !o.ult) enGain(atk, dmg * 0.3);
      enGain(tgt, dmg * 0.12);
    }
  }
  if (!o.nonum)
    floatT(
      cx(tgt) + (Math.random() * 10 - 5),
      tgt.y - 2,
      String(dmg),
      o.col || (tgt === session.G.player ? "#ff7a7a" : src.isClone ? "#9ff0ff" : "#ffffff"),
      o.big ? 12 : 10,
      0.7,
    );
  if (!o.nonum)
    burst(
      cx(tgt),
      tgt.y + tgt.h / 2,
      o.big ? 10 : 5,
      ["#fff", "#ffd23f", "#ff8a3d"],
      o.big ? 160 : 100,
      0.35,
    );
  session.G.shake = Math.max(session.G.shake, o.big ? 4 : 2);
  if (o.stop) session.G.freeze = Math.max(session.G.freeze, o.stop);
  if (
    src.inWater &&
    src.char &&
    src.char.id === "guangshun" &&
    !o.splash &&
    !o.raw &&
    !o.nonum &&
    dmg >= 10 &&
    session.G.t - (tgt.splashT || -9) > 0.8
  ) {
    tgt.splashT = session.G.t;
    waterSplash(cx(tgt), tgt.y + tgt.h, 0);
    const sd = Math.max(2, Math.round(dmg * 0.08));
    setTimeout(() => {
      if (session.G && tgt.alive && tgt.koT <= 0) damage(src, tgt, sd, { splash: 1, col: "#7fd3f7" });
    }, 0);
  }
  if (src.team === 1) {
    session.G.total += dmg;
    session.G.combo = session.G.comboT > 0 ? session.G.combo + 1 : 1;
    session.G.comboT = 1.3;
    session.G.maxCombo = Math.max(session.G.maxCombo, session.G.combo);
  }
  if (tgt.hp <= 0 && tgt.boss && session.G.story) {
    tgt.hp = 0;
    storyBossDown(tgt);
  } else if (tgt.hp <= 0 && tgt.storyClone) {
    tgt.alive = false;
    burst(cx(tgt), tgt.y + 17, 16, ["#ff9a5a", "#fff"], 110, 0.45);
    sfx("summon");
    session.G.fighters = session.G.fighters.filter((f) => f !== tgt);
  } else if (tgt.hp <= 0) {
    tgt.hp = 0;
    if (tgt.kind === "dummy") {
      tgt.koT = 1.4;
      sfx("ko");
      floatT(cx(tgt), tgt.y - 24, "K.O.!", "#ff4a4a", 16, 1.2, -20);
    } else if (!tgt.isClone) {
      tgt.koT = 1.8;
      tgt.essay = null;
      {
        const at = src && (src.owner || src);
        if (at && at !== tgt && at.netUid) at.kos = (at.kos || 0) + 1;
      }
      if (tgt.stocks != null) {
        tgt.stocks--;
        if (tgt.stocks <= 0) tgt.out = true;
      }
      sfx("ko");
      floatT(cx(tgt), tgt.y - 24, "倒地！", "#ff4a4a", 14, 1.2, -20);
    }
  }
}
