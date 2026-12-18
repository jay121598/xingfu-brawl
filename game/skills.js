import { timSkill, tqSilenced, xqSkill } from "./tim-xiaoqi.js";
import { chSkill, zzSkill } from "./chelsea-zhizhi.js";
import { ccSkill } from "./chengcheng.js";
import { session } from "../session.js";
import { FONT, GRAV, GROUND_Y, H, W, WORLD_W, ctx } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { QUOTES, invertPal } from "./characters.js";
import { latch } from "../engine/input.js";
import { alliesOf, baseBody, cx, enemiesOf, fixOverlap, heal, ov, surfaceBelow } from "./state.js";
import { burst, damage, floatT, part } from "./combat.js";
import { ULT_CUT } from "../graphics/specials.js";
import { mnSkill } from "../story/hero.js";
import { bossEcho } from "../story/battle.js";
import { drawTitleTag, nameCol } from "./cosmetics.js";
export {
  EN_MAX,
  NAGS,
  PP_MAX,
  PP_RANGE,
  XJ_T,
  applyVerdict,
  attackHitbox,
  bballBoom,
  drawXJ,
  drawXJFx,
  drawXJProj,
  enGain,
  essayDmg,
  explodePin,
  frontEnemy,
  nearestEnemy,
  ppFx,
  ppOffset,
  ppPath,
  startAttack,
  useSkill,
  useSkill0,
  waterSplash,
  xjProj,
  xjTick,
};
// ================= 攻擊與技能 =================
function startAttack(e) {
  if (e.atkT > 0) {
    if (e.combo < 3) e.queued = true;
    return;
  }
  e.combo = e.comboWin > 0 && e.combo < 3 ? e.combo + 1 : 1;
  const a = e.char.atk[e.combo];
  if (e.inWater) waterSplash(cx(e) + e.face * 10, e.y + e.h, 0);
  e.atkT = e.atkDur = a.dur;
  e.hitSet = new Set();
  sfx(e.combo === 3 ? "swingBig" : "swing");
  e.comboWin = 0;
  e.queued = false;
  if (e.combo === 3 && e.onGround) e.vx = e.face * 170;
}

function attackHitbox(e) {
  const a = e.char.atk[e.combo];
  const s = e.scale || 1,
    rg = a.range * s;
  return { x: e.face > 0 ? e.x + e.w - 2 : e.x - rg + 2, y: e.y + 6 * s, w: rg, h: 24 * s };
}

const EN_MAX = 100;

function enGain(e, v) {
  if (!e || e.isClone || e.kind !== "teacher" || !(v > 0)) return;
  if (e.char && e.char.id === "shishi" && !e.boss) v *= 0.82;
  if (e.char && e.char.id === "xiaoqi" && !e.boss) v *= 0.7;
  if (e.char && e.char.id === "zhizhi" && !e.boss) v *= 0.5;
  if (e.char && e.char.id === "chelsea" && !e.boss) v *= 0.7;
  if ((e.ultLock || 0) > 0) return;
  const b = e.en || 0;
  e.en = Math.min(EN_MAX, b + v);
  if (b < EN_MAX && e.en >= EN_MAX) {
    floatT(cx(e), e.y - 26, "大招集滿！", "#ff9ad0", 11, 1.2, -22);
    if (e === session.G.player) sfx("bell");
  }
}

function useSkill(e, n) {
  if (n >= 1 && n <= 4 && tqSilenced(e)) return false;
  if (n === 4 && e.kind === "teacher" && (e.en || 0) < EN_MAX) {
    if ((e === session.G.player || e.netUid) && (!e.enMsg || session.G.t - e.enMsg > 0.9)) {
      e.enMsg = session.G.t;
      floatT(cx(e), e.y - 14, "能量不足 " + Math.floor(e.en || 0) + "%", "#ff9ad0", 9, 0.8, -25);
    }
    return false;
  }
  const ok = useSkill0(e, n);
  if (ok && e.boss && session.G.story) bossEcho(e, n);
  if (ok && n === 4 && e.ufxId) e.ufxT = 1.8;
  if (ok && n === 4 && e.kind === "teacher") {
    e.en = 0;
    e.cd[4] = 0;
    e.ultLock = e.char.id === "junbao" ? 3.3 : 1.2;
  }
  if (ok && n >= 1 && n <= 3 && e.char && e.char.id === "junbao") {
    e.skCnt = (e.skCnt || 0) + 1;
    if (e.skCnt % 3 === 0) {
      e.shaveT = 3;
      floatT(cx(e), e.y - 22, "刮鬍泡護盾！", "#ffffff", 10, 1.2, -20);
      sfx("refill");
    }
  }
  return ok;
}

function useSkill0(e, n) {
  if (e.cd[n] > 0 || e.cast > 0 || e.stun > 0 || e.kbT > 0 || e.dash || e.channel) return false;
  if (e.silenceT > 0) {
    if (!e.silMsg || session.G.t - e.silMsg > 0.8) {
      e.silMsg = session.G.t;
      floatT(cx(e), e.y - 14, "技能被沒收！", "#ff8a8a", 9);
    }
    return false;
  }
  if (e.char.id === "cangge") return canggeSkill(e, n);
  if (e.char.id === "guangshun") return guangshunSkill(e, n);
  if (e.char.id === "junbao") return junbaoSkill(e, n);
  if (e.char.id === "yingzhu") return yingzhuSkill(e, n);
  if (e.char.id === "shishi") return shishiSkill(e, n);
  if (e.char.id === "maoniang") return mnSkill(e, n);
  if (e.char.id === "xiaojie") return xiaojieSkill(e, n);
  if (e.char.id === "tim") return timSkill(e, n);
  if (e.char.id === "chelsea") return chSkill(e, n);
  if (e.char.id === "chengcheng") return ccSkill(e, n);
  if (e.char.id === "zhizhi") return zzSkill(e, n);
  if (e.char.id === "xiaoqi") return xqSkill(e, n);
  const d = session.G.domain;
  if (n === 1) {
    e.cast = 0.32;
    e.castType = 1;
    e.cd[1] = e.char.cd[1];
    e.atkT = 0;
    const text = QUOTES[Math.floor(Math.random() * QUOTES.length)];
    ctx.font = "11px " + FONT;
    const w = Math.ceil(ctx.measureText(text).width) + 8;
    session.G.projs.push({
      type: "text",
      text,
      w,
      h: 15,
      x: e.face > 0 ? e.x + e.w : e.x - w,
      y: e.y + 1,
      vx: e.face * 250,
      life: 1.3,
      owner: e,
    });
    burst(e.face > 0 ? e.x + e.w + 2 : e.x - 2, e.y + 9, 4, ["#fff", "#ffe08a"], 60, 0.3);
    sfx("talk");
  } else if (n === 2) {
    if (d && d.owner === e && d.clone && d.clone.alive && !d.closing) {
      const c = d.clone,
        ax = e.x,
        ay = e.y;
      burst(cx(e), e.y + 17, 12, ["#7ad7ff", "#fff"], 90, 0.4);
      burst(cx(c), c.y + 17, 12, ["#ff9a5a", "#fff"], 90, 0.4);
      e.x = c.x;
      e.y = c.y;
      c.x = ax;
      c.y = ay;
      e.vx = e.vy = c.vx = c.vy = 0;
      fixOverlap(e);
      fixOverlap(c);
      e.cd[2] = 1.5;
      floatT(cx(e), e.y - 14, "換位！", "#7ad7ff", 10);
      sfx("swap");
    } else {
      e.cast = 0.22;
      e.castType = 2;
      e.cd[2] = e.char.cd[2];
      sfx("throw");
      session.G.projs.push({
        type: "pin",
        x: cx(e) - 3 + e.face * 8,
        y: e.y + 6,
        w: 6,
        h: 6,
        vx: e.face * 240,
        vy: -210,
        life: 1.6,
        owner: e,
      });
    }
  } else if (n === 3) {
    e.cast = 0.35;
    e.castType = 3;
    e.cd[3] = e.char.cd[3];
    const k = ["basin", "plateau", "stream"][Math.floor(Math.random() * 3)];
    const dir = e.face,
      c = cx(e);
    const base = surfaceBelow(c, e.y + e.h - 4);
    const name = { basin: "盆地", plateau: "台地", stream: "溪流" }[k];
    floatT(c, e.y - 18, "地理召喚：" + name + "！", "#b6ff7a", 10, 1.1, -25);
    sfx(k === "stream" ? "water" : "rumble");
    if (k === "basin") {
      for (const off of [42, 176]) {
        const mx = c + dir * off - 20;
        addTerrain({ kind: "mount", x: mx, w: 40, fullH: 66, base, life: 3, owner: e, solid: true });
      }
    } else if (k === "plateau") {
      const px = dir > 0 ? c + 22 : c - 22 - 110;
      addTerrain({ kind: "plateau", x: px, w: 110, fullH: 46, base, life: 3, owner: e, solid: true });
    } else {
      const sx = dir > 0 ? c - 6 : c - 274;
      addTerrain({
        kind: "stream",
        x: sx,
        w: 280,
        fullH: 14,
        base,
        life: 2,
        owner: e,
        dir,
        solid: false,
        tick: 0,
      });
    }
  } else if (n === 4) {
    if (e.isClone || d) return false;
    e.cast = 0.6;
    e.castType = 4;
    e.cd[4] = e.char.cd[4];
    const c = baseBody({
      kind: "teacher",
      char: e.char,
      name: "土土",
      x: e.x - e.face * 26,
      y: e.y,
      w: 14,
      h: 34,
      hp: 1,
      maxHp: 1,
      team: e.team,
      pal: invertPal(e.pal),
      dmgMul: 1,
      isClone: true,
      face: e.face,
      ai: { t: 0, lastX: 0, stuck: 0 },
    });
    fixOverlap(c);
    session.G.fighters.push(c);
    session.G.domain = { owner: e, t: 10, k: 0, closing: false, clone: c, ox: cx(e), oy: e.y + 17 };
    burst(cx(c), c.y + 17, 24, ["#ff9a5a", "#ffd23f", "#fff"], 140, 0.6, 2);
    session.G.banner = { text: "地理實察・大里杙", t: 1.8 };
    sfx("cutIn");
    session.G.cut = { id: "guoshi", t: ULT_CUT };
    session.G.shake = 5;
  }
  return true;
}

