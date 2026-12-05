"use strict";

// ========================================
// INSTALAR O JOGO (APP NA TELA INICIAL)
// ========================================
//
// - O aviso "Instale o Flippy Cat!" aparece uma única vez, no menu.
// - Se a pessoa tocar em "Agora não", fica só o botão 📲 nos atalhos do menu.
// - Se o jogo já estiver instalado (ou for instalado agora), nem o aviso nem o botão aparecem.
//
// Android e computador (Chrome, Edge...): o navegador avisa que dá para instalar
// com o evento "beforeinstallprompt", e o botão abre a janela de instalação.
// iPhone/iPad: não existe esse evento, então o aviso explica como adicionar à Tela de Início.

const installButton = $("installButton");
const installModal = $("installModal");
const installModalText = $("installModalText");
const installLaterButton = $("installLater");
const installConfirmButton = $("installConfirm");

const INSTALL_ASKED_KEY = "flippyCatInstallAsked";
const INSTALLED_KEY = "flippyCatInstalled";
const INSTALL_SUPPORTED_KEY = "flippyCatInstallSupported";

let installPromptEvent = null;

function readFlag(key) {
    try {
        return localStorage.getItem(key) === "true";
    } catch (error) {
        return false;
    }
}

function writeFlag(key, value) {
    try {
        if (value) localStorage.setItem(key, "true");
        else localStorage.removeItem(key);
    } catch (error) {
        // Sem armazenamento: vale só nesta visita.
    }
}

// Aberto pelo ícone da tela inicial (o jogo instalado).
function isRunningInstalled() {
    const standalone = window.matchMedia &&
        (window.matchMedia("(display-mode: standalone)").matches ||
         window.matchMedia("(display-mode: fullscreen)").matches);

    return standalone || window.navigator.standalone === true;
}

function isIos() {
    const ua = navigator.userAgent || "";

    return /iphone|ipad|ipod/i.test(ua) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function isInstalled() {
    return isRunningInstalled() || readFlag(INSTALLED_KEY);
}

// Dá para oferecer a instalação neste navegador?
function canOfferInstall() {
    if (isInstalled()) return false;

    return Boolean(installPromptEvent) || isIos() || readFlag(INSTALL_SUPPORTED_KEY);
}

function updateInstallButton() {
    if (installButton) installButton.hidden = !canOfferInstall();
}

function openInstallModal() {
    if (installPromptEvent) {
        installModalText.textContent = t("Jogue direto da tela inicial, em tela cheia e até sem internet.");
        installConfirmButton.textContent = t("INSTALAR");
        installLaterButton.hidden = false;
    } else if (isIos()) {
        installModalText.textContent = t("No Safari, toque em Compartilhar (o quadrado com a seta ⬆️) e depois em \"Adicionar à Tela de Início\".");
        installConfirmButton.textContent = t("ENTENDI");
        installLaterButton.hidden = true;
    } else {
        // O navegador já ofereceu antes, mas agora não liberou a janela automática.
        installModalText.textContent = t("Abra o menu do navegador (⋮) e toque em \"Instalar app\" ou \"Adicionar à tela inicial\".");
        installConfirmButton.textContent = t("ENTENDI");
        installLaterButton.hidden = true;
    }

    installModal.classList.add("active");
    setTimeout(() => installConfirmButton.focus(), 50);
}

function closeInstallModal() {
    installModal.classList.remove("active");
}

async function confirmInstall() {
    closeInstallModal();

    if (!installPromptEvent) return;

    const promptEvent = installPromptEvent;

    // A janela do navegador só pode ser aberta uma vez por evento.
    installPromptEvent = null;
    trackEvent("instalar/tocou-instalar");

    try {
        promptEvent.prompt();

        const choice = await promptEvent.userChoice;

        if (choice && choice.outcome === "accepted") {
            markInstalled();
        } else {
            trackEvent("instalar/cancelou-na-janela");
        }
    } catch (error) {
        // Se a janela falhar, o botão continua disponível.
    }

    updateInstallButton();
}

function markInstalled() {
    if (!readFlag(INSTALLED_KEY)) trackEvent("instalar/instalou");

    writeFlag(INSTALLED_KEY, true);
    installPromptEvent = null;
    closeInstallModal();
    updateInstallButton();
}

// Mostra o aviso uma única vez, quando o jogador está tranquilo no menu.
function maybeAskInstall() {
    if (readFlag(INSTALL_ASKED_KEY) || !canOfferInstall()) return false;

    // Também espera um pouco depois da tela de boas-vindas, para não emendar um aviso no outro.
    const afterWelcome = typeof welcomeClosedAt === "number" && welcomeClosedAt > 0 &&
        Date.now() - welcomeClosedAt < 45000;

    const busy = menu.hidden || state === "running" || afterWelcome ||
        document.querySelector(".nickname-modal.active");

    if (busy) return false;

    writeFlag(INSTALL_ASKED_KEY, true);
    trackEvent("instalar/aviso-mostrado");
    openInstallModal();

    return true;
}

function startInstallAskTimer() {
    // Espera alguns segundos no menu antes do aviso e tenta de novo se o jogador estiver jogando.
    const timer = setInterval(() => {
        if (readFlag(INSTALL_ASKED_KEY) || isInstalled() || maybeAskInstall()) clearInterval(timer);
    }, 4000);
}

window.addEventListener("beforeinstallprompt", event => {
    // Guarda o evento para usar no nosso aviso e no botão, sem a faixa padrão do navegador.
    event.preventDefault();
    installPromptEvent = event;

    // Se o navegador oferece instalar, o jogo não está instalado (ou foi removido).
    writeFlag(INSTALLED_KEY, false);
    writeFlag(INSTALL_SUPPORTED_KEY, true);
    updateInstallButton();
});

window.addEventListener("appinstalled", markInstalled);

if (isRunningInstalled()) writeFlag(INSTALLED_KEY, true);

if (installButton) {
    installButton.addEventListener("click", () => {
        trackEvent("instalar/botao");
        openInstallModal();
    });
}

installConfirmButton.addEventListener("click", confirmInstall);

installLaterButton.addEventListener("click", () => {
    trackEvent("instalar/agora-nao");
    closeInstallModal();
});

installModal.addEventListener("click", event => {
    if (event.target === installModal) closeInstallModal();
});

installModal.addEventListener("keydown", event => {
    if (event.key === "Escape") closeInstallModal();
});

updateInstallButton();
startInstallAskTimer();
