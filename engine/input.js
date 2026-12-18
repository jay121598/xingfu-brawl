import { session } from "../session.js";
import { $ } from "./base.js";
import { setPause } from "../screens/menu.js";
export { inputReset, kb, latch, playerIntent, touch };
// ================= 輸入 =================
let kb;

let touch;

let latch;

let KEYMAP;

let BTNS;

let pad;

let padPtr;

let knob;

function padUpd() {
  const rc = pad.getBoundingClientRect(),
    mid = rc.left + rc.width / 2,
    dz = rc.width * 0.08;
  let l = 0,
    r = 0,
    kx = null;
  for (const P of padPtr.values()) {
    if (P.x < mid - dz) l = 1;
    else if (P.x > mid + dz) r = 1;
    kx = P.x;
  }
  touch.left = l && !r ? 1 : 0;
  touch.right = r && !l ? 1 : 0;
  pad.children[0].classList.toggle("on", !!touch.left);
  pad.children[1].classList.toggle("on", !!touch.right);
  if (kx == null) {
    knob.style.transform = "translateX(-50%)";
    pad.classList.remove("act");
  } else {
    const off = Math.max(
      -rc.width / 2 + rc.height * 0.4,
      Math.min(rc.width / 2 - rc.height * 0.4, kx - mid),
    );
    knob.style.transform = "translateX(calc(-50% + " + off + "px))";
    pad.classList.add("act");
  }
}
// ---- 防卡鍵：放開訊號遺失時自動修正 ----
function inputReset() {
  for (const k in kb) kb[k] = 0;
  for (const k in touch) touch[k] = 0;
  for (const k in latch) latch[k] = 0;
  padPtr.clear();
  padUpd();
  for (const B of BTNS) {
    B.ids.clear();
    B.b.classList.remove("on");
  }
}

let liveT;
// 螢幕上實際還在的手指
function touchSync(list) {
  liveT = [];
  for (const t of list) liveT.push({ x: t.clientX, y: t.clientY });
  const near = (x, y, r) => liveT.some((t) => Math.abs(t.x - x) < r && Math.abs(t.y - y) < r);
  let ch = false;
  for (const [id, P] of padPtr)
    if (P.t !== "mouse" && !near(P.x, P.y, 90)) {
      padPtr.delete(id);
      ch = true;
    }
  if (ch) padUpd();
  for (const B of BTNS) {
    for (const [id, P] of B.ids) if (P.t !== "mouse" && !near(P.x, P.y, 90)) B.ids.delete(id);
    if (!B.ids.size && touch[B.k]) {
      touch[B.k] = 0;
      B.b.classList.remove("on");
    }
  }
}

function playerIntent() {
  const it = {
    mx: (kb.right || touch.right ? 1 : 0) - (kb.left || touch.left ? 1 : 0),
    jump: !!latch.jump,
    atk: !!latch.atk || !!(kb.atk || touch.atk),
    s: [0, !!latch.s1, !!latch.s2, !!latch.s3, !!latch.s4],
    h3: !!(kb.s3 || touch.s3),
    h2: !!(kb.s2 || touch.s2),
  };
  for (const k in latch) latch[k] = 0;
  return it;
}
export function initEngineInput() {
  kb = {};
  touch = {};
  latch = {};
  KEYMAP = {
    KeyA: "left",
    ArrowLeft: "left",
    KeyD: "right",
    ArrowRight: "right",
    KeyW: "jump",
    ArrowUp: "jump",
    Space: "jump",
    KeyJ: "atk",
    KeyK: "s1",
    KeyL: "s2",
    KeyU: "s3",
    KeyI: "s4",
  };

  addEventListener("keydown", (e) => {
    if (e.defaultPrevented || document.querySelector("#ctrl.edit")) return;
    if (
      e.target?.matches("input,textarea,select,[contenteditable]") ||
      document.querySelector("dialog[open]")
    )
      return;
    if (
      (e.code === "Space" || e.code === "Enter") &&
      e.target?.matches("button") &&
      e.target.getClientRects().length
    )
      return;
    const k = KEYMAP[e.code];
    if (k) {
      if (!kb[k]) latch[k] = 1;
      kb[k] = 1;
      e.preventDefault();
    }
    if ((e.code === "Escape" || e.code === "KeyP") && session.G && session.state === "play")
      setPause(!document.querySelector("#pause.show"));
  });

  addEventListener("keyup", (e) => {
    const k = KEYMAP[e.code];
    if (k) kb[k] = 0;
    if (e.key === "Meta" || e.key === "OS") for (const q in kb) kb[q] = 0;
  });
  BTNS = [];

  document.querySelectorAll("#ctrl [data-k]").forEach((b) => {
    const k = b.dataset.k;
    const ids = new Map();
    BTNS.push({ b, k, ids });
    const down = (e) => {
      e.preventDefault();
      ids.set(e.pointerId, { t: e.pointerType, x: e.clientX, y: e.clientY });
      try {
        b.setPointerCapture(e.pointerId);
      } catch (_) {}
      if (!touch[k]) latch[k] = 1;
      touch[k] = 1;
      b.classList.add("on");
    };
    const up = (e) => {
      ids.delete(e.pointerId);
      if (!ids.size) {
        touch[k] = 0;
        b.classList.remove("on");
      }
    };
    b.addEventListener("pointermove", (e) => {
      const P = ids.get(e.pointerId);
      if (P) {
        P.x = e.clientX;
        P.y = e.clientY;
      }
    });
    b.addEventListener("pointerdown", down);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) => b.addEventListener(t, up));
  });
  pad = $("#pad");
  padPtr = new Map();
  knob = pad.querySelector(".knob");

  pad.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    try {
      pad.setPointerCapture(e.pointerId);
    } catch (_) {}
    padPtr.set(e.pointerId, { x: e.clientX, y: e.clientY, y0: e.clientY, t: e.pointerType, up: false });
    padUpd();
  });

  pad.addEventListener("pointermove", (e) => {
    const P = padPtr.get(e.pointerId);
    if (!P) return;
    P.x = e.clientX;
    P.y = e.clientY;
    padUpd();
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach((t) =>
    pad.addEventListener(t, (e) => {
      padPtr.delete(e.pointerId);
      padUpd();
    }),
  );
  liveT = null;

  ["touchstart", "touchend", "touchcancel"].forEach((t) =>
    document.addEventListener(t, (e) => touchSync(e.touches), { capture: true, passive: true }),
  );

  document.addEventListener(
    "touchmove",
    (e) => {
      if (padPtr.size || BTNS.some((B) => B.ids.size)) touchSync(e.touches);
    },
    { capture: true, passive: true },
  );

  addEventListener("blur", inputReset);

  addEventListener("pagehide", inputReset);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) inputReset();
  });

  addEventListener("contextmenu", (e) => {
    if (e.target.closest && e.target.closest("#ctrl")) e.preventDefault();
  });
}
