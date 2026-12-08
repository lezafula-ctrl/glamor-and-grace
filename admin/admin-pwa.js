(function () {
  "use strict";
  const button = document.getElementById("gg-dashboard-install");
  const help = document.getElementById("gg-dashboard-install-help");
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("./service-worker.js", { scope: "./" }).catch(error => console.warn("Dashboard offline setup unavailable:", error)));
  }
  if (!button) return;
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  if (standalone) return;
  let promptEvent = null;
  button.hidden = false;
  window.addEventListener("beforeinstallprompt", event => { event.preventDefault(); promptEvent = event; button.textContent = "Install Dashboard"; help.textContent = "Install Glamor & Grace Dashboard on this device."; });
  button.addEventListener("click", async () => {
    if (promptEvent) {
      promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === "accepted") { button.hidden = true; help.textContent = "Dashboard installation started."; }
      promptEvent = null;
      return;
    }
    const ua = navigator.userAgent || "";
    if (/iPad|iPhone|iPod/.test(ua)) help.textContent = "In Safari, tap Share, then choose Add to Home Screen.";
    else help.textContent = "Open your browser menu (⋮ in Chrome or … in Edge) and choose Install app or Add to Home screen, if available.";
  });
  window.addEventListener("appinstalled", () => { button.hidden = true; help.textContent = "Dashboard installed successfully."; });
})();
