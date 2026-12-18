import { voiceLoad } from "./voices.js";
import { musInit } from "./music.js";
export { AU, GAP, SFX, auInit, noise, tone };
// ================= 音效（Web Audio 即時合成，不需要音檔） =================
let AU;

function auInit() {
  if (!AU.ctx) {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      AU.ctx = new C();
      AU.master = AU.ctx.createGain();
      AU.master.gain.value = 0.55;
      const comp = AU.ctx.createDynamicsCompressor();
      AU.master.connect(comp);
      comp.connect(AU.ctx.destination);
      AU.comp = comp;
      musInit();
      const n = AU.ctx.sampleRate,
        b = AU.ctx.createBuffer(1, n, n),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      AU.nb = b;
    } catch (_) {}
    try {
      voiceLoad();
    } catch (_) {}
  }
  if (AU.ctx && AU.ctx.state === "suspended" && !document.hidden) AU.ctx.resume();
}

function auBg(hide) {
  if (!AU.ctx) return;
  try {
    if (hide) {
      if (AU.ctx.state === "running") AU.ctx.suspend().catch(() => {});
      if (navigator.audioSession) navigator.audioSession.type = "auto";
    } else {
      if (navigator.audioSession) navigator.audioSession.type = "playback";
      if (AU.ctx.state !== "running") AU.ctx.resume().catch(() => {});
    }
  } catch (_) {}
}

function tone(o) {
  const c = AU.ctx;
  if (!c || (!o.out && !AU.on)) return;
  const t = (o.t || c.currentTime) + (o.at || 0),
    dur = o.dur || 0.1,
    osc = c.createOscillator(),
    g = c.createGain();
  osc.type = o.type || "square";
  osc.frequency.setValueAtTime(o.f, t);
  if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol || 0.1, t + (o.atk || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g);
  g.connect(o.out || AU.master);
  osc.start(t);
  osc.stop(t + dur + 0.03);
}

