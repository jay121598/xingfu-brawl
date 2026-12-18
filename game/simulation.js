import { TQ_T, spdExtra, tqProj, tqTick, tqVecWall } from "./tim-xiaoqi.js";
import { CZ_T, czProj, czTick, czWorld, partyClampX, partyOn } from "./chelsea-zhizhi.js";
import { CC_T, ccProj, ccTick } from "./chengcheng.js";
import { relaySwap } from "../network/lobby.js";
import { diceBoom } from "./dice.js";
import { session } from "../session.js";
import { FONT, GRAV, GROUND_Y, PX0, W, WORLD_W, ctx } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { playerIntent } from "../engine/input.js";
import {
  PLATS,
  alliesOf,
  cx,
  enemiesOf,
  fixOverlap,
  heal,
  ov,
  solids,
  surfaceBelow,
  terrPush,
} from "./state.js";
import { burst, damage, floatT, part } from "./combat.js";
import {
  NAGS,
  PP_MAX,
  PP_RANGE,
  XJ_T,
  applyVerdict,
  attackHitbox,
  bballBoom,
  essayDmg,
  explodePin,
  frontEnemy,
  nearestEnemy,
  ppFx,
  ppOffset,
  ppPath,
  startAttack,
  useSkill,
  waterSplash,
  xjProj,
  xjTick,
} from "./skills.js";
import { ULT_CUT, ULT_CUTS } from "../graphics/specials.js";
import { MN_T, mnPre, mnProj } from "../story/hero.js";
import { bossIntent, storyTick } from "../story/battle.js";
import { netIntent } from "../network/match.js";
export { update };
// ================= 分身 AI =================
function cloneIntent(c) {
  const it = { mx: 0, jump: false, atk: false, s: [0, 0, 0, 0, 0] };
  const ts = enemiesOf(c);
  if (!ts.length) return it;
  let t = ts[0];
  for (const x of ts) if (Math.abs(cx(x) - cx(c)) < Math.abs(cx(t) - cx(c))) t = x;
  const dx = cx(t) - cx(c),
    adx = Math.abs(dx);
  c.ai.t += 1 / 60;
  if (c.ai.t > 0.6 && !c.storyClone) {
    if (c.cd[1] <= 0 && adx < 210 && adx > 30 && Math.random() < 0.02) {
      c.face = Math.sign(dx) || 1;
      it.s[1] = true;
      return it;
    }
    if (c.cd[3] <= 0 && adx < 150 && Math.random() < 0.012) {
      c.face = Math.sign(dx) || 1;
      it.s[3] = true;
      return it;
    }
  }
  if (adx > 26) {
    it.mx = Math.sign(dx);
    if (Math.abs(c.x - c.ai.lastX) < 0.3 && c.onGround) {
      c.ai.stuck += 1 / 60;
      if (c.ai.stuck > 0.25) {
        it.jump = true;
        c.ai.stuck = 0;
      }
    } else c.ai.stuck = 0;
  } else {
    c.face = Math.sign(dx) || c.face;
    it.atk = true;
  }
  c.ai.lastX = c.x;
  return it;
}
// ================= 更新 =================
function updateFighter(e, it, dt) {
  for (let i = 1; i < 5; i++) if (e.cd[i] > 0) e.cd[i] = Math.max(0, e.cd[i] - dt);
  if (e.ultLock > 0) e.ultLock -= dt;
  e.hurt = Math.max(0, e.hurt - dt);
  e.kbT = Math.max(0, e.kbT - dt);
  e.cast = Math.max(0, e.cast - dt);
  e.comboWin = Math.max(0, e.comboWin - dt);
  if (e.stun > 0) e.stun = Math.max(0, e.stun - dt);
  if (e.char && e.char.id === "maoniang" && !e.isClone) mnPre(e, dt);
  if (e.soup) {
    const S = e.soup;
    S.t -= dt;
    S.tick -= dt;
    if (Math.random() < 0.15)
      part(
        cx(e) + (Math.random() - 0.5) * 8,
        e.y - 14,
        (Math.random() - 0.5) * 10,
        -25,
        "#fff7e0",
        0.6,
        1,
        -20,
      );
    if (S.tick <= 0 && e.koT <= 0) {
      S.tick = 0.5;
      damage(S.src, e, 8, { col: "#ffd27a" });
    }
    if (S.t <= 0 || !e.alive) e.soup = null;
  }
  if (e.shieldT > 0) {
    e.shieldT -= dt;
    if (e.shieldT <= 0) {
      e.shieldT = 0;
      e.shieldHp = 0;
    }
  }
  if (e.regenT > 0 && e.alive && !(e.koT > 0)) {
    e.regenT -= dt;
    e.regAcc = (e.regAcc || 0) + e.maxHp * 0.03 * dt;
    if (e.regAcc >= 10) {
      heal(e, e.regAcc);
      e.regAcc = 0;
    }
  }
  for (const k of [
    "slowT",
    "shaveT",
    "yzBuffT",
    "yzDebuffT",
    "devalT",
    "invT",
    "charmT",
    "ufxT",
    "emoT",
  ])
    if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.char && e.char.id === "guoshi" && !e.isClone && !e.fieldReady && e.onGround && !(e.koT > 0)) {
    e.walkDist = (e.walkDist || 0) + Math.abs(e.vx) * dt;
    if (e.walkDist >= 350) {
      e.walkDist = 0;
      e.fieldReady = 1;
      floatT(cx(e), e.y - 20, "田野調查完成", "#8ff0c8", 9, 1.1, -20);
    }
  }
  xjTick(e, dt);
  tqTick(e, dt);
  tqVecWall(e, dt);
  czTick(e, dt);
  ccTick(e, dt);
  e.rootT = Math.max(0, e.rootT - dt);
  e.foamT = Math.max(0, e.foamT - dt);
  e.weakT = Math.max(0, e.weakT - dt);
  e.silenceT = Math.max(0, e.silenceT - dt);
  e.pinT = Math.max(0, e.pinT - dt);
  e.jailT = Math.max(0, e.jailT - dt);
  if (e.jailT > 0 || e.pinT > 0) {
    e.vx = 0;
  }
  if (e.essay) {
    e.essay.t += dt;
    if (!e.essay.owner.alive) e.essay = null;
    else if (e.essay.t >= 12) {
      const es = e.essay;
      e.essay = null;
      floatT(cx(e), e.y - 28, "遲交！", "#ff5a5a", 13, 1.3, -20);
      sfx("paper");
      sfx("yz_late");
      damage(es.owner, e, essayDmg(12), {
        raw: 1,
        big: true,
        col: "#ff5a5a",
        stop: 0.08,
        kb: 120,
        up: 140,
      });
    }
  }
  if (e.kind === "teacher" && !e.isClone && e.koT > 0) {
    e.koT -= dt;
    e.atkT = 0;
    e.cast = 0;
    e.dash = null;
    if (e.koT <= 0 && e.out) {
      e.alive = false;
      floatT(cx(e), e.y - 20, e.name + " 出局", "#ff8a8a", 11, 1.5, -15);
    } else if (e.koT <= 0) {
      if (e.relay) relaySwap(e);
      e.hp = e.maxHp;
      e.x = e.spawnX != null ? e.spawnX : 220;
      e.y = GROUND_Y - e.h - 30;
      e.vx = e.vy = 0;
      e.stun = 0;
      e.foamT = 0;
      e.rootT = 0;
      fixOverlap(e);
      floatT(cx(e), e.y - 16, "復活", "#7aff9a", 10);
      sfx("refill");
    }
  }
  if (e.foamT > 0) {
    e.vx = 0;
    if (e.vy < 0) e.vy = 0;
  }
  if (e.dash) {
    const D = e.dash;
    D.t += dt;
    const k = Math.min(1, D.t / D.dur),
      x = D.L * k;
    e.x = Math.max(0, Math.min(WORLD_W - e.w, D.sx + D.dir * x));
    e.y = D.sy - D.f(x);
    for (const s of solids()) if (s.h < 500 && ov(e, s)) e.y = s.y - e.h;
    const hb = { x: e.x - 4, y: e.y - 4, w: e.w + 8, h: e.h + 8 };
    for (const t of enemiesOf(e))
      if (!D.hit.has(t) && ov(hb, t)) {
        D.hit.add(t);
        damage(e, t, 66, { kb: 210, up: 170, dir: D.dir, big: true, stop: 0.06, kbT: 0.35 });
      }
    part(
      cx(e) + (Math.random() * 6 - 3),
      e.y + 10 + Math.random() * 16,
      0,
      0,
      Math.random() < 0.5 ? "#7ad7ff" : "#ffffff",
      0.35,
      2,
      0,
    );
    if (k >= 1) {
      e.dash = null;
      e.cast = 0;
      e.vx = D.dir * 60;
      e.vy = -80;
      e.onGround = false;
      fixOverlap(e);
    }
    return;
  }
  if (e.kind === "dummy") {
    e.sinceHit += dt;
    if (e.koT > 0) {
      e.koT -= dt;
      if (e.koT <= 0) {
        e.hp = e.maxHp;
        floatT(cx(e), e.y - 16, "血量補滿", "#7aff9a", 9);
        sfx("refill");
      }
    }
    const free = e.kbT <= 0 && e.stun <= 0;
    const pl = session.G.player;
    if (session.dummyAtk && e.koT <= 0) {
      e.atkCd -= dt;
      if (free && e.rootT <= 0 && pl.koT <= 0 && e.punchT <= 0) {
        const dx = cx(pl) - cx(e);
        e.face = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 22) {
          e.vx = Math.sign(dx) * 62;
          e.walkT += dt;
        } else {
          e.vx *= Math.max(0, 1 - dt * 12);
          if (e.atkCd <= 0) {
            e.punchT = 0.42;
            e.atkCd = 1.1 + Math.random() * 0.6;
            e.punchHit = false;
            sfx("swing");
          }
        }
        if (e.onGround && pl.y + pl.h < e.y + e.h - 40 && Math.abs(dx) < 90 && Math.random() < 0.02) {
          e.vy = -380;
          e.onGround = false;
        }
      }
      if (e.punchT > 0) {
        e.punchT -= dt;
        e.vx *= Math.max(0, 1 - dt * 10);
        const el = 0.42 - e.punchT;
        if (el > 0.16 && el < 0.28 && !e.punchHit && e.stun <= 0) {
          const hb = { x: e.face > 0 ? e.x + e.w - 2 : e.x - 24, y: e.y + 6, w: 26, h: 18 };
          if (ov(hb, pl)) {
            e.punchHit = true;
            damage(e, pl, 22, { melee: 1, kb: 150, up: 110, dir: e.face, stop: 0.04 });
          }
        }
      }
      if (!free && e.onGround && e.kbT <= 0) e.vx *= Math.max(0, 1 - dt * 10);
    } else if (free && e.rootT <= 0 && e.sinceHit > 2 && e.onGround && Math.abs(e.x - e.homeX) > 3) {
      e.vx = Math.sign(e.homeX - e.x) * 55;
    } else if (free && e.onGround) e.vx *= Math.max(0, 1 - dt * 10);
    if (!free && e.onGround && e.kbT <= 0) e.vx *= Math.max(0, 1 - dt * 10);
  } else {
    if (e.channel) {
      const C = e.channel;
      C.t += dt;
      C.tick -= dt;
      C.spawn -= dt;
      e.vx *= Math.max(0, 1 - dt * 14);
      const stop =
        (e.human || e === session.G.player ? !it.h3 : C.t > 1.5) ||
        C.t >= 3 ||
        e.stun > 0 ||
        e.kbT > 0 ||
        e.koT > 0;
      if (stop) {
        e.channel = null;
        e.cd[3] = e.char.cd[3];
      } else {
        const zone = { x: e.face > 0 ? e.x + e.w : e.x - 150, y: e.y - 8, w: 150, h: 48 };
        if (C.spawn <= 0) {
          C.spawn = 0.13;
          const tx = NAGS[Math.floor(Math.random() * NAGS.length)];
          ctx.font = "9px " + FONT;
          session.G.projs.push({
            type: "nag",
            text: tx,
            x: cx(e) + e.face * 8,
            y: e.y + 4 + Math.random() * 16 - 6,
            vx: e.face * (190 + Math.random() * 60),
            vy: (Math.random() - 0.5) * 50,
            life: 0.75,
            owner: e,
            hue: Math.random(),
          });
          sfx("talk");
          sfx("buzz");
        }
        session.G.shake = Math.max(session.G.shake, 1.3);
        for (let q = 0; q < 2; q++) {
          const d = Math.random() * 150;
          part(
            cx(e) + e.face * (8 + d),
            e.y + 9 + (Math.random() - 0.5) * (6 + d * 0.35),
            e.face * 240,
            (Math.random() - 0.5) * 40,
            Math.random() < 0.5 ? "#ff7aa8" : "#ffffff",
            0.22,
            Math.random() < 0.3 ? 2 : 1,
            0,
          );
        }
        if (C.tick <= 0) {
          C.tick = 0.2;
          for (const t of enemiesOf(e))
            if (ov(zone, t)) {
              damage(e, t, 7, { col: "#ffb0b0" });
              t.pinT = Math.max(t.pinT, 0.35);
              t.stun = Math.max(t.stun, 0.35);
              t.vx = 0;
            }
        }
      }
    }
    if (e.pp) {
      const Q = e.pp,
        tg = Q.target;
      Q.t += dt;
      e.ppSwing = Math.max(0, e.ppSwing - dt);
      e.vx *= Math.max(0, 1 - dt * 14);
      const hold = e.human || e === session.G.player ? it.h2 : Q.t < 2.5,
        A = () => ({ x: cx(e) + e.face * 14, y: e.y + 11 }),
        B = () => ({ x: cx(tg), y: tg.y + tg.h / 2 });
      const far = Math.hypot(B().x - A().x, B().y - A().y) > PP_RANGE + 30;
      const bad = e.stun > 0 || e.kbT > 0 || e.koT > 0 || !tg.alive || tg.koT > 0;
      const endPP = (msg) => {
        const b = Q.ball;
        e.pp = null;
        e.cd[2] = e.char.cd[2] * (bad && Q.hits < 4 ? 0.5 : 1);
        if (b && b.x != null) {
          burst(b.x, b.y, 6, ["#ffe0b0", "#fff"], 60, 0.3);
          session.G.projs.push({
            type: "ppdrop",
            x: b.x,
            y: b.y,
            vx: -e.face * 60,
            vy: -80,
            life: 1,
            bn: 0,
          });
        }
        if (msg) floatT(cx(e), e.y - 16, msg, "#ffe0b0", 9, 0.8, -25);
      };
      if (!Q.ball && !bad) {
        Q.ball = { dir: 1, k: 0, spd: 560, tr: [] };
        ppPath(Q.ball, A(), B());
        e.ppSwing = 0.12;
        sfx("pong");
        ppFx(A().x, A().y, "乒", 0);
      }
      const bl = Q.ball;
      if (bl) {
        bl.k += dt / bl.dur;
        const a = A(),
          b = B(),
          f0 = bl.dir > 0 ? a : b,
          f1 = bl.dir > 0 ? b : a,
          k = Math.min(1, bl.k),
          pp = ppOffset(bl, k);
        bl.x = f0.x + (f1.x - f0.x) * k + pp[0] * (bl.dir > 0 ? e.face : -e.face);
        bl.y = f0.y + (f1.y - f0.y) * k + pp[1];
        bl.tr.push([bl.x, bl.y]);
        if (bl.tr.length > 12) bl.tr.shift();
        if (bl.path === "bounce" && !bl.bounced && k >= 0.5) {
          bl.bounced = 1;
          sfx("pong");
          burst(bl.x, bl.y + 2, 4, ["#ffffff", "#ffe0b0"], 60, 0.2);
        }
        if (Q.hits >= 4)
          part(
            bl.x,
            bl.y,
            (Math.random() - 0.5) * 40,
            -30 - Math.random() * 40,
            Math.random() < 0.5 ? "#ff6a2a" : "#ffd23f",
            0.25,
            1,
            0,
          );
        if (bl.k >= 1) {
          if (bl.dir > 0) {
            if (!bad && !far) {
              damage(e, tg, Math.min(16, 6 + Q.hits * 2), {
                kb: 15,
                up: 10,
                col: Q.hits >= 4 ? "#ff8a3a" : "#ffe0b0",
              });
              Q.hits++;
              sfx("pong");
              ppFx(bl.x, bl.y, "乓", Q.hits);
            }
            bl.dir = -1;
            bl.spd *= 1.15;
            ppPath(bl, b, a);
          } else {
            if (far) endPP("太遠了，接不到！");
            else if (Q.hits >= PP_MAX) endPP(PP_MAX + " 連打結束！");
            else if (hold && !bad && Q.t < 6) {
              bl.dir = 1;
              ppPath(bl, a, b);
              e.ppSwing = 0.12;
              sfx("pong");
              ppFx(bl.x, bl.y, "乒", Q.hits);
            } else endPP();
          }
        }
      } else if (bad) endPP();
    }
    if (e.smash) {
      const M = e.smash;
      M.t += dt;
      e.vx *= Math.max(0, 1 - dt * 4);
      if (e.vy > 0) e.vy *= 0.85;
      if (M.t >= 0.26) {
        e.smash = null;
        const tg =
          M.tg && M.tg.alive && M.tg.koT <= 0 && (cx(M.tg) - cx(e)) * e.face >= -4
            ? M.tg
            : frontEnemy(e, 440);
        const sx = cx(e) + e.face * 10,
          sy = e.y - 8,
          tx = tg ? cx(tg) : sx + e.face * 150,
          ty = tg ? tg.y + tg.h / 2 : GROUND_Y,
          d = Math.hypot(tx - sx, ty - sy) || 1;
        session.G.projs.push({
          type: "shuttle",
          x: sx - 3,
          y: sy - 3,
          w: 6,
          h: 6,
          vx: ((tx - sx) / d) * 560,
          vy: ((ty - sy) / d) * 560,
          life: 1.4,
          owner: e,
          tr: [[sx, sy]],
        });
        sfx("smash");
        session.G.shake = Math.max(session.G.shake, 3);
        floatT(cx(e), e.y - 24, "殺！", "#ffffff", 12, 0.6, -30);
        session.G.parts.push({ ring: 1, x: sx, y: sy, life: 0.25, max: 0.25 });
        burst(sx, sy, 10, ["#ffffff", "#9fe8ff"], 160, 0.3);
      }
    }
    if (e.swimD) {
      const S = e.swimD;
      S.t += dt;
      e.vx = e.face * 460;
      if (Math.random() < 0.8) waterSplash(cx(e) - e.face * 8, e.y + e.h, 0);
      const hb = { x: e.x - 4, y: e.y, w: e.w + 8, h: e.h };
      for (const t of enemiesOf(e))
        if (!S.hit.has(t) && ov(hb, t)) {
          S.hit.add(t);
          damage(e, t, 42, { kb: 260, up: 160, dir: e.face, big: true, stop: 0.05, col: "#7fd3f7" });
          waterSplash(cx(t), t.y + t.h, 1);
        }
      if (S.t >= 0.42 || (S.t > 0.1 && !e.inWater)) {
        e.swimD = null;
        e.cast = 0;
        e.vx = e.face * 80;
      }
    }
    const ctrl =
      e.stun <= 0 &&
      e.kbT <= 0 &&
      e.koT <= 0 &&
      !e.channel &&
      !e.pp &&
      !e.swimD &&
      !e.pounce &&
      !e.cling &&
      !e.gdive &&
      !e.tdash &&
      !e.caged &&
      !e.rpen;
    if (e.atkT > 0) {
      const a = e.char.atk[e.combo],
        el = e.atkDur - e.atkT;
      if (el >= a.a0 && el <= a.a1) {
        const hb = attackHitbox(e);
        for (const t of enemiesOf(e))
          if (!e.hitSet.has(t) && ov(hb, t)) {
            e.hitSet.add(t);
            damage(e, t, a.dmg, {
              melee: 1,
              kb: a.kb,
              up: a.up,
              dir: e.face,
              big: e.combo === 3,
              stop: e.combo === 3 ? 0.07 : 0.035,
              kbT: e.combo === 3 ? 0.35 : 0.18,
            });
          }
      }
      e.atkT -= dt;
      if (e.atkT <= 0) {
        e.atkT = 0;
        e.comboWin = 0.35;
        if (e.queued && ctrl) {
          e.queued = false;
          startAttack(e);
        }
      }
    }
    if (ctrl && e.charmT > 0 && e.charmBy && e.charmBy.alive !== false) {
      const d = cx(e.charmBy) - cx(e);
      it = {
        mx: Math.abs(d) > 16 ? Math.sign(d) : 0,
        jump: false,
        atk: false,
        s: [0, 0, 0, 0, 0],
        h2: false,
        h3: false,
      };
      if (Math.random() < 0.12)
        session.G.parts.push({
          heart: 1,
          x: cx(e) + (Math.random() - 0.5) * 10,
          y: e.y - 4,
          vx: 0,
          vy: -30,
          life: 0.6,
          max: 0.6,
          col: "#ff8ac8",
          size: 2,
          grav: 0,
        });
    }
    if (ctrl && e.revT > 0 && it.mx) it = { ...it, mx: -it.mx };
    if (ctrl && e.rootT > 0) {
      it = { ...it, mx: 0, jump: false };
      e.vx *= Math.max(0, 1 - dt * 12);
    }
    if (ctrl) {
      if (e.onGround) e.jumps = 2;
      let sp = 120;
      if (e.atkT > 0) sp = e.combo === 3 ? 0 : 35;
      if (e.cast > 0) sp = e.castType === 4 ? 0 : 40;
      if (session.G.pool && !session.G.pool.closing && session.G.pool.owner === e) sp *= 1.5;
      else if (e.inWater) sp *= 0.7;
      if (e.slowT > 0) sp *= 0.6;
      if (e.charmT > 0) sp *= 0.5;
      if (e.char.id === "maoniang") sp *= 1.12;
      if (e.yzBuffT > 0) sp *= 1.05;
      sp *= spdExtra(e);
      if (e.rootT > 0) {
      } else if (!(e.atkT > 0 && e.combo === 3 && e.atkDur - e.atkT < 0.15)) e.vx = it.mx * sp;
      else e.vx *= Math.max(0, 1 - dt * 6);
      if (it.mx && e.atkT <= 0 && e.cast <= 0) e.face = it.mx;
      if (it.jump && e.jumps > 0 && e.cast <= 0) {
        sfx(e.jumps === 2 ? "jump" : "jump2");
        e.vy = e.jumps === 2 ? -360 : -320;
        e.jumps--;
        e.onGround = false;
        if (e.jumps === 0) burst(cx(e), e.y + e.h, 6, ["#fff", "#cde"], 60, 0.3);
      }
      if (it.atk && e.cast <= 0) startAttack(e);
      for (let n = 1; n < 5; n++) if (it.s[n]) useSkill(e, n);
    } else if (!e.swimD && !e.pounce && !e.cling && !e.gdive) {
      e.atkT = 0;
      e.queued = false;
      if (e.onGround && e.kbT <= 0) e.vx *= Math.max(0, 1 - dt * 10);
    }
  }
  // 物理
  e.vy = Math.min(e.vy + GRAV * dt, 620);
  const S = solids();
  e.x += e.vx * dt;
  for (const s of S)
    if (ov(e, s)) {
      if (e.vx > 0) e.x = s.x - e.w;
      else if (e.vx < 0) e.x = s.x + s.w;
      if (e.kbT > 0) e.vx *= -0.3;
    }
  const pb = e.y + e.h;
  e.y += e.vy * dt;
  e.onGround = false;
  for (const s of S)
    if (ov(e, s)) {
      if (e.vy > 0) {
        e.y = s.y - e.h;
        e.vy = 0;
        e.onGround = true;
      } else if (e.vy < 0) {
        e.y = s.y + s.h;
        e.vy = 0;
      }
    }
  if (e.vy >= 0)
    for (const p of PLATS)
      if (pb <= p.y + 0.5 && e.y + e.h >= p.y && e.x + e.w > p.x && e.x < p.x + p.w) {
        e.y = p.y - e.h;
        e.vy = 0;
        e.onGround = true;
      }
  if (e.x < 0 || e.x > WORLD_W - e.w) e.x = Math.max(0, Math.min(WORLD_W - e.w, e.x));
  if (e.arena != null || e.wolfA || e.caged) e.x = partyClampX(e, e.x);
  if (e.onGround && Math.abs(e.vx) > 15) e.walkT += dt;
  else e.walkT = 0;
  {
    const was = e.inWater;
    e.inWater = !!(
      session.G.pool &&
      session.G.pool.k >= 1 &&
      !session.G.pool.closing &&
      e.onGround &&
      Math.abs(e.y + e.h - GROUND_Y) < 1.5
    );
    if (e.inWater && !was && session.G.t > 0.2) waterSplash(cx(e), GROUND_Y, 1);
  }
}

