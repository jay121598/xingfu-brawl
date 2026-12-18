import { ser, unpackFighter } from "./snapshot.js";
import { startClock } from "./clock.js";
import { RH } from "../game/rhythm.js";
import { partyClampX, partyOn, rhFx } from "../game/chelsea-zhizhi.js";
import { spdExtra } from "../game/tim-xiaoqi.js";
import { session } from "../session.js";
import { $, GRAV, PX0, W, WORLD_W } from "../engine/base.js";
import { sfx } from "../audio/voices.js";
import { MUS, pickBattle, playMusic } from "../audio/music.js";
import { NET } from "./session.js";
import { CHARS, invertPal } from "../game/characters.js";
import { kb, latch, touch } from "../engine/input.js";
import { PLATS, cx, initPassives, makeTeacher, newGame, ov, solids } from "../game/state.js";
import { show } from "../screens/menu.js";
import { IN_HEARTBEAT, IN_TIMEOUT, LOCAL, MATCH_TIME, STOCKS, snapEvery } from "./config.js";
import { inChOpen, p2pOpenTo, p2pRetry, p2pSend, p2pStart, p2pStatus } from "./transport.js";
import { ME } from "./account.js";
import { leaveLobby } from "./lobby.js";
import { cdStart, showResult } from "../screens/results.js";
import { PRES } from "./presence.js";
import { applyCos, skinPal } from "../game/cosmetics.js";
export { applySnap, beginOnline, clientFrame, hostAfterUpdate, netIntent };
// ---------- 對戰 ----------
let SPAWNS;

function beginOnline(players, mode, role, matchId = null, compact = false) {
  clearTimeout(NET.autoTimer);
  NET.started = true;
  NET.role = role;
  NET.queueMode = null;
  NET.inputs = {};
  NET.pend = {};
  NET.ack = {};
  NET.lastP = {};
  NET.pressQ = [];
  NET.pressId = 0;
  NET.pressAck = 0;
  NET.pressSent = 0;
  NET.vo = { x: 0, y: 0 };
  NET.wasPred = false;
  NET.inAt = {};
  NET.q = 0;
  NET.sentAt = {};
  NET.rtt = 0;
  NET.pred = null;
  NET.hist = [];
  NET.myWalk = 0;
  NET.fmap = new Map();
  NET.sndq = [];
  NET.seq = 0;
  NET.tick = 0;
  NET.snapAt = 0;
  NET.tInit = 0;
  NET.players = players;
  NET.snapEvery = players.length <= 2 ? 3 : 4;
  NET.sbuf = [];
  NET.off = null;
  NET.atkPred = 0;
  inChOpen(players);
  NET.p2pN = 0;
  NET.p2pTot = 0;
  NET.p2pSnapAt = 0;
  NET.lastS = 0;
  NET.rq = null;
  NET.ivT = NET.ivM = 1;
  NET.p2pTry = null;
  setTimeout(
    () => {
      if (session.G && session.G.online && NET.room) p2pStart(players);
    },
    NET.role === "host" ? 700 : 0,
  );
  if (NET.role !== "host") {
    NET.peers = {};
  }
  leaveLobby(); // 對戰中不收大廳訊息，結束後再回來
  newGame();
  session.G.fighters = [];
  session.G.dummy = null;
  session.G.player = null;
  session.G.online = { mode, time: MATCH_TIME, over: false, players, matchId, compact };
  cdStart();
  const clock = startClock(performance.now(), session.G.cd, MATCH_TIME);
  if (document.hidden) clock.hiddenAt = clock.lastFrame;
  session.G.online.clock = clock;
  const xs = SPAWNS[players.length] || SPAWNS[4];
  let order = players.map((p, i) => i);
  if (mode === "2v2") order.sort((a, b) => players[a].team - players[b].team);
  if (role === "host") {
    order.forEach((pi, slot) => {
      const p = players[pi],
        f = makeTeacher(p.char, xs[slot], p.team);
      f.name = p.name;
      applyCos(f, p.cos);
      f.dd = 0;
      f.kos = 0;
      f.netUid = p.uid;
      f.human = true;
      f.stocks = STOCKS;
      if (p.relay) {
        f.relay = p.relay;
        f.relayI = 0;
        f.cosSave = p.cos;
        f.stocks = p.relay.length;
      }
      f.spawnX = xs[slot];
      f.face = xs[slot] < WORLD_W / 2 ? 1 : -1;
      session.G.fighters.push(f);
      if (p.uid === ME.uid) session.G.player = f;
    });
  }
  if (role === "host") {
    session.G.booths = [];
    initPassives();
  }
  const b = CHARS[(players.find((p) => p.uid === ME.uid) || { char: 0 }).char].btn;
  $("#s1t").textContent = b[0];
  $("#s2t").textContent = b[1];
  $("#s3t").textContent = b[2];
  $("#s4t").textContent = b[3];
  MUS.next1 = pickBattle(NET.code);
  playMusic("battle");
  session.state = "play";
  show(null);
  $("#ctrl").classList.add("show");
  session.last = performance.now();
  session.acc = 0;
  session.G.goBanner = { text: mode + "\u3000開戰！", t: 1.4 };
}

