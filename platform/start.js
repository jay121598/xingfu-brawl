import { initViewport } from "./viewport.js";
import { initControls } from "./preferences.js";
import { initPwa } from "./pwa.js";
import { LOCAL } from "../network/config.js";

export function setupPlatform() {
  const fonts = document.getElementById("extraFonts");
  if (fonts) fonts.media = "all";
  const panel = document.querySelector("#mobilePanel");
  const open = (mode) => {
    const controls = mode === "controls";
    document.querySelector("#panelTitle").textContent = controls ? "配置按鍵" : "安裝遊戲";
    document.querySelector("#controlPage").hidden = !controls;
    document.querySelector("#installPage").hidden = controls;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
  };
  panel.querySelector("#closePanel").onclick = () => panel.close();
  panel.onclick = (e) => {
    if (e.target !== panel) return;
    const b = panel.getBoundingClientRect();
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
      panel.close();
  };
  panel.addEventListener("keydown", (e) => e.stopPropagation());
  document.querySelectorAll("[data-controls]").forEach((el) => (el.onclick = () => open("controls")));
  const links = document.createElement("nav");
  links.className = "mLinks";
  links.setAttribute("aria-label", "社群與回報");
  for (const [id, title] of [
    ["formBox", "投稿"],
    ["igBox", "IG"],
  ]) {
    const a = document.getElementById(id).cloneNode(false);
    a.removeAttribute("id");
    a.removeAttribute("class");
    a.textContent = title;
    links.append(a);
  }
  document.getElementById("menu").append(links);
  if (LOCAL) {
    document.querySelector("#olcMenu").setAttribute("data-local", "true");
    document.querySelector("#bOnline small").textContent = "本機練習 · 同瀏覽器分頁";
    document.querySelector("#bShop small").textContent = "本機練習中無法購買";
  }
  const resize = initViewport();
  initControls(panel, resize);
  initPwa(() => open("install"));
}
