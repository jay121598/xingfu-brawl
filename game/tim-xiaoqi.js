import { cx, enemiesOf, fixOverlap, ov, surfaceBelow } from "./state.js";
import { czDmg, czSpd } from "./chelsea-zhizhi.js";
import { session } from "../session.js";
import { burst, damage, floatT, part } from "./combat.js";
import { nearestEnemy } from "./skills.js";
import { WORLD_W } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { ULT_CUT } from "../graphics/specials.js";
export { TQ_T, dmgExtra, spdExtra, timSkill, tqEnemies, tqProj, tqSilenced, tqTick, tqVecWall, xqSkill };

const TQ_T = new Set(["tvec", "venn", "cell", "plant", "virus"]);

const XQ_JOKES = [
  "為什麼細胞考試都考很好？\n因為它們都抓得到「核」心概念。",
  "粒線體每天早上都說：\n「今天也要充滿能量喔～」",
  "為什麼葉綠體心情總是很好？\n因為它每天都在「光合」作用，心情很「光」明。",
  "酵素最怕什麼？\n被老師「變性」——它就不會動了。",
  "為什麼紅血球不會迷路？\n因為它們都「循環」走同一條路。",
  "蝸牛為什麼爬那麼慢？\n因為牠背著一整間房貸。",
  "哪一種細胞最愛哭？\n淚腺細胞。",
  "DNA 跟 RNA 吵架，誰贏？\nDNA，因為它比較「雙」。",
];

const XQ_FUNNY =
  "生物老師說：「人類的 DNA 有 60% 跟香蕉一樣。」\n後排同學小聲說：「難怪我每天都被老師削。」";

function tqEnemies(e) {
  return enemiesOf(e).filter((t) => t.alive !== false && !(t.koT > 0));
}

function spdExtra(e) {
  let m = czSpd(e);
  if (e.char && e.char.id === "tim") m *= 1.08;
  for (const f of session.G.fx) if (f.type === "cold" && !f.funny && e.team !== f.team) m *= 0.8;
  return m;
}

function dmgExtra(A, tgt, o) {
  let m = czDmg(A, tgt, o);
  if (A.dbuffT > 0) m *= 2;
  return m;
}

function tqSilenced(e) {
  if (!(e.silT > 0)) return false;
  if ((e === session.G.player || e.netUid) && (!e.silMsg || session.G.t - e.silMsg > 0.8)) {
    e.silMsg = session.G.t;
    floatT(cx(e), e.y - 14, "太尷尬了…放不出技能", "#bfe8ff", 9, 0.8, -25);
  }
  return true;
}

function timSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    // 等差數列
    const tg = nearestEnemy(e, 300);
    let dir = e.face,
      dist = 150;
    if (tg) {
      const dx = cx(tg) - cx(e);
      if (Math.abs(dx) > 6) dir = Math.sign(dx);
      dist = Math.min(260, Math.max(70, Math.abs(dx) + 24));
    }
    dist = Math.min(dist, dir > 0 ? WORLD_W - e.w - e.x : e.x);
    if (dist < 24) dist = 24;
    const n2 = Math.max(2, Math.min(7, Math.round(dist / 38))),
      d = dist / n2,
      pts = [];
    for (let i = 1; i <= n2; i++) pts.push(Math.round(e.x + dir * d * i));
    e.face = dir;
    e.cd[1] = cd[1];
    e.atkT = 0;
    e.cast = 0.12;
    e.castType = 1;
    e.tdash = { ph: 0, t: 0, pts, i: 0, dir, y: e.y, d: Math.round(d), hit: [], x0: e.x };
    sfx("tele");
    floatT(cx(e), e.y - 16, "aₙ = a₁ + (n−1)·" + Math.round(d), "#8fd0ff", 9, 0.9, -25);
    return true;
  }
  if (n === 2) {
    // 向量
    const tg = nearestEnemy(e, 280);
    if (!tg) {
      if (e === session.G.player || e.netUid)
        floatT(cx(e), e.y - 14, "找不到向量終點", "#ffd23f", 9, 0.7, -25);
      return false;
    }
    e.cast = 0.4;
    e.castType = 2;
    e.cd[2] = cd[2];
    e.atkT = 0;
    if (Math.abs(cx(tg) - cx(e)) > 4) e.face = Math.sign(cx(tg) - cx(e));
    sfx("tele");
    session.G.projs.push({
      type: "tvec",
      x: Math.min(cx(tg), cx(e)) - 4,
      y: tg.y,
      w: Math.abs(cx(tg) - cx(e)) + 8,
      h: tg.h,
      ax: cx(tg),
      ay: tg.y + tg.h / 2,
      bx: cx(e) + e.face * 18,
      by: e.y + e.h / 2,
      tgt: tg,
      age: 0,
      done: 0,
      life: 0.75,
      owner: e,
    });
    floatT(cx(e), e.y - 16, "向量 AB→", "#ffd23f", 10, 0.7, -25);
    return true;
  }
  if (n === 3) {
    // 集合
    e.cast = 0.35;
    e.castType = 3;
    e.cd[3] = cd[3];
    e.atkT = 0;
    sfx("talk");
    const tg = nearestEnemy(e, 240);
    let c = cx(e) + e.face * 80,
      cy = e.y + e.h - 24;
    if (tg && Math.sign(cx(tg) - cx(e) || e.face) === e.face) {
      c = cx(tg);
      cy = tg.y + tg.h / 2;
    }
    session.G.projs.push({
      type: "venn",
      x: c - 80,
      y: cy - 48,
      w: 160,
      h: 96,
      cx: c,
      cy,
      dir: e.face,
      age: 0,
      life: 0.95,
      owner: e,
      done: 0,
    });
    floatT(cx(e), e.y - 16, "A ∩ B", "#9fffb0", 10, 0.7, -25);
    return true;
  }
  if (n === 4) {
    // 繳報名費
    e.cast = 0.9;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    const T = tqEnemies(e).filter((t) => !t.isClone && t.hp > 0),
      k = Math.min(5, Math.max(1, T.length)),
      pct = [0.25, 0.2, 0.15, 0.1, 0.05][k - 1];
    let sum = 0;
    session.G.cut = { id: "tim", t: ULT_CUT };
    sfx("cutIn");
    session.G.banner = { text: "繳報名費！每人 " + Math.round(pct * 100) + "%", t: 2 };
    session.G.shake = 6;
    for (const t of T) {
      const v = Math.max(1, Math.round(t.hp * pct));
      sum += v;
      damage(e, t, v, { raw: 1, ult: 1, col: "#ffd23f", stop: 0.04 });
      floatT(cx(t), t.y - 30, "-" + v + " 報名費", "#ffd23f", 11, 1.4, -18);
      session.G.fx.push({
        type: "fee",
        x: cx(t),
        y: t.y + 10,
        tx: cx(e),
        ty: e.y + 10,
        life: 1.2,
        max: 1.2,
      });
    }
    if (sum > 0) {
      e.hp = Math.min(e.maxHp, e.hp + sum);
      floatT(cx(e), e.y - 36, "+" + sum + " 收費成功", "#7dff9a", 12, 1.6, -16);
    }
    sfx("coin");
    return true;
  }
  return false;
}

