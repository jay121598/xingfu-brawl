import { session } from "../session.js";
import { $, GROUND_Y, W, WORLD_W } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { playMusic } from "../audio/music.js";
import { CHARS, invertPal } from "../game/characters.js";
import { baseBody, cx, fixOverlap, initPassives, makeTeacher, newGame } from "../game/state.js";
import { burst, damage, floatT, part } from "../game/combat.js";
import { EN_MAX, useSkill0 } from "../game/skills.js";
import { UNL } from "./unlocks.js";
import { mnIdx } from "./hero.js";
import { BOSS_AI, STORY } from "./chapters.js";
import { setBtnLabels, storyEnd, storyPost } from "./dialogue.js";
import { cdStart } from "../screens/results.js";
import { myCos } from "../game/cosmetics.js";
export {
  bossEcho,
  bossIntent,
  chapterOpen,
  newStoryGame,
  setBossForm,
  storyBossDown,
  storyFight,
  storyTick,
};
// ---------- 故事對戰 ----------
function chapterOpen(i) {
  return i === 0 || UNL.set.has(STORY[i - 1].id);
}

function newStoryGame(ci) {
  const S = STORY[ci];
  newGame();
  session.G.fighters = [];
  session.G.dummy = null;
  const p = makeTeacher(mnIdx(), 250, 1),
    b = makeTeacher(
      CHARS.findIndex((c) => c.id === S.id),
      330,
      2,
    );
  b.name = "";
  p.face = 1;
  b.face = -1;
  p.stocks = 3;
  p.spawnX = 140;
  b.spawnX = 560;
  session.G.player = p;
  session.G.fighters.push(p, b);
  session.G.fogs = [];
  session.G.story = { ci, S, boss: b, fighting: 0, mem: 0, won: 0, lost: 0, bg: S.bg || null };
  session.G.camX = Math.max(0, Math.min(WORLD_W - W, (cx(p) + cx(b)) / 2 - W / 2));
}

function setBossForm(b, k) {
  const s = 1 + 0.5 * Math.max(0, Math.min(1, k)),
    feet = b.y + b.h;
  b.scale = s > 1.001 ? s : 0;
  b.w = Math.round(14 * (b.scale || 1));
  b.h = Math.round(34 * (b.scale || 1));
  b.y = feet - b.h;
}

function storyFight() {
  const S = session.G.story,
    C = S.S,
    b = S.boss,
    p = session.G.player;
  S.fighting = 1;
  S.lift = 0;
  session.state = "play";
  $("#dlg").style.display = "none";
  b.boss = { ph2: 0, cdm: C.cdm, enR: C.enR, fog: 6, cl: 4, echo: [], wk: 12, weakT: 0 };
  b.maxHp = b.hp = C.hp;
  b.dmgMul = C.dm;
  b.name = "";
  b.en = 0;
  b.x = Math.max(b.x, cx(p) + 150);
  fixOverlap(b);
  initPassives();
  setBtnLabels(p.char);
  $("#ctrl").classList.add("show");
  session.last = performance.now();
  session.acc = 0;
  playMusic(C.song);
  cdStart();
  if (C.id === "guoshi")
    session.G.onGo = () => {
      b.cd[4] = 0;
      useSkill0(b, 4);
      const d = session.G.domain;
      if (d) {
        d.t = 1e9;
        d.perm = 1;
        const c = d.clone;
        if (c) {
          c.hp = c.maxHp = 70;
          c.storyClone = 1;
          c.dmgMul = 0.3;
        }
      }
    };
}

function spawnBossClone(b) {
  const c = baseBody({
    kind: "teacher",
    char: b.char,
    name: "土土",
    x: cx(b) - b.face * 40,
    y: GROUND_Y - 34,
    w: 14,
    h: 34,
    hp: 70,
    maxHp: 70,
    team: b.team,
    pal: invertPal(b.char.pal),
    dmgMul: 0.3,
    isClone: true,
    storyClone: 1,
    face: b.face,
    owner: b,
    ai: { t: 0, lastX: 0, stuck: 0 },
  });
  fixOverlap(c);
  session.G.fighters.push(c);
  burst(cx(c), c.y + 17, 20, ["#ff9a5a", "#ffd23f", "#fff"], 130, 0.5, 2);
  sfx("summon");
  floatT(cx(c), c.y - 14, "分身・土土", "#ff9a5a", 9, 1, -20);
}

function bossEcho(e, n) {
  const B = e.boss;
  if (!B || n > 3) return;
  if (e.char.id === "cangge" && n === 3) return;
  if (!B.ph2) return;
  B.echo.push({ n, t: 0.5 });
}

