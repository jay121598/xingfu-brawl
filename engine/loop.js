import { session } from "../session.js";
import { $ } from "./base.js";
import { NET } from "../network/session.js";
import { EN_MAX } from "../game/skills.js";
import { update } from "../game/simulation.js";
import { render } from "../graphics/scene.js";
import { sceneUpdate } from "../story/dialogue.js";
import { clientFrame, hostAfterUpdate } from "../network/match.js";
import { cdTick, netAbort } from "../screens/results.js";
import { ABORT_AFTER, remainingSeconds, resumeClock, silenceSeconds } from "../network/clock.js";
export { ctrlEl, s2t, wakeLoop };
// 冷卻顯示
let sBtns;

let s2t;

let ctrlEl;

let cdNodes;

function setMeter(node, key, value) {
  if (node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
}

function updButtons() {
  const p = session.G.player;
  if (!p || !p.char) return;
  (session.G.used ??= new Set()).add(p.char.id);
  const cv2 = session.G.court ? "hidden" : "";
  if (ctrlEl.style.visibility !== cv2) ctrlEl.style.visibility = cv2;
  {
    const b4 = sBtns[4],
      ek = Math.min(1, (p.en || 0) / EN_MAX),
      full = ek >= 1;
    setMeter(b4, "--e", ek.toFixed(2));
    if (b4.classList.contains("full") !== full) b4.classList.toggle("full", full);
    const n4 = cdNodes[4],
      t4 = full ? "" : Math.floor(ek * 100) + "%";
    if (n4.dataset.t !== t4) {
      n4.dataset.t = t4;
      n4.textContent = t4;
    }
  }
  for (let i = 1; i < 4; i++) {
    const b = sBtns[i],
      c = p.cd[i],
      k = c > 0 ? Math.min(1, c / (i === 2 && c <= 1.5 && session.G.domain ? 1.5 : p.char.cd[i])) : 0;
    setMeter(b, "--p", (Math.ceil(k * 40) / 40).toFixed(3));
    const n = cdNodes[i];
    const s = c > 0 ? (c < 1 ? c.toFixed(1) : Math.ceil(c) + "") : "";
    if (n.textContent !== s) n.textContent = s;
    if (b.classList.contains("cd") !== c > 0) b.classList.toggle("cd", c > 0);
  }
  for (const i of [1, 4]) {
    const label = document.getElementById("s" + i + "t");
    if (label.textContent !== p.char.btn[i - 1]) label.textContent = p.char.btn[i - 1];
  }
  const sw =
    session.G.domain && !session.G.domain.closing && session.G.domain.owner === p
      ? "換位"
      : p.char.btn[1];
  if (s2t.textContent !== sw) s2t.textContent = sw;
  const s3l =
    p.char.id === "guangshun" && session.G.pool && !session.G.pool.closing && p.inWater
      ? "衝刺"
      : p.char.btn[2];
  const s3e = document.getElementById("s3t");
  if (s3e.textContent !== s3l) s3e.textContent = s3l;
}

let scheduled;

let lastDraw;

function wakeLoop() {
  if (scheduled || document.hidden) return;
  scheduled = true;
  requestAnimationFrame(loop);
}

function checkConnection(online, now) {
  const clock = online.clock;
  if (NET.role === "host") {
    if (!online.over && now - clock.lastFrame >= ABORT_AFTER) {
      netAbort("房主暫離逾時，對戰中止");
      return false;
    }
    clock.lastFrame = now;
    return true;
  }
  const left = silenceSeconds(clock, NET.snapAt, now);
  const notice = $("#hostNotice");
  if (left === 0) {
    netAbort("未收到房主的對戰資料，對戰中止");
    return false;
  }
  if (left !== null) {
    const message = "房主暫離或連線中斷，" + left + " 秒後中止對戰";
    if (notice.textContent !== message) notice.textContent = message;
    notice.hidden = false;
    return false;
  }
  if (!notice.hidden) notice.hidden = true;
  return true;
}

function loop(now) {
  scheduled = false;
  if (
    document.hidden ||
    !session.G ||
    (session.state !== "play" && session.state !== "scene") ||
    (session.G.paused && !session.G.online)
  ) {
    lastDraw = 0;
    return;
  }
  wakeLoop();
  const interval = 1000 / (document.documentElement.dataset.power === "eco" ? 30 : 60);
  const dt = Math.min(0.1, Math.max(0, (now - session.last) / 1000));
  session.last = now;

  const online = session.G.online;
  if (online && !checkConnection(online, now)) return;
  if (session.state === "play" && session.G && session.G.cd > 0 && !session.G.paused) {
    // Include dropped frames in the online countdown, without advancing offline games in the background.
    const remaining = online ? Math.max(0, (online.clock.startAt - now) / 1000) : 0;
    cdTick(online ? Math.max(0, session.G.cd - remaining) : dt);
  } else if (session.state === "play" && session.G && NET.role === "client") {
    clientFrame(dt);
    updButtons();
  } else if (session.state === "play" && session.G && !session.G.paused) {
    if (online && !online.over) online.time = remainingSeconds(online.clock, now);
    session.acc += dt;
    let n = 0;
    while (session.acc >= 1 / 60 && n < 5) {
      update(1 / 60);
      if (NET.role === "host") hostAfterUpdate();
      session.acc -= 1 / 60;
      n++;
    }
    if (n >= 5) session.acc %= 1 / 60;
    updButtons();
  } else if (session.state === "scene" && session.G) sceneUpdate(dt);
  if (session.G && (!lastDraw || now - lastDraw >= interval - 0.6)) {
    render();
    lastDraw = now - (lastDraw && now - lastDraw < interval * 2 ? now - lastDraw - interval : 0);
  }
}
export function initEngineLoop() {
  sBtns = [null, $("#s1"), $("#s2"), $("#s3"), $("#s4")];
  s2t = $("#s2t");

  {
    const fitLbl = (sp) => {
      const n = [...sp.textContent].length;
      sp.classList.toggle("l3", n === 3);
      sp.classList.toggle("l4", n >= 4);
    };
    document.querySelectorAll("#ctrl .b span").forEach((sp) => {
      fitLbl(sp);
      new MutationObserver(() => fitLbl(sp)).observe(sp, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    });
  }
  ctrlEl = document.getElementById("ctrl");
  cdNodes = sBtns.map((b) => b?.querySelector(".cdn"));
  session.last = performance.now();
  session.acc = 0;
  scheduled = false;
  lastDraw = 0;

  document.addEventListener("visibilitychange", () => {
    const now = performance.now();
    const clock = session.G?.online?.clock;
    if (clock && session.state === "play") {
      if (document.hidden) clock.hiddenAt ??= now;
      else resumeClock(clock, now, NET.role === "host");
    }
    session.last = now;
    lastDraw = 0;
    wakeLoop();
  });
}
