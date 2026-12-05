"use strict";

// ========================================
// CONTROLES
// ========================================

gameScreen.addEventListener("pointerdown", event => {
    // Botões (pausa, menu, jogar...) têm a própria ação.
    if (event.target.closest("button")) return;

    event.preventDefault();

    if (state === "ready") {
        startGame();
    } else if (state === "running") {
        flap();
    } else if (state === "paused") {
        resumeGame();
    }
    // Em "over" só os botões da tela de fim de jogo recomeçam ou voltam ao menu.
});

document.addEventListener("keydown", event => {
    if (
        event.code !== "Space" ||
        menu.hidden === false ||
        gameScreen.hidden
    ) {
        return;
    }

    event.preventDefault();

    if (state === "ready") {
        startGame();
    } else if (state === "running") {
        flap();
    } else if (state === "paused") {
        resumeGame();
    }
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden && (state === "running" || resumeCountdownTimer !== null)) {
        pauseGame();
    }
});

// Garante que nada se perde se o navegador fechar a página no meio da partida.
document.addEventListener("visibilitychange", () => {
    if (document.hidden) savePlayer();
    else {
        updateRewardBadges();
        updateShopHints();
        updateModeBadges();
    }
});

window.addEventListener("pagehide", savePlayer);