function noise(o) {
  const c = AU.ctx;
  if (!c || (!o.out && !AU.on) || !AU.nb) return;
  const t = (o.t || c.currentTime) + (o.at || 0),
    dur = o.dur || 0.1,
    src = c.createBufferSource(),
    fl = c.createBiquadFilter(),
    g = c.createGain();
  src.buffer = AU.nb;
  src.loop = true;
  src.playbackRate.value = o.rate || 1;
  fl.type = o.ft || "bandpass";
  fl.Q.value = o.q || 1;
  fl.frequency.setValueAtTime(o.f || 1000, t);
  if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(o.vol || 0.1, t + (o.atk || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(fl);
  fl.connect(g);
  g.connect(o.out || AU.master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.03);
}

let SFX;

let GAP;
export function initAudioEffects() {
  AU = { ctx: null, master: null, nb: null, on: true, last: {} };

  try {
    AU.on = localStorage.getItem("xfb_sfx") !== "0";
  } catch (_) {}

  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch (_) {}

  ["pointerdown", "keydown", "touchstart", "touchend", "click"].forEach((t) =>
    addEventListener(t, auInit, { capture: true, passive: true }),
  );

  document.addEventListener("visibilitychange", () => auBg(document.hidden));

  addEventListener("pagehide", () => auBg(true));

  addEventListener("pageshow", () => {
    if (!document.hidden) auBg(false);
  });

  addEventListener("blur", () => {
    if (document.hidden) auBg(true);
  });
  SFX = {
    swing: () => noise({ dur: 0.1, vol: 0.13, f: 2600, f2: 700, q: 0.8 }),
    swingBig: () => {
      noise({ dur: 0.18, vol: 0.18, f: 1800, f2: 400, q: 0.7 });
      tone({ f: 180, f2: 90, type: "triangle", dur: 0.15, vol: 0.06 });
    },
    hit: () => {
      tone({ f: 230, f2: 90, dur: 0.07, vol: 0.11 });
      noise({ dur: 0.05, vol: 0.16, f: 3200, q: 0.7 });
    },
    heavy: () => {
      tone({ f: 170, f2: 45, dur: 0.18, vol: 0.18 });
      noise({ dur: 0.16, vol: 0.25, f: 900, f2: 180, q: 0.6 });
    },
    jump: () => tone({ f: 280, f2: 560, dur: 0.09, vol: 0.06 }),
    jump2: () => tone({ f: 420, f2: 900, dur: 0.09, vol: 0.06 }),
    talk: () => {
      for (let i = 0; i < 5; i++)
        tone({ f: 420 + Math.random() * 420, dur: 0.04, vol: 0.05, at: i * 0.05 });
    },
    stun: () => {
      tone({ f: 950, f2: 420, type: "triangle", dur: 0.35, vol: 0.09 });
      tone({ f: 1300, f2: 600, type: "triangle", dur: 0.35, vol: 0.05, at: 0.09 });
    },
    throw: () => tone({ f: 640, f2: 240, type: "triangle", dur: 0.16, vol: 0.08 }),
    boom: () => {
      noise({ dur: 0.4, vol: 0.32, f: 700, f2: 70, q: 0.5, ft: "lowpass" });
      tone({ f: 120, f2: 38, type: "sine", dur: 0.35, vol: 0.28 });
    },
    tele: () => tone({ f: 300, f2: 1900, type: "sawtooth", dur: 0.16, vol: 0.05 }),
    rumble: () => {
      noise({ dur: 0.45, vol: 0.28, f: 260, f2: 110, ft: "lowpass" });
      tone({ f: 72, f2: 48, type: "sawtooth", dur: 0.4, vol: 0.09 });
    },
    water: () => {
      noise({ dur: 1.1, vol: 0.13, f: 1900, f2: 800, q: 0.5, atk: 0.05 });
      noise({ dur: 0.5, vol: 0.08, f: 600, q: 0.8, at: 0.1 });
    },
    domain: () => {
      [262, 330, 392, 523, 659].forEach((f, i) =>
        tone({ f, type: "triangle", dur: 1.4, vol: 0.07, at: i * 0.07, atk: 0.08 }),
      );
      noise({ dur: 0.9, vol: 0.1, f: 300, f2: 3500, q: 0.6, atk: 0.1 });
    },
    summon: () => {
      tone({ f: 200, f2: 900, dur: 0.25, vol: 0.06 });
      tone({ f: 900, f2: 220, dur: 0.25, vol: 0.045, at: 0.12 });
    },
    swap: () => {
      tone({ f: 950, f2: 300, type: "sawtooth", dur: 0.1, vol: 0.06 });
      tone({ f: 300, f2: 950, type: "sawtooth", dur: 0.1, vol: 0.06, at: 0.08 });
    },
    compass: () => {
      for (let i = 0; i < 7; i++) tone({ f: 1500 + i * 60, dur: 0.025, vol: 0.035, at: i * 0.11 });
    },
    dash: () => {
      noise({ dur: 0.35, vol: 0.16, f: 500, f2: 4500, q: 1 });
      tone({ f: 220, f2: 880, type: "sawtooth", dur: 0.3, vol: 0.05 });
    },
    chime: () => {
      tone({ f: 1047, type: "sine", dur: 0.35, vol: 0.06 });
      tone({ f: 1568, type: "sine", dur: 0.35, vol: 0.04, at: 0.06 });
    },
    rootFall: () => tone({ f: 1400, f2: 260, type: "sine", dur: 0.32, vol: 0.06 }),
    rootHit: () => {
      tone({ f: 95, f2: 40, dur: 0.22, vol: 0.2 });
      noise({ dur: 0.16, vol: 0.22, f: 500, ft: "lowpass" });
      tone({ f: 1568, type: "triangle", dur: 0.6, vol: 0.07, at: 0.03 });
      tone({ f: 2093, type: "triangle", dur: 0.5, vol: 0.04, at: 0.05 });
    },
    bang: () => {
      noise({ dur: 0.3, vol: 0.36, f: 2200, f2: 200, q: 0.5 });
      tone({ f: 190, f2: 55, dur: 0.16, vol: 0.15 });
    },
    foam: () => noise({ dur: 0.07, vol: 0.045, f: 2500 + Math.random() * 2500, q: 2.5 }),
    foamHit: () => noise({ dur: 0.04, vol: 0.035, f: 5200, q: 1.5 }),
    rim: () => {
      tone({ f: 200, f2: 120, type: "sine", dur: 0.14, vol: 0.25 });
      noise({ dur: 0.06, vol: 0.15, f: 1800, q: 0.8 });
      tone({ f: 150, f2: 85, type: "sine", dur: 0.18, vol: 0.25, at: 0.2 });
      noise({ dur: 0.06, vol: 0.15, f: 1500, q: 0.8, at: 0.2 });
      noise({ dur: 0.9, vol: 0.22, f: 7000, f2: 5000, ft: "highpass", at: 0.45 });
    },
    ko: () => {
      [523, 392, 330, 262].forEach((f, i) => tone({ f, dur: 0.15, vol: 0.08, at: i * 0.11 }));
    },
    refill: () => {
      [523, 659, 784].forEach((f, i) =>
        tone({ f, type: "triangle", dur: 0.13, vol: 0.07, at: i * 0.07 }),
      );
    },
    coin: () => {
      [988, 1319, 1568].forEach((f, i) =>
        tone({ f, type: "square", dur: 0.07, vol: 0.05, at: i * 0.06 }),
      );
    },
    freeze: () => {
      noise({ dur: 0.5, vol: 0.12, f: 6000, f2: 2500, q: 1.2 });
      [1568, 1175, 880].forEach((f, i) => tone({ f, type: "sine", dur: 0.25, vol: 0.05, at: i * 0.12 }));
    },
    ui: () => tone({ f: 660, f2: 990, dur: 0.06, vol: 0.06 }),
    pause: () => tone({ f: 520, f2: 330, type: "triangle", dur: 0.12, vol: 0.07 }),
    wave: () => {
      noise({ dur: 0.35, vol: 0.18, f: 400, f2: 1800, q: 0.8 });
      tone({ f: 180, f2: 120, type: "sawtooth", dur: 0.3, vol: 0.08 });
      tone({ f: 260, f2: 200, type: "square", dur: 0.18, vol: 0.06, at: 0.02 });
    },
    slash: () => {
      noise({ dur: 0.08, vol: 0.15, f: 6000, f2: 2500, q: 2 });
      tone({ f: 2400, f2: 1800, type: "triangle", dur: 0.12, vol: 0.04 });
    },
    stamp: () => {
      tone({ f: 110, f2: 60, dur: 0.12, vol: 0.2 });
      noise({ dur: 0.08, vol: 0.2, f: 800, ft: "lowpass" });
      tone({ f: 880, f2: 440, type: "square", dur: 0.15, vol: 0.05, at: 0.05 });
    },
    paper: () => {
      noise({ dur: 0.18, vol: 0.15, f: 3500, f2: 1500, q: 0.8 });
      tone({ f: 660, f2: 330, type: "square", dur: 0.25, vol: 0.06, at: 0.05 });
    },
    smash: () => {
      noise({ dur: 0.12, vol: 0.2, f: 5000, f2: 1500, q: 1 });
      tone({ f: 1800, f2: 600, type: "square", dur: 0.08, vol: 0.06 });
    },
    pong: () => {
      tone({ f: 1700, f2: 1500, type: "sine", dur: 0.05, vol: 0.12 });
      tone({ f: 900, type: "square", dur: 0.02, vol: 0.04 });
    },
    bounce: () => {
      tone({ f: 140, f2: 70, type: "sine", dur: 0.12, vol: 0.22 });
      noise({ dur: 0.05, vol: 0.12, f: 600, ft: "lowpass" });
    },
    whistle: () => {
      for (let i = 0; i < 6; i++)
        tone({ f: 2600 + (i % 2) * 180, type: "sine", dur: 0.06, vol: 0.09, at: i * 0.06 });
      tone({ f: 2700, type: "sine", dur: 0.5, vol: 0.08, at: 0.4 });
    },
    splash: () => {
      noise({ dur: 0.3, vol: 0.18, f: 1500, f2: 500, q: 0.6 });
      noise({ dur: 0.15, vol: 0.1, f: 4000, q: 1, at: 0.03 });
    },
    tsunami: () => {
      noise({ dur: 1, vol: 0.28, f: 300, f2: 1200, q: 0.5, atk: 0.1 });
      tone({ f: 80, f2: 50, type: "sine", dur: 0.8, vol: 0.2 });
    },
    gavel: () => {
      tone({ f: 320, f2: 160, type: "square", dur: 0.08, vol: 0.18 });
      noise({ dur: 0.1, vol: 0.3, f: 900, ft: "lowpass" });
      tone({ f: 90, f2: 50, type: "sine", dur: 0.2, vol: 0.25 });
    },
    cutIn: () => {
      noise({ f: 4000, f2: 600, dur: 0.35, vol: 0.18, ft: "bandpass" });
      tone({ f: 180, f2: 900, type: "sawtooth", dur: 0.28, vol: 0.09 });
      tone({ f: 90, f2: 40, type: "sine", dur: 0.4, vol: 0.3, at: 0.05 });
    },
    courtOpen: () => {
      [220, 262, 330, 220].forEach((f, i) =>
        tone({ f, type: "triangle", dur: 0.5, vol: 0.08, at: i * 0.18, atk: 0.05 }),
      );
    },
    verdict: () => {
      [294, 277, 262, 247].forEach((f, i) =>
        tone({ f, type: "square", dur: 0.25, vol: 0.07, at: i * 0.12 }),
      );
      tone({ f: 110, type: "sawtooth", dur: 0.8, vol: 0.08, at: 0.5 });
    },
    doom: () => {
      [147, 139, 131].forEach((f, i) => tone({ f, type: "sawtooth", dur: 0.5, vol: 0.1, at: i * 0.3 }));
      noise({ dur: 1.2, vol: 0.15, f: 200, ft: "lowpass", at: 0.1 });
    },
    pillar: () => {
      noise({ dur: 0.25, vol: 0.22, f: 300, f2: 120, ft: "lowpass" });
      tone({ f: 1047, type: "triangle", dur: 0.25, vol: 0.04, at: 0.05 });
    },
    hand: () => {
      noise({ dur: 0.4, vol: 0.12, f: 300, f2: 2000, q: 0.6 });
      tone({ f: 500, f2: 900, type: "sine", dur: 0.35, vol: 0.05 });
    },
    buzz: () => tone({ f: 140 + Math.random() * 60, type: "sawtooth", dur: 0.12, vol: 0.03 }),
    bell: () => {
      [659, 523, 587, 392, 392, 587, 659, 523].forEach((f, i) => {
        tone({ f, type: "sine", dur: 0.55, vol: 0.09, at: i * 0.22 });
        tone({ f: f * 2.76, type: "sine", dur: 0.25, vol: 0.02, at: i * 0.22 });
      });
    },
  };
  GAP = { hit: 0.03, foam: 0.035, foamHit: 0.05, swing: 0.04, talk: 0.12, buzz: 0.12 };
}
