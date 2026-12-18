import { session } from "../session.js";
import { FONT, GROUND_Y, W, WORLD_W } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { CHARS } from "../game/characters.js";
import { cx, enemiesOf, heal, ov } from "../game/state.js";
import { burst, damage, floatT, part } from "../game/combat.js";
import { frontEnemy, nearestEnemy } from "../game/skills.js";
import { txt } from "../graphics/characters.js";
import { drawTitleTag, nameCol } from "../game/cosmetics.js";
export { MN_T, drawMN, drawMNProj, mnIdx, mnPre, mnProj, mnSkill, nineLives };
// ---------- 貓娘 ----------
function mnIdx() {
  return CHARS.findIndex((c) => c.id === "maoniang");
}

function nineLives(t) {
  if (!t.char || t.char.id !== "maoniang" || t.isClone || t.nine) return;
  t.nine = 1;
  t.hp = Math.min(t.maxHp, 250);
  t.invT = 2;
  floatT(cx(t), t.y - 30, "九條命！", "#ffd23f", 13, 1.5, -18);
  burst(cx(t), t.y + t.h / 2, 20, ["#ffd23f", "#fff", "#ff9ad0"], 150, 0.6, 2);
  sfx("refill");
}

let MN_T;

function mnSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    e.cd[1] = cd[1];
    e.cast = 0.32;
    e.castType = 1;
    e.atkT = 0;
    e.pounce = { t: 0, dir: e.face, hit: new Set(), re: 0 };
    e.vy = -60;
    e.onGround = false;
    sfx("dash");
    floatT(cx(e), e.y - 14, "喵！", "#ffd23f", 11, 0.7, -30);
  } else if (n === 2) {
    e.cd[2] = cd[2];
    e.cast = 0.3;
    e.castType = 2;
    e.atkT = 0;
    sfx("summon");
    floatT(cx(e), e.y - 16, "萌萌喵～♥", "#ff8ac8", 11, 1, -25);
    session.G.projs.push({
      type: "mheart",
      x: e.face > 0 ? e.x + e.w : e.x - 18,
      y: e.y + 4,
      w: 18,
      h: 16,
      vx: e.face * 270,
      life: 0.8,
      owner: e,
      hit: new Set(),
      ph: 0,
    });
  } else if (n === 3) {
    const tg = frontEnemy(e, 80) || nearestEnemy(e, 50);
    if (!tg) {
      e.cd[3] = 2;
      e.cast = 0.3;
      e.castType = 3;
      e.vx = e.face * 140;
      floatT(cx(e), e.y - 14, "沒人可以貼…", "#ffb0d0", 9, 0.8, -25);
      return true;
    }
    e.cd[3] = cd[3];
    e.atkT = 0;
    e.face = cx(tg) >= cx(e) ? 1 : -1;
    e.cast = 2.1;
    e.castType = 4;
    e.cling = { tg, t: 0, tick: 0 };
    floatT(cx(tg), tg.y - 20, "貼貼～♥", "#ff9ad0", 12, 1.2, -18);
    sfx("summon");
  } else if (n === 4) {
    e.cast = 0.7;
    e.castType = 4;
    e.atkT = 0;
    e.invT = Math.max(e.invT || 0, 0.7);
    session.G.banner = { text: "萌萌喵・喵星大軍", t: 1.8 };
    sfx("cutIn");
    session.G.shake = 5;
    const L = session.G.camX - 20,
      Rr = session.G.camX + W + 20;
    for (let i = 0; i < 14; i++) {
      const fromL = i % 2 === 0;
      session.G.projs.push({
        type: "mcat",
        x: fromL ? L : Rr,
        y: GROUND_Y - 8,
        w: 11,
        h: 8,
        vx: (fromL ? 1 : -1) * (240 + Math.random() * 90),
        delay: i * 0.12,
        life: 3.6,
        owner: e,
        hit: new Set(),
        hue: i % 4,
        ph: Math.random() * 6,
      });
    }
    session.G.projs.push({
      type: "mpaw",
      x: 0,
      y: -60,
      w: 40,
      h: 30,
      delay: 1.7,
      life: 3.2,
      owner: e,
      vy: 0,
      done: 0,
    });
  }
  return true;
}