function timTick(e, dt) {
  const D = e.tdash;
  if (!D) return;
  if (e.koT > 0 || e.stun > 0 || (e.kbT > 0 && D.ph > 0)) {
    e.tdash = null;
    return;
  }
  D.t += dt;
  e.vx = 0;
  e.vy = Math.min(e.vy, 0);
  e.y = D.y;
  e.vy = 0;
  if (D.ph === 0) {
    if (D.t >= 0.06 * D.pts.length + 0.12) {
      D.ph = 1;
      D.t = 0;
      sfx("swap");
    }
    return;
  }
  while (D.t >= 0.045 && D.i < D.pts.length) {
    D.t -= 0.045;
    const nx = D.pts[D.i++],
      ox2 = e.x;
    e.x = nx;
    e.y = D.y;
    burst(cx(e), e.y + 16, 5, ["#8fd0ff", "#ffffff"], 60, 0.25);
    const hb = { x: Math.min(ox2, nx) - 2, y: e.y - 2, w: Math.abs(nx - ox2) + e.w + 4, h: e.h + 4 };
    for (const t of enemiesOf(e))
      if (!D.hit.includes(t.id) && ov(hb, t)) {
        D.hit.push(t.id);
        const dm = 22 + D.pts.length * 6;
        damage(e, t, dm, {
          kb: 150,
          up: 120,
          dir: D.dir,
          stop: 0.05,
          big: D.pts.length >= 5,
          col: "#8fd0ff",
        });
        floatT(cx(t), t.y - 24, "第 " + D.i + " 項！", "#8fd0ff", 9, 0.8, -20);
      }
  }
  if (D.i >= D.pts.length) {
    e.tdash = null;
    fixOverlap(e);
    e.vx = D.dir * 60;
  }
}

function xqSkill(e, n) {
  const cd = e.char.cd;
  if (n === 1) {
    // 細胞分裂
    e.cast = 0.28;
    e.castType = 1;
    e.cd[1] = cd[1];
    e.atkT = 0;
    sfx("throw");
    session.G.projs.push({
      type: "cell",
      x: e.face > 0 ? e.x + e.w : e.x - 10,
      y: e.y + 8,
      w: 10,
      h: 10,
      vx: e.face * 230,
      vy: 0,
      gen: 0,
      age: 0,
      life: 1.4,
      owner: e,
      hit: [],
    });
    floatT(cx(e), e.y - 16, "細胞分裂！", "#9fffb0", 9, 0.6, -25);
    return true;
  }
  if (n === 2) {
    // 光合作用
    e.cast = 0.3;
    e.castType = 2;
    e.cd[2] = cd[2];
    e.atkT = 0;
    sfx("refill");
    const x = cx(e) + e.face * 14,
      y = surfaceBelow(x, e.y + e.h - 2);
    session.G.projs.push({
      type: "plant",
      x: x - 8,
      y: y - 22,
      w: 16,
      h: 22,
      gy: y,
      age: 0,
      acc: 0,
      life: 4,
      owner: e,
    });
    floatT(cx(e), e.y - 16, "光合作用", "#b8ff7a", 10, 0.8, -25);
    return true;
  }
  if (n === 3) {
    // 病毒感染
    e.cast = 0.28;
    e.castType = 3;
    e.cd[3] = cd[3];
    e.atkT = 0;
    sfx("throw");
    e.vcid = (e.vcid || 0) + 1;
    session.G.projs.push({
      type: "virus",
      x: e.face > 0 ? e.x + e.w : e.x - 9,
      y: e.y + 9,
      w: 9,
      h: 9,
      vx: e.face * 260,
      life: 1.3,
      owner: e,
      rot: 0,
      cid: e.id + "#" + e.vcid,
      until: session.G.t + 6,
    });
    return true;
  }
  if (n === 4) {
    // 極寒領域
    e.cast = 0.9;
    e.castType = 4;
    e.cd[4] = cd[4];
    e.atkT = 0;
    session.G.cut = { id: "xiaoqi", t: ULT_CUT };
    sfx("cutIn");
    const funny = Math.random() < 0.01;
    if (funny) {
      session.G.fx.push({
        type: "cold",
        funny: 1,
        team: e.team,
        owner: e.id,
        joke: XQ_FUNNY,
        life: 5,
        max: 5,
      });
      session.G.banner = { text: "這個笑話……真的好笑！", t: 2.2 };
      for (const f of session.G.fighters) {
        if (f.alive === false || f.koT > 0 || f.team === e.team) continue;
        f.laughT = 5;
        f.stun = Math.max(f.stun, 5);
        f.vx = 0;
        f.dash = null;
        f.channel = null;
        f.tdash = null;
      }
      for (const f of session.G.fighters)
        if (f.team === e.team && f.alive !== false && f.kind === "teacher" && !f.isClone) {
          f.dbuffT = 10;
          f.hp = Math.min(f.maxHp, f.hp + 100);
          floatT(cx(f), f.y - 30, "+100 傷害 ×2", "#ffd23f", 10, 1.6, -16);
        }
      sfx("stun");
      session.G.shake = 4;
    } else {
      const j = XQ_JOKES[Math.floor(Math.random() * XQ_JOKES.length)];
      session.G.fx.push({
        type: "cold",
        funny: 0,
        team: e.team,
        owner: e.id,
        joke: j,
        life: 10,
        max: 10,
      });
      session.G.banner = { text: "極寒領域", t: 1.8 };
      for (const t of tqEnemies(e)) {
        t.silT = Math.max(t.silT || 0, 2);
        floatT(cx(t), t.y - 26, "好冷……", "#bfe8ff", 10, 1.2, -18);
      }
      sfx("freeze");
      session.G.shake = 3;
    }
    return true;
  }
  return false;
}