function netIntent(e) {
  let I = NET.inputs[e.netUid] || {};
  const P = NET.pend[e.netUid] || {};
  NET.pend[e.netUid] = {};
  if (!NET.inAt[e.netUid] || performance.now() - NET.inAt[e.netUid] > IN_TIMEOUT) I = {};
  return {
    mx: I.mx || 0,
    jump: !!P.jump,
    atk: !!P.atk || !!I.a,
    s: [0, !!P.s1, !!P.s2, !!P.s3, !!P.s4],
    h2: !!I.h2,
    h3: !!I.h3,
  };
}

function atkPredict(now) {
  const me = session.G.player;
  if (
    !me ||
    !me.char ||
    me.alive === false ||
    me.atkT > 0 ||
    me.cast > 0 ||
    me.stun > 0 ||
    me.kbT > 0 ||
    me.koT > 0 ||
    me.pp ||
    me.dash
  )
    return;
  const combo = me.comboWin > 0 && me.combo < 3 ? me.combo + 1 : 1,
    a = me.char.atk && me.char.atk[combo];
  if (!a) return;
  me.combo = combo;
  me.atkT = me.atkDur = a.dur;
  NET.atkLoc = { dur: a.dur, combo, at: now };
  NET.atkPred = now;
}

function clientInput() {
  const now = performance.now();
  for (const k in latch)
    if (latch[k]) {
      NET.pressQ.push([++NET.pressId, k]);
      if (k === "atk") atkPredict(now);
      latch[k] = 0;
    }
  NET.pressQ = NET.pressQ.filter((x) => x[0] > NET.pressAck);
  const d = {
    u: ME.uid,
    mx: (kb.right || touch.right ? 1 : 0) - (kb.left || touch.left ? 1 : 0),
    a: !!(kb.atk || touch.atk),
    h2: !!(kb.s2 || touch.s2),
    h3: !!(kb.s3 || touch.s3),
    p: NET.pressQ.slice(-12),
  };
  if (RH.res) d.rh = RH.res;
  const sig = d.mx + "|" + d.a + "|" + d.h2 + "|" + d.h3 + "|" + (RH.res ? RH.res.id : ""),
    hasP = NET.pressId > NET.pressSent;
  if (((hasP || sig !== NET.lastIn) && now - NET.lastSend > 16) || now - NET.lastSend > IN_HEARTBEAT) {
    d.q = ++NET.q;
    NET.sentAt[d.q] = now;
    if (NET.q % 40 === 0)
      for (const k in NET.sentAt) if (now - NET.sentAt[k] > 3000) delete NET.sentAt[k];
    {
      const hu = Object.keys(NET.peers || {}).find((k) => p2pOpenTo(k));
      if (!(hu && p2pSend(hu, "in", d))) {
        const useIn = NET.inCh && NET.inReady && now - (NET.inStart || 0) > 2000;
        (useIn ? NET.inCh : NET.room) && (useIn ? NET.inCh : NET.room).send("in", d);
      }
    }
    NET.lastSend = now;
    NET.lastIn = sig;
    NET.pressSent = NET.pressId;
  }
  return d;
}
// ---------- 自己角色的即時預測（不用等房主回傳就能移動） ----------
function predictable(e) {
  return !(
    e.revT > 0 ||
    e.gravT > 0 ||
    e.gdive ||
    e.tdash ||
    e.rpen ||
    e.laughT > 0 ||
    e.caged ||
    !!rhFx() ||
    e.stun > 0 ||
    e.kbT > 0 ||
    e.koT > 0 ||
    e.dash ||
    e.swimD ||
    e.pp ||
    e.channel ||
    e.smash ||
    e.foamT > 0 ||
    e.rootT > 0 ||
    e.jailT > 0 ||
    e.pinT > 0 ||
    (e.atkT > 0 && e.combo === 3) ||
    (e.cast > 0 && e.castType === 4) ||
    session.G.court ||
    e.alive === false
  );
}