function mnPre(e, dt) {
  if (e.pounce) {
    const P = e.pounce;
    P.t += dt;
    e.vx = P.dir * 430;
    e.face = P.dir;
    if (Math.random() < 0.9)
      session.G.fx.push({ type: "mnghost", x: e.x, y: e.y, face: e.face, life: 0.18, max: 0.18 });
    const hb = { x: e.x - 6, y: e.y - 2, w: e.w + 12, h: e.h + 4 };
    for (const t of enemiesOf(e))
      if (!P.hit.has(t) && ov(hb, t)) {
        P.hit.add(t);
        damage(e, t, 55, {
          stun: 0.5,
          kb: 90,
          up: 70,
          dir: P.dir,
          big: true,
          stop: 0.04,
          col: "#ffd23f",
        });
        for (let i = 0; i < 3; i++)
          session.G.fx.push({
            type: "mnslash",
            x: cx(t) + (i - 1) * 4,
            y: t.y + 6 + i * 5,
            dir: P.dir,
            life: 0.25,
            max: 0.25,
          });
        if (!P.re) {
          P.re = 1;
          e.cd[1] = e.char.cd[1] * 0.5;
        }
      }
    if (P.t >= 0.3) {
      e.pounce = null;
      e.cast = 0;
      e.vx *= 0.25;
    }
  }
  if (e.cling) {
    const C = e.cling,
      tg = C.tg;
    C.t += dt;
    C.tick -= dt;
    e.stun = 0;
    e.kbT = 0;
    const CL = tg && tg.boss ? 1.2 : 2,
      end = !tg || !tg.alive || tg.koT > 0 || e.koT > 0 || C.t >= CL;
    if (end) {
      e.cling = null;
      e.cast = 0;
      if (tg && tg.alive && tg.koT <= 0 && C.t >= CL) {
        damage(e, tg, 40, { kb: 240, up: 170, dir: e.face, big: true, stop: 0.06, col: "#ff9ad0" });
        floatT(cx(tg), tg.y - 24, "掰掰～♥", "#ff9ad0", 10, 0.9, -20);
      }
      e.vy = -170;
      e.vx = -e.face * 90;
      e.onGround = false;
    } else {
      e.face = cx(tg) >= cx(e) ? 1 : -1;
      e.x = Math.max(0, Math.min(WORLD_W - e.w, cx(tg) - e.face * (tg.w / 2 + 3) - e.w / 2));
      e.y = tg.y + tg.h - e.h;
      e.vx = 0;
      e.vy = 0;
      if (!tg.boss) {
        tg.rootT = Math.max(tg.rootT, 0.12);
        tg.vx = 0;
      }
      if (C.tick <= 0) {
        C.tick = 0.2;
        damage(e, tg, 10, { col: "#ff9ad0" });
        heal(e, 5);
        session.G.parts.push({
          heart: 1,
          x: cx(tg) + (Math.random() - 0.5) * 14,
          y: tg.y + 4,
          vx: (Math.random() - 0.5) * 20,
          vy: -40,
          life: 0.8,
          max: 0.8,
          col: "#ff6aa8",
          size: 2,
          grav: 0,
        });
      }
    }
  }
}

