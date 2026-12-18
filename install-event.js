// Keep this small listener ahead of the main module, even on a cold launch.
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  window.deferredGameInstall = event;
  document.dispatchEvent(new Event("arena:caninstall"));
});