function xqTick(e, dt) {
  for (const k of ["silT", "laughT", "dbuffT"]) if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
  if (e.laughT > 0) {
    e.stun = Math.max(e.stun, Math.min(e.laughT, 0.08));
    e.vx = 0;
    if (Math.random() < 0.05)
      floatT(cx(e) + (Math.random() - 0.5) * 10, e.y - 8, "哈", "#ffd23f", 8, 0.6, -40);
  }
  if (e.virus) {
    const V = e.virus;
    V.t -= dt;
    V.acc += dt;
    if (V.acc >= 0.5 && e.alive && e.koT <= 0) {
      V.acc -= 0.5;
      damage(V.src, e, 7, { col: "#c070ff", nonum: 0 });
    }
    if (session.G.t < (V.until || 0))
      for (const o of session.G.fighters)
        if (
          o !== e &&
          o.alive !== false &&
          o.team === e.team &&
          !o.virus &&
          !(o.vseen && o.vseen[V.cid]) &&
          o.kind === "teacher" &&
          !(o.koT > 0) &&
          Math.abs(cx(o) - cx(e)) < 26 &&
          Math.abs(o.y - e.y) < 30
        ) {
          (o.vseen || (o.vseen = {}))[V.cid] = 1;
          o.virus = { t: 3, acc: 0, src: V.src, gen: V.gen + 1, cid: V.cid, until: V.until };
          floatT(cx(o), o.y - 22, "被傳染了！", "#c070ff", 9, 1, -20);
          burst(cx(o), o.y + 10, 8, ["#c070ff", "#ffffff"], 70, 0.35);
        }
    if (Math.random() < 0.25)
      part(cx(e) + (Math.random() - 0.5) * 12, e.y + Math.random() * e.h, 0, -20, "#b060f0", 0.4, 1, 0);
    if (V.t <= 0 || !e.alive) e.virus = null;
  }
  // 被動：恆定性
  if (
    e.char &&
    e.char.id === "xiaoqi" &&
    e.alive !== false &&
    e.koT <= 0 &&
    e.hp > 0 &&
    e.hp < e.maxHp * 0.3
  ) {
    e.homeo = (e.homeo || 0) + dt;
    if (e.homeo >= 1) {
      e.homeo -= 1;
      const v = Math.max(1, Math.round(e.maxHp * 0.01));
      e.hp = Math.min(e.maxHp, e.hp + v);
      floatT(cx(e), e.y - 6, "+" + v, "#7dff9a", 8, 0.5, -30);
    }
  }
}

function tqTick(e, dt) {
  timTick(e, dt);
  xqTick(e, dt);
}

