import { inputReset } from "../engine/input.js";

const key = "xfb_ctrl_lay";
const defaults = () => ({ sc: 1, pos: {} });

export function initLayout(panel) {
  const ctrl = document.getElementById("ctrl");
  const bar = document.getElementById("layBar");
  const opacity = panel.querySelector("#opacity");
  const scale = bar.querySelector("#laySc");
  const alpha = bar.querySelector("#layOp");
  const buttons = [...ctrl.querySelectorAll("#pad,.b")];
  let layout = defaults(),
    drag = null;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved?.pos && typeof saved.pos === "object") {
      layout.pos = saved.pos;
      layout.sc = Math.min(1.4, Math.max(0.7, Number(saved.sc) || 1));
    }
  } catch {}

  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(layout));
    } catch {}
  }
  // Store fractions of the available play area so rotation keeps buttons reachable.
  function place(el, dx, dy, area) {
    el.style.translate = "";
    el.style.scale = layout.sc === 1 ? "" : String(layout.sc);
    const r = el.getBoundingClientRect();
    const x = Math.min(area.right - r.right, Math.max(area.left - r.left, dx));
    const y = Math.min(area.bottom - r.bottom, Math.max(area.top - r.top, dy));
    el.style.translate = x || y ? Math.round(x) + "px " + Math.round(y) + "px" : "";
    return [x / area.width, y / area.height];
  }
  function apply() {
    const area = ctrl.getBoundingClientRect();
    if (!area.width || !area.height) return;
    for (const el of buttons) {
      const p = layout.pos[el.id];
      place(el, (p?.[0] || 0) * area.width, (p?.[1] || 0) * area.height, area);
    }
  }
  new ResizeObserver(apply).observe(ctrl);
  window.addEventListener("arena:resize", apply);
  function reset() {
    layout = defaults();
    scale.value = 1;
    save();
    apply();
  }
  panel.querySelector("#bLay").onclick = () => {
    inputReset();
    panel.close();
    ctrl.classList.add("edit");
    bar.classList.add("show");
    alpha.value = opacity.value;
    scale.value = layout.sc;
    apply();
  };
  alpha.oninput = () => {
    opacity.value = alpha.value;
    opacity.dispatchEvent(new Event("input"));
  };
  scale.oninput = () => {
    layout.sc = Number(scale.value);
    apply();
  };
  bar.querySelector("#layReset").onclick = () => {
    alpha.value = 85;
    alpha.oninput();
    reset();
  };
  function finish() {
    if (!ctrl.classList.contains("edit")) return;
    drag?.el.classList.remove("drag");
    drag = null;
    save();
    ctrl.classList.remove("edit");
    bar.classList.remove("show");
    inputReset();
  }
  bar.querySelector("#layDone").onclick = finish;
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") finish();
  });
  ctrl.addEventListener(
    "pointerdown",
    (e) => {
      if (!ctrl.classList.contains("edit")) return;
      e.preventDefault();
      e.stopPropagation();
      const el = e.target.closest("#pad,.b");
      if (!el || drag) return;
      const [x, y] = getComputedStyle(el).translate.split(" ").map(parseFloat);
      drag = { el, id: e.pointerId, x: e.clientX - (x || 0), y: e.clientY - (y || 0) };
      el.classList.add("drag");
      el.setPointerCapture(e.pointerId);
    },
    true,
  );
  ctrl.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    layout.pos[drag.el.id] = place(
      drag.el,
      e.clientX - drag.x,
      e.clientY - drag.y,
      ctrl.getBoundingClientRect(),
    );
  });
  ctrl.addEventListener("lostpointercapture", (e) => {
    if (drag?.id !== e.pointerId) return;
    drag.el.classList.remove("drag");
    drag = null;
  });
  return reset;
}
