import { session } from "../session.js";
import { AU, GAP, SFX } from "./effects.js";
import { MUS, musVol } from "./music.js";
import { NET } from "../network/session.js";
export { sfx, voiceLoad, voicePlay };
// ---------- 角色配音（主機呼叫 sfx 時會同步給全場） ----------
let VOICE;

let VBUF;

let VSRC;

function voiceLoad() {
  if (!AU.ctx || !AU.on || voiceLoad.busy) return;
  voiceLoad.busy = true;
  const files = Object.entries(VOICE).filter(([key]) => !VBUF[key]);
  const next = async () => {
    while (files.length) {
      const [key, url] = files.shift();
      try {
        const response = await fetch(url);
        if (response.ok) VBUF[key] = await AU.ctx.decodeAudioData(await response.arrayBuffer());
      } catch {
        /* a missing clip must not interrupt gameplay */
      }
    }
  };
  Promise.all([next(), next()]).finally(() => (voiceLoad.busy = false));
}

function voicePlay(k) {
  if (!AU.ctx || !AU.on) return;
  voiceLoad();
  const b = VBUF[k];
  if (!b) return;
  try {
    if (VSRC[k]) VSRC[k].stop();
  } catch (_) {}
  try {
    const s = AU.ctx.createBufferSource(),
      g = AU.ctx.createGain();
    g.gain.value = 1.8;
    s.buffer = b;
    s.connect(g);
    g.connect(AU.master);
    s.start();
    VSRC[k] = s;
    if (MUS.bus) {
      const t = AU.ctx.currentTime,
        v = musVol();
      MUS.bus.gain.cancelScheduledValues(t);
      MUS.bus.gain.setValueAtTime(MUS.bus.gain.value, t);
      MUS.bus.gain.linearRampToValueAtTime(v * 0.35, t + 0.08);
      MUS.bus.gain.setValueAtTime(v * 0.35, t + b.duration);
      MUS.bus.gain.linearRampToValueAtTime(v, t + b.duration + 0.4);
    }
  } catch (_) {}
}

function sfx(n) {
  if (NET.role === "host" && session.state === "play" && NET.sndq.length < 40) NET.sndq.push(n);
  if (!AU.ctx || !AU.on) return;
  const now = performance.now() / 1000,
    g = GAP[n] || 0;
  if (g && AU.last[n] && now - AU.last[n] < g) return;
  AU.last[n] = now;
  try {
    SFX[n]();
  } catch (_) {}
}
export function initAudioVoices() {
  VOICE = {
    cc_ult: "./assets/voice/cc_ult.mp3",
    cc_atk: "./assets/voice/cc_atk.mp3",
    gs_ult: "./assets/voice/gs_ult.mp3",
    yz_open: "./assets/voice/yz_open.mp3",
    yz_late: "./assets/voice/yz_late.mp3",
    yz_tui: "./assets/voice/yz_tui.mp3",
    yz_ult: "./assets/voice/yz_ult.mp3",
  };
  VBUF = {};
  VSRC = {};

  for (const k in VOICE) SFX[k] = () => voicePlay(k);
}
