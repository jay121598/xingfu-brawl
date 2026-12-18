import { $ } from "../engine/base.js";
export { toast };
// ===== 全螢幕 =====
let FS;

let toastT;

function toast(t) {
  const e = $("#toast");
  e.textContent = t;
  e.classList.remove("show");
  void e.offsetWidth;
  e.classList.add("show");
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove("show"), 3800);
}

function fsLabel() {
  const t = '<span>全螢幕</span><i class="sw' + (FS.on() ? " on" : "") + '"></i>';
  ["#bFs", "#bFs2"].forEach((q) => {
    const b = $(q);
    if (b) b.innerHTML = t;
  });
}

function fsToggle() {
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    FS.exit();
    return;
  }
  if (FS.on()) {
    toast("已經是全螢幕（從主畫面開啟）");
    return;
  }
  if (!FS.can()) {
    document.dispatchEvent(new Event("arena:install"));
    return;
  }
  FS.enter().catch(() => document.dispatchEvent(new Event("arena:install")));
}
export function initScreensFullscreen() {
  FS = {
    el: document.documentElement,
    can() {
      const d = this.el;
      return !!(d.requestFullscreen || d.webkitRequestFullscreen);
    },
    on() {
      return (
        !!(document.fullscreenElement || document.webkitFullscreenElement) ||
        matchMedia("(display-mode: fullscreen),(display-mode: standalone)").matches ||
        navigator.standalone === true
      );
    },
    enter() {
      const d = this.el,
        f = d.requestFullscreen || d.webkitRequestFullscreen;
      if (!f) return Promise.reject();
      let r;
      try {
        r = f.call(d, { navigationUI: "hide" });
      } catch (e) {
        return Promise.reject(e);
      }
      return Promise.resolve(r).then(() => {
        try {
          screen.orientation &&
            screen.orientation.lock &&
            screen.orientation.lock("landscape").catch(() => {});
        } catch (_) {}
      });
    },
    exit() {
      const f = document.exitFullscreen || document.webkitExitFullscreen;
      if (f && (document.fullscreenElement || document.webkitFullscreenElement))
        try {
          Promise.resolve(f.call(document)).catch(() => {});
        } catch (_) {}
    },
  };
  toastT = 0;

  ["fullscreenchange", "webkitfullscreenchange"].forEach((ev) =>
    document.addEventListener(ev, () => {
      fsLabel();
      setTimeout(() => dispatchEvent(new Event("resize")), 60);
    }),
  );

  $("#bFs").onclick = fsToggle;

  $("#bFs2").onclick = fsToggle;

  fsLabel();
}