function essayDmg(t) {
  return Math.round(10 * Math.pow(1.45, t));
}

function nearestEnemy(e, maxD) {
  let b = null,
    bd = maxD || 9999;
  for (const t of enemiesOf(e)) {
    const d = Math.hypot(cx(t) - cx(e), t.y + t.h / 2 - (e.y + e.h / 2));
    if (d < bd) {
      bd = d;
      b = t;
    }
  }
  return b;
}

function junbaoSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    e.cast = 0.3;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    sfx("throw");
    floatT(cx(e), e.y - 16, "擲骰子！", "#ffe08a", 9, 0.8, -25);
    session.G.projs.push({
      type: "dice",
      x: cx(e) + e.face * 10 - 5,
      y: e.y + 4,
      w: 10,
      h: 10,
      vx: e.face * 250,
      vy: -230,
      face: 1,
      ft: 0,
      rot: 0,
      bounces: 0,
      life: 2.2,
      owner: e,
    });
  } else if (n === 2) {
    const t = nearestEnemy(e, 420);
    if (t) e.face = cx(t) >= cx(e) ? 1 : -1;
    const dir = e.face,
      X = t ? Math.abs(cx(t) - cx(e)) : 150,
      Y = t ? e.y + e.h / 2 - (t.y + t.h / 2) : 0,
      L = Math.max(70, X + 28);
    let f, label;
    if (Math.abs(Y) < 24) {
      const A = 14,
        k = (2 * Math.PI) / (L / 1.5);
      f = (x) => A * Math.sin(k * x);
      label = "y = " + (A / 10).toFixed(1) + " sin(" + (k * 10).toFixed(2) + "x)";
    } else if (Y > 0) {
      const K = Y + 30,
        h = L / (1 + Math.sqrt(30 / K)),
        a = K / (h * h);
      f = (x) => -a * (x - h) * (x - h) + K;
      label =
        "y = -" + (a * 10).toFixed(2) + "(x - " + (h / 10).toFixed(1) + ")² + " + (K / 10).toFixed(1);
    } else {
      const m = Y / L;
      f = (x) => m * x;
      label = "y = " + m.toFixed(2) + "x";
    }
    const dur = 0.28 + L / 950;
    e.dash = { t: 0, dur, sx: e.x, sy: e.y, dir, L, f, hit: new Set() };
    e.cast = dur;
    e.castType = 2;
    e.cd[2] = cd[2];
    e.vx = e.vy = 0;
    e.atkT = 0;
    const pts = [];
    for (let i = 0; i <= 48; i++) {
      const x = (L * i) / 48;
      pts.push([cx(e) + dir * x, e.y + e.h / 2 - f(x)]);
    }
    sfx("dash");
    sfx("chime");
    session.G.fx.push({
      type: "graph",
      pts,
      label,
      ox: cx(e),
      oy: e.y + e.h / 2,
      dir,
      life: 1.5,
      max: 1.5,
    });
  } else if (n === 3) {
    const t = nearestEnemy(e, 280);
    if (t) e.face = cx(t) >= cx(e) ? 1 : -1;
    e.cast = 0.35;
    e.castType = 3;
    e.cd[3] = cd[3];
    const tx = t ? cx(t) : cx(e) + e.face * 110,
      gy = t ? t.y + t.h : surfaceBelow(tx, e.y);
    session.G.projs.push({
      type: "root",
      x: tx - 16,
      y: gy - 150,
      w: 32,
      h: 26,
      vy: 0,
      gy,
      life: 2,
      owner: e,
    });
    floatT(tx, gy - 60, "√", "#7ad7ff", 16, 0.6, -10);
    sfx("rootFall");
  } else if (n === 4) {
    const t = nearestEnemy(e, 380);
    if (!t) {
      floatT(cx(e), e.y - 14, "沒有目標", "#bbb", 9);
      return false;
    }
    e.face = cx(t) >= cx(e) ? 1 : -1;
    e.cast = 0.9;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    session.G.banner = { text: "Bao力份子！", t: 1.4 };
    floatT(cx(e) + e.face * 20, e.y + 2, "BANG!", "#ffd23f", 12, 0.8);
    const N = 20,
      ax = cx(t),
      gy = t.y + t.h,
      A = 92,
      B = 98,
      clouds = [];
    for (let i = 0; i < N; i++) {
      const th = Math.PI * (1 - i / (N - 1)),
        c = Math.cos(th),
        sn = Math.sin(th);
      clouds.push({
        x: Math.max(
          4,
          Math.min(
            WORLD_W - 4,
            ax + A * Math.sign(c) * Math.pow(Math.abs(c), 0.55) + (Math.random() * 6 - 3),
          ),
        ),
        y: gy - 5 - B * Math.pow(sn, 0.55) + (Math.random() * 6 - 3),
        r: 2 + Math.floor(Math.random() * 2),
        cd: 0.25 + Math.random() * 0.5,
        pop: Math.min(i, N - 1 - i) * 0.03 + Math.random() * 0.04,
        ph: Math.random() * 6,
        kick: 0,
      });
    }
    session.G.foams.push({ owner: e, target: t, t: 3, el: 0, clouds, sum: { v: 0 } });
    sfx("cutIn");
    session.G.cut = { id: "junbao", t: 1.15, dur: 1.15 };
    t.stun = Math.max(t.stun, 3);
    t.foamT = 3;
    t.vx = 0;
    session.G.shake = 4;
  }
  return true;
}

function yingzhuSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    e.cast = 0.3;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    sfx("wave");
    sfx("yz_tui");
    session.G.projs.push({
      type: "wave",
      x: e.face > 0 ? e.x + e.w : e.x - 18,
      y: e.y + 2,
      w: 18,
      h: 30,
      vx: e.face * 230,
      life: 0.9,
      owner: e,
      hit: new Set(),
    });
    floatT(cx(e), e.y - 14, "燭之武退秦師", "#ffe08a", 9, 0.9, -25);
  } else if (n === 2) {
    e.cast = 0.35;
    e.castType = 3;
    e.cd[2] = cd[2];
    sfx("slash");
    session.G.swords.push({
      owner: e,
      t: 2.4,
      tick: 0.25,
      x: cx(e),
      y: e.y,
      ang: 0,
      side: 1,
      slashT: 0,
      dir: 1,
    });
    floatT(cx(e), e.y - 16, "項莊舞劍，意在沛公", "#e8e8ff", 9, 1.2, -22);
  } else if (n === 3) {
    e.cast = 0.28;
    e.castType = 1;
    e.cd[3] = cd[3];
    sfx("throw");
    session.G.projs.push({
      type: "stamp",
      x: e.face > 0 ? e.x + e.w : e.x - 16,
      y: e.y + 8,
      w: 16,
      h: 16,
      vx: e.face * 270,
      life: 1,
      owner: e,
      rot: 0,
    });
  } else if (n === 4) {
    const ts = enemiesOf(e);
    if (!ts.length) return false;
    e.cast = 0.8;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    session.G.banner = { text: "收作文囉！", t: 1.5 };
    sfx("cutIn");
    sfx("yz_ult");
    session.G.cut = { id: "yingzhu", t: ULT_CUT };
    session.G.shake = 3;
    for (const t of ts) {
      if (!t.essay) {
        t.essay = { t: 0, owner: e };
      }
      floatT(cx(t), t.y - 20, "作文：未交", "#ffd23f", 10, 1.2, -20);
    }
  }
  return true;
}

let NAGS;

function verdictFor(c, t) {
  const d = Math.round((c.dmgFrom && c.dmgFrom.get(t)) || 0);
  if (c.hp < c.maxHp * 0.05 && t.hp > c.hp * 10)
    return { d, crime: "殺人罪", law: "刑法第271條第1項", pun: "死刑", death: 1 };
  if (d >= 400)
    return {
      d,
      crime: "殺人未遂",
      law: "刑法第271條第2項",
      pun: "監禁 5 秒＋沒收技能 8 秒",
      jail: 5,
      sil: 8,
    };
  if (d >= 150)
    return { d, crime: "重傷罪", law: "刑法第278條", pun: "監禁 3 秒＋沒收技能 5 秒", jail: 3, sil: 5 };
  if (d >= 1) return { d, crime: "傷害罪", law: "刑法第277條", pun: "沒收技能 4 秒", sil: 4 };
  return { d, crime: "罪證不足", law: "無罪", pun: "當庭釋放", none: 1 };
}

function canggeSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    e.cast = 0.35;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    floatT(cx(e), e.y - 14, "三權分立", "#e8e2d0", 9, 0.9, -25);
    ["行政", "立法", "司法"].forEach((lb, i) => {
      const x = cx(e) + e.face * (38 + i * 40);
      session.G.pillars.push({
        x,
        base: surfaceBelow(x, e.y + e.h - 4),
        delay: i * 0.18,
        t: 0,
        lb,
        owner: e,
        hit: new Set(),
        snd: 0,
      });
    });
  } else if (n === 2) {
    const tg = nearestEnemy(e, 260);
    if (!tg) {
      floatT(cx(e), e.y - 14, "沒有目標", "#bbb", 9);
      return false;
    }
    e.cast = 0.4;
    e.castType = 1;
    e.cd[2] = cd[2];
    e.face = cx(tg) >= cx(e) ? 1 : -1;
    sfx("hand");
    session.G.hands.push({ owner: e, target: tg, t: 0, done: 0 });
    floatT(cx(tg), tg.y - 40, "看不見的手", "#ffe9a8", 9, 1, -15);
  } else if (n === 3) {
    e.channel = { t: 0, tick: 0, spawn: 0 };
    e.atkT = 0;
    floatT(cx(e), e.y - 14, "碎唸爆音波", "#ffb0b0", 9, 0.8, -25);
  } else if (n === 4) {
    if (session.G.court) return false;
    const ts = enemiesOf(e);
    if (!ts.length) return false;
    let tg = null,
      best = -1;
    for (const t of ts) {
      const d = (e.dmgFrom && e.dmgFrom.get(t)) || 0;
      if (d > best) {
        best = d;
        tg = t;
      }
    }
    e.cd[4] = cd[4];
    e.atkT = 0;
    const v = verdictFor(e, tg);
    session.G.court = { t: 0, intro: ULT_CUT, caster: e, target: tg, v, last: 0 };
    sfx("cutIn");
  }
  return true;
}

function shishiSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    e.cast = 0.3;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    sfx("throw");
    floatT(cx(e), e.y - 14, "通貨膨脹", "#9be37a", 9, 0.9, -25);
    session.G.projs.push({
      type: "cash",
      x: e.face > 0 ? e.x + e.w : e.x - 14,
      y: e.y + 9,
      w: 14,
      h: 8,
      vx: e.face * 290,
      life: 1.1,
      owner: e,
    });
  } else if (n === 2) {
    e.cast = 0.4;
    e.castType = 1;
    e.cd[2] = cd[2];
    e.atkT = 0;
    sfx("hand");
    floatT(cx(e), e.y - 14, "供需法則", "#ffd23f", 9, 0.9, -25);
    const x = Math.max(12, Math.min(WORLD_W - 12, cx(e) + e.face * 95));
    (session.G.mkts || (session.G.mkts = [])).push({
      x,
      y: surfaceBelow(x, e.y + e.h - 4),
      t: 0,
      owner: e,
      done: 0,
    });
  } else if (n === 3) {
    e.cast = 0.35;
    e.castType = 6;
    e.cd[3] = cd[3];
    e.atkT = 0;
    floatT(cx(e), e.y - 14, "政府補貼", "#7dff9a", 9, 0.9, -25);
    sfx("refill");
    heal(e, 90);
    for (const a of alliesOf(e)) if (Math.hypot(cx(a) - cx(e), a.y - e.y) < 150) heal(a, 65);
    session.G.fx.push({
      type: "ring",
      x: cx(e),
      y: e.y + e.h / 2,
      max: 150,
      col: "#7dff9a",
      life: 0.5,
      maxL: 0.5,
    });
    for (let i = 0; i < 14; i++)
      part(
        cx(e) + (Math.random() - 0.5) * 30,
        e.y + e.h,
        (Math.random() - 0.5) * 60,
        -60 - Math.random() * 80,
        Math.random() < 0.5 ? "#ffd23f" : "#7dff9a",
        0.7,
        2,
        120,
      );
  } else if (n === 4) {
    e.cast = 0.6;
    e.castType = 6;
    e.atkT = 0;
    session.G.banner = { text: "經濟大恐慌", t: 1.6 };
    sfx("doom");
    session.G.shake = 4;
    session.G.crash = { t: 0, owner: e, done: 0 };
  }
  return true;
}

function applyVerdict(C) {
  const { caster: c, target: t, v } = C;
  for (const k in latch) latch[k] = 0;
  if (c.dmgFrom) c.dmgFrom.set(t, 0);
  if (v.none) {
    c.cd[4] = 10;
    floatT(cx(t), t.y - 20, "無罪釋放", "#cccccc", 11, 1.2, -20);
    return;
  }
  if (v.sil) {
    t.silenceT = Math.max(t.silenceT, v.sil);
  }
  if (v.jail) {
    const jl = session.G.story ? v.jail * 0.5 : v.jail;
    t.jailT = Math.max(t.jailT, jl);
    t.stun = Math.max(t.stun, jl);
    t.vx = 0;
  }
  if (v.death) {
    session.G.exec = { caster: c, target: t, t: 10 };
    floatT(cx(t), t.y - 24, "死刑・蒼哥打中即執行", "#ff2020", 11, 1.8, -15);
  }
  floatT(cx(t), t.y - 30, v.crime, "#ffd23f", 11, 1.4, -20);
}