function mnProj(p, dt) {
  if (p.type === "mheart") {
    p.x += p.vx * dt;
    p.ph += dt;
    if (Math.random() < 0.5)
      session.G.parts.push({
        x: p.x + p.w / 2,
        y: p.y + Math.random() * p.h,
        vx: -p.vx * 0.15,
        vy: -20,
        col: Math.random() < 0.5 ? "#ff8ac8" : "#ffffff",
        life: 0.4,
        max: 0.4,
        size: 1,
        grav: 0,
      });
    for (const t of enemiesOf(p.owner))
      if (!p.hit.has(t) && ov(p, t)) {
        p.hit.add(t);
        damage(p.owner, t, 40, { kb: 20, up: 10, col: "#ff8ac8", stop: 0.04 });
        t.charmT = t.boss ? 0.4 : 1.3;
        t.charmBy = p.owner;
        floatT(cx(t), t.y - 24, "被萌到了♥", "#ff8ac8", 10, 1.2, -18);
      }
    return;
  }
  if (p.type === "mpaw") {
    if (p.delay > 0) {
      p.delay -= dt;
      p.life += dt;
      if (p.delay <= 0) {
        const tg = nearestEnemy(p.owner, 9999);
        p.tx = tg ? cx(tg) : p.owner.x + p.owner.face * 80;
        p.x = p.tx - p.w / 2;
        p.y = -40;
        p.vy = 300;
        floatT(p.tx, 40, "！！", "#ff8ac8", 14, 0.6, 0);
      }
      return;
    }
    if (!p.done) {
      p.vy += 1400 * dt;
      p.y += p.vy * dt;
      if (p.y + p.h >= GROUND_Y) {
        p.y = GROUND_Y - p.h;
        p.done = 1;
        p.life = Math.min(p.life, 0.5);
        session.G.shake = 10;
        sfx("boom");
        burst(p.tx, GROUND_Y - 4, 24, ["#ffffff", "#ff9ac8", "#3a3036"], 200, 0.6, 2);
        for (const t of enemiesOf(p.owner))
          if (Math.abs(cx(t) - p.tx) < 44 && t.y + t.h > GROUND_Y - 60)
            damage(p.owner, t, 110, {
              stun: 1,
              kb: 160,
              up: 220,
              big: true,
              stop: 0.1,
              col: "#ff8ac8",
              ult: 1,
              dir: cx(t) >= p.tx ? 1 : -1,
            });
      }
    }
    return;
  }
  if (p.type === "hairball") {
    p.life = 0;
    return;
  }
  if (p.type === "mcat") {
    if (p.delay > 0) {
      p.delay -= dt;
      p.life += dt;
      return;
    }
    p.x += p.vx * dt;
    p.ph += dt * 18;
    if (Math.random() < 0.25) part(p.x + p.w / 2, p.y + p.h, -p.vx * 0.1, -20, "#ffffff", 0.25, 1, 0);
    for (const t of enemiesOf(p.owner))
      if (!p.hit.has(t) && ov({ x: p.x, y: p.y - 6, w: p.w, h: p.h + 6 }, t)) {
        p.hit.add(t);
        damage(p.owner, t, 22, { kb: 90, up: 70, dir: Math.sign(p.vx), col: "#ffd23f", ult: 1 });
        t.slowT = Math.max(t.slowT || 0, 1.2);
        sfx("hit");
      }
    if (p.x < session.G.camX - 60 || p.x > session.G.camX + W + 60) p.life = 0;
  }
}

let CAT_COL;

function heartPx(g, x, y, s, c) {
  const H = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."];
  g.fillStyle = c;
  for (let r = 0; r < H.length; r++)
    for (let q = 0; q < 7; q++) if (H[r][q] === "#") g.fillRect(x + q * s, y + r * s, s, s);
}

