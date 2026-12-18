import { session } from "../session.js";
import { AU, noise, tone } from "./effects.js";
export { MUS, musInit, musSetVol, musVol, pickBattle, playMusic };
// ================= 音樂（原創晶片音樂，即時合成） =================
let SONGS;

let MUS;

let PC;

function midi(n) {
  const m = /^([a-g])(#?)(\d)$/.exec(n);
  return m ? 12 * (+m[3] + 1) + PC[m[1]] + (m[2] ? 1 : 0) : null;
}

const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);

function chordOf(name) {
  name = name.trim();
  const r = PC[name[0].toLowerCase()] + (name[1] === "b" ? -1 : name[1] === "#" ? 1 : 0),
    minor = name.endsWith("m");
  return { root: (r + 12) % 12, third: minor ? 3 : 4 };
}

function prepSong(sg) {
  if (sg.ready) return;
  const N = sg.steps || 16,
    raw = sg.bars.map((b) => (typeof b === "number" ? sg.bars[b] : b));
  sg.bars = raw.map(([ch, str]) => {
    const tk = str.trim().split(/\s+/),
      ev = [];
    for (let i = 0; i < N; i++) {
      const m = midi(tk[i] || ".");
      if (m != null) {
        let L = 1;
        while (tk[i + L] === "-") L++;
        ev[i] = { m, L };
      }
    }
    return { ch: chordOf(ch), ev };
  });
  sg.bassTk = (sg.bass || "").split(/\s+/);
  sg.ready = 1;
}

function musInit() {
  const c = AU.ctx;
  MUS.bus = c.createGain();
  MUS.bus.gain.value = MUS.on ? 0.42 : 0;
  MUS.bus.connect(AU.comp);
  MUS.lead = c.createGain();
  MUS.lead.gain.value = 1;
  MUS.lead.connect(MUS.bus);
  const dl = c.createDelay(1),
    fb = c.createGain(),
    wet = c.createGain();
  dl.delayTime.value = 0.29;
  fb.gain.value = 0.28;
  wet.gain.value = 0.22;
  MUS.lead.connect(dl);
  dl.connect(fb);
  fb.connect(dl);
  dl.connect(wet);
  wet.connect(MUS.bus);
  MUS.timer = setInterval(musTick, 25);
  if (MUS.want) playMusic(MUS.want, true);
}

let BATTLE_SONGS;

function pickBattle(seed) {
  if (seed == null) return BATTLE_SONGS[Math.floor(Math.random() * BATTLE_SONGS.length)];
  let h = 0;
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BATTLE_SONGS[h % BATTLE_SONGS.length];
}

function playMusic(name, force) {
  if (name === "battle" && !force) name = MUS.next1 || pickBattle();
  MUS.next1 = null;
  if (MUS.want === name && !force && MUS.cur) return;
  MUS.want = name;
  if (!AU.ctx || !MUS.bus) return;
  const sg = SONGS[name];
  if (!sg) {
    MUS.cur = null;
    return;
  }
  prepSong(sg);
  MUS.cur = sg;
  MUS.step = 0;
  MUS.next = AU.ctx.currentTime + 0.08;
  MUS.bus.gain.cancelScheduledValues(AU.ctx.currentTime);
  MUS.bus.gain.setValueAtTime(0.0001, AU.ctx.currentTime);
  MUS.bus.gain.linearRampToValueAtTime(musVol(), AU.ctx.currentTime + 0.6);
}

function musVol() {
  return MUS.on ? (session.G && session.G.paused ? 0.16 : 0.42) : 0;
}

function musSetVol() {
  if (!AU.ctx || !MUS.bus) return;
  const t = AU.ctx.currentTime;
  MUS.bus.gain.cancelScheduledValues(t);
  MUS.bus.gain.setValueAtTime(MUS.bus.gain.value, t);
  MUS.bus.gain.linearRampToValueAtTime(musVol(), t + 0.25);
}

function musTick() {
  const c = AU.ctx,
    sg = MUS.cur;
  if (!c || !sg || c.state !== "running") return;
  const N = sg.steps || 16,
    sd = 60 / sg.bpm / (N / 4);
  if (MUS.next < c.currentTime - 0.1) MUS.next = c.currentTime + 0.05;
  while (MUS.next < c.currentTime + 0.18) {
    musStep(sg, MUS.step, MUS.next, sd);
    MUS.next += sd;
    MUS.step = (MUS.step + 1) % (sg.bars.length * N);
  }
}

