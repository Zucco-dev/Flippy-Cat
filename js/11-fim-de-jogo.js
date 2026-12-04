"use strict";

function setGameOverLook(on) {
    gameScreen.classList.toggle("is-over", on);
    gameMessage.classList.toggle("game-over", on);
    canvas.classList.toggle("dimmed", on);
}

function hideGameMessage() {
    gameMessage.hidden = true;
    setGameOverLook(false);
}

// Conta de 0 até o valor final (sem animação se o aparelho pede menos movimento).
function animateCount(element, target, prefix = "") {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || target <= 0) {
        element.textContent = prefix + target;
        return;
    }

    const duration = Math.min(900, 250 + target * 40);
    const start = performance.now();

    function step(now) {
        const progress = Math.min(1, (now - start) / duration);
        element.textContent = prefix + Math.round(target * (1 - Math.pow(1 - progress, 3)));

        if (progress < 1 && element.isConnected) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
}

function makeElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}

// Segunda chance: continua a partida gastando moedas (custo dobra a cada uso).
function getReviveCost() {
    return Math.min(320, 40 * Math.pow(2, revivesThisMatch));
}

function reviveGame() {
    if (state !== "over") return;

    const cost = getReviveCost();

    if (player.coins < cost) {
        showToast(t("Você precisa de mais {n} moedas! 🪙", { n: cost - player.coins }));
        return;
    }

    player.coins -= cost;
    revivesThisMatch++;
    trackEvent("partida/segunda-chance/" + revivesThisMatch);
    updateCoinsDisplay();
    savePlayer();

    // Coloca o gato no meio do próximo vão e dá uma proteção temporária.
    const ahead = pipes
        .filter(pipe => pipe.x + PIPE_WIDTH > bird.x - CAT_HALF_WIDTH)
        .sort((a, b) => a.x - b.x)[0];

    bird.y = ahead ? (ahead.top + ahead.bottom) / 2 : GAME_H * 0.45;
    bird.velocity = FLAP_FORCE;
    bird.rotation = 0;
    powerups.invuln = 2200;
    effects = [];

    stopGame();
    hideGameMessage();

    state = "running";
    lastTime = 0;
    physicsAccumulator = 0;
    animationId = requestAnimationFrame(gameLoop);

    showToast(t("💖 Segunda chance! Boa sorte!"));
    vibrate([30, 30, 30]);
}

// Tela de fim de jogo: só os botões recomeçam o jogo ou voltam ao menu.
function showGameOverMessage() {
    gameMessage.innerHTML = "";
    setGameOverLook(true);

    const challenge = gameMode === "challenge" ? getTodayChallenge() : null;
    const challengeDone = challenge ? getChallengeState().done : false;
    const newRecord = !challenge && recordBeatenThisMatch && score > 0;

    const emoji = makeElement("div", "over-emoji", challenge ? (challengeDone ? "🏆" : challenge.emoji) : newRecord ? "🎉" : "😿");
    const title = makeElement("h2", "", challenge ? (challengeDone ? t("Desafio concluído!") : challenge.name) : newRecord ? t("Novo recorde!") : t("Fim de jogo"));

    const scoreBox = makeElement("div", "over-score");
    const scoreLabel = makeElement("span", "over-label", t("PONTOS"));
    const scoreValue = makeElement("strong", "", "0");
    scoreBox.append(scoreLabel, scoreValue);

    const stats = makeElement("div", "over-stats");

    const recordStat = makeElement("div", "over-stat");

    if (challenge) {
        recordStat.append(makeElement("small", "", t("META")), makeElement("b", "", `🎯 ${challenge.goal}`));
    } else {
        recordStat.append(makeElement("small", "", t("RECORDE")), makeElement("b", "", `🏆 ${player.record}`));
    }

    const coinStat = makeElement("div", "over-stat");
    coinStat.append(makeElement("small", "", t("MOEDAS")), makeElement("b", "", `🪙 +${matchCoins}`));

    stats.append(recordStat, coinStat);

    const tip = makeElement("p", "over-tip", challenge
        ? (challengeDone
            ? t("Meta cumprida! Melhor de hoje: {n} pontos.", { n: getChallengeState().best })
            : t("Faltaram {n} ponto(s) para a meta.", { n: Math.max(1, challenge.goal - score) }))
        : newRecord
        ? t("Você superou seu melhor resultado!")
        : score === 0
            ? t("Toque para voar e passe pelos canos!")
            : t("Faltaram {n} ponto(s) para bater o recorde.", { n: player.record - score + 1 }));

    const playAgain = makeElement("button", "play-button", t("▶ JOGAR NOVAMENTE"));
    playAgain.id = "startButton";
    playAgain.type = "button";
    playAgain.addEventListener("click", event => {
        event.stopPropagation();
        startGame();
    });

    const menuButton = makeElement("button", "over-menu-button", t("← VOLTAR AO MENU"));
    menuButton.type = "button";
    menuButton.addEventListener("click", event => {
        event.stopPropagation();
        backToMenu();
    });

    gameMessage.append(emoji, title, scoreBox, stats);

    if (missionsButton.classList.contains("has-reward")) {
        gameMessage.append(makeElement("div", "over-reward", t("📋 Missão concluída! Resgate no menu.")));
    }

    gameMessage.append(tip);

    const reviveCost = getReviveCost();

    if (gameMode === "classic" && score >= 3 && player.coins >= reviveCost) {
        const reviveButton = makeElement("button", "revive-button", t("💖 CONTINUAR · 🪙 {n}", { n: reviveCost }));
        reviveButton.type = "button";
        reviveButton.addEventListener("click", event => {
            event.stopPropagation();
            reviveGame();
        });
        gameMessage.append(reviveButton);
    }

    gameMessage.append(playAgain, menuButton);
    gameMessage.hidden = false;

    animateCount(scoreValue, score);
}

function showGameMessage(title, description, buttonText) {
    gameMessage.innerHTML = "";
    setGameOverLook(false);

    const heading = document.createElement("h2");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = description;

    const button = document.createElement("button");
    button.id = "startButton";
    button.className = "play-button";
    button.textContent = buttonText;

    button.addEventListener("click", event => {
        event.stopPropagation();
        startGame();
    });

    gameMessage.append(heading, paragraph, button);
    gameMessage.hidden = false;
}