function waterSplash(x, y, big) {
  const n = big ? 16 : 8;
  for (let i = 0; i < n; i++)
    part(
      x + (Math.random() - 0.5) * 10,
      y - 2,
      (Math.random() - 0.5) * (big ? 160 : 100),
      -80 - Math.random() * (big ? 220 : 140),
      Math.random() < 0.5 ? "#bfe8ff" : "#ffffff",
      0.5,
      Math.random() < 0.4 ? 2 : 1,
      500,
    );
  if (big) sfx("splash");
}

function guangshunSkill(e, n) {
  const cd = e.char.cd,
    pool = session.G.pool && !session.G.pool.closing;
  if (n === 1) {
    const tg = frontEnemy(e, 440);
    e.cast = 0.55;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    e.vy = -380;
    e.onGround = false;
    e.smash = { t: 0, tg };
    sfx("jump");
    burst(cx(e), e.y + e.h, 6, ["#ffffff", "#dddddd"], 70, 0.3);
  } else if (n === 2) {
    const tg = frontEnemy(e, PP_RANGE);
    if (!tg) {
      e.cd[2] = cd[2];
      e.cast = 0.25;
      e.castType = 6;
      e.atkT = 0;
      sfx("pong");
      const sx = cx(e) + e.face * 14,
        sy = e.y + 11;
      ppFx(sx, sy, "乒", 0);
      session.G.projs.push({ type: "ppmiss", x: sx, y: sy, sx, sy, k: 0, dir: e.face, life: 2 });
      floatT(cx(e), e.y - 16, "打空了！", "#bbbbbb", 9, 0.8, -25);
      return true;
    }
    e.atkT = 0;
    e.pp = { t: 0, target: tg, hits: 0, ball: null };
  } else if (n === 3) {
    if (pool && e.inWater) {
      e.cd[3] = 3.5;
      e.cast = 0.45;
      e.castType = 5;
      e.swimD = { t: 0, hit: new Set() };
      sfx("splash");
      floatT(cx(e), e.y - 16, "游泳衝刺", "#7fd3f7", 9, 0.8, -25);
    } else {
      e.cast = 0.3;
      e.castType = 3;
      e.cd[3] = cd[3];
      sfx("throw");
      session.G.projs.push({
        type: "bball",
        x: cx(e) + e.face * 6 - 4,
        y: e.y + 2,
        w: 8,
        h: 8,
        vx: e.face * 210,
        vy: -260,
        life: 3,
        owner: e,
        bounces: 0,
        rot: 0,
      });
    }
  } else if (n === 4) {
    if (session.G.pool) return false;
    e.cast = 0.6;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    session.G.pool = { owner: e, t: 12, k: 0, closing: false, ox: cx(e), oy: e.y + 17 };
    session.G.banner = { text: "游泳池！", t: 1.6 };
    sfx("cutIn");
    sfx("gs_ult");
    session.G.cut = { id: "guangshun", t: ULT_CUT };
    session.G.shake = 4;
  }
  return true;
}
// ================= 小介（物理科） =================
let XJ_T;

const xjGravOn = (e) => e && (e.xjGrav || 0) > 0;

function xiaojieSkill(e, n) {
  const cd = e.char.cd,
    gv = xjGravOn(e);
  if (n === 1) {
    // 重力加速度
    e.cd[1] = cd[1];
    e.atkT = 0;
    if (e.onGround) {
      e.vy = -430;
      e.onGround = false;
      e.gdive = { ph: 0, t: 0, hit: [] };
      sfx("jump");
      burst(cx(e), e.y + e.h, 8, ["#ffffff", "#c9b8ff"], 80, 0.35);
      floatT(cx(e), e.y - 14, "起跳！", "#c9b8ff", 9, 0.6, -30);
    } else {
      e.gdive = { ph: 0, t: 9, hit: [] };
    }
    return true;
  }
  if (n === 2) {
    // 干涉
    e.cast = 0.3;
    e.castType = 2;
    e.cd[2] = cd[2];
    e.atkT = 0;
    sfx("talk");
    const mk = (tg) => ({
      type: "xjwave",
      x: e.face > 0 ? e.x + e.w : e.x - 30,
      y: e.y + 3,
      w: 30,
      h: 16,
      vx: e.face * 300,
      life: tg ? 2.5 : 1.3,
      owner: e,
      ph: 0,
      dir: e.face,
      home: tg || null,
      hit: new Set(),
      gv: tg ? 1 : 0,
    });
    if (gv) {
      for (const t of enemiesOf(e)) session.G.projs.push(mk(t));
    } else session.G.projs.push(mk(null));
    burst(e.face > 0 ? e.x + e.w + 2 : e.x - 2, e.y + 10, 8, ["#ff6a6a", "#6ad7ff", "#ffffff"], 80, 0.3);
    floatT(cx(e), e.y - 16, "干涉！", "#9ad8ff", 10, 0.7, -25);
    return true;
  }
  if (n === 3) {
    // 撿鞋運動
    e.cast = 0.3;
    e.castType = 3;
    e.cd[3] = cd[3];
    e.atkT = 0;
    sfx("throw");
    if (gv) {
      for (const t of enemiesOf(e))
        session.G.projs.push({
          type: "xjshoe",
          x: cx(t) - 4,
          y: Math.min(t.y - 70, 40),
          w: 9,
          h: 6,
          vx: 0,
          vy: 260,
          life: 9,
          owner: e,
          rot: 0,
          land: 0,
          age: 0,
          home: t,
          gv: 1,
        });
    } else
      session.G.projs.push({
        type: "xjshoe",
        x: cx(e) + e.face * 6 - 4,
        y: e.y + 4,
        w: 9,
        h: 6,
        vx: e.face * 230,
        vy: -250,
        life: 9,
        owner: e,
        rot: 0,
        land: 0,
        age: 0,
      });
    return true;
  }
  if (n === 4) {
    // 萬有引力
    e.cast = 0.8;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    const gd = e.boss ? 2.5 : 3;
    e.xjGrav = gd;
    e.xjGMax = gd;
    for (const t of enemiesOf(e)) {
      t.gravT = t.boss ? 2.5 : gd;
      t.vy = 650;
      t.onGround = false;
      t.pp = null;
      t.dash = null;
      t.channel = null;
      t.gdive = null;
      t.swimD = null;
    }
    session.G.banner = { text: "萬有引力！", t: 1.8 };
    sfx("doom");
    session.G.shake = 12;
    session.G.parts.push({ ring: 1, x: cx(e), y: e.y + e.h / 2, life: 0.5, max: 0.5 });
    burst(cx(e), e.y + 10, 30, ["#b57aff", "#7a3cff", "#e8d4ff", "#ffffff"], 220, 0.7, 2);
    floatT(cx(e), e.y - 30, "F = GMm / r²", "#d6b8ff", 13, 1.8, -12);
    return true;
  }
  return false;
}

