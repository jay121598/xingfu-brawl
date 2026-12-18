import { toast } from "../screens/fullscreen.js";

export function initPwa(open) {
  const $ = (s) => document.querySelector(s);
  const mode = matchMedia("(display-mode:standalone),(display-mode:fullscreen)");
  const apple =
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const native = $("#nativeInstall");
  const promptable = () => !!window.deferredGameInstall;
  let installed = navigator.standalone === true || (mode.matches && !document.fullscreenElement);
  const sync = () => {
    $("#guides").hidden = installed;
    $("#installStatus").textContent = installed
      ? "已安裝，可從主畫面開啟。"
      : "從主畫面啟動，留更多空間給遊戲。";
    native.hidden = installed || !promptable();
    $("[data-install] span").textContent = installed ? "遊戲資訊" : "安裝遊戲";
  };
  const choose = (name) => {
    document.querySelectorAll("[data-platform]").forEach((btn) => {
      const current = btn.dataset.platform === name;
      btn.setAttribute("aria-pressed", String(current));
      $("#" + btn.dataset.platform + "Steps").hidden = !current;
    });
  };
  document
    .querySelectorAll("[data-platform]")
    .forEach((btn) => (btn.onclick = () => choose(btn.dataset.platform)));
  choose(apple ? "apple" : /Android/i.test(navigator.userAgent) ? "android" : "desktop");
  document.querySelectorAll("[data-install]").forEach((btn) => (btn.onclick = open));
  document.addEventListener("arena:install", open);
  document.addEventListener("arena:caninstall", sync);
  addEventListener("appinstalled", () => {
    installed = true;
    window.deferredGameInstall = null;
    sync();
  });
  native.onclick = async () => {
    const event = window.deferredGameInstall;
    window.deferredGameInstall = null;
    native.hidden = true;
    if (!event) return;
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === "accepted" && !installed)
        $("#installStatus").textContent = "已送出安裝要求，請查看主畫面。";
    } catch {
      $("#installStatus").textContent = "請依下方步驟，從瀏覽器選單安裝。";
    }
  };
  sync();
  const note = $("#cacheStatus");
  const offline = () => {
    document.body.classList.toggle("offline", !navigator.onLine);
  };
  offline();
  addEventListener("online", offline);
  addEventListener("offline", offline);
  note.textContent = "需使用 HTTPS 或 localhost 才能啟用離線快取。";
  if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
  note.textContent = "正在準備離線遊戲資源…";
  navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then((reg) => {
      const menu = $("#menu");
      const update = $("#applyUpdate");
      let timer;
      function reset() {
        clearTimeout(timer);
        timer = null;
        update.disabled = false;
        menu.inert = false;
      }
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        const reload = timer && menu.classList.contains("show");
        reset();
        showStatus();
        if (reload) location.reload();
      });
      update.onclick = () => {
        if (!reg.waiting || timer || !menu.classList.contains("show")) return;
        update.disabled = true;
        menu.inert = true;
        const channel = new MessageChannel();
        channel.port1.onmessage = () => {
          reset();
          toast("請先關閉其他遊戲分頁，再按立即更新");
        };
        timer = setTimeout(() => {
          reset();
          toast("更新未完成，請稍後再試");
        }, 8000);
        reg.waiting.postMessage({ type: "APPLY_UPDATE" }, [channel.port2]);
      };
      let checked = Date.now();
      document.addEventListener("visibilitychange", () => {
        if (!document.hidden && Date.now() - checked > 60000) {
          checked = Date.now();
          reg.update().catch(() => {});
        }
      });
      function showStatus() {
        const ready = !!reg.waiting && !!reg.active;
        update.hidden = !ready;
        $("[data-install]").hidden = ready;
        if (ready) note.textContent = "有新版本，可回主選單按「立即更新」。";
        else if (reg.active)
          note.textContent = "可離線玩單人訓練與故事。連線對戰、帳號和排行榜需要網路。";
      }
      const watch = () => {
        const next = reg.installing;
        next?.addEventListener("statechange", () => {
          if (next.state === "redundant" && !reg.active)
            note.textContent = "尚未完成離線快取，請檢查網路或可用空間。";
          else showStatus();
        });
      };
      watch();
      reg.addEventListener("updatefound", watch);
      showStatus();
      navigator.serviceWorker.ready.then(showStatus);
    })
    .catch(() => {
      note.textContent = "未能啟用離線快取，仍可連網遊玩。";
    });
}
