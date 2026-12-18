// Wire format v1. Each packet stands alone, even after loss or a switch to relay.
// Only omit known fighter values. Extra skill fields and non-default values still travel.
const defaults = Object.freeze({
  vx: 0,
  vy: 0,
  onGround: true,
  jumps: 2,
  stun: 0,
  kbT: 0,
  hurt: 0,
  cast: 0,
  castType: 0,
  en: 0,
  ultLock: 0,
  rootT: 0,
  foamT: 0,
  weakT: 0,
  essay: null,
  silenceT: 0,
  pinT: 0,
  jailT: 0,
  channel: null,
  pp: null,
  swimD: null,
  smash: null,
  inWater: false,
  ppSwing: 0,
  koT: 0,
  punchT: 0,
  atkCd: 1,
  dash: null,
  atkT: 0,
  atkDur: 0,
  combo: 0,
  comboWin: 0,
  queued: false,
  walkT: 0,
  dmgMul: 1,
  isClone: false,
  alive: true,
});
const keys = Object.keys(defaults);

export function unpackFighter(f) {
  if (f._base !== 1) return f;
  const fields = { ...defaults, ...f };
  delete fields._base;
  return fields;
}

const SER_SKIP = new Set([
  "_s",
  "_bx",
  "_by",
  "enMsg",
  "char",
  "pal",
  "hitSet",
  "hit",
  "hitCd",
  "dmgFrom",
  "ai",
  "_sw",
  "_fw",
  "silMsg",
  "_px",
  "_py",
  "_tx",
  "_ty",
]);

export function ser(v, top = false, compact = false) {
  if (v == null) return v;
  const t = typeof v;
  if (t === "number") return Math.round(v * 100) / 100;
  if (t !== "object") return t === "function" ? undefined : v;
  if (v instanceof Set || v instanceof Map) return undefined;
  if (Array.isArray(v)) return v.map((x) => ser(x));
  if (!top && v.kind && v.team != null && v.id) return { $f: v.id };
  const pack = compact && keys.every((k) => v[k] !== undefined);
  const o = pack ? { _base: 1 } : {};
  for (const k in v) {
    if (SER_SKIP.has(k) || (pack && defaults[k] === v[k])) continue;
    const s = ser(v[k]);
    if (s !== undefined) o[k] = s;
  }
  return o;
}