function xjTick(e, dt) {
  if (e.xjGrav > 0) e.xjGrav = Math.max(0, e.xjGrav - dt);
  if (e.revT > 0) e.revT = Math.max(0, e.revT - dt);
  if (e.gravT > 0) {
    e.gravT = Math.max(0, e.gravT - dt);
    e.stun = Math.max(e.stun, Math.min(e.gravT, 0.08));
    e.vx = 0;
    e.atkT = 0;
    e.queued = false;
    e.jumps = 0;
    if (!e.onGround) e.vy = Math.max(e.vy, 700);
    if (Math.random() < 0.35)
      part(
        cx(e) + (Math.random() - 0.5) * 16,
        e.y - 10 - Math.random() * 30,
        0,
        260,
        Math.random() < 0.5 ? "#b57aff" : "#e8d4ff",
        0.25,
        1,
        0,
      );
  }
  if (e.xjDot) {
    const D = e.xjDot;
    D.t -= dt;
    D.acc += dt;
    if (D.acc >= 0.5 && e.alive && e.koT <= 0) {
      D.acc -= 0.5;
      damage(D.src, e, 9, { col: "#c8a070", ult: D.gv ? 1 : 0 });
    }
    if (D.t <= 0 || !e.alive) e.xjDot = null;
  }
  if (e.xjHeal) {
    const Hh = e.xjHeal;
    Hh.t -= dt;
    Hh.acc += dt;
    if (Hh.acc >= 0.5 && e.alive && e.koT <= 0) {
      Hh.acc -= 0.5;
      const v = Math.min(12, e.maxHp - e.hp);
      if (v > 0) {
        e.hp += v;
        floatT(cx(e), e.y - 6, "+" + v, "#7dff9a", 9, 0.6, -30);
      }
      if (Math.random() < 0.8)
        part(cx(e) + (Math.random() - 0.5) * 12, e.y + e.h - 4, 0, -50, "#7dff9a", 0.5, 1, 0);
    }
    if (Hh.t <= 0 || !e.alive) e.xjHeal = null;
  }
  const M = e.gdive;
  if (!M) return;
  if (e.kbT > 0 || e.stun > 0 || e.koT > 0) {
    e.gdive = null;
    return;
  }
  M.t += dt;
  if (M.ph === 0) {
    e.vx *= Math.max(0, 1 - dt * 6);
    if (e.vy >= -30 || M.t > 0.8) {
      const h = Math.max(0, GROUND_Y - (e.y + e.h)),
        gv = xjGravOn(e),
        tg = nearestEnemy(e, gv ? 9999 : 520);
      M.h = h;
      M.dmg = Math.round(Math.min(90, 24 + h * 0.24));
      M.ph = 1;
      M.t = 0;
      M.gv = gv ? 1 : 0;
      let dx, dy;
      if (tg) {
        dx = cx(tg) - cx(e);
        dy = tg.y + tg.h / 2 - (e.y + e.h / 2);
        if (dy < 20) dy = 20;
      } else {
        dx = e.face * 120;
        dy = 120;
      }
      const d = Math.hypot(dx, dy) || 1,
        sp = 640;
      M.vx = (dx / d) * sp;
      M.vy = (dy / d) * sp;
      if (Math.abs(dx) > 4) e.face = Math.sign(dx);
      sfx("smash");
      floatT(cx(e), e.y - 16, "h = " + Math.round(h / 10) + " m", "#ffd23f", 10, 0.8, -25);
      session.G.parts.push({ ring: 1, x: cx(e), y: e.y + e.h / 2, life: 0.25, max: 0.25 });
    }
    return;
  }
  // 俯衝中：抵銷重力、直線加速撞下去
  e.vx = M.vx;
  e.vy = M.vy - GRAV * dt;
  M.vx *= 1 + dt * 0.8;
  M.vy *= 1 + dt * 0.8;
  if (Math.random() < 0.9)
    part(
      cx(e) - Math.sign(M.vx) * 4,
      e.y + 4,
      -M.vx * 0.15,
      -M.vy * 0.15,
      Math.random() < 0.5 ? "#ffd23f" : "#ffffff",
      0.25,
      1,
      0,
    );
  const hb = { x: e.x - 5, y: e.y - 2, w: e.w + 10, h: e.h + 6 };
  for (const t of enemiesOf(e))
    if (!M.hit.includes(t.id) && ov(hb, t)) {
      M.hit.push(t.id);
      damage(e, t, M.dmg, {
        kb: 130,
        up: 170,
        dir: e.face,
        big: M.dmg >= 60,
        stop: 0.07,
        col: "#ffd23f",
        ult: M.gv,
      });
    }
  if (e.onGround || M.t > 1.3) {
    const lx = cx(e),
      ly = e.y + e.h;
    e.gdive = null;
    e.vx = 0;
    session.G.shake = Math.max(session.G.shake, 3 + Math.min(7, M.h / 30));
    sfx("boom");
    burst(lx, ly - 2, 16 + Math.min(20, (M.h / 8) | 0), ["#ffd23f", "#ffffff", "#b8a080"], 160, 0.45, 2);
    session.G.parts.push({ ring: 1, x: lx, y: ly - 4, life: 0.3, max: 0.3 });
    for (const t of enemiesOf(e)) {
      if (M.hit.includes(t.id)) continue;
      if (M.gv) {
        damage(e, t, M.dmg, { kb: 60, up: 120, big: true, stop: 0.05, col: "#d6b8ff", ult: 1 });
        burst(cx(t), t.y + t.h, 10, ["#b57aff", "#ffffff"], 120, 0.4);
      } else if (Math.abs(cx(t) - lx) < 48 && Math.abs(t.y + t.h - ly) < 30)
        damage(e, t, Math.round(M.dmg * 0.45), {
          kb: 150,
          up: 130,
          dir: cx(t) >= lx ? 1 : -1,
          col: "#ffd23f",
        });
    }
  }
}

function xjPickShoe(p, f, enemy) {
  p.life = 0;
  const o = p.owner;
  burst(
    p.x + 4,
    p.y + 3,
    10,
    enemy ? ["#5a3a22", "#c8a070", "#ffffff"] : ["#7dff9a", "#ffffff"],
    90,
    0.4,
  );
  if (enemy) {
    f.rootT = Math.max(f.rootT || 0, f.boss ? 1.2 : o && o.boss ? 1.5 : 3);
    f.vx = 0;
    f.xjDot = { t: 3, acc: 0, src: o, gv: p.gv ? 1 : 0 };
    damage(o, f, 6, { col: "#c8a070", ult: p.gv ? 1 : 0 });
    floatT(cx(f), f.y - 24, "撿到臭鞋！定身", "#e0b080", 10, 1.1, -20);
    sfx("stun");
  } else {
    f.xjHeal = { t: 3, acc: 0 };
    floatT(cx(f), f.y - 24, "撿鞋運動！回血", "#7dff9a", 10, 1.1, -20);
    sfx("refill");
  }
}