function drawMNProj(g, p, x, y, t) {
  if (p.type === "mheart") {
    const k = Math.min(1, p.life / 0.2),
      w = 1 + Math.round(Math.sin(p.ph * 20));
    g.globalAlpha = k;
    heartPx(g, x, y, 2, "#c02a6a");
    heartPx(g, x + 2, y + 2, 2, "#ff8ac8");
    g.fillStyle = "#fff";
    g.fillRect(x + 4, y + 4, 2, 2);
    txt(g, "喵", x + 9, y - 9 - w, "#ffffff", 8, "center");
    g.globalAlpha = 1;
    return;
  }
  if (p.type === "mpaw") {
    if (p.delay > 0) return;
    const X = x,
      Y = y;
    g.globalAlpha = p.done ? Math.min(1, p.life / 0.3) : 1;
    g.fillStyle = "#1e1a20";
    g.fillRect(X + 6, Y - 30, 28, 34);
    g.fillStyle = "#2e2830";
    g.fillRect(X + 2, Y + 2, 36, 26);
    g.fillRect(X, Y + 8, 40, 16);
    g.fillStyle = "#ff9ac8";
    g.fillRect(X + 12, Y + 12, 16, 12);
    g.fillRect(X + 14, Y + 10, 12, 16);
    for (const [dx, dy] of [
      [3, 4],
      [13, 0],
      [24, 0],
      [33, 4],
    ]) {
      g.fillRect(X + dx, Y + dy, 5, 5);
    }
    g.globalAlpha = 1;
    return;
  }
  if (p.type === "mcat") {
    if (p.delay > 0) return;
    const d = Math.sign(p.vx) || 1,
      [c, cl] = CAT_COL[p.hue || 0],
      R = (dx, dy, w, h, col) => {
        g.fillStyle = col;
        g.fillRect(d > 0 ? x + dx : x + 11 - dx - w, y + dy, w, h);
      };
    const lf = Math.floor(p.ph) % 2;
    R(0, 2, 1, 3, c);
    R(-1, 1, 1, 2, c);
    R(1, 2, 7, 4, c);
    R(2, 2, 5, 1, cl);
    R(7, 0, 4, 5, c);
    R(7, -1, 1, 1, c);
    R(10, -1, 1, 1, c);
    R(8, 1, 1, 1, "#14121f");
    R(10, 1, 1, 1, "#14121f");
    R(9, 3, 1, 1, "#ff8aa8");
    R(1 + lf, 6, 1, 2, c);
    R(3 - lf, 6, 1, 2, c);
    R(6 + lf, 6, 1, 2, c);
    R(8 - lf, 6, 1, 2, c);
    return;
  }
}

let MN_FLASH;