function predictStep(P, e, mx, jp, dt) {
  let sp = 120;
  if (e.atkT > 0) sp = 35;
  if (e.cast > 0) sp = 40;
  if (session.G.pool && !session.G.pool.closing && session.G.pool.owner === e) sp *= 1.5;
  else if (e.inWater) sp *= 0.7;
  if (e.slowT > 0) sp *= 0.6;
  if (e.yzBuffT > 0) sp *= 1.05;
  sp *= spdExtra(e);
  P.vx = mx * sp;
  if (P.onGround) P.jumps = 2;
  if (jp && P.jumps > 0 && !(e.cast > 0)) {
    P.vy = P.jumps === 2 ? -360 : -320;
    P.jumps--;
    P.onGround = false;
  }
  P.vy = Math.min(P.vy + GRAV * dt, 620);
  const b = { x: P.x, y: P.y, w: e.w, h: e.h },
    S = solids();
  for (const s2 of S)
    if (ov(b, s2)) {
      const pl = b.x + b.w - s2.x,
        pr = s2.x + s2.w - b.x,
        pt = b.y + b.h - s2.y;
      if ((s2.t != null && s2.fullH && s2.t < 0.25) || pt <= Math.min(pl, pr) + 1) {
        b.y = s2.y - b.h;
        P.vy = Math.min(P.vy, 0);
        P.onGround = true;
      } else if (pl < pr) b.x = s2.x - b.w;
      else b.x = s2.x + s2.w;
    }
  const ox = b.x;
  b.x += P.vx * dt;
  for (const s2 of S)
    if (ov(b, s2)) {
      const nx = P.vx > 0 ? s2.x - b.w : P.vx < 0 ? s2.x + s2.w : b.x;
      b.x = Math.abs(nx - ox) <= Math.abs(P.vx * dt) + 2 ? nx : ox;
    }
  const pb = b.y + b.h;
  b.y += P.vy * dt;
  P.onGround = false;
  for (const s2 of S)
    if (ov(b, s2)) {
      if (P.vy > 0) {
        b.y = s2.y - b.h;
        P.vy = 0;
        P.onGround = true;
      } else if (P.vy < 0) {
        b.y = s2.y + s2.h;
        P.vy = 0;
      }
    }
  if (P.vy >= 0)
    for (const pl of PLATS)
      if (pb <= pl.y + 0.5 && b.y + b.h >= pl.y && b.x + b.w > pl.x && b.x < pl.x + pl.w) {
        b.y = pl.y - b.h;
        P.vy = 0;
        P.onGround = true;
      }
  P.x = partyClampX(e, Math.max(0, Math.min(WORLD_W - e.w, b.x)));
  P.y = b.y;
}

let PID;

function newOnly(arr, cap) {
  const o = [];
  for (const x of arr)
    if (!x._s) {
      x._s = 1;
      o.push(x);
    }
  return o.length > cap ? o.slice(-cap) : o;
}

