// Safari's visible height can change without a document resize (address bar or keyboard).
export function initViewport() {
  const root = document.documentElement,
    vv = window.visualViewport;
  const canvas = document.querySelector("#game");
  const probe = document.createElement("span");
  probe.id = "safeMeasure";
  probe.setAttribute("aria-hidden", "true");
  document.body.append(probe);
  let scheduled = false,
    last = "";
  const set = (name, v) => root.style.setProperty(name, Math.round(v) + "px");
  function layout() {
    scheduled = false;
    const vvActive = vv && vv.width > 0 && vv.scale <= 1.01;
    const width = Math.round(vvActive ? vv.width : innerWidth),
      height = Math.round(vvActive ? vv.height : innerHeight);
    if (!width || !height) return;
    const cs = getComputedStyle(probe);
    const [l, r, t, b] = ["Left", "Right", "Top", "Bottom"].map(
      (k) => parseFloat(cs["padding" + k]) || 0,
    );
    const y = vvActive ? vv.offsetTop : 0;
    const key = [
      width,
      height,
      l,
      r,
      t,
      b,
      y,
      root.dataset.size,
      document.activeElement?.tagName,
    ].join();
    if (last === key) return;
    last = key;
    const w = Math.max(1, width - l - r),
      h = Math.max(1, height - t - b);
    set("--visible-h", height);
    set("--visible-y", y);
    root.classList.toggle("keyboard", height < 275 && !!document.activeElement?.matches("input"));
    const portrait = h > w,
      multiplier = { small: 0.88, regular: 1, large: 1.16 }[root.dataset.size] || 1;
    const raw = Math.min(70, Math.max(50, h * 0.145)) * multiplier;
    const unit = Math.floor(Math.max(44, Math.min(raw, (w - 48) / 6.55, (h - 56) / 2.65)));
    const stacked = w < 6.55 * unit + 42;
    root.classList.toggle("stack-pad", stacked);
    set("--u", unit);
    const padHeight = stacked ? unit * 3.93 + 34 : unit * 2.55 + 30;
    const gameHeight = portrait ? Math.max(1, h - padHeight - 44) : h;
    const scale = Math.min(w / 512, gameHeight / 288);
    const style = canvas.style;
    set("--timer-floor", portrait ? 5 : Math.max(5, (h - 288 * scale) / 2 + 25 * scale));
    style.width = Math.floor(512 * scale) + "px";
    style.height = Math.floor(288 * scale) + "px";
    style.left = l + w / 2 + "px";
    style.top = t + y + (portrait ? 44 + gameHeight / 2 : h / 2) + "px";
    window.dispatchEvent(new Event("arena:resize"));
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(layout);
    }
  }
  for (const [node, events] of [
    [window, ["resize", "pageshow", "orientationchange"]],
    [document, ["fullscreenchange", "webkitfullscreenchange", "focusin", "focusout"]],
    [vv, ["resize", "scroll"]],
    [screen.orientation, ["change"]],
  ]) {
    for (const type of events) node?.addEventListener(type, schedule, { passive: true });
  }
  if ("ResizeObserver" in window) new ResizeObserver(schedule).observe(probe);
  addEventListener("orientationchange", () => setTimeout(schedule, 270));
  schedule();
  return schedule;
}