function drawMN(g, e, ox, t) {
  if (e.invT > 0 && e.invT < 5 && Math.floor(t * 16) % 2) return;
  const P = e.hurt > 0.08 ? MN_FLASH : e.pal,
    f = e.face,
    X = Math.round(e.x + e.w / 2 - ox),
    by = Math.round(e.y + e.h);
  const R = (dx, dy, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(f > 0 ? X + dx : X - dx - w, by + dy, w, h);
  };
  const moving = e.onGround && Math.abs(e.vx) > 15,
    air = !e.onGround,
    wf = moving ? Math.floor(e.walkT * 12) % 4 : 0,
    act = e.atkT > 0 || e.cast > 0;
  const u =
    moving && !act ? (wf % 2 === 0 ? 1 : 0) : !moving && !air && !act && Math.floor(t * 2.2) % 2 ? 1 : 0;
  let b1 = 0,
    b2 = 0;
  if (moving) {
    b1 = [-2, 0, 2, 0][wf];
    b2 = -b1;
  }
  if (air) {
    b1 = -1;
    b2 = 2;
  }
  const sw = moving ? [1, 0, -1, 0][wf] : Math.round(Math.sin(t * 3) * 0.6);
  // 尾巴
  const ts = Math.round(Math.sin(t * 5 + e.x * 0.05) * 2),
    tc = P.hair;
  R(-6, -14 + u, 2, 2, tc);
  R(-8, -15 + u, 2, 2, tc);
  R(-10, -17 + u, 2, 3, tc);
  R(-11, -21 + u, 2, 4, tc);
  R(-11 + (ts >> 1), -25 + u, 2, 4, tc);
  R(-10 + ts, -28 + u, 2, 3, tc);
  R(-9 + ts, -29 + u, 2, 1, P.pink);
  // 後髮（垂到背後）
  R(-6, -33 + u, 4, 14, P.hair);
  R(-6, -20 + u, 3, 1, P.hairH);
  // 後腳
  R(-3 + b1, -5, 2, 3, P.sock);
  R(-4 + b1, -2, 4, 2, P.shoe);
  // 後手
  if (!(e.cling || e.atkT > 0)) {
    R(-6, -23 + u, 3, 4, P.dressD);
    R(-6, -19 + u, 3, 1, P.whiteD);
    R(-6, -18 + u, 3, 3, P.skinD);
  }
  // 裙子（長版女僕裙）
  R(-6, -16 + u, 12, 4, P.dress);
  R(-7 + sw, -12, 14, 4, P.dress);
  R(-8 + sw, -8, 16, 4, P.dress);
  R(-6, -16 + u, 2, 4, P.dressD);
  R(-7 + sw, -12, 2, 4, P.dressD);
  R(-8 + sw, -8, 2, 4, P.dressD);
  for (let i = 0; i < 16; i += 2) R(-8 + sw + i, -5, 1, 1, P.white);
  R(-8 + sw, -4, 16, 1, P.white);
  // 前腳
  R(1 + b2, -5, 2, 3, P.sock);
  R(1 + b2, -2, 4, 2, P.shoe);
  R(3 + b2, -2, 1, 1, P.whiteD);
  // 圍裙
  R(-2, -15 + u, 6, 10, P.white);
  R(-2, -15 + u, 1, 10, P.whiteD);
  for (let i = 0; i < 6; i += 2) R(-2 + i, -5, 1, 1, P.whiteD);
  // 上身
  R(-5, -24 + u, 10, 9, P.dress);
  R(-5, -24 + u, 2, 9, P.dressD);
  R(-1, -22 + u, 5, 6, P.white);
  R(-1, -22 + u, 1, 6, P.whiteD);
  R(-5, -16 + u, 10, 1, P.white);
  R(-8, -17 + u, 3, 1, P.white);
  R(-8, -16 + u, 2, 2, P.white);
  R(-2, -24 + u, 5, 2, P.white);
  R(0, -23 + u, 2, 1, P.bow);
  // 頭
  R(-1, -25 + u, 3, 1, P.skinD);
  R(-4, -34 + u, 9, 9, P.skin);
  R(-4, -26 + u, 9, 1, P.skinD);
  // 臉：鼻子、貓咪嘴、腮紅
  R(5, -29 + u, 1, 1, P.skinD);
  if (e.hurt > 0.08 || e.stun > 0) R(2, -27 + u, 3, 2, P.mouth);
  else {
    R(2, -27 + u, 1, 1, P.mouth);
    R(3, -26 + u, 1, 1, P.mouth);
    R(4, -27 + u, 1, 1, P.mouth);
  }
  R(0, -28 + u, 2, 1, P.blush);
  R(5, -28 + u, 1, 1, P.blush);
  // 眼睛（睡眼）
  if (e.stun > 0) {
    R(0, -31 + u, 2, 1, P.eye);
    R(4, -31 + u, 2, 1, P.eye);
  } else {
    R(1, -31 + u, 2, 1, P.eye);
    R(4, -31 + u, 1, 1, P.eye);
    R(1, -32 + u, 2, 1, P.skinD);
  }
  // 頭髮（中長直髮、中分）
  R(-5, -37 + u, 10, 3, P.hair);
  R(-5, -34 + u, 3, 6, P.hair);
  R(-1, -34 + u, 3, 1, P.hair);
  R(3, -34 + u, 2, 1, P.hair);
  R(5, -35 + u, 1, 10, P.hair);
  R(4, -33 + u, 1, 2, P.hair);
  R(-3, -36 + u, 3, 1, P.hairH);
  // 女僕頭飾＋貓耳
  R(-4, -38 + u, 8, 1, P.white);
  R(-3, -39 + u, 1, 1, P.white);
  R(-1, -39 + u, 1, 1, P.white);
  R(1, -39 + u, 1, 1, P.white);
  R(-5, -41 + u, 3, 3, P.hair);
  R(-4, -42 + u, 2, 1, P.hair);
  R(-4, -40 + u, 1, 2, P.pink);
  R(2, -41 + u, 3, 3, P.hair);
  R(3, -42 + u, 2, 1, P.hair);
  R(3, -40 + u, 1, 2, P.pink);
  // 前手
  const C = (dx, dy) => {
    R(dx, dy - 1, 2, 1, "#ffffff");
    R(dx, dy + 1, 2, 1, "#ffffff");
    R(dx + 1, dy, 2, 1, "#ffffff");
  };
  if (e.cling) {
    R(2, -23 + u, 6, 3, P.dress);
    R(8, -23 + u, 1, 3, P.white);
    R(9, -23 + u, 2, 3, P.skin);
    R(2, -19 + u, 6, 2, P.dressD);
    R(8, -19 + u, 2, 2, P.skinD);
  } else if (e.atkT > 0) {
    const p = 1 - e.atkT / e.atkDur,
      ext = p > 0.25;
    if (ext) {
      R(2, -22 + u, 7, 3, P.dress);
      R(9, -22 + u, 1, 3, P.white);
      R(10, -22 + u, 2, 3, P.skin);
      C(12, -21 + u);
      if (p < 0.8) {
        g.globalAlpha = 0.85;
        const L = e.combo === 3 ? 3 : 2;
        for (let k = 0; k < L; k++)
          for (let i = 0; i < 7; i++) R(11 + i + k * 2, -30 + k * 4 + i * 2 + u, 1, 2, "#ffffff");
        g.globalAlpha = 1;
      }
    } else {
      R(1, -27 + u, 3, 5, P.dress);
      R(1, -28 + u, 3, 1, P.white);
      R(1, -30 + u, 3, 2, P.skin);
    }
  } else if (e.pounce) {
    R(2, -21 + u, 8, 3, P.dress);
    R(10, -21 + u, 2, 3, P.skin);
    C(12, -20 + u);
    g.globalAlpha = 0.7;
    for (let k = 0; k < 3; k++) R(-9 - k * 4, -24 + k * 5, 3, 1, "#ffd9ec");
    g.globalAlpha = 1;
  } else if (e.cast > 0 && e.castType === 2) {
    R(2, -25 + u, 3, 3, P.dress);
    R(3, -28 + u, 3, 3, P.skin);
    heartPx(g, f > 0 ? X + 5 : X - 12, by - 40 + u, 1, "#ff8ac8");
  } else if (e.cast > 0 && e.castType === 4) {
    R(1, -30 + u, 3, 7, P.dress);
    R(1, -31 + u, 3, 1, P.white);
    R(1, -34 + u, 3, 3, P.skin);
    R(-6, -30 + u, 3, 7, P.dressD);
    R(-6, -34 + u, 3, 3, P.skinD);
  } else {
    const fw = moving ? [-1, 0, 1, 0][wf] : 0;
    R(2, -23 + u, 3, 4, P.dress);
    R(2, -19 + u, 3, 1, P.white);
    R(2 + fw, -18 + u, 3, 3, P.skin);
  }
  // 名牌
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
export function initStoryHero() {
  MN_T = new Set(["hairball", "mcat", "mheart", "mpaw"]);
  CAT_COL = [
    ["#3a3036", "#5a4c54"],
    ["#f0a040", "#ffc878"],
    ["#f4f0ea", "#ffffff"],
    ["#8a8a92", "#b0b0b8"],
  ];
  MN_FLASH = {
    skin: "#fff",
    skinD: "#fff",
    hair: "#fff",
    hairH: "#fff",
    dress: "#fff",
    dressD: "#fff",
    white: "#fff",
    whiteD: "#fff",
    eye: "#fff",
    mask: "#fff",
    maskD: "#fff",
    shoe: "#fff",
    sock: "#fff",
    pink: "#fff",
    bow: "#fff",
    mouth: "#fff",
    blush: "#fff",
  };
}