function snapshot() {
  for (const p of session.G.projs) if (!p._id) p._id = ++PID;
  return {
    s: ++NET.seq,
    matchId: session.G.online.matchId,
    t: Math.round(session.G.t * 100) / 100,
    f: session.G.fighters
      .filter((e) => e.alive !== false || e.netUid)
      .map((e) => {
        const o = ser(e, true, session.G.online.compact);
        o.cid = e.char.id;
        return o;
      }),
    pj: ser(session.G.projs),
    tr: ser(session.G.terrains),
    fo: ser(session.G.foams),
    sw: ser(session.G.swords),
    pi: ser(session.G.pillars),
    ha: ser(session.G.hands),
    wv: ser(session.G.waves),
    fx: ser(session.G.fx),
    fl: ser(newOnly(session.G.floats, 30)),
    bn: ser(session.G.banner),
    dm: ser(session.G.domain),
    po: ser(session.G.pool),
    bo: ser(session.G.booths || []),
    mk: ser(session.G.mkts || []),
    cr: ser(session.G.crash),
    co: ser(session.G.court),
    cu: session.G.cut ? { id: session.G.cut.id, t: session.G.cut.t, dur: session.G.cut.dur } : null,
    ex: ser(session.G.exec),
    sk: Math.round(session.G.shake * 10) / 10,
    pa: newOnly(session.G.parts, 45).map((p) =>
      p.ring
        ? [p.x | 0, p.y | 0, 0, 0, "R", +p.life.toFixed(2), p.max]
        : [p.x | 0, p.y | 0, p.vx | 0, p.vy | 0, p.col, +p.life.toFixed(2), p.max, p.size, p.grav | 0],
    ),
    ack: NET.ack,
    pack: NET.lastP,
    snd: NET.sndq.splice(0),
    on: {
      time: Math.round(session.G.online.time * 10) / 10,
      over: session.G.online.over,
      st: session.G.fighters.filter((e) => e.netUid).map((e) => [e.netUid, e.stocks, e.out ? 1 : 0]),
    },
  };
}

function resolveRefs(v) {
  if (v == null || typeof v !== "object") return v;
  if (Array.isArray(v)) {
    for (let i = 0; i < v.length; i++) v[i] = resolveRefs(v[i]);
    return v;
  }
  if (v.$f != null) return NET.fmap.get(v.$f) || null;
  for (const k in v) v[k] = resolveRefs(v[k]);
  return v;
}