function syn(o) {
  const c = AU.ctx,
    t = o.t,
    dur = Math.max(0.03, o.dur),
    out = o.out || MUS.bus,
    g = c.createGain(),
    fl = c.createBiquadFilter();
  fl.type = "lowpass";
  fl.Q.value = o.q || 0.8;
  const cut = o.cut || 3000;
  fl.frequency.setValueAtTime(cut * (o.fe || 1), t);
  if (o.fe && o.fe !== 1) fl.frequency.exponentialRampToValueAtTime(cut, t + Math.min(0.18, dur));
  const v = o.vol || 0.05,
    a = o.a || 0.006,
    sus = o.s == null ? 0.75 : o.s,
    rel = o.r || 0.04,
    hold = Math.max(a + 0.012, dur - 0.02);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(
    Math.max(0.0002, v * sus),
    Math.min(t + hold, t + a + (o.d || 0.08)),
  );
  g.gain.setValueAtTime(Math.max(0.0002, v * sus), t + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
  fl.connect(g);
  g.connect(out);
  const dets = o.w === "supersaw" ? [-14, -5, 5, 14] : o.w === "brass" ? [-6, 6] : [0],
    wt = o.w === "supersaw" || o.w === "brass" ? "sawtooth" : o.w;
  for (const d of dets) {
    const osc = c.createOscillator();
    osc.type = wt;
    osc.frequency.setValueAtTime(o.f, t);
    osc.detune.value = d;
    if (o.vib && dur > 0.2) {
      const lf = c.createOscillator(),
        lg = c.createGain();
      lf.frequency.value = 5.5;
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(o.vib, t + dur * 0.6);
      lf.connect(lg);
      lg.connect(osc.detune);
      lf.start(t);
      lf.stop(t + dur + 0.1);
    }
    const og = c.createGain();
    og.gain.value = 1 / Math.sqrt(dets.length);
    osc.connect(og);
    og.connect(fl);
    osc.start(t);
    osc.stop(t + dur + rel + 0.05);
  }
}

function musStep2(sg, step, t, sd) {
  const N = sg.steps || 16,
    bi = Math.floor(step / N),
    i = step % N,
    bar = sg.bars[bi],
    I = sg.ins,
    out = MUS.bus,
    ch = bar.ch,
    tri = [0, ch.third, 7];
  if (sg.swing && N === 16 && i % 2 === 1) t += sd * sg.swing;
  if (!sg.bassTk2) sg.bassTk2 = I.bass.pat.split(/\s+/);
  const e = bar.ev[i];
  if (e) {
    const L = I.lead,
      pl = L.w === "pluck",
      len = L.stac ? Math.min(e.L * sd * 0.95, sd * 1.1 + (e.L - 1) * sd * 0.6) : e.L * sd * 0.95;
    syn({
      t,
      f: mf(e.m),
      w: pl ? "sawtooth" : L.w,
      dur: len,
      vol: L.vol,
      cut: L.cut,
      fe: L.w === "brass" ? 0.35 : pl ? 3 : 1.6,
      vib: e.L >= 4 && !pl ? 18 : 0,
      a: L.w === "brass" ? 0.02 : 0.004,
      s: pl ? 0.12 : L.stac ? 0.5 : 0.8,
      d: pl ? 0.14 : 0.08,
      out: MUS.lead,
    });
    if (L.oct)
      syn({
        t,
        f: mf(e.m - 12),
        w: "square",
        dur: len * 0.95,
        vol: L.vol * 0.35,
        cut: 2200,
        s: pl ? 0.15 : 0.7,
        d: 0.12,
        out: MUS.lead,
      });
    if (I.ct) {
      const C = I.ct;
      let hm = e.m - 3;
      for (const d of [3, 4, 5]) {
        if ([0, ch.third, 7].includes((e.m - d - ch.root + 120) % 12)) {
          hm = e.m - d;
          break;
        }
      }
      syn({
        t,
        f: mf(hm),
        w: C.w === "pluck" ? "sawtooth" : C.w,
        dur: len * 0.9,
        vol: C.vol,
        cut: C.cut,
        fe: C.w === "pluck" ? 3 : 1,
        s: C.w === "pluck" ? 0.12 : 0.6,
        d: 0.12,
        out: MUS.lead,
      });
    }
  }
  const b = sg.bassTk2[i];
  if (b && b !== ".") {
    let r = 28 + ch.root;
    if (r < 31) r += 12;
    const m = r + (b === "O" ? 12 : b === "F" ? 7 : b === "T" ? ch.third : 0);
    syn({
      t,
      f: mf(m),
      w: I.bass.w,
      dur: sd * (N === 12 ? 1.3 : 0.85),
      vol: I.bass.vol,
      cut: I.bass.cut,
      fe: 2.2,
      s: 0.6,
      out,
    });
  }
  if (I.pad) {
    const P = I.pad;
    if (P.stab) {
      if (P.stab.includes(i))
        for (const k of tri)
          syn({
            t,
            f: mf(60 + ((ch.root + k) % 12)),
            w: "brass",
            dur: sd * 1.2,
            vol: P.vol * 1.6,
            cut: P.cut * 1.6,
            fe: 0.5,
            s: 0.5,
            out,
          });
    } else if (i === 0)
      for (const k of tri)
        syn({
          t,
          f: mf(57 + ((ch.root + k + 3) % 12)),
          w: "sawtooth",
          dur: sd * N,
          vol: P.vol,
          cut: P.cut,
          a: 0.08,
          s: 0.85,
          r: 0.2,
          out,
        });
  }
  if (bi >= (sg.arpFrom || 0) && I.arp) {
    const A = I.arp,
      pt = A.pat,
      ar = [0, ch.third, 7, 12, 12 + ch.third],
      m = 72 + ch.root + ar[pt[i % pt.length] % ar.length] - (ch.root > 6 ? 12 : 0);
    syn({
      t,
      f: mf(m),
      w: A.w === "pluck" ? "sawtooth" : "square",
      dur: sd * 0.6,
      vol: A.vol,
      cut: A.w === "pluck" ? 3000 : 5000,
      fe: A.w === "pluck" ? 3 : 1,
      s: 0.3,
      d: 0.05,
      out,
    });
  }
  if (sg.kick.includes(i)) {
    tone({ t, f: 160, f2: 40, type: "sine", dur: 0.16, vol: 0.45, out });
    noise({ t, f: 3000, dur: 0.012, vol: 0.08, out });
  }
  if (sg.snare.includes(i)) {
    noise({ t, f: 2200, q: 0.6, dur: 0.14, vol: 0.22, out });
    tone({ t, f: 220, f2: 140, type: "triangle", dur: 0.09, vol: 0.12, out });
  }
  if (sg.clap && sg.clap.includes(i))
    for (let k = 0; k < 3; k++) noise({ t: t + k * 0.011, f: 1300, q: 1.2, dur: 0.08, vol: 0.1, out });
  if (sg.tom && sg.tom.includes(i) && bi % 4 === 3) {
    const f = [180, 150, 120][sg.tom.indexOf(i) % 3];
    tone({ t, f, f2: f * 0.55, type: "sine", dur: 0.2, vol: 0.3, out });
  }
  if (sg.hat.includes(i))
    noise({
      t,
      f: 9000,
      ft: "highpass",
      dur: 0.03,
      vol: (N === 12 ? i % 3 === 0 : i % 4 === 2) ? 0.05 : 0.028,
      out,
    });
  if (sg.ohat && sg.ohat.includes(i)) noise({ t, f: 7500, ft: "highpass", dur: 0.16, vol: 0.035, out });
  if (i === 0 && (bi === 0 || bi % (sg.crash || 4) === 0))
    noise({ t, f: 5500, ft: "highpass", dur: 1.1, vol: 0.07, out, atk: 0.002 });
}

function musStep(sg, step, t, sd) {
  if (sg.v2) return musStep2(sg, step, t, sd);
  const bi = Math.floor(step / 16),
    i = step % 16,
    bar = sg.bars[bi],
    out = MUS.bus;
  const e = bar.ev[i];
  if (e) {
    tone({ t, f: mf(e.m), type: sg.lead, dur: e.L * sd * 0.92, vol: 0.085, out: MUS.lead, atk: 0.004 });
    if (sg.dbl)
      tone({
        t,
        f: mf(e.m - 12),
        type: "square",
        dur: e.L * sd * 0.85,
        vol: 0.035,
        out: MUS.lead,
        atk: 0.004,
      });
    tone({ t, f: mf(e.m) * 1.006, type: "triangle", dur: e.L * sd * 0.92, vol: 0.05, out: MUS.lead });
  }
  const b = sg.bassTk[i],
    root = 36 + bar.ch.root + (bar.ch.root > 7 ? -12 : 0);
  if (b === "R" || b === "O")
    tone({ t, f: mf(root + (b === "O" ? 12 : 0)), type: "square", dur: sd * 0.8, vol: 0.07, out });
  if (bi >= sg.arpFrom) {
    const ar = [0, bar.ch.third, 7, 12],
      m = 60 + bar.ch.root + ar[i % 4];
    tone({ t, f: mf(m), type: "square", dur: sd * 0.5, vol: 0.022, out });
  }
  if (sg.kick.includes(i)) tone({ t, f: 150, f2: 42, type: "sine", dur: 0.14, vol: 0.4, out });
  if (sg.snare.includes(i)) {
    noise({ t, f: 1900, q: 0.7, dur: 0.12, vol: 0.2, out });
    tone({ t, f: 210, f2: 120, type: "triangle", dur: 0.08, vol: 0.1, out });
  }
  if (sg.hat.includes(i))
    noise({ t, f: 8000, ft: "highpass", dur: 0.035, vol: i % 4 === 2 ? 0.06 : 0.035, out });
  if (i === 0 && bi % 4 === 0)
    noise({ t, f: 5000, ft: "highpass", dur: 0.5, vol: 0.05, out, atk: 0.002 });
}
export function initAudioMusic() {
  SONGS = {
    menu: {
      bpm: 118,
      bass: "R . . R O . R . R . . R O . R .",
      kick: [0, 6, 8],
      snare: [4, 12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      arpFrom: 8,
      lead: "square",
      bars: [
        ["Am", "a4 - - - c5 - e5 - a5 - - - g5 - e5 -"],
        ["F", "f5 - - - a5 - c6 - a5 - - - f5 - - -"],
        ["C", "g5 - - - e5 - g5 - c6 - - - b5 - c6 -"],
        ["G", "d6 - - - b5 - g5 - d5 - - - . . . ."],
        ["Am", "e5 - a5 - c6 - e6 - d6 - c6 - b5 - a5 -"],
        ["F", "c6 - - - a5 - f5 - a5 - c6 - f6 - - -"],
        ["G", "d6 - - - b5 - - - g5 - b5 - d6 - g6 -"],
        ["E", "g#5 - - - - - - - b5 - - - e6 - - -"],
        ["Am", "a5 - - - e6 - - - d6 - c6 - b5 - c6 -"],
        ["F", "a5 - - - f5 - a5 - c6 - - - f6 - e6 -"],
        ["C", "e6 - - - g6 - e6 - c6 - - - g5 - c6 -"],
        ["G", "b5 - - - d6 - - - g6 - - - f6 - d6 -"],
        ["Am", "c6 - b5 - a5 - e5 - a5 - c6 - e6 - a6 -"],
        ["F", "g6 - - - f6 - - - e6 - d6 - c6 - a5 -"],
        ["G", "b5 - - - d6 - g6 - b6 - - - a6 - g6 -"],
        ["E", "g#6 - - - - - - - e6 - - - b5 - - -"],
      ],
    },
    battle: {
      name: "興附亂鬥主題曲",
      bpm: 174,
      bass: "R . R O R . R O R . R O . R O R",
      kick: [0, 3, 8, 10],
      snare: [4, 12],
      hat: [0, 2, 4, 6, 8, 10, 12, 14, 15],
      arpFrom: 8,
      lead: "square",
      bars: [
        ["Dm", "f5 - e5 - d5 - a4 - d5 - e5 - f5 - a5 -"],
        ["C", "g5 - - - e5 - c5 - e5 - g5 - c6 - - -"],
        ["Bb", "d6 - - - a#5 - f5 - d5 - f5 - a#5 - a5 -"],
        ["A", "a5 - - - c#6 - - - e6 - c#6 - a5 - g5 -"],
        ["Dm", "f5 . f5 . a5 . f5 . d6 - c6 - a5 - f5 -"],
        ["C", "e5 . e5 . g5 . e5 . c6 - a#5 - g5 - e5 -"],
        ["Bb", "d5 - f5 - a#5 - d6 - f6 - d6 - a#5 - f5 -"],
        ["A", "e5 - - - - - - - c#5 - e5 - a5 - c#6 -"],
        ["Gm", "d6 - - - a#5 - - - g5 - a#5 - d6 - g6 -"],
        ["Bb", "f6 - - - d6 - - - a#5 - d6 - f6 - d6 -"],
        ["C", "e6 - - - c6 - g5 - e6 - - - g6 - - -"],
        ["A", "e6 - c#6 - a5 - c#6 - e6 - g6 - - - - -"],
        ["Dm", "f6 - e6 - d6 - a5 - f5 - a5 - d6 - e6 -"],
        ["Bb", "f6 - - - d6 - a#5 - f5 - a#5 - d6 - f6 -"],
        ["C", "g6 - f6 - e6 - c6 - g5 - c6 - e6 - g6 -"],
        ["A", "a6 - - - - - - - . . a5 c#6 e6 a6 . ."],
      ],
    },
    // ===== 全新戰鬥曲（v2 合成器：超鋸齒主音、銅管、鋪底和弦、鋸齒貝斯、完整鼓組）=====
    peak: {
      v2: 1,
      name: "決戰・興附之巔",
      bpm: 186,
      arpFrom: 0,
      crash: 4,
      ins: {
        lead: { w: "supersaw", cut: 3600, vol: 0.07, oct: 1 },
        bass: { w: "sawtooth", cut: 900, vol: 0.09, pat: "R R O R R R O R R R O R R O R O" },
        pad: { vol: 0.018, cut: 1300 },
        arp: { vol: 0.018, pat: [0, 1, 2, 3, 2, 1, 0, 1] },
      },
      kick: [0, 4, 8, 12, 14],
      snare: [4, 12],
      clap: [12],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ohat: [2, 6, 10, 14],
      bars: [
        ["Am", "a5 . a5 . c6 . e6 - d6 - c6 . b5 - a5 -"],
        ["F", "c6 - - - a5 - f5 - g5 - a5 - c6 - - -"],
        ["G", "b5 . b5 . d6 . g6 - f6 - e6 . d6 - b5 -"],
        ["E", "g#5 - - - - - e5 - g#5 - b5 - d6 - e6 -"],
        ["Am", "a5 . a5 . c6 . e6 - d6 - c6 . b5 - a5 -"],
        ["F", "f6 - e6 - c6 - a5 - c6 - e6 - f6 - a6 -"],
        ["Dm", "g6 - f6 - d6 - a5 - f6 - e6 - d6 - c6 -"],
        ["E", "b5 - - - g#5 - e5 - g#5 b5 e6 g#6 b6 - - -"],
        ["Dm", "d6 - - - - - a5 - d6 - f6 - a6 - g6 -"],
        ["Am", "e6 - - - - - c6 - e6 - a6 - c7 - b6 -"],
        ["Bb", "a#6 - a6 - f6 - d6 - a#5 - d6 - f6 - a6 -"],
        ["E", "g#6 - - - e6 - - - b5 - - - g#5 - - -"],
        ["F", "a6 . a6 . g6 . f6 - e6 - f6 . g6 - a6 -"],
        ["G", "b6 . b6 . a6 . g6 - f6 - g6 . a6 - b6 -"],
        ["Am", "c7 - - - b6 - a6 - e6 - a6 - c7 - e7 -"],
        ["E", "d7 - c7 - b6 - g#6 - e6 . e6 . e6 . . ."],
      ],
    },
    // ---- 風格曲（只參考風格與編曲手法，旋律全部原創）----
    ghost: {
      v2: 1,
      name: "幽靈對決・走廊的惡作劇",
      style: "Ghost Fight 風",
      bpm: 172,
      swing: 0.2,
      arpFrom: 99,
      crash: 8,
      ins: {
        lead: { w: "square", cut: 5000, vol: 0.075, oct: 0, stac: 1 },
        bass: { w: "triangle", cut: 1600, vol: 0.13, pat: "R . O . R . O . R . O . R . O ." },
        ct: { w: "square", vol: 0.03, cut: 3000 },
        arp: null,
      },
      kick: [0, 6, 8, 14],
      snare: [4, 12],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ohat: [6, 14],
      bars: [
        ["Gm", "g5 . a#5 . d6 - c6 . a#5 . a5 . a#5 - g5 ."],
        ["Gm", "f#5 . g5 - - - d5 . . . g5 . a#5 . c6 ."],
        ["Eb", "d#6 . d6 . a#5 - g5 . d#6 . d6 . a#5 - g5 ."],
        ["D", "f#5 - a5 - d6 - c6 . a5 . f#5 . d5 - - -"],
        0,
        ["Gm", "f#5 . g5 - - - a#5 . a5 . g5 . d6 - - -"],
        ["C", "e6 . d#6 . e6 - g6 - e6 . c6 . g5 - a#5 -"],
        ["D", "a5 - - - f#5 . a5 . d6 - c6 - a5 - f#5 -"],
        0,
        1,
        2,
        3,
        ["Eb", "g6 . f6 . d#6 - d6 . c6 . a#5 . g5 - d#5 ."],
        ["D", "f#5 . a5 . c6 - d6 . f#6 - - - a6 - - -"],
        ["Gm", "g6 - d6 - a#5 - g5 - d6 - a#5 - g5 - d5 -"],
        ["D", "f#5 - - - a5 - - - d6 . c6 . a5 . f#5 ."],
      ],
    },
    spider: {
      v2: 1,
      name: "蜘蛛之舞・午茶陷阱",
      style: "Spider Dance 風",
      bpm: 170,
      steps: 12,
      arpFrom: 99,
      crash: 4,
      ins: {
        lead: { w: "pluck", cut: 4200, vol: 0.09, oct: 1 },
        bass: { w: "triangle", cut: 1400, vol: 0.13, pat: "R . . O . . R . . O . ." },
        pad: { vol: 0.012, cut: 900 },
      },
      kick: [0, 6, 9],
      snare: [3, 9],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      ohat: [5, 11],
      bars: [
        ["Em", "e5 g5 b5 e6 b5 g5 e5 g5 b5 d#6 - -"],
        ["C", "e6 c6 g5 e5 g5 c6 e6 - g6 f#6 - e6"],
        ["D", "f#6 d6 a5 f#5 a5 d6 f#6 e6 d6 c#6 d6 -"],
        ["B", "d#6 - b5 f#5 b5 d#6 f#6 - - a6 g6 f#6"],
        ["Em", "g6 - e6 b5 e6 g6 b6 a6 g6 f#6 g6 -"],
        ["Am", "e6 - c6 a5 c6 e6 a6 g6 f#6 e6 f#6 -"],
        ["B", "d#6 e6 f#6 g6 f#6 e6 d#6 c6 b5 a5 b5 -"],
        ["Em", "e6 - - b5 - - g5 - - e5 - -"],
        ["C", "g5 - c6 e6 - c6 g6 - e6 c6 - g5"],
        ["D", "a5 - d6 f#6 - d6 a6 - f#6 d6 - a5"],
        ["Em", "b5 - e6 g6 - e6 b6 - g6 e6 - b5"],
        ["B", "a#5 b5 c6 c#6 d6 d#6 e6 f6 f#6 - - -"],
        ["Am", "c7 - b6 a6 - e6 c6 - e6 a6 - c7"],
        ["B", "b6 - a6 f#6 - d#6 b5 - d#6 f#6 - a6"],
        ["Em", "g6 f#6 e6 d#6 e6 f#6 g6 a6 b6 - - -"],
        ["B", "f#6 - - d#6 - - b5 - - f#5 - -"],
      ],
    },
    glamour: {
      v2: 1,
      name: "華麗死鬥・閃光舞台",
      style: "Death by Glamour 風",
      bpm: 184,
      swing: 0.14,
      arpFrom: 99,
      crash: 4,
      ins: {
        lead: { w: "brass", cut: 3000, vol: 0.085, oct: 1 },
        bass: { w: "triangle", cut: 1500, vol: 0.14, pat: "R . T . F . O . R . T . F . T ." },
        pad: { vol: 0.02, cut: 1200, stab: [0, 3, 6, 10, 14] },
      },
      kick: [0, 6, 8, 11, 14],
      snare: [4, 12],
      clap: [4, 12],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ohat: [6, 14],
      bars: [
        ["Cm", "c5 . d#5 . g5 - - a#5 - g5 . d#5 . f5 g5 -"],
        ["Cm", "c6 - - - a#5 . g5 . d#5 - f5 - g5 - - -"],
        ["Ab", "g#5 . c6 . d#6 - - c6 . g#5 . f5 . g#5 - -"],
        ["G", "b5 - - - d6 - - - f6 - d6 - b5 - g5 -"],
        ["Fm", "f5 . g#5 . c6 - - d#6 - c6 . g#5 . a#5 c6 -"],
        ["G", "d6 - - - b5 . g5 . f5 - g5 - b5 - d6 -"],
        ["Cm", "d#6 - d6 - c6 - g5 - d#6 - g6 - c7 - - -"],
        ["G", "b6 . b6 . a#6 . a6 . g#6 . g6 . f#6 . g6 ."],
        ["Ab", "c6 - d#6 - g#6 - - - g6 - f6 - d#6 - c6 -"],
        ["Bb", "d6 - f6 - a#6 - - - a6 - g6 - f6 - d6 -"],
        ["Eb", "d#6 . d#6 . g6 - a#6 - d#7 - - - d7 - a#6 -"],
        ["Cm", "c7 - - - g6 - d#6 - c6 - - - g5 - - -"],
        ["Fm", "f5 . f5 . g#5 . c6 . f6 - - - d#6 - c6 -"],
        ["G", "b5 . b5 . d6 . f6 . b6 - - - a6 - g6 -"],
        ["Cm", "c7 - g6 - d#6 - c6 - g5 - d#5 - c5 - - -"],
        ["G", "g5 . . g5 . . g5 - b5 - d6 - f6 - g6 -"],
      ],
    },
    king: {
      v2: 1,
      name: "王座之前・最後的決意",
      style: "ASGORE 風",
      bpm: 176,
      arpFrom: 0,
      crash: 4,
      ins: {
        lead: { w: "brass", cut: 2400, vol: 0.09, oct: 1 },
        bass: { w: "sawtooth", cut: 750, vol: 0.1, pat: "R R R R R R R R R R R R O R R R" },
        pad: { vol: 0.024, cut: 1000 },
        arp: { vol: 0.013, pat: [0, 1, 2, 1] },
      },
      kick: [0, 2, 4, 8, 10, 12],
      snare: [4, 12],
      tom: [13, 14, 15],
      hat: [0, 2, 4, 6, 8, 10, 12, 14],
      ohat: [2, 10],
      bars: [
        ["Bm", "b4 - - - - - d5 - f#5 - - - - - e5 -"],
        ["G", "d5 - - - - - b4 - g4 - - - b4 - d5 -"],
        ["A", "c#5 - - - e5 - - - a5 - - - g5 - e5 -"],
        ["F#", "f#5 - - - - - - - a#4 - c#5 - f#5 - - -"],
        ["Bm", "b5 - - - - - d6 - f#6 - - - - - e6 -"],
        ["G", "d6 - - - - - b5 - g5 - - - b5 - d6 -"],
        ["Em", "e6 - - - g6 - - - b6 - - - a6 - g6 -"],
        ["F#", "f#6 - - - - - - - - - - - e6 - c#6 -"],
        ["G", "d6 - b5 - g5 - b5 - d6 - g6 - f#6 - e6 -"],
        ["A", "c#6 - a5 - e5 - a5 - c#6 - e6 - a6 - g6 -"],
        ["Bm", "f#6 - - - - - b5 - d6 - f#6 - b6 - - -"],
        ["Bm", "a6 - - - f#6 - - - d6 - - - b5 - - -"],
        ["Em", "g5 - b5 - e6 - - - g6 - - - f#6 - e6 -"],
        ["F#", "f#6 - - - a#5 - - - c#6 - - - f#6 - - -"],
        ["Bm", "b6 - - - - - - - f#6 - d6 - b5 - d6 -"],
        ["F#", "c#6 - - - - - - - a#5 . c#6 . f#6 . a#6 ."],
      ],
    },
    doom: {
      v2: 1,
      name: "終焉審判・最壞的結局",
      style: "Megalovania 風",
      bpm: 152,
      arpFrom: 0,
      crash: 4,
      ins: {
        lead: { w: "square", cut: 6000, vol: 0.08, oct: 1 },
        bass: { w: "sawtooth", cut: 900, vol: 0.1, pat: "R R . O . R O . R . R O . R O R" },
        arp: { vol: 0.014, pat: [0, 2, 1, 2, 0, 3, 1, 2] },
      },
      kick: [0, 3, 6, 8, 11, 14],
      snare: [4, 12],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ohat: [2, 10],
      bars: [
        ["Dm", "d6 . d5 . c6 . a5 . . f5 g5 a5 . c6 d6 ."],
        ["C", "c6 . c5 . a#5 . g5 . . e5 f5 g5 . a#5 c6 ."],
        ["Bb", "a#5 . a#4 . a5 . f5 . . d5 e5 f5 . a5 a#5 ."],
        ["A", "a5 . a4 . g5 . e5 . . c#5 d5 e5 . g5 a5 ."],
        0,
        1,
        2,
        ["A", "a5 . a4 . c#6 . e6 . a6 - - - g6 f6 e6 c#6"],
        ["Dm", "f6 - - - e6 - - - d6 - c6 - a5 - - -"],
        ["C", "e6 - - - d6 - - - c6 - a#5 - g5 - - -"],
        ["Bb", "d6 - f6 - a#6 - - - a6 - f6 - d6 - - -"],
        ["A", "c#6 - e6 - a6 - - - g6 - e6 - c#6 - a5 -"],
        ["Dm", "d7 . d6 . c7 . a6 . . f6 g6 a6 . c7 d7 ."],
        ["C", "c7 . c6 . a#6 . g6 . . e6 f6 g6 . a#6 c7 ."],
        ["Bb", "a#6 . a#5 . a6 . f6 . . d6 e6 f6 . a6 a#6 ."],
        ["A", "a6 . a5 . c#7 . e7 . a6 . e6 . c#6 . a5 ."],
      ],
    },
    // ---- 融合曲 ----
    waltz: {
      v2: 1,
      name: "幽靈與蜘蛛的圓舞曲",
      style: "融合：Ghost Fight × Spider Dance",
      bpm: 166,
      steps: 12,
      arpFrom: 99,
      crash: 4,
      ins: {
        lead: { w: "pluck", cut: 4500, vol: 0.085, oct: 0 },
        ct: { w: "square", vol: 0.035, cut: 3000 },
        bass: { w: "triangle", cut: 1500, vol: 0.13, pat: "R . O R . O R . O R . O" },
      },
      kick: [0, 6, 9],
      snare: [3, 9],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      ohat: [5, 11],
      bars: [
        ["Am", "a5 . c6 e6 . c6 a5 . g#5 a5 . ."],
        ["F", "f5 . a5 c6 . a5 f6 . e6 c6 . ."],
        ["Dm", "d6 . f6 a6 . f6 d6 . c#6 d6 . ."],
        ["E", "g#5 . b5 e6 . d6 c6 b5 a5 g#5 . ."],
        ["Am", "e6 . a6 c7 . a6 e6 . d#6 e6 . ."],
        ["F", "c6 . f6 a6 . f6 c6 . b5 c6 . ."],
        ["Dm", "a5 b5 c6 d6 e6 f6 g#6 . a6 . b6 ."],
        ["E", "c7 . b6 . g#6 . e6 . . . . ."],
        ["C", "g5 - - c6 - - e6 . g6 e6 . c6"],
        ["G", "g5 - - b5 - - d6 . g6 d6 . b5"],
        ["Am", "a5 - - c6 - - e6 . a6 e6 . c6"],
        ["E", "b5 - - g#5 - - e5 . g#5 b5 . e6"],
        ["F", "a6 g6 f6 e6 f6 a6 c7 - - a6 - -"],
        ["G", "b6 a6 g6 f#6 g6 b6 d7 - - b6 - -"],
        ["Am", "c7 . a6 e6 . c6 a5 . c6 e6 . a6"],
        ["E", "g#6 - - e6 - - b5 - - g#5 . ."],
      ],
    },
    throne: {
      v2: 1,
      name: "華麗王座・國王的秀場",
      style: "融合：Death by Glamour × ASGORE",
      bpm: 180,
      swing: 0.1,
      arpFrom: 0,
      crash: 4,
      ins: {
        lead: { w: "brass", cut: 2800, vol: 0.088, oct: 1 },
        bass: { w: "sawtooth", cut: 800, vol: 0.1, pat: "R . R . F . R . O . F . R . T ." },
        pad: { vol: 0.02, cut: 1100, stab: [0, 6, 10] },
        arp: { vol: 0.012, pat: [0, 1, 2, 1] },
      },
      kick: [0, 4, 8, 10, 12],
      snare: [4, 12],
      clap: [12],
      tom: [14, 15],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ohat: [7, 15],
      bars: [
        ["Gm", "g5 - - - a#5 . d6 . g6 - - - f6 . d6 ."],
        ["Eb", "d#6 - - - d6 . a#5 . g5 - - - a#5 . d6 ."],
        ["Cm", "c6 . d#6 . g6 - - - f6 . d#6 . d6 . c6 ."],
        ["D", "d6 - - - f#6 - - - a6 - - - c7 . a6 ."],
        ["Gm", "a#6 - - - a6 . g6 . d6 - - - g6 . a#6 ."],
        ["Eb", "g6 - - - d#6 . c6 . a#5 - - - c6 . d#6 ."],
        ["F", "f6 . a6 . c7 . a6 . f6 . d#6 . d6 . c6 ."],
        ["D", "a5 - - - - - - - d6 . f#6 . a6 . c7 ."],
        ["Eb", "d#7 - - - - - a#6 - g6 - d#6 - a#5 - - -"],
        ["F", "f6 - - - - - c6 - a5 - f5 - c6 - - -"],
        ["Gm", "g6 . g6 . a#6 . d7 - - - c7 a#6 a6 g6 -"],
        ["D", "f#6 - - - a6 - - - d7 - c7 - a6 - f#6 -"],
        ["Cm", "g6 - - - d#6 - - - c6 - g5 - c6 - d#6 -"],
        ["D", "f#6 - - - a6 - - - c7 - a6 - f#6 - d6 -"],
        ["Gm", "g6 - - - d6 - - - a#5 - - - g5 - - -"],
        ["D", "d6 . d6 . f#6 . f#6 . a6 . a6 . d7 - - -"],
      ],
    },
    finale: {
      v2: 1,
      name: "終焉之舞・全員到齊",
      style: "融合：Megalovania × Spider Dance × Ghost Fight",
      bpm: 158,
      arpFrom: 0,
      crash: 4,
      ins: {
        lead: { w: "supersaw", cut: 4800, vol: 0.065, oct: 1 },
        ct: { w: "pluck", vol: 0.04, cut: 3500 },
        bass: { w: "sawtooth", cut: 950, vol: 0.1, pat: "R R . O . R O . R . R O . R O R" },
        arp: { w: "pluck", vol: 0.02, pat: [0, 1, 2, 3, 2, 1, 2, 3] },
      },
      kick: [0, 3, 6, 8, 11, 14],
      snare: [4, 12],
      clap: [12],
      hat: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      ohat: [6, 14],
      bars: [
        ["Em", "e6 . e5 . d6 . b5 . . g5 a5 b5 . d6 e6 ."],
        ["C", "e6 . c5 . d6 . c6 . . g5 a5 c6 . d6 e6 ."],
        ["D", "f#6 . d5 . e6 . d6 . . a5 b5 d6 . e6 f#6 ."],
        ["B", "d#6 . b4 . f#6 . d#6 . b5 a5 g5 f#5 . d#5 f#5 ."],
        0,
        1,
        2,
        ["B", "b5 c6 c#6 d6 d#6 e6 f6 f#6 g6 . a6 . b6 - - -"],
        ["Am", "a6 - - - e6 - c6 - a5 - c6 - e6 - a6 -"],
        ["Em", "g6 - - - e6 - b5 - g5 - b5 - e6 - g6 -"],
        ["C", "e6 - - - c6 - g5 - e5 - g5 - c6 - e6 -"],
        ["B", "f#6 - - - d#6 - b5 - a5 - f#5 - d#5 - b4 -"],
        ["Em", "e7 . e6 . d7 . b6 . . g6 a6 b6 . d7 e7 ."],
        ["C", "e7 . c6 . d7 . c7 . . g6 a6 c7 . d7 e7 ."],
        ["D", "f#7 . d6 . e7 . d7 . . a6 b6 d7 . e7 f#7 ."],
        ["B", "b6 . b5 . a6 . f#6 . d#6 . b5 . a5 . f#5 ."],
      ],
    },
  };
  MUS = { want: null, cur: null, step: 0, next: 0, bus: null, lead: null, on: true, timer: null };

  try {
    MUS.on = localStorage.getItem("xfb_mus") !== "0";
  } catch (_) {}
  PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  BATTLE_SONGS = [
    "battle",
    "peak",
    "ghost",
    "spider",
    "glamour",
    "king",
    "doom",
    "waltz",
    "throne",
    "finale",
  ];
}
