const installButton = document.querySelector("[data-install-app]");
const installHelp = document.querySelector("[data-install-help]");
let pendingInstallPrompt;

const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const isStandalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;

if ("serviceWorker" in navigator && window.isSecureContext) {
    window.addEventListener("load", () => {
        navigator.serviceWorker.register("/service-worker.js").catch(() => {
            if (installHelp) {
                installHelp.hidden = false;
                installHelp.textContent = "Offline support could not start on this browser.";
            }
        });
    });
}

if (installButton && !isStandalone) {
    if (isIos || !window.isSecureContext) {
        installButton.hidden = false;
    }

    installButton.addEventListener("click", async () => {
        if (isIos) {
            installHelp.hidden = false;
            installHelp.textContent = "In Safari, tap Share, then Add to Home Screen. Open the app once online to save it for offline use.";
            return;
        }

        if (!window.isSecureContext) {
            installHelp.hidden = false;
            installHelp.textContent = "Phone installation needs HTTPS. Open this site from a secure address once while online.";
            return;
        }

        if (!pendingInstallPrompt) {
            installHelp.hidden = false;
            installHelp.textContent = "Use your browser menu to install this app.";
            return;
        }

        pendingInstallPrompt.prompt();
        const choice = await pendingInstallPrompt.userChoice;
        if (choice.outcome === "accepted") {
            installButton.hidden = true;
        }
        pendingInstallPrompt = null;
    });
}

window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    pendingInstallPrompt = event;
    if (installButton && !isStandalone) {
        installButton.hidden = false;
    }
});

window.addEventListener("appinstalled", () => {
    if (installButton) {
        installButton.hidden = true;
    }
});