function applySnap(S) {
  if (!session.G || !session.G.online) return;
  const match = session.G.online;
  if (match.done || (match.matchId && S.matchId !== match.matchId)) return;
  if (S.s && S.s <= NET.lastS) return;
  for (let i = 0; i < S.f.length; i++) S.f[i] = unpackFighter(S.f[i]);
  NET.lastS = S.s || 0;
  NET.ivT = S.iv || 1;
  const now = performance.now(),
    list = [];
  for (const fo of S.f) {
    let e = NET.fmap.get(fo.id);
    const nx = fo.x,
      ny = fo.y;
    let px = nx,
      py = ny;
    if (e) {
      px = e._bx != null ? e._bx : e.x;
      py = e._by != null ? e._by : e.y;
      for (const k in e) if (!(k in fo) && k[0] !== "_") delete e[k];
    } else {
      e = {};
      NET.fmap.set(fo.id, e);
    }
    Object.assign(e, fo);
    e._px = px;
    e._py = py;
    e._tx = nx;
    e._ty = ny;
    e.x = px;
    e.y = py;
    e.char = CHARS.find((c) => c.id === fo.cid) || CHARS[0];
    e.pal = fo.isClone
      ? e.char._inv || (e.char._inv = invertPal(e.char.pal))
      : fo.skin
        ? skinPal(e.char, fo.skin)
        : e.char.pal;
    list.push(e);
  }
  for (const id of [...NET.fmap.keys()]) if (!S.f.some((f) => f.id === id)) NET.fmap.delete(id);
  for (const e of list) resolveRefs(e);
  {
    const me = list.find((e) => e.netUid === ME.uid);
    if (me && NET.atkLoc && now - NET.atkPred < (NET.rtt || 150) + 180 && !(me.atkT > 0)) {
      const rem = NET.atkLoc.dur - (now - NET.atkLoc.at) / 1000;
      if (rem > 0) {
        me.atkT = rem;
        me.atkDur = NET.atkLoc.dur;
        me.combo = NET.atkLoc.combo;
      }
    }
  }
  session.G.fighters = list;
  session.G.player = list.find((e) => e.netUid === ME.uid) || session.G.player;
  const old = new Map(session.G.projs.map((p) => [p._id, p]));
  session.G.projs = resolveRefs(S.pj || []).map((p) => {
    const o = old.get(p._id);
    p._px = o ? o.x : p.x;
    p._py = o ? o.y : p.y;
    p._tx = p.x;
    p._ty = p.y;
    p.x = p._px;
    p.y = p._py;
    return p;
  });
  session.G.terrains = resolveRefs(S.tr || []);
  session.G.foams = resolveRefs(S.fo || []);
  session.G.swords = resolveRefs(S.sw || []);
  session.G.pillars = resolveRefs(S.pi || []);
  session.G.hands = resolveRefs(S.ha || []);
  session.G.waves = resolveRefs(S.wv || []);
  session.G.fx = resolveRefs(S.fx || []);
  for (const f of S.fl || []) session.G.floats.push(f);
  if (session.G.floats.length > 60) session.G.floats.splice(0, session.G.floats.length - 60);
  session.G.banner = S.bn;
  session.G.domain = resolveRefs(S.dm);
  session.G.pool = resolveRefs(S.po);
  session.G.court = resolveRefs(S.co);
  session.G.cut = S.cu || null;
  session.G.booths = resolveRefs(S.bo || []);
  session.G.mkts = resolveRefs(S.mk || []);
  session.G.crash = resolveRefs(S.cr);
  session.G.exec = resolveRefs(S.ex);
  session.G.shake = S.sk || 0;
  for (const a of S.pa || [])
    session.G.parts.push(
      a[4] === "R"
        ? { ring: 1, x: a[0], y: a[1], life: a[5], max: a[6] }
        : {
            x: a[0],
            y: a[1],
            vx: a[2],
            vy: a[3],
            col: a[4],
            life: a[5],
            max: a[6],
            size: a[7],
            grav: a[8],
          },
    );
  if (session.G.parts.length > 400) session.G.parts.splice(0, session.G.parts.length - 400);
  {
    const smp = S.t - now / 1000;
    if (NET.off == null || Math.abs(smp - NET.off) > 0.35) NET.off = smp;
    else NET.off += (smp - NET.off) * (smp > NET.off ? 0.25 : 0.03);
    const fm = new Map(),
      pm = new Map();
    for (const fo of S.f) fm.set(fo.id, [fo.x, fo.y, fo.vx || 0, fo.vy || 0]);
    for (const pj of session.G.projs) pm.set(pj._id, [pj._tx, pj._ty, pj.vx || 0, pj.vy || 0]);
    NET.sbuf.push({ t: S.t, f: fm, p: pm });
    if (NET.sbuf.length > 10) NET.sbuf.shift();
  }
  if (S.pack && S.pack[ME.uid]) NET.pressAck = Math.max(NET.pressAck, S.pack[ME.uid]);
  {
    const me = session.G.player,
      q = S.ack && S.ack[ME.uid];
    if (q && NET.sentAt[q]) {
      const r = now - NET.sentAt[q];
      NET.rtt = NET.rtt ? NET.rtt * 0.8 + r * 0.2 : r;
    }
    if (me && NET.pred && predictable(me)) {
      const fo = S.f.find((f) => f.id === me.id);
      if (fo) {
        const T = now - (NET.rtt || 120);
        let h = NET.hist[0];
        for (const x of NET.hist) if (Math.abs(x.t - T) < Math.abs(h.t - T)) h = x;
        if (h) {
          const ex = fo.x - h.x,
            ey = fo.y - h.y,
            big = Math.hypot(ex, ey) > 48,
            fy = big || Math.abs(ey) > 14,
            kx = big ? 1 : 0.3,
            ky = fy ? 1 : fo.onGround && NET.pred.onGround ? 0.3 : 0.1,
            dx = ex * kx,
            dy = fy ? fo.y - NET.pred.y : ey * ky;
          if (fy) {
            NET.pred.vy = fo.vy || 0;
            NET.pred.onGround = !!fo.onGround;
          }
          NET.pred.x += dx;
          NET.pred.y += dy;
          NET.vo.x -= dx;
          NET.vo.y -= dy;
          for (const x of NET.hist) {
            x.x += dx;
            x.y += dy;
          }
          if (fo.onGround && NET.pred.onGround) NET.pred.jumps = 2;
        }
      }
      me.x = me._px = me._tx = NET.pred.x + NET.vo.x;
      me.y = me._py = me._ty = NET.pred.y + NET.vo.y;
      me.vx = NET.pred.vx;
      me.onGround = NET.pred.onGround;
      me.walkT = NET.myWalk;
      if (NET.myFace) me.face = NET.myFace;
    }
  }
  if (!NET.tInit) {
    session.G.t = S.t;
    NET.tInit = 1;
  }
  NET.snapAt = now;
  for (const n of S.snd || []) sfx(n);
  session.G.online.time = S.on.time;
  session.G.online.st = S.on.st;
}