function bossIntent(e) {
  const it = { mx: 0, jump: false, atk: false, s: [0, 0, 0, 0, 0], h2: false, h3: false },
    S = session.G.story,
    p = session.G.player;
  if (!S || !S.fighting || S.won || !p || p.alive === false || p.koT > 0 || e.koT > 0) {
    if (e.onGround) e.vx *= 0.8;
    return it;
  }
  const B = e.boss,
    A = e.ai || (e.ai = { th: 0.8, lastX: e.x, stuck: 0 });
  A.th -= 1 / 60;
  const dx = cx(p) - cx(e),
    adx = Math.abs(dx),
    dy = p.y + p.h - (e.y + e.h);
  if (A.th <= 0 && e.cast <= 0 && e.atkT <= 0) {
    A.th = (B.ph2 ? 0.3 : 0.5) + Math.random() * 0.3;
    const tab = BOSS_AI[e.char.id] || {};
    for (const n of [4, 1, 2, 3].sort(() => Math.random() - 0.5)) {
      const r = tab[n];
      if (!r) continue;
      if (n === 4 && (e.en || 0) < EN_MAX) continue;
      if (n < 4 && e.cd[n] > 0) continue;
      if (e.char.id === "shishi" && n === 3 && e.hp > e.maxHp * 0.75) continue;
      if (n === 4 && e.char.id === "guangshun" && session.G.pool) continue;
      if (adx < r[0] || adx > r[1]) continue;
      if (n < 4 && Math.abs(dy) > 70 && n !== 2) continue;
      if (Math.random() < 0.35) continue;
      e.face = Math.sign(dx) || e.face;
      it.s[n] = true;
      return it;
    }
  }
  const reach = e.w / 2 + p.w / 2 + e.char.atk[1].range * (e.scale || 1) * 0.7;
  if (adx > reach) {
    it.mx = Math.sign(dx);
    if (e.onGround && Math.abs(e.x - A.lastX) < 0.3) {
      A.stuck += 1 / 60;
      if (A.stuck > 0.3) {
        it.jump = true;
        A.stuck = 0;
      }
    } else A.stuck = 0;
  } else {
    e.face = Math.sign(dx) || e.face;
    if (Math.random() < (B.ph2 ? 0.5 : 0.3)) it.atk = true;
  }
  if (e.onGround && dy < -40 && adx < 110 && Math.random() < 0.04) it.jump = true;
  A.lastX = e.x;
  return it;
}

function storyBossDown(b) {
  const S = session.G.story;
  if (S.won) return;
  S.won = 1;
  S.winT = 2.6;
  b.koT = 999;
  b.stun = 0;
  b.hp = 0;
  session.G.player.invT = 99;
  session.G.fogs = [];
  {
    const pc = myCos();
    if (pc.emote) {
      session.G.player.emoId = pc.emote;
      session.G.player.emoT = 2.6;
    }
  }
  session.G.freeze = Math.max(session.G.freeze, 0.35);
  session.G.shake = 9;
  sfx("ko");
  sfx("boom");
  floatT(cx(b), b.y - 20, "擊敗！", "#ffd23f", 18, 2, -15);
  burst(cx(b), b.y + b.h / 2, 40, ["#c08aff", "#2a1a3a", "#fff", "#ffd23f"], 220, 0.9, 2);
  if (session.G.domain) {
    session.G.domain.closing = true;
  }
  for (const f of session.G.fighters)
    if (f.isClone && f.alive) {
      f.alive = false;
      burst(cx(f), f.y + 17, 14, ["#ff9a5a", "#fff"], 100, 0.4);
    }
  session.G.fighters = session.G.fighters.filter((f) => f.alive !== false || !f.isClone);
}