function xjProj(p, dt) {
  if (p.type === "xjwave") {
    p.ph += dt;
    if (p.home && p.home.alive !== false) {
      const t = p.home,
        dx = cx(t) - (p.x + p.w / 2),
        dy = t.y + t.h / 2 - (p.y + p.h / 2),
        d = Math.hypot(dx, dy) || 1;
      p.x += (dx / d) * 420 * dt;
      p.y += (dy / d) * 420 * dt;
      p.dir = dx >= 0 ? 1 : -1;
    } else p.x += p.vx * dt;
    if (Math.random() < 0.4)
      session.G.parts.push({
        x: p.x + p.w / 2,
        y: p.y + Math.random() * p.h,
        vx: -p.dir * 30,
        vy: 0,
        col: Math.random() < 0.5 ? "#ff8a8a" : "#8ad8ff",
        life: 0.3,
        max: 0.3,
        size: 1,
        grav: 0,
      });
    const list = p.home ? [p.home] : enemiesOf(p.owner);
    for (const t of list)
      if (t.alive !== false && !p.hit.has(t) && ov(p, t)) {
        p.hit.add(t);
        p.life = 0;
        damage(p.owner, t, 24, { kb: 30, up: 20, dir: p.dir, col: "#9ad8ff", stop: 0.03, ult: p.gv });
        t.revT = t.boss ? 1 : 2;
        floatT(cx(t), t.y - 24, "左右顛倒！", "#9ad8ff", 10, 1.2, -18);
        burst(cx(t), t.y + 8, 10, ["#ff6a6a", "#6ad7ff", "#ffffff"], 100, 0.4);
        break;
      }
    if (p.x < -60 || p.x > WORLD_W + 60) p.life = 0;
    return;
  }
  if (p.type === "xjshoe") {
    if (!p.land) {
      if (p.home && p.home.alive !== false) {
        p.x += (cx(p.home) - 4 - p.x) * Math.min(1, dt * 10);
      } else p.x += p.vx * dt;
      p.vy += 800 * dt;
      p.y += p.vy * dt;
      p.rot += dt * 14 * (Math.sign(p.vx) || 1);
      for (const t of enemiesOf(p.owner))
        if ((t.kind === "teacher" || t.kind === "dummy") && !t.isClone && ov(p, t)) {
          xjPickShoe(p, t, true);
          return;
        }
      if (p.x < 0) {
        p.x = 0;
        p.vx = -p.vx * 0.4;
      }
      if (p.x > WORLD_W - p.w) {
        p.x = WORLD_W - p.w;
        p.vx = -p.vx * 0.4;
      }
      const sy = surfaceBelow(p.x + p.w / 2, p.y);
      if (p.vy > 0 && p.y + p.h >= sy) {
        p.y = sy - p.h;
        p.land = 1;
        p.vx = 0;
        p.vy = 0;
        p.rot = 0;
        p.life = 8;
        sfx("pong");
        burst(p.x + 4, sy - 1, 5, ["#b8a080", "#ffffff"], 50, 0.3);
      }
      return;
    }
    p.age += dt;
    for (const f of session.G.fighters) {
      if (f.alive === false || (f.kind !== "teacher" && f.kind !== "dummy") || f.isClone || f.koT > 0)
        continue;
      if (!ov({ x: p.x - 3, y: p.y - 4, w: p.w + 6, h: p.h + 6 }, f)) continue;
      const enemy = f.team !== p.owner.team;
      if (!enemy && f === p.owner && p.age < 0.35) continue;
      xjPickShoe(p, f, enemy);
      return;
    }
    return;
  }
}

function drawXJProj(g, p, x, y, t) {
  if (p.type === "xjwave") {
    const w = p.w,
      h = p.h,
      mid = y + h / 2;
    g.globalAlpha = 0.9;
    for (let i = 0; i < w; i++) {
      const k = i / w,
        ph = p.ph * 18;
      const a = Math.sin(k * 9 + ph) * h * 0.32,
        b = Math.sin(k * 9 - ph + 1.2) * h * 0.32,
        s = (a + b) / 2,
        amp = Math.abs(Math.cos((k * 9 + ph - (-ph + 1.2) * 0) / 2));
      g.fillStyle = "#ff6a6a";
      g.fillRect(x + i, Math.round(mid + a), 1, 1);
      g.fillStyle = "#6ad7ff";
      g.fillRect(x + i, Math.round(mid + b), 1, 1);
      if (Math.abs(a - b) < 2) {
        g.fillStyle = "#ffffff";
        g.fillRect(x + i, Math.round(mid + s) - 1, 1, 3);
      }
      if (i % 6 === Math.floor(p.ph * 30) % 6) {
        g.fillStyle = "rgba(255,255,255,.55)";
        g.fillRect(x + i, y + 1, 1, h - 2);
      }
    }
    g.globalAlpha = 1;
    return;
  }
  if (p.type === "xjshoe") {
    const blink = p.land && p.life < 2 && Math.floor(t * 10) % 2;
    if (blink) return;
    const bob = p.land ? Math.round(Math.sin(t * 5)) : 0;
    g.save();
    g.translate(x + 4.5, y + 3 + bob);
    if (!p.land) g.rotate(p.rot);
    g.fillStyle = "#15161a";
    g.fillRect(-4, -2, 9, 3);
    g.fillRect(-4, -3, 4, 1);
    g.fillStyle = "#3a3b42";
    g.fillRect(-3, -2, 2, 1);
    g.fillStyle = "#55565e";
    g.fillRect(-4, 1, 9, 1);
    g.restore();
    if (p.land) {
      g.fillStyle = "rgba(255,255,255,.8)";
      if (Math.floor(t * 3) % 2) g.fillRect(x + 4, y - 6 + bob, 1, 3);
    }
  }
}
// 萬有引力：紫色特效
function drawXJFx(g, ox, t) {
  const own = session.G.fighters.find((f) => f.alive !== false && (f.xjGrav || 0) > 0);
  if (own) {
    const k = Math.min(1, own.xjGrav / 0.4, ((own.xjGMax || 3) - own.xjGrav) / 0.3 + 0.2),
      pul = 0.5 + 0.5 * Math.sin(t * 6);
    g.globalAlpha = (0.3 + 0.08 * pul) * k;
    g.fillStyle = "#4a0f99";
    g.fillRect(-20, -20, W + 40, H + 40);
    g.globalAlpha = 0.55 * k;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, "#1e0444");
    gr.addColorStop(0.55, "rgba(74,15,153,0)");
    g.fillStyle = gr;
    g.fillRect(-20, -20, W + 40, H * 0.6 + 20);
    for (let i = 0; i < 14; i++) {
      const sx = ((i * 41 + Math.floor(t * 30) * 3) % (W + 20)) - 10,
        sy = ((t * 200 + i * 53) % (H + 40)) - 30;
      g.globalAlpha = 0.35 * k;
      g.fillStyle = i % 3 ? "#b57aff" : "#e8d4ff";
      g.fillRect(sx, sy, 1, 10);
    }
    g.globalAlpha = 0.5 * k;
    g.fillStyle = "#2a0656";
    g.fillRect(-20, -20, W + 40, 6 + 20);
    g.fillRect(-20, H - 4, W + 40, 24);
    g.globalAlpha = 1;
  }
  for (const e of session.G.fighters) {
    if (e.alive === false || !(e.gravT > 0)) continue;
    const X = Math.round(cx(e) - ox),
      top = Math.round(e.y) - 4,
      a = Math.min(1, e.gravT / 0.4);
    g.globalAlpha = 0.35 * a;
    g.fillStyle = "#8a4cf0";
    g.fillRect(X - 9, 0, 18, top);
    g.globalAlpha = 1;
    for (let i = 0; i < 6; i++) {
      const sx = X - 8 + ((i * 7 + Math.floor(t * 40)) % 17),
        sy = ((t * 260 + i * 37) % Math.max(20, top)) | 0;
      g.globalAlpha = 0.8 * a;
      g.fillStyle = i % 2 ? "#e8d4ff" : "#b57aff";
      g.fillRect(sx, sy, 1, 8);
      g.globalAlpha = 1;
    }
    for (let i = 0; i < 2; i++) {
      const yy = top - 6 - ((t * 50 + i * 14) % 28),
        ww = 8 + i * 2;
      g.globalAlpha = 0.9 * a;
      g.fillStyle = "#d6b8ff";
      g.fillRect(X - 1, yy, 2, 4);
      g.fillRect(X - 3, yy + 2, 6, 1);
      g.fillRect(X - 2, yy + 3, 4, 1);
      g.globalAlpha = 1;
    }
    const rr = 10 + ((t * 30) % 10);
    g.globalAlpha = (1 - (rr - 10) / 10) * a;
    g.strokeStyle = "#b57aff";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(X, Math.round(e.y + e.h), rr + 4, 3, 0, 0, Math.PI * 2);
    g.stroke();
    g.globalAlpha = 1;
  }
  for (const e of session.G.fighters)
    if (e.alive !== false && e.revT > 0 && !(e.gravT > 0)) {
      const X = Math.round(cx(e) - ox),
        Y = Math.round(e.y) - 14;
      g.font = "8px " + FONT;
      g.textAlign = "center";
      g.textBaseline = "bottom";
      g.fillStyle = "#000";
      g.fillText("⇄", X + 1, Y + 1);
      g.fillStyle = Math.floor(t * 6) % 2 ? "#ff8a8a" : "#8ad8ff";
      g.fillText("⇄", X, Y);
    }
}