function tqProj(p, dt) {
  if (p.type === "tvec") {
    p.age += dt;
    const t = p.tgt,
      o = p.owner;
    if (!p.done && t && t.alive !== false && !(t.koT > 0)) {
      p.ax = cx(t);
      p.ay = t.y + t.h / 2;
      p.bx = cx(o) + o.face * 18;
      p.by = o.y + o.h / 2;
    }
    if (!p.done && p.age >= 0.22) {
      p.done = 1;
      if (t && t.alive !== false && !(t.koT > 0) && !t.boss) {
        const x0 = cx(t);
        t.x = Math.max(0, Math.min(WORLD_W - t.w, p.bx - t.w / 2));
        t.y = Math.min(t.y, o.y);
        t.vx = 0;
        t.vy = 0;
        t.dash = null;
        t.tdash = null;
        t.gdive = null;
        fixOverlap(t);
        for (let i = 0; i < 8; i++)
          part(
            x0 + ((cx(t) - x0) * i) / 8,
            t.y + t.h / 2,
            0,
            0,
            i % 2 ? "#ffd23f" : "#ffffff",
            0.35,
            2,
            0,
          );
      }
      if (t && t.alive !== false && !(t.koT > 0)) {
        damage(o, t, 30, { col: "#ffd23f", stop: 0.05, stun: 0.45 });
        floatT(cx(t), t.y - 24, "被向量拉過來！", "#ffd23f", 10, 1, -20);
        sfx("swap");
        burst(cx(t), t.y + 10, 10, ["#ffd23f", "#ffffff"], 100, 0.35);
      }
    }
    return;
  }
  if (p.type === "venn") {
    p.age += dt;
    if (!p.done && p.age >= 0.35) {
      p.done = 1;
      const r = 48,
        c1 = p.cx - p.dir * 26,
        c2 = p.cx + p.dir * 26;
      sfx("boom");
      session.G.shake = Math.max(session.G.shake, 3);
      for (const t of enemiesOf(p.owner)) {
        if (t.alive === false || t.koT > 0) continue;
        const X = cx(t),
          Y = t.y + t.h / 2,
          a = Math.hypot(X - c1, Y - p.cy) < r + 10,
          b = Math.hypot(X - c2, Y - p.cy) < r + 10;
        if (a && b) {
          damage(p.owner, t, 60, { big: true, stop: 0.06, col: "#9fffb0" });
          t.rootT = Math.max(t.rootT || 0, t.boss ? 0.6 : 1.2);
          t.vx = 0;
          floatT(cx(t), t.y - 24, "A∩B 交集！定身", "#9fffb0", 10, 1.1, -20);
        } else if (a || b)
          damage(p.owner, t, 25, { kb: 60, up: 60, dir: X >= p.cx ? 1 : -1, col: "#9fffb0" });
      }
      burst(p.cx, p.cy, 20, ["#9fffb0", "#7ad7ff", "#ffffff"], 140, 0.45, 2);
    }
    return;
  }
  if (p.type === "cell") {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy *= Math.max(0, 1 - dt * 3);
    if (p.gen < 2 && p.age >= 0.22) {
      p.life = 0;
      const s = p.gen === 0 ? 8 : 6;
      for (const sg of [-1, 1])
        session.G.projs.push({
          type: "cell",
          x: p.x + p.w / 2 - s / 2,
          y: p.y + p.h / 2 - s / 2 + sg * 3,
          w: s,
          h: s,
          vx: p.vx * 0.95,
          vy: sg * (p.gen === 0 ? 90 : 55),
          gen: p.gen + 1,
          age: 0,
          life: p.gen === 0 ? 1.1 : 0.8,
          owner: p.owner,
          hit: p.hit.slice(),
        });
      burst(p.x + p.w / 2, p.y + p.h / 2, 4, ["#9fffb0", "#ffffff"], 50, 0.25);
      return;
    }
    for (const t of enemiesOf(p.owner))
      if (t.alive !== false && !(t.koT > 0) && !p.hit.includes(t.id + ":" + p.gen) && ov(p, t)) {
        p.life = 0;
        for (const q of session.G.projs)
          if (q.type === "cell" && q.owner === p.owner && q !== p) q.hit.push(t.id + ":" + p.gen);
        if (p.gen < 2) {
          const s2 = p.gen === 0 ? 8 : 6,
            hs = p.hit.slice();
          for (const sg of [-1, 1])
            session.G.projs.push({
              type: "cell",
              x: p.x + p.w / 2 - s2 / 2,
              y: p.y + p.h / 2 - s2 / 2 + sg * 3,
              w: s2,
              h: s2,
              vx: p.vx * 0.95,
              vy: sg * (p.gen === 0 ? 90 : 55),
              gen: p.gen + 1,
              age: 0,
              life: p.gen === 0 ? 1.1 : 0.8,
              owner: p.owner,
              hit: hs.slice(),
            });
        }
        damage(p.owner, t, [55, 38, 28][p.gen], {
          kb: 40,
          up: 30,
          dir: Math.sign(p.vx) || 1,
          col: "#9fffb0",
        });
        burst(p.x + p.w / 2, p.y + p.h / 2, 6, ["#9fffb0", "#3fbf6a"], 70, 0.3);
        break;
      }
    if (p.x < -30 || p.x > WORLD_W + 30) p.life = 0;
    return;
  }
  if (p.type === "plant") {
    p.age += dt;
    p.acc += dt;
    if (p.acc >= 0.5) {
      p.acc -= 0.5;
      const X = p.x + p.w / 2;
      for (const f of session.G.fighters)
        if (
          f.alive !== false &&
          !(f.koT > 0) &&
          f.team === p.owner.team &&
          f.kind === "teacher" &&
          Math.abs(cx(f) - X) < 70 &&
          Math.abs(f.y + f.h - p.gy) < 60
        ) {
          const v = Math.min(10, f.maxHp - f.hp);
          if (v > 0) {
            f.hp += v;
            floatT(cx(f), f.y - 6, "+" + v, "#7dff9a", 8, 0.5, -30);
          }
        }
      for (let i = 0; i < 3; i++)
        part(
          X + (Math.random() - 0.5) * 60,
          p.gy - 2,
          0,
          -40,
          Math.random() < 0.5 ? "#b8ff7a" : "#fff6a0",
          0.6,
          1,
          0,
        );
    }
    return;
  }
  if (p.type === "virus") {
    p.x += p.vx * dt;
    p.rot += dt * 8;
    for (const t of enemiesOf(p.owner))
      if (t.alive !== false && !(t.koT > 0) && ov(p, t)) {
        p.life = 0;
        damage(p.owner, t, 14, { kb: 30, up: 20, dir: Math.sign(p.vx) || 1, col: "#c070ff" });
        const sn = t.vseen || (t.vseen = {});
        if (sn[p.cid]) {
          break;
        }
        sn[p.cid] = 1;
        t.virus = { t: 3, acc: 0, src: p.owner, gen: 0, cid: p.cid, until: p.until };
        floatT(cx(t), t.y - 24, "感染！", "#c070ff", 10, 1, -20);
        burst(cx(t), t.y + 10, 10, ["#c070ff", "#ffffff"], 90, 0.35);
        break;
      }
    if (p.x < -30 || p.x > WORLD_W + 30) p.life = 0;
    return;
  }
}

function tqVecWall(e, dt) {
  if (!(e.vecT > 0)) return;
  e.vecT -= dt;
  if (e.x <= 1 || e.x >= WORLD_W - e.w - 1) {
    e.vecT = 0;
    if (e.vecSrc) damage(e.vecSrc, e, 15, { col: "#ffd23f", stun: 0.8 });
    floatT(cx(e), e.y - 24, "撞牆！", "#ffd23f", 10, 1, -20);
    session.G.shake = Math.max(session.G.shake, 3);
    burst(cx(e), e.y + 12, 10, ["#ffd23f", "#ffffff"], 100, 0.35);
  }
}
