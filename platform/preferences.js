import { initLayout } from "./layout.js";

const key = "xfb.mobile.v1";
const defaults = { side: "right", size: "regular", opacity: 85, power: "normal" };
export function initControls(panel, resize) {
  const root = document.documentElement;
  const fields = Object.keys(defaults).map((n) => panel.querySelector("#" + n));
  function apply() {
    const settings = Object.fromEntries(fields.map((f) => [f.id, f.value]));
    const { side, size, opacity, power } = settings;
    Object.assign(root.dataset, { side, size, power });
    root.style.setProperty("--button-alpha", Number(opacity) / 100);
    panel.querySelector("#alpha").value = opacity + "%";
    try {
      localStorage.setItem(key, JSON.stringify(settings));
    } catch {}
    resize();
  }
  function load(data) {
    for (const f of fields) {
      f.value = data?.[f.id] ?? defaults[f.id];
      if (f.value === "") f.value = defaults[f.id];
    }
    apply();
  }
  for (const f of fields) f.addEventListener("input", apply);
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(key));
  } catch {}
  load(saved);
  const resetLayout = initLayout(panel);
  panel.querySelector("#resetControls").onclick = () => {
    resetLayout();
    load(defaults);
  };
  panel.querySelector("#saveControls").onclick = () => panel.close();
}