function drawXJ(g, e, ox, t) {
  const fl = e.hurt > 0.08,
    PP = e.pal,
    P = new Proxy({}, { get: (_, k) => (fl ? "#ffffff" : PP[k] || "#ff00ff") }),
    f = e.face;
  const X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0;
  const act = e.atkT > 0 || e.cast > 0 || !!e.gdive;
  const u =
    moving && !act ? (wf % 2 === 0 ? 1 : 0) : !moving && !air && !act && Math.floor(t * 2.2) % 2 ? 1 : 0;
  let b1 = 0,
    b2 = 0,
    l1 = 0,
    l2 = 0;
  if (moving) {
    b1 = [-2, 0, 2, 0][wf];
    b2 = -b1;
    l1 = wf === 1 ? 1 : 0;
    l2 = wf === 3 ? 1 : 0;
  }
  if (air) {
    b1 = -2;
    b2 = 2;
    l2 = 3;
  }
  if (e.gravT > 0) {
    b1 = -1;
    b2 = 1;
    l1 = 0;
    l2 = 0;
  }
  const PD = new Proxy(
    {},
    { get: (_, k) => (k === "shirt" ? P.shirtD : k === "skin" ? P.skinD : P[k]) },
  );
  const arm = (Q, dx, dy, len) => {
    R(dx, dy, 3, 3, Q.shirt);
    R(dx, dy + 3, 3, 1, Q.trim);
    R(dx + 3, dy, len - 3, 3, Q.skin);
  };
  // 後腳（牛仔褲＋黑鞋）
  R(-4 + b1, -12, 4, 10 - l1, P.pantsD);
  R(-3 + b1, -10, 2, 3, P.pants);
  R(-4 + b1, -2 - l1, 5, 2, P.shoe);
  R(-4 + b1, -1 - l1, 5, 1, P.sole);
  // 遠側手
  if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur;
    if (e.combo < 3) {
      if (p < 0.35) {
        R(-2, -23 + u, 3, 3, PD.shirt);
        R(-3, -21 + u, 3, 3, PD.skin);
      } else {
        arm(PD, 2, -22 + u + (e.combo === 2 ? 2 : 0), 9);
        R(11, -23 + u + (e.combo === 2 ? 2 : 0), 3, 4, PD.skin);
      }
    } else {
      if (p < 0.4) {
        R(-2, -24 + u, 3, 3, PD.shirt);
        R(-4, -23 + u, 3, 4, PD.skin);
      } else {
        arm(PD, 2, -23 + u, 10);
        R(12, -24 + u, 3, 5, PD.skin);
        if (p < 0.8) {
          g.globalAlpha = 0.9;
          R(16, -22 + u, 9, 1, "#ffd23f");
          R(23, -24 + u, 1, 5, "#ffd23f");
          R(24, -23 + u, 1, 3, "#ffd23f");
          g.globalAlpha = 1;
        }
      }
    }
  } else if (e.gdive || (e.cast > 0 && e.castType === 4)) {
    R(1, -24 + u, 3, 3, PD.shirt);
    R(1, -33 + u, 3, 9, PD.skin);
    R(1, -35 + u, 3, 2, PD.skin);
  } else if (e.cast > 0 && e.castType === 2) {
    arm(PD, 2, -22 + u, 9);
    R(11, -24 + u, 2, 6, PD.skin);
  } else if (e.cast > 0 && e.castType === 3) {
    R(-1, -24 + u, 3, 3, PD.shirt);
    R(-2, -32 + u, 3, 8, PD.skin);
  } else if (moving) {
    const fw = [-2, 0, 2, 0][wf],
      fh = fw >> 1;
    R(2, -24 + u, 3, 3, PD.shirt);
    R(2, -21 + u, 3, 1, PD.trim);
    R(2 + fh, -20 + u, 3, 2, PD.skin);
    R(2 + fw, -18 + u, 3, 3, PD.skin);
    R(2 + fw, -15 + u, 3, 2, PD.skin);
  } else {
    R(2, -24 + u, 3, 3, PD.shirt);
    R(2, -21 + u, 3, 1, PD.trim);
    R(3, -20 + u, 2, 3, PD.skin);
    R(2, -17 + u, 3, 2, PD.skinD);
  }
  // 灰色 Polo 衫（深藍領邊）
  R(-5, -25 + u, 11, 12, P.shirt);
  R(-5, -25 + u, 2, 12, P.shirtD);
  R(5, -24 + u, 1, 11, P.shirtD);
  R(-5, -13 + u, 11, 1, P.shirtD);
  R(-3, -26 + u, 7, 1, P.trim);
  R(-2, -25 + u, 1, 2, P.trim);
  R(3, -25 + u, 1, 2, P.trim);
  R(0, -25 + u, 2, 1, P.skinD);
  R(1, -24 + u, 1, 4, P.shirtD);
  R(1, -23 + u, 1, 1, P.btn);
  R(2, -21 + u, 3, 3, P.shirtD);
  R(2, -21 + u, 3, 1, P.shirtL);
  R(-3, -21 + u, 1, 1, P.logo);
  R(-2, -20 + u, 1, 1, P.logo);
  for (const [a, b] of [
    [-2, -17],
    [3, -15],
  ])
    R(a, b + u, 1, 1, P.shirtL);
  // 前腳
  R(0 + b2, -12, 4, 10 - l2, P.pants);
  R(1 + b2, -11, 2, 4, P.pantsL);
  R(0 + b2, -2 - l2, 6, 2, P.shoe);
  R(0 + b2, -1 - l2, 6, 1, P.sole);
  const ln = moving && !act ? 1 : 0,
    RH = (dx, dy, w, h, c) => R(dx + ln, dy, w, h, c);
  // 頭（花白亂髮＋眼鏡）
  RH(-4, -34 + u, 9, 8, P.skin);
  RH(-3, -26 + u, 7, 1, P.skinD);
  RH(5, -30 + u, 1, 2, P.skin);
  RH(4, -27 + u, 1, 1, P.skinD);
  RH(-5, -36 + u, 10, 2, P.hair);
  RH(-4, -37 + u, 8, 1, P.hair);
  RH(-5, -34 + u, 2, 4, P.hair);
  RH(-3, -38 + u, 2, 1, P.hair);
  RH(0, -39 + u, 2, 2, P.hair);
  RH(3, -38 + u, 2, 1, P.hair);
  RH(5, -37 + u, 1, 2, P.hair);
  RH(-2, -37 + u, 1, 1, P.hairH);
  RH(1, -38 + u, 1, 1, P.hairH);
  RH(3, -36 + u, 2, 1, P.hairH);
  RH(-4, -35 + u, 1, 1, P.hairH);
  RH(-5, -32 + u, 1, 1, P.hairH);
  RH(1, -35 + u, 2, 1, P.hair);
  RH(4, -35 + u, 2, 1, P.hair);
  RH(-3, -31 + u, 2, 3, P.skinD);
  // 眼鏡
  RH(-1, -32 + u, 3, 3, P.glass);
  RH(3, -32 + u, 3, 3, P.glass);
  RH(2, -31 + u, 1, 1, P.glass);
  RH(0, -31 + u, 1, 1, P.lens);
  RH(4, -31 + u, 1, 1, P.lens);
  if (e.stun > 0 && !(e.gravT > 0)) {
    RH(0, -31 + u, 1, 1, P.eye);
    RH(4, -31 + u, 1, 1, P.eye);
  } else {
    RH(1, -31 + u, 1, 1, P.eye);
    RH(5, -31 + u, 1, 1, P.eye);
  }
  if (e.cast > 0 && e.castType === 4) {
    RH(1, -28 + u, 4, 2, P.mouth);
    RH(1, -28 + u, 4, 1, P.teeth);
  } else if (e.hurt > 0 || e.stun > 0) RH(2, -27 + u, 2, 1, P.mouth);
  else {
    RH(1, -28 + u, 1, 1, P.mouth);
    RH(2, -27 + u, 3, 1, P.mouth);
    RH(5, -28 + u, 1, 1, P.mouth);
  }
  // 近側手（手錶）
  if (e.gdive || (e.cast > 0 && e.castType === 4)) {
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7, -33 + u, 3, 9, P.skin);
    R(-7, -27 + u, 3, 1, P.watch);
  } else if (act) {
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7, -21 + u, 3, 1, P.trim);
    R(-7, -20 + u, 3, 4, P.skin);
    R(-7, -17 + u, 3, 1, P.watch);
    R(-7, -16 + u, 3, 2, P.skin);
  } else if (moving) {
    const sw = [2, 0, -2, 0][wf],
      sh = sw >> 1;
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7, -21 + u, 3, 1, P.trim);
    R(-7 + sh, -20 + u, 3, 2, P.skin);
    R(-7 + sw, -18 + u, 3, 3, P.skin);
    R(-7 + sw, -16 + u, 3, 1, P.watch);
    R(-7 + sw, -15 + u, 3, 2, P.skin);
  } else {
    R(-7, -24 + u, 3, 3, P.shirt);
    R(-7, -21 + u, 3, 1, P.trim);
    R(-7, -20 + u, 2, 3, P.skin);
    R(-7, -17 + u, 2, 1, P.watch);
    R(-6, -16 + u, 2, 2, P.skin);
  }
  if (!e.name) return;
  g.font = "8px " + FONT;
  g.textAlign = "center";
  g.textBaseline = "bottom";
  const ny = by - 46 + u;
  g.fillStyle = "#000";
  g.fillText(e.name, X + 1, ny + 1);
  g.fillStyle = nameCol(e, t);
  g.fillText(e.name, X, ny);
  if (e.ttl) drawTitleTag(g, e.ttl, X, ny - 9);
}