function update(dt) {
  session.G.t += dt;
  czWorld(dt);
  if (session.G.cut) {
    const C = session.G.cut,
      pt = C.t,
      CD = C.dur || ULT_CUT;
    C.t -= dt;
    const k = CD - C.t;
    if (CD - pt < 0.24 && k >= 0.24) {
      sfx((ULT_CUTS[C.id] && ULT_CUTS[C.id].hitS) || "gavel");
      session.G.shake = 7;
    }
    if (C.t <= 0) {
      session.G.cut = null;
      if (session.G.domain) {
        sfx("domain");
        sfx("summon");
      }
    }
    for (const f of session.G.floats) {
      f.life -= dt;
    }
    session.G.floats = session.G.floats.filter((f) => f.life > 0);
    session.G.shake = Math.max(0, session.G.shake - dt * 20);
    return;
  }
  if (session.G.court && session.G.court.intro > 0) {
    const C = session.G.court,
      pi = C.intro;
    C.intro -= dt * 1.5;
    const k = ULT_CUT - C.intro;
    if (ULT_CUT - pi < 0.32 && k >= 0.32) {
      sfx("gavel");
      session.G.shake = 7;
    }
    if (pi > 0.25 && C.intro <= 0.25) sfx("courtOpen");
    for (const f of session.G.floats) {
      f.life -= dt;
    }
    session.G.floats = session.G.floats.filter((f) => f.life > 0);
    session.G.shake = Math.max(0, session.G.shake - dt * 20);
    return;
  }
  if (session.G.court) {
    const C = session.G.court,
      pt = C.t;
    C.t += dt * (C.t < 4 ? 2.2 : 1.25);
    for (const st of [3.3, 3.6, 3.9])
      if (pt < st && C.t >= st) {
        sfx("gavel");
        session.G.shake = 4;
      }
    if (pt < 4 && C.t >= 4) sfx(C.v.death ? "doom" : C.v.none ? "ui" : "verdict");
    if (C.t >= 5.2) {
      session.G.court = null;
      applyVerdict(C);
    }
    for (const f of session.G.floats) {
      f.life -= dt;
    }
    session.G.floats = session.G.floats.filter((f) => f.life > 0);
    session.G.shake = Math.max(0, session.G.shake - dt * 20);
    return;
  }
  if (session.G.freeze > 0) {
    session.G.freeze -= dt;
    return;
  }
  // 地形
  for (const t of session.G.terrains) {
    t.t += dt;
    let k = Math.min(1, t.t / 0.2);
    if (t.life - t.t < 0.3) k = Math.min(k, Math.max(0, (t.life - t.t) / 0.3));
    t.h = t.fullH * k;
    t.y = t.base - t.h;
  }
  session.G.terrains = session.G.terrains.filter((t) => t.t < t.life);
  for (const e of session.G.fighters)
    for (const t of session.G.terrains)
      if (t.solid && ov(e, t)) {
        if (!terrPush(e, t)) continue;
        if (t.owner && e.team !== t.owner.team && t.t < 0.3) {
          t.hitSet = t.hitSet || new Set();
          if (!t.hitSet.has(e)) {
            t.hitSet.add(e);
            damage(t.owner, e, t.kind === "mount" ? 28 : 22, {
              up: 300,
              kb: 50,
              kbT: 0.3,
              col: "#b6ff7a",
            });
          }
        }
      }
  for (const t of session.G.terrains)
    if (t.kind === "stream") {
      t.tick -= dt;
      const zone = { x: t.x, y: t.base - t.fullH - 6, w: t.w, h: t.fullH + 6 };
      for (const e of enemiesOf(t.owner))
        if (ov(e, zone)) {
          e.vx = t.dir * 230;
          e.kbT = Math.max(e.kbT, 0.1);
          if (Math.random() < 0.3) part(cx(e), e.y + e.h - 2, -t.dir * 30, -60, "#cfefff", 0.3);
        }
      if (t.tick <= 0) {
        t.tick = 0.35;
        for (const e of enemiesOf(t.owner)) if (ov(e, zone)) damage(t.owner, e, 7, { col: "#9fd8ff" });
      }
    }
  // 角色
  const pi = playerIntent();
  for (const e of session.G.fighters) {
    if (e.alive === false) continue;
    const it =
      e === session.G.player
        ? pi
        : e.netUid
          ? netIntent(e)
          : e.isClone
            ? cloneIntent(e)
            : e.boss
              ? bossIntent(e)
              : { mx: 0, jump: false, atk: false, s: [0, 0, 0, 0, 0] };
    updateFighter(e, it, dt);
  }
  // 投射物
  for (const p of session.G.projs) {
    p.life -= dt;
    if (MN_T.has(p.type)) {
      mnProj(p, dt);
      continue;
    }
    if (XJ_T.has(p.type)) {
      xjProj(p, dt);
      continue;
    }
    if (TQ_T.has(p.type)) {
      tqProj(p, dt);
      continue;
    }
    if (CZ_T.has(p.type)) {
      czProj(p, dt);
      continue;
    }
    if (CC_T.has(p.type)) {
      ccProj(p, dt);
      continue;
    }
    if (p.type === "text") {
      p.x += p.vx * dt;
      if (Math.random() < 0.5) part(p.x + p.w / 2, p.y + 6, -p.vx * 0.1, -20, "#ffe08a", 0.3);
      for (const t of enemiesOf(p.owner))
        if (ov(p, t)) {
          damage(p.owner, t, 45, { stun: 1.3, kb: 40, up: 30, col: "#ffd23f", stop: 0.05 });
          t.soup = { t: 5, tick: 0.5, src: p.owner };
          floatT(cx(t), t.y - 24, "喝下心靈雞湯", "#ffd27a", 9, 1.1, -18);
          p.life = 0;
          break;
        }
      if (p.life > 0)
        for (const s of solids())
          if (ov({ x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4 }, s)) {
            p.life = 0;
            burst(p.x + p.w / 2, p.y + 6, 6, ["#ffe08a", "#fff"], 60, 0.3);
            break;
          }
    } else if (p.type === "nag") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    } else if (p.type === "cash") {
      p.x += p.vx * dt;
      if (Math.random() < 0.4)
        part(
          p.x + p.w / 2,
          p.y + 4,
          -p.vx * 0.1,
          (Math.random() - 0.5) * 30,
          Math.random() < 0.5 ? "#9be37a" : "#e8f5d0",
          0.35,
          1,
          60,
        );
      for (const t of enemiesOf(p.owner))
        if (ov(p, t)) {
          damage(p.owner, t, 50, { kb: 60, up: 30, col: "#9be37a", stop: 0.04 });
          t.devalT = 4;
          floatT(cx(t), t.y - 24, "貨幣貶值！受傷 +15%", "#9be37a", 9, 1.2, -18);
          p.life = 0;
          break;
        }
      if (p.life > 0)
        for (const sd of solids())
          if (ov({ x: p.x + 2, y: p.y + 2, w: p.w - 4, h: p.h - 4 }, sd)) {
            p.life = 0;
            burst(p.x + 7, p.y + 4, 6, ["#9be37a", "#fff"], 60, 0.3);
            break;
          }
    } else if (p.type === "ballot") {
      p.vy += 650 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let land = false;
      for (const sd of solids())
        if (ov(p, sd)) {
          land = true;
          p.y = sd.y - p.h;
          break;
        }
      if (!land)
        for (const t of enemiesOf(p.owner))
          if (ov(p, t)) {
            land = true;
            p.y = surfaceBelow(cx(t), t.y) - p.h;
            break;
          }
      if (land || p.life <= 0.05) {
        p.life = 0;
        (session.G.booths || (session.G.booths = [])).push({
          x: p.x + p.w / 2,
          y: p.y + p.h,
          t: 3,
          tick: 0,
          owner: p.owner,
        });
        sfx("heavy");
        burst(p.x + 5, p.y + p.h, 8, ["#ffffff", "#9fd8ff"], 80, 0.4);
        floatT(p.x + 5, p.y - 14, "投票所開張", "#9fd8ff", 9, 1, -20);
      }
    } else if (p.type === "ppmiss") {
      p.k += (dt * 560) / PP_RANGE;
      const k = Math.min(1, p.k);
      p.x = p.sx + p.dir * PP_RANGE * k;
      p.y = p.sy - Math.sin(k * Math.PI) * 14;
      if (p.k >= 1) {
        p.type = "ppdrop";
        p.vx = p.dir * 120;
        p.vy = 40;
        p.bn = 0;
        p.life = 1.2;
      }
    } else if (p.type === "ppdrop") {
      p.vy += 700 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > GROUND_Y - 2 && p.vy > 0) {
        p.y = GROUND_Y - 2;
        p.vy *= -0.55;
        p.vx *= 0.7;
        if (p.bn++ < 3) sfx("pong");
      }
    } else if (p.type === "shuttle") {
      p.vy += 60 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.tr) {
        p.tr.push([p.x + 3, p.y + 3]);
        if (p.tr.length > 14) p.tr.shift();
      }
      part(
        p.x + 3 + (Math.random() - 0.5) * 6,
        p.y + 3 + (Math.random() - 0.5) * 6,
        -p.vx * 0.1,
        -p.vy * 0.1,
        Math.random() < 0.5 ? "#ffffff" : "#9fe8ff",
        0.25,
        1,
        0,
      );
      let done = false;
      for (const t of enemiesOf(p.owner))
        if (ov(p, t)) {
          damage(p.owner, t, 50, { kb: 200, up: 120, dir: Math.sign(p.vx) || 1, big: true, stop: 0.06 });
          done = true;
          break;
        }
      if (!done)
        for (const sd of solids())
          if (ov(p, sd)) {
            done = true;
            if (sd.y === GROUND_Y && sd.h === 200 && session.G.pool && !session.G.pool.closing) {
              session.G.waves.push({
                x: p.x + 3,
                dir: Math.sign(p.vx) || 1,
                t: 0,
                owner: p.owner,
                hit: new Set(),
              });
              waterSplash(p.x + 3, GROUND_Y, 1);
              sfx("tsunami");
              floatT(p.x + 3, GROUND_Y - 40, "小海嘯！", "#7fd3f7", 11, 1, -20);
            } else burst(p.x + 3, p.y + 3, 6, ["#fff", "#ddd"], 70, 0.3);
            break;
          }
      if (done || p.life <= 0) {
        p.life = 0;
        if (p.tr) session.G.fx.push({ type: "streak", pts: p.tr.slice(), life: 0.45, max: 0.45 });
      }
    } else if (p.type === "dice") {
      p.vy += 850 * dt;
      p.rot += dt * 14 * Math.sign(p.vx);
      p.ft -= dt;
      if (p.ft <= 0) {
        p.ft = 0.07;
        p.face = 1 + Math.floor(Math.random() * 6);
      }
      const py = p.y + p.h;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let boom = false;
      for (const t of enemiesOf(p.owner))
        if (ov({ x: p.x - 3, y: p.y - 3, w: p.w + 6, h: p.h + 6 }, t)) {
          boom = true;
          break;
        }
      if (!boom) {
        for (const sd of solids())
          if (ov(p, sd)) {
            if (p.vy > 0 && py <= sd.y + 2) {
              p.y = sd.y - p.h;
              p.vy = -Math.abs(p.vy) * 0.55;
              p.vx *= 0.8;
              p.bounces++;
              sfx("bounce");
            } else {
              p.vx = -p.vx * 0.7;
              p.x += p.vx * dt * 2;
            }
          }
        if (p.vy > 0)
          for (const pl of PLATS)
            if (py <= pl.y && p.y + p.h >= pl.y && p.x + p.w > pl.x && p.x < pl.x + pl.w) {
              p.y = pl.y - p.h;
              p.vy = -Math.abs(p.vy) * 0.55;
              p.vx *= 0.8;
              p.bounces++;
              sfx("bounce");
            }
      }
      if (boom || p.bounces >= 2 || p.life <= 0) {
        p.life = 0;
        diceBoom(p);
      }
    } else if (p.type === "bball") {
      p.vy += 800 * dt;
      p.rot += dt * 10 * Math.sign(p.vx);
      const py = p.y + p.h;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let boom = false;
      for (const t of enemiesOf(p.owner))
        if (ov(p, t)) {
          boom = true;
          break;
        }
      if (boom) bballBoom(p, p.x + 4, p.y + 4);
      else {
        for (const sd of solids())
          if (ov(p, sd)) {
            if (p.vy > 0 && py <= sd.y + 2) {
              p.y = sd.y - p.h;
              p.vy = -Math.abs(p.vy) * 0.72;
              p.bounces++;
              sfx("bounce");
              if (session.G.pool && !session.G.pool.closing && sd.y === GROUND_Y)
                waterSplash(p.x + 4, GROUND_Y, 0);
            } else {
              p.vx = -p.vx * 0.8;
              p.x += p.vx * dt * 2;
            }
          }
        if (p.vy > 0)
          for (const pl of PLATS)
            if (py <= pl.y && p.y + p.h >= pl.y && p.x + p.w > pl.x && p.x < pl.x + pl.w) {
              p.y = pl.y - p.h;
              p.vy = -Math.abs(p.vy) * 0.72;
              p.bounces++;
              sfx("bounce");
            }
        if (p.bounces >= 3 || p.life <= 0) bballBoom(p, p.x + 4, p.y + 4);
      }
    } else if (p.type === "wave") {
      p.x += p.vx * dt;
      if (Math.random() < 0.6)
        part(p.x + p.w / 2, p.y + Math.random() * p.h, -p.vx * 0.2, 0, "#ffe08a", 0.3, 1, 0);
      for (const t of enemiesOf(p.owner))
        if (!p.hit.has(t) && ov(p, t)) {
          p.hit.add(t);
          damage(p.owner, t, 45, {
            kb: 300,
            up: 100,
            kbT: 0.45,
            dir: Math.sign(p.vx),
            big: true,
            stop: 0.05,
            col: "#ffe08a",
          });
        }
      if (p.life > 0)
        for (const s of solids())
          if (s.h < 500 && ov({ x: p.x + 4, y: p.y + 4, w: p.w - 8, h: p.h - 8 }, s)) {
            p.life = 0;
            burst(p.x + p.w / 2, p.y + p.h / 2, 8, ["#ffe08a", "#fff"], 80, 0.3);
            break;
          }
    } else if (p.type === "stamp") {
      p.x += p.vx * dt;
      p.rot += dt * 14;
      for (const t of enemiesOf(p.owner))
        if (ov(p, t)) {
          damage(p.owner, t, 38, { kb: 60, up: 40, col: "#ff5a5a", stop: 0.05 });
          t.weakT = 2;
          floatT(cx(t), t.y - 16, "死當！技能傷害 39%", "#ff5a5a", 9, 1.3, -22);
          sfx("stamp");
          p.life = 0;
          break;
        }
      if (p.life > 0)
        for (const s of solids())
          if (ov(p, s)) {
            p.life = 0;
            burst(p.x + 8, p.y + 8, 6, ["#ff5a5a", "#fff"], 60, 0.3);
            break;
          }
    } else if (p.type === "compass") {
      p.t += dt;
      if (p.t < 0.25) {
        p.x += p.vx * dt;
      } else {
        if (!p.orb) {
          p.orb = 1;
          sfx("compass");
          p.cxp = p.x + 4 + Math.sign(p.vx) * 30;
          p.cyp = p.y + 4;
          p.ang = Math.sign(p.vx) > 0 ? Math.PI : 0;
        }
        const sp = Math.sign(p.vx) > 0 ? 1 : -1;
        p.ang += sp * dt * ((Math.PI * 2) / 0.75);
        p.x = p.cxp + Math.cos(p.ang) * 30 - 4;
        p.y = p.cyp + Math.sin(p.ang) * 30 - 4;
        if (!p.arc) p.arc = [];
        p.arc.push([p.x + 4, p.y + 4]);
        if (Math.random() < 0.4) part(p.x + 4, p.y + 4, 0, 0, "#ffe08a", 0.4, 1, 0);
      }
      const hb = { x: p.x - 3, y: p.y - 3, w: 14, h: 14 };
      for (const t of enemiesOf(p.owner)) {
        const c = p.hitCd.get(t) || 0;
        if (c <= session.G.t && ov(hb, t)) {
          p.hitCd.set(t, session.G.t + 0.14);
          damage(p.owner, t, 17, { kb: 20, up: 20, col: "#ffe08a" });
        }
      }
      if (p.life <= 0) burst(p.x + 4, p.y + 4, 8, ["#ffe08a", "#fff"], 70, 0.3);
    } else if (p.type === "root") {
      p.vy += 1500 * dt;
      p.y += p.vy * dt;
      if (p.y + p.h >= p.gy) {
        p.life = 0;
        const zone = { x: p.x - 26, y: p.gy - 130, w: p.w + 52, h: 142 };
        burst(p.x + p.w / 2, p.gy, 18, ["#7ad7ff", "#fff", "#2f6fa0"], 150, 0.45, 2);
        sfx("rootHit");
        session.G.shake = Math.max(session.G.shake, 4);
        for (const t of enemiesOf(p.owner))
          if (ov(zone, t)) {
            damage(p.owner, t, 58, { col: "#7ad7ff", stop: 0.05, big: true });
            const air = !t.onGround;
            t.kbT = 0;
            t.dash = null;
            t.gdive = null;
            t.swimD = null;
            t.pounce = null;
            t.cling = null;
            t.y = surfaceBelow(cx(t), t.y + t.h - 2) - t.h;
            t.vx = 0;
            t.vy = 0;
            t.onGround = true;
            t.rootT = Math.max(t.rootT, 1.6);
            if (air) {
              burst(cx(t), t.y + t.h, 12, ["#7ad7ff", "#fff"], 120, 0.4, 2);
              floatT(cx(t), t.y - 14, "砸回地面！", "#7ad7ff", 9, 1);
            } else floatT(cx(t), t.y - 14, "定身！", "#7ad7ff", 9, 1);
          }
      }
    } else if (p.type === "foam") {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.target && ov(p, p.target)) {
        damage(p.owner, p.target, 2, { nonum: 1, sum: p.sum });
        burst(p.x + 1, p.y + 1, 2, ["#fff", "#dff1ff"], 40, 0.2);
        p.life = 0;
      }
    } else if (p.type === "pin") {
      p.vy += 700 * dt;
      const py = p.y + p.h;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let hit = null;
      for (const t of enemiesOf(p.owner))
        if (ov(p, t)) {
          hit = [p.x + 3, p.y + 3];
          break;
        }
      if (!hit)
        for (const s of solids())
          if (ov(p, s)) {
            hit = [p.x + 3, p.vy > 0 ? s.y : p.y + 3];
            break;
          }
      if (!hit && p.vy > 0)
        for (const pl of PLATS)
          if (py <= pl.y && p.y + p.h >= pl.y && p.x + p.w > pl.x && p.x < pl.x + pl.w) {
            hit = [p.x + 3, pl.y];
            break;
          }
      if (!hit && p.life <= 0) hit = [p.x + 3, p.y + 3];
      if (hit) {
        explodePin(p, hit[0], hit[1]);
        p.life = 0;
      }
    }
  }
  session.G.projs = session.G.projs.filter((p) => p.life > 0);
  // 游泳池
  if (session.G.pool) {
    const P = session.G.pool;
    if (!P.closing) {
      P.k = Math.min(1, P.k + dt / 0.6);
      P.t -= dt;
      if (P.t <= 0) P.closing = true;
    } else {
      P.k -= dt / 0.5;
      if (P.k <= 0) session.G.pool = null;
    }
  }
  for (const w of session.G.waves) {
    w.t += dt;
    w.x += w.dir * 260 * dt;
    const h = w.t < 0.2 ? (34 * w.t) / 0.2 : w.t > 0.9 ? Math.max(0, (34 * (1.1 - w.t)) / 0.2) : 34;
    w.h = h;
    const zone = { x: w.x - 16, y: GROUND_Y - h, w: 32, h };
    for (const t of enemiesOf(w.owner))
      if (!w.hit.has(t) && ov(zone, t)) {
        w.hit.add(t);
        damage(w.owner, t, 40, { kb: 300, up: 170, dir: w.dir, big: true, stop: 0.05, col: "#7fd3f7" });
      }
    if (Math.random() < 0.7)
      part(w.x + w.dir * 8, GROUND_Y - h, w.dir * 60, -60, "#ffffff", 0.3, 1, 300);
  }
  session.G.waves = session.G.waves.filter((w) => w.t < 1.1 && w.x > -20 && w.x < WORLD_W + 20);
  // 三權分立石柱
  for (const pl of session.G.pillars) {
    pl.t += dt;
    const k = pl.t - pl.delay;
    if (k < 0) continue;
    if (!pl.snd) {
      pl.snd = 1;
      sfx("pillar");
      burst(pl.x, pl.base, 8, ["#d8d2c0", "#8a8270"], 90, 0.4);
    }
    pl.h = k < 0.12 ? (44 * k) / 0.12 : k < 0.5 ? 44 : Math.max(0, 44 * (1 - (k - 0.5) / 0.15));
    if (k < 0.3) {
      const zone = { x: pl.x - 9, y: pl.base - 44, w: 18, h: 44 };
      for (const t of enemiesOf(pl.owner))
        if (!pl.hit.has(t) && ov(zone, t)) {
          pl.hit.add(t);
          damage(pl.owner, t, 28, { kb: 20, up: 300, kbT: 0.35, col: "#e8e2d0" });
        }
    }
  }
  session.G.pillars = session.G.pillars.filter((pl) => pl.t - pl.delay < 0.66);
  // 供需法則
  if (session.G.mkts) {
    for (const M of session.G.mkts) {
      M.t += dt;
      if (!M.done && M.t >= 0.4) {
        M.done = 1;
        sfx("heavy");
        session.G.shake = Math.max(session.G.shake, 3);
        for (const t of enemiesOf(M.owner)) {
          const d = Math.hypot(cx(t) - M.x, t.y + t.h - M.y);
          if (d < 120) {
            t.x = Math.max(0, Math.min(WORLD_W - t.w, M.x - t.w / 2 + (Math.random() - 0.5) * 6));
            t.vx = 0;
            t.vy = -80;
            damage(M.owner, t, 48, { stun: 0.5, col: "#ffd23f" });
            floatT(cx(t), t.y - 24, "市場均衡", "#ffd23f", 9, 1, -18);
          }
        }
        burst(M.x, M.y - 14, 14, ["#ffd23f", "#ff8a8a", "#9fd8ff"], 120, 0.5);
      }
    }
    session.G.mkts = session.G.mkts.filter((M) => M.t < 0.9);
  }
  // 經濟大恐慌
  if (session.G.crash) {
    const C = session.G.crash;
    C.t += dt;
    if (!C.done && C.t >= 0.55) {
      C.done = 1;
      sfx("heavy");
      session.G.shake = 9;
      for (const t of enemiesOf(C.owner)) {
        damage(C.owner, t, 90, { big: true, ult: 1, kb: 120, up: 160, col: "#ff4a4a", stop: 0.08 });
        if (t.kind === "teacher") {
          t.en = 0;
          if (t.char) for (let k = 1; k <= 3; k++) t.cd[k] = Math.max(t.cd[k], t.char.cd[k]);
        }
        t.slowT = Math.max(t.slowT || 0, 3);
        floatT(cx(t), t.y - 30, "破產！", "#ff4a4a", 12, 1.5, -15);
      }
    }
    if (C.t >= 1.3) session.G.crash = null;
  }
  // 投票所
  if (session.G.booths) {
    for (const B of session.G.booths) {
      B.t -= dt;
      B.tick -= dt;
      if (B.tick <= 0) {
        B.tick = 0.5;
        for (const t of enemiesOf(B.owner))
          if (Math.abs(cx(t) - B.x) < 62 && Math.abs(t.y + t.h - B.y) < 50) {
            damage(B.owner, t, 14, { kb: 0, col: "#9fd8ff" });
            t.slowT = Math.max(t.slowT || 0, 0.6);
          }
        for (const a of alliesOf(B.owner, true))
          if (Math.abs(cx(a) - B.x) < 62 && Math.abs(a.y + a.h - B.y) < 50) heal(a, 12);
      }
    }
    session.G.booths = session.G.booths.filter((B) => B.t > 0);
  }
  // 看不見的手
  for (const h of session.G.hands) {
    h.t += dt;
    const tg = h.target;
    if (!h.done && h.t >= 0.45) {
      h.done = 1;
      const dir = cx(h.owner) >= cx(tg) ? 1 : -1;
      damage(h.owner, tg, 55, {
        kb: 280,
        up: 300,
        dir,
        big: true,
        stop: 0.06,
        kbT: 0.5,
        col: "#ffe9a8",
      });
      sfx("heavy");
    }
  }
  session.G.hands = session.G.hands.filter((h) => h.t < 0.9);
  // 死刑執行
  if (session.G.exec) {
    const X = session.G.exec;
    X.t -= dt;
    if (X.t <= 0 || !X.target.alive) session.G.exec = null;
  }
  // 項莊舞劍
  for (const sw of session.G.swords) {
    sw.t -= dt;
    sw.tick -= dt;
    sw.slashT = Math.max(0, sw.slashT - dt);
    const o = sw.owner;
    if (sw.slashT <= 0) {
      sw.ang += dt * 7;
      const tx = cx(o) - o.face * 12 + Math.cos(sw.ang) * 6,
        ty = o.y + 4 + Math.sin(sw.ang) * 4;
      sw.x += (tx - sw.x) * Math.min(1, dt * 10);
      sw.y += (ty - sw.y) * Math.min(1, dt * 10);
    }
    if (sw.tick <= 0 && sw.t > 0.15) {
      sw.tick = 0.42;
      const tg = nearestEnemy(o, 280);
      if (tg) {
        sw.side = -sw.side;
        burst(sw.x, sw.y + 8, 5, ["#e8e8ff", "#9fb6ff"], 60, 0.25);
        sw.x = cx(tg) + sw.side * 18;
        sw.y = tg.y + 8;
        sw.dir = -sw.side;
        sw.slashT = 0.2;
        damage(o, tg, 20, { kb: 70, up: 50, dir: -sw.side, col: "#d8e0ff" });
        sfx("slash");
        burst(cx(tg), tg.y + 16, 6, ["#ffffff", "#9fb6ff"], 90, 0.3);
      }
    }
  }
  for (const sw of session.G.swords)
    if (sw.t <= 0) burst(sw.x, sw.y + 8, 10, ["#e8e8ff", "#9fb6ff", "#ffd23f"], 80, 0.4);
  session.G.swords = session.G.swords.filter((sw) => sw.t > 0);
  // 刮鬍泡
  for (const f of session.G.foams) {
    f.t -= dt;
    const tg = f.target;
    if (!tg.alive) {
      f.t = 0;
      continue;
    }
    if (f.t > 0.15) {
      tg.stun = Math.max(tg.stun, f.t);
      tg.foamT = Math.max(tg.foamT, f.t);
      tg.vx = 0;
    }
    f.el += dt;
    for (const c of f.clouds) {
      c.kick = Math.max(0, c.kick - dt * 8);
      if (f.el < c.pop) continue;
      c.cd -= dt;
      if (c.cd <= 0 && f.t > 0.1) {
        c.cd = 0.12 + Math.random() * 0.6;
        c.kick = 1;
        const tx = cx(tg) + (Math.random() * 10 - 5),
          ty = tg.y + tg.h * (0.2 + Math.random() * 0.7),
          d = Math.hypot(tx - c.x, ty - c.y) || 1,
          sp = 170 + Math.random() * 190;
        session.G.projs.push({
          type: "foam",
          x: c.x - 1.5,
          y: c.y - 1.5,
          w: 3,
          h: 3,
          sz: 1 + Math.floor(Math.random() * 2),
          vx: ((tx - c.x) / d) * sp,
          vy: ((ty - c.y) / d) * sp,
          life: 0.8,
          owner: f.owner,
          target: tg,
          sum: f.sum,
        });
        sfx("foam");
      }
    }
  }
  for (const f of session.G.foams)
    if (f.t <= 0 && f.target.alive)
      floatT(cx(f.target), f.target.y - 20, "刮鬍泡 " + f.sum.v, "#e8f6ff", 12, 1.2, -25);
  session.G.foams = session.G.foams.filter((f) => f.t > 0);
  for (const f of session.G.fx) f.life -= dt;
  session.G.fx = session.G.fx.filter((f) => f.life > 0);
  // 領域
  const d = session.G.domain;
  if (d) {
    if (!d.closing) {
      d.k = Math.min(1, d.k + dt / 0.6);
      d.t -= dt;
      if (d.t <= 0) {
        d.closing = true;
        const c = d.clone;
        if (c) {
          c.alive = false;
          sfx("summon");
          burst(cx(c), c.y + 17, 20, ["#ff9a5a", "#fff"], 120, 0.5, 2);
          session.G.fighters = session.G.fighters.filter((f) => f !== c);
        }
      }
    } else {
      d.k -= dt / 0.5;
      if (d.k <= 0) session.G.domain = null;
    }
  }
  // 特效
  for (const p of session.G.parts) {
    p.life -= dt;
    if (!p.ring) {
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }
  session.G.parts = session.G.parts.filter((p) => p.life > 0);
  for (const f of session.G.floats) {
    f.life -= dt;
    f.y += f.vy * dt;
    f.vy *= 0.96;
  }
  session.G.floats = session.G.floats.filter((f) => f.life > 0);
  if (session.G.comboT > 0) {
    session.G.comboT -= dt;
    if (session.G.comboT <= 0) session.G.combo = 0;
  }
  if (session.G.banner) {
    session.G.banner.t -= dt;
    if (session.G.banner.t <= 0) session.G.banner = null;
  }
  session.G.shake = Math.max(0, session.G.shake - dt * 20);
  if (session.G.story) storyTick(dt);
  const p =
    session.G.player && session.G.player.alive !== false
      ? session.G.player
      : session.G.fighters.find((f) => f.netUid && f.alive !== false) || session.G.player;
  const target = partyOn() ? PX0 : Math.max(0, Math.min(WORLD_W - W, cx(p) - W / 2 + p.face * 30));
  session.G.camX += (target - session.G.camX) * Math.min(1, dt * 6);
}