function clientFrame(dt) {
  const jp = !!latch.jump,
    d = clientInput(),
    now = performance.now(),
    me = session.G.player;
  if (me && me.alive !== false && predictable(me)) {
    if (!NET.pred) {
      NET.pred = {
        x: me.x,
        y: me.y,
        vx: me.vx || 0,
        vy: me.vy || 0,
        onGround: !!me.onGround,
        jumps: me.onGround ? 2 : 1,
      };
      NET.vo = { x: 0, y: 0 };
    }
    predictStep(NET.pred, me, d.mx, jp, dt);
    if (d.mx && !(me.atkT > 0) && !(me.cast > 0)) NET.myFace = d.mx;
    NET.myWalk = NET.pred.onGround && Math.abs(NET.pred.vx) > 15 ? NET.myWalk + dt : 0;
    NET.hist.push({ t: now, x: NET.pred.x, y: NET.pred.y });
    while (NET.hist.length && now - NET.hist[0].t > 1500) NET.hist.shift();
  } else {
    if (NET.pred && me) {
      NET.stopAt = { x: me.x, y: me.y };
    }
    NET.pred = null;
    NET.hist = [];
    NET.myFace = 0;
  }
  {
    const k = Math.max(0, 1 - dt * 7);
    NET.vo.x *= k;
    NET.vo.y *= k;
    if (Math.abs(NET.vo.x) > 220 || Math.abs(NET.vo.y) > 220) NET.vo = { x: 0, y: 0 };
  }
  NET.ivM = (NET.ivM || 1) + ((NET.ivT || 1) - (NET.ivM || 1)) * Math.min(1, dt * 4);
  const iv = (snapEvery() / 60) * NET.ivM,
    rT = now / 1000 + (NET.off || 0) - iv * 1.7;
  {
    const est = now / 1000 + (NET.off || 0);
    session.G.t += dt;
    if (Math.abs(session.G.t - est) > 0.3) session.G.t = est;
    else session.G.t += (est - session.G.t) * 0.08;
  }
  const interp = (kind, id, fb) => {
    const B = NET.sbuf;
    if (!B.length) return fb;
    let A = null,
      Z = null;
    for (const s of B) {
      const v = s[kind].get(id);
      if (!v) continue;
      if (s.t <= rT) A = [s.t, v];
      else if (!Z) {
        Z = [s.t, v];
        break;
      }
    }
    if (A && Z) {
      const k = (rT - A[0]) / Math.max(0.001, Z[0] - A[0]);
      return [A[1][0] + (Z[1][0] - A[1][0]) * k, A[1][1] + (Z[1][1] - A[1][1]) * k];
    }
    if (A) {
      const ex = Math.min(0.1, rT - A[0]);
      return [A[1][0] + A[1][2] * ex, A[1][1] + (A[1][3] > 0 && A[1][3] < 20 ? 0 : A[1][3] * ex * 0.5)];
    }
    if (Z) {
      const ex = Math.min(0.1, Z[0] - rT);
      return [Z[1][0] - Z[1][2] * ex, Z[1][1] - Z[1][3] * ex];
    }
    return fb;
  };
  // 遠端角色的動畫計時器在兩次快照之間自己往前走，動作才不會一格一格
  for (const e of session.G.fighters) {
    if (e === me && NET.pred) continue;
    for (const k of ["atkT", "cast", "hurt", "kbT", "stun", "ppSwing", "punchT"])
      if (e[k] > 0) e[k] = Math.max(0, e[k] - dt);
    if (e.onGround && Math.abs(e.vx || 0) > 15) e.walkT = (e.walkT || 0) + dt;
  }
  if (me && NET.pred && me.atkT > 0) me.atkT = Math.max(0, me.atkT - dt);
  for (const e of session.G.fighters) {
    if (e === me && NET.pred) {
      e._bx = e._by = null;
      e.x = NET.pred.x + NET.vo.x;
      e.y = NET.pred.y + NET.vo.y;
      e.vx = NET.pred.vx;
      e.onGround = NET.pred.onGround;
      e.walkT = NET.myWalk;
      if (NET.myFace) e.face = NET.myFace;
      continue;
    }
    if (e._tx != null) {
      const q = interp("f", e.id, [e._tx, e._ty]);
      e.x = q[0];
      e.y = q[1];
      if (e === me) {
        e._bx = e.x;
        e._by = e.y;
        if (NET.stopAt) {
          NET.vo = { x: NET.stopAt.x - e.x, y: NET.stopAt.y - e.y };
          NET.stopAt = null;
        }
        e.x += NET.vo.x;
        e.y += NET.vo.y;
      }
    }
  }
  for (const p of session.G.projs)
    if (p._tx != null) {
      const q = interp("p", p._id, [p._tx, p._ty]);
      p.x = q[0];
      p.y = q[1];
    }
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
  if (session.G.banner) {
    session.G.banner.t -= dt;
    if (session.G.banner.t <= 0) session.G.banner = null;
  }
  session.G.shake = Math.max(0, session.G.shake - dt * 20);
  const p =
    session.G.player && session.G.player.alive !== false
      ? session.G.player
      : session.G.fighters.find((f) => f.netUid);
  if (p) {
    const target = partyOn() ? PX0 : Math.max(0, Math.min(WORLD_W - W, cx(p) - W / 2 + p.face * 30));
    session.G.camX += (target - session.G.camX) * Math.min(1, dt * 6);
  }
}

