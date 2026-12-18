import { session } from "../session.js";
import { CHARS } from "../game/characters.js";
import { LOCAL } from "../network/config.js";
import { ME, lsGet, lsSet, sbInit } from "../network/account.js";
export { UNL, selOK, unlSync, unlockChar, unlocked };
// ===================== 故事模式・貓娘・解鎖 =====================
// ---------- 解鎖 ----------
let UNL;

function unlocked(c) {
  return !!(c && c.ok && c.id !== "maoniang");
}

function selOK() {
  return unlocked(CHARS[session.selChar])
    ? session.selChar
    : Math.max(
        0,
        CHARS.findIndex((c) => unlocked(c)),
      );
}

function unlockChar(id) {
  if (UNL.set.has(id)) return false;
  UNL.set.add(id);
  lsSet("xfb_unlock", [...UNL.set]);
  if (ME && !LOCAL)
    sbInit()
      .then((sb) => sb.rpc("xfb_unlock", { cid: id }))
      .catch(() => {});
  return true;
}

function unlSync(list) {
  if (!Array.isArray(list)) return;
  let ch = false;
  for (const id of list)
    if (!UNL.set.has(id)) {
      UNL.set.add(id);
      ch = true;
    }
  if (ch) lsSet("xfb_unlock", [...UNL.set]);
  if (!LOCAL)
    for (const id of UNL.set)
      if (!list.includes(id))
        sbInit()
          .then((sb) => sb.rpc("xfb_unlock", { cid: id }))
          .catch(() => {});
}
export function initStoryUnlocks() {
  UNL = { def: ["maoniang", "guangshun", "shishi"], set: new Set(lsGet("xfb_unlock", [])) };
}