function storyTick(dt) {
  const S = session.G.story;
  if (!S) return;
  const b = S.boss,
    p = session.G.player;
  if (S.won) {
    S.winT -= dt;
    if (S.winT <= 0 && !S.posted) {
      S.posted = 1;
      storyPost();
    }
    return;
  }
  if (S.lost) {
    S.loseT -= dt;
    if (S.loseT <= 0 && !S.lshown) {
      S.lshown = 1;
      storyEnd(false);
    }
    return;
  }
  if (p.out) {
    S.lost = 1;
    S.loseT = 2;
    sfx("doom");
    return;
  }
  if (!S.fighting) return;
  const B = b.boss;
  for (let i = 1; i < 4; i++)
    if (b.cd[i] > 0) b.cd[i] = Math.max(0, b.cd[i] - dt * ((B.ph2 ? B.cdm + 0.5 : B.cdm) - 1));
  if (B.enR && !(b.ultLock > 0)) b.en = Math.min(EN_MAX, (b.en || 0) + dt * B.enR * (B.ph2 ? 1.6 : 1));
  if (!B.ph2 && b.hp < b.maxHp * 0.5) {
    B.ph2 = 1;
    b.dmgMul *= 1.15;
    session.G.banner = { text: "狂暴化！", t: 1.8 };
    sfx("doom");
    session.G.shake = 8;
    b.stun = 0;
    b.kbT = 0;
    burst(cx(b), b.y + b.h / 2, 30, ["#c08aff", "#2a1a3a", "#ff3a5a"], 200, 0.8, 2);
    floatT(cx(b), b.y - 20, "黑霧加深……", "#c08aff", 11, 1.6, -15);
  }
  if (B.weakT > 0) {
    B.weakT -= dt;
    b.stun = Math.max(b.stun, 0.1);
    b.atkT = 0;
    b.cast = 0;
    b.channel = null;
    if (Math.random() < 0.3)
      session.G.parts.push({
        x: cx(b) + (Math.random() - 0.5) * b.w,
        y: b.y + Math.random() * 10,
        vx: 0,
        vy: -30,
        col: "#ffd23f",
        life: 0.5,
        max: 0.5,
        size: 2,
        grav: 0,
      });
    if (B.weakT <= 0) {
      floatT(cx(b), b.y - 12, "弱點消失", "#cccccc", 9, 1, -20);
    }
  } else {
    B.wk -= dt;
    if (B.wk <= 0 && b.koT <= 0 && !session.G.court && !session.G.cut && !b.cling) {
      B.wk = B.ph2 ? 13 : 16;
      B.weakT = 3.5;
      b.stun = Math.max(b.stun, 3.5);
      b.vx = 0;
      session.G.banner = { text: "弱點出現！快攻擊！", t: 1.4 };
      sfx("stun");
      session.G.shake = 5;
      floatT(cx(b), b.y - 24, "破綻！", "#ffd23f", 14, 1.4, -15);
      burst(cx(b), b.y + b.h / 2, 20, ["#ffd23f", "#ffffff"], 160, 0.5, 2);
    }
  }
  if (b.char.id === "guoshi") {
    B.cl -= dt;
    if (B.cl <= 0) {
      B.cl = B.ph2 ? 11 : 15;
      const n = session.G.fighters.filter(
        (f) => f.isClone && f.alive !== false && f.team === b.team && f.hp > 0,
      ).length;
      if (n < 1 && b.koT <= 0) spawnBossClone(b);
    }
  }
  B.fog -= dt;
  if (B.fog <= 0 && b.koT <= 0) {
    B.fog = B.ph2 ? 5.5 : 9;
    const off = B.ph2 ? [-70, 0, 70] : [-45, 45];
    for (const k of off)
      session.G.fogs.push({
        x: Math.max(10, Math.min(WORLD_W - 10, cx(p) + k + (Math.random() - 0.5) * 16)),
        t: 0,
        hit: 0,
      });
    sfx("rumble");
  }
  for (const f of session.G.fogs) {
    f.t += dt;
    if (f.t >= 0.9 && !f.hit) {
      f.hit = 1;
      sfx("boom");
      session.G.shake = Math.max(session.G.shake, 4);
      burst(f.x, GROUND_Y - 4, 14, ["#c08aff", "#2a1a3a", "#ffffff"], 150, 0.5, 2);
      if (Math.abs(cx(p) - f.x) < 20 && p.y + p.h > GROUND_Y - 80)
        damage(b, p, 36, { kb: 60, up: 320, col: "#c08aff", big: true, dir: cx(p) >= f.x ? 1 : -1 });
    }
  }
  session.G.fogs = session.G.fogs.filter((f) => f.t < 1.4);
  for (let i = B.echo.length - 1; i >= 0; i--) {
    const E = B.echo[i];
    E.t -= dt;
    if (E.t <= 0) {
      B.echo.splice(i, 1);
      if (b.koT > 0) continue;
      const c = b.cd[E.n];
      b.cd[E.n] = 0;
      if (!useSkill0(b, E.n)) b.cd[E.n] = c;
      else floatT(cx(b), b.y - 10, "×2", "#ff6a8a", 10, 0.6, -30);
    }
  }
  if (Math.random() < (B.ph2 ? 0.8 : 0.45))
    part(
      b.x + Math.random() * b.w,
      b.y + b.h - Math.random() * b.h * 0.6,
      (Math.random() - 0.5) * 20,
      -30 - Math.random() * 30,
      Math.random() < 0.6 ? "#2a1a3a" : "#7a3aa8",
      0.7,
      Math.random() < 0.3 ? 2 : 1,
      -20,
    );
}