const PP_RANGE = 220;

const PP_MAX = 9;

let PP_PATHS;

function ppPath(bl, from, to) {
  let p = PP_PATHS[Math.floor(Math.random() * PP_PATHS.length)];
  if (p === bl.path && Math.random() < 0.7) p = PP_PATHS[Math.floor(Math.random() * PP_PATHS.length)];
  bl.path = p;
  bl.k = 0;
  bl.bounced = 0;
  bl.h =
    (p === "lob"
      ? 28
      : p === "arc"
        ? 12
        : p === "curve"
          ? 10
          : p === "spin"
            ? 8
            : p === "dip"
              ? 14
              : p === "bounce"
                ? 10
                : 0) *
    (0.7 + Math.random() * 0.6);
  bl.sg = Math.random() < 0.5 ? 1 : -1;
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  bl.dur = Math.max(0.07, (d / bl.spd) * (p === "lob" ? 1.25 : p === "smash" ? 0.75 : 1));
}

function ppOffset(bl, k) {
  const h = bl.h,
    P = Math.PI;
  switch (bl.path) {
    case "arc":
    case "lob":
      return [0, -Math.sin(k * P) * h];
    case "smash":
      return [0, -Math.sin(k * P) * 3 + k * 4];
    case "bounce":
      return [0, -Math.abs(Math.sin(k * 2 * P)) * h + (1 - Math.abs(Math.sin(k * 2 * P))) * 6];
    case "curve":
      return [0, Math.sin(k * 2 * P) * h * bl.sg];
    case "spin":
      return [Math.cos(k * 6 * P) * 5 - 5 * (1 - k) * 0, -Math.sin(k * P) * h + Math.sin(k * 6 * P) * 5];
    case "dip":
      return [
        0,
        -Math.sin(Math.min(1, k * 1.4) * P * 0.8) * h * (1 - k * 0.3) + Math.max(0, k - 0.6) * 20,
      ];
  }
  return [0, 0];
}

function frontEnemy(e, maxD) {
  let b = null,
    bd = maxD;
  for (const t of enemiesOf(e)) {
    if ((cx(t) - cx(e)) * e.face < -4) continue;
    const d = Math.hypot(cx(t) - cx(e), t.y + t.h / 2 - (e.y + e.h / 2));
    if (d < bd) {
      bd = d;
      b = t;
    }
  }
  return b;
}

function ppFx(x, y, ch, n) {
  const hot = n >= 4,
    col = hot ? "#ff7a2a" : "#fff2c0";
  session.G.parts.push({ ring: 1, x, y, life: 0.18, max: 0.18 });
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    part(
      x,
      y,
      Math.cos(a) * (hot ? 160 : 120),
      Math.sin(a) * (hot ? 160 : 120),
      i % 2 ? col : "#ffffff",
      0.18,
      i % 2 ? 2 : 1,
      0,
    );
  }
  floatT(x, y - 10, ch, col, hot ? 12 : 9, 0.35, -50);
}

function bballBoom(p, x, y) {
  burst(x, y, 24, ["#f08a2a", "#ffd23f", "#fff", "#3a2a1e"], 180, 0.5, 2);
  session.G.parts.push({ ring: 1, x, y, life: 0.3, max: 0.3 });
  sfx("boom");
  session.G.shake = Math.max(session.G.shake, 4);
  for (const t of enemiesOf(p.owner)) {
    const dx = cx(t) - x,
      dy = t.y + t.h / 2 - y;
    if (dx * dx + dy * dy < 44 * 44)
      damage(p.owner, t, 55, { kb: 180, up: 220, big: true, stop: 0.05, dir: dx >= 0 ? 1 : -1 });
  }
  if (p.owner.inWater || (session.G.pool && !session.G.pool.closing && y >= GROUND_Y - 2))
    waterSplash(x, GROUND_Y, 1);
  p.life = 0;
}

function addTerrain(o) {
  o.x = Math.max(0, Math.min(WORLD_W - o.w, o.x));
  o.t = 0;
  o.h = 0;
  o.y = o.base;
  session.G.terrains.push(o);
  burst(
    o.x + o.w / 2,
    o.base,
    14,
    o.kind === "stream" ? ["#9fd8ff", "#fff"] : ["#8a6a4a", "#b6ff7a", "#5a4030"],
    120,
    0.5,
    1,
  );
}

function explodePin(p, ex, ey) {
  sfx("boom");
  sfx("tele");
  burst(ex, ey, 22, ["#ff5a3d", "#ffd23f", "#fff", "#7a4a2a"], 170, 0.5, 2);
  session.G.parts.push({ ring: 1, x: ex, y: ey, life: 0.3, max: 0.3 });
  for (const t of enemiesOf(p.owner)) {
    const dx = cx(t) - ex,
      dy = t.y + t.h / 2 - ey;
    if (dx * dx + dy * dy < 38 * 38)
      damage(p.owner, t, 50, { kb: 130, up: 150, big: true, stop: 0.04, dir: dx >= 0 ? 1 : -1 });
  }
  const o = p.owner;
  if (o.alive) {
    burst(cx(o), o.y + 17, 10, ["#7ad7ff", "#fff"], 80, 0.35);
    o.x = ex - o.w / 2;
    o.y = ey - o.h - 1;
    o.vx = 0;
    o.vy = 0;
    fixOverlap(o);
    burst(cx(o), o.y + 17, 10, ["#7ad7ff", "#fff"], 80, 0.35);
  }
  session.G.shake = Math.max(session.G.shake, 4);
}
export function initGameSkills() {
  NAGS = [
    "上課不要講話",
    "手機收起來",
    "作業呢？",
    "坐好！",
    "安靜！",
    "你們這班喔…",
    "我剛說到哪？",
    "下課再說",
    "看黑板！",
    "這會考喔",
    "再講一次",
    "誰在笑？",
  ];
  XJ_T = new Set(["xjwave", "xjshoe"]);
  PP_PATHS = ["arc", "lob", "smash", "bounce", "curve", "spin", "dip"];
}
