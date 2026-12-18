export function initTaps() {
  {
    let T0 = null;
    const SEL =
      "button,a[href],[data-c],[data-m],[data-a],[data-k2],.card,.chc,.fbox,.chip,.seat,.si,.ttab";
    document.addEventListener(
      "touchstart",
      (e) => {
        T0 = null;
        if (e.touches.length !== 1) return;
        const tg = e.target;
        if (!tg || !tg.closest) return;
        if (tg.closest("#ctrl,#pad,#dlg,input,textarea,select,label,[contenteditable]")) return;
        const el = tg.closest(SEL);
        if (!el || el.disabled) return;
        const t = e.touches[0];
        T0 = { el, x: t.clientX, y: t.clientY, at: performance.now() };
      },
      { capture: true, passive: true },
    );
    document.addEventListener(
      "touchmove",
      (e) => {
        if (!T0) return;
        const t = e.touches[0];
        if (t && Math.hypot(t.clientX - T0.x, t.clientY - T0.y) > 12) T0 = null;
      },
      { capture: true, passive: true },
    );
    document.addEventListener(
      "touchcancel",
      () => {
        T0 = null;
      },
      { capture: true, passive: true },
    );
    document.addEventListener(
      "touchend",
      (e) => {
        const S = T0;
        T0 = null;
        if (!S || e.touches.length) return;
        const t = e.changedTouches[0];
        if (!t || Math.hypot(t.clientX - S.x, t.clientY - S.y) > 12 || performance.now() - S.at > 900)
          return;
        const el = S.el;
        if (!el.isConnected || el.disabled) return;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.pointerEvents === "none") return;
        if (!e.cancelable) return;
        e.preventDefault();
        el.click();
      },
      { capture: false, passive: false },
    );
  }
}