function hostAfterUpdate() {
  if (!session.G || !session.G.online) return;
  NET.tick++;
  if (!session.G.online.over) {
    let team = null,
      contested = false;
    for (const f of session.G.fighters) {
      if (!f.netUid || f.out) continue;
      team ??= f.team;
      if (f.team !== team) {
        contested = true;
        break;
      }
    }
    if (!contested || session.G.online.time <= 0) {
      let win = team;
      if (contested) {
        const sc = {};
        for (const f of session.G.fighters) {
          if (f.netUid && !f.out) sc[f.team] = (sc[f.team] || 0) + f.stocks * 10000 + Math.max(0, f.hp);
        }
        let best = -1;
        for (const t in sc) {
          if (sc[t] > best) {
            best = sc[t];
            win = +t;
          } else if (sc[t] === best) win = null;
        }
      }
      session.G.online.over = true;
      session.G.online.win = win;
      if (win != null)
        for (const f of session.G.fighters) if (f.netUid && f.team === win && f.emoId) f.emoT = 2.6;
      session.G.banner = { text: win == null ? "平手！" : "勝負已分！", t: 2 };
      sfx("verdict");
      const match = session.G.online;
      setTimeout(() => {
        if (session.G?.online !== match || match.done || !NET.room || NET.role !== "host") return;
        NET.room.send("end", { win, matchId: match.matchId });
        showResult(win);
      }, 2600);
    }
  }
  if (NET.tick % snapEvery() === 0 && NET.room) {
    const S = snapshot();
    let raw,
      need = false;
    for (const p of NET.players) {
      if (p.uid === ME.uid) continue;
      if (p2pOpenTo(p.uid)) {
        raw ??= JSON.stringify({ e: "snap", d: S });
        if (p2pSend(p.uid, "snap", S, raw)) continue;
      }
      need = true;
    }
    if (need) relaySnap(S);
    else NET.rq = null;
  }
  if (NET.tick % 60 === 0) {
    p2pStatus();
    p2pRetry();
  }
}

// 備援（走伺服器）：線上人數多時更新次數減半，避免免費額度塞車；略過的特效和音效併到下一包
const RELAY_BUSY = 12;

function relaySnap(S) {
  const busy = (!LOCAL && PRES.n >= RELAY_BUSY) || window.__relayBusy;
  if (!busy && !NET.rq) {
    NET.room.send("snap", S);
    return;
  }
  const q = NET.rq || (NET.rq = { n: 0, pa: [], fl: [], snd: [] });
  q.pa.push(...S.pa);
  q.fl.push(...(S.fl || []));
  q.snd.push(...S.snd);
  if (busy && ++q.n % 2) return;
  NET.room.send(
    "snap",
    Object.assign({}, S, { pa: q.pa.slice(-60), fl: q.fl.slice(-30), snd: q.snd, iv: busy ? 2 : 1 }),
  );
  if (busy) {
    q.pa = [];
    q.fl = [];
    q.snd = [];
  } else NET.rq = null;
}
export function initNetworkMatch() {
  SPAWNS = { 2: [200, 900], 3: [180, 550, 920], 4: [150, 420, 680, 950], 5: [130, 340, 550, 760, 970] };
  PID = 0;
}
