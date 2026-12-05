"use strict";

// ========================================
// MENU
// ========================================

function openGame() {
    // O nickname é opcional: sem nome, o menu mostra "Visitante" no idioma escolhido
    // (por isso o padrão não é gravado como nome).
    const nickname = nicknameInput.value.trim() || player.nickname;

    player.nickname = nickname.slice(0, 20);
    savePlayer();

    menu.hidden = true;
    skinsPanel.hidden = true;
    achievementsPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    scenariosPanel.hidden = true;
    gameScreen.hidden = false;

    setMusicMode("game");

    resetGame();
    draw();
}

function backToMenu() {
    // Saiu pela pausa no meio da partida: conta como desistência.
    if (state === "paused" && gameMode !== "zen") {
        trackEvent("partida/abandono/" + gameMode + "/" + scoreBucket(score));
    }

    setGameOverLook(false);
    stopGame();

    gameScreen.hidden = true;
    menu.hidden = false;

    state = "ready";

    setMusicMode("menu");
}

playButton.addEventListener("click", openGame);
// Durante a partida o botão pausa; fora dela, volta ao menu.
backButton.addEventListener("click", () => {
    if (state === "running" || resumeCountdownTimer !== null) pauseGame();
    else backToMenu();
});

// ========================================
// CONTROLE DE PARTIDAS E DIAS
// ========================================

function registerMatch() {
    const today = getLocalDateKey();

    player.matches++;

    if (player.dailyDate !== today) {
        player.dailyDate = today;
        player.dailyMatches = 0;
    }

    player.dailyMatches++;
    trackDailyMissionProgress("matches", 1);

    if (!player.daysPlayed.includes(today)) {
        player.daysPlayed.push(today);
    }

    savePlayer();
    checkAllAchievements();
}

function registerRecord() {
    if (recordBeatenThisMatch) return;

    recordBeatenThisMatch = true;
    player.recordsBroken++;

    // Só comemora durante a partida (e não no primeiro jogo, quando todo ponto é recorde).
    if (state === "running" && player.record > 0) setCatFace("sparkle", 1500);
    checkAllAchievements();
}

// ========================================
// PREPARAÇÃO DA PARTIDA
// ========================================

function resetGame() {
    setupCanvasResolution();
    stopGame();

    score = 0;
    elapsed = 0;
    pipeTimer = 0;
    pipesUntilSpecial = 0;
    pipes = [];
    zenCoins = [];
    resetPowerups();
    activeMods = getActiveMods();
    currentPipeSpeed = gameMode === "zen" ? ZEN_SPEED : PIPE_SPEED * activeMods.speed;
    player.consecutivePipes = 0;

    bird = {
        x: GAME_W * 0.28,
        y: GAME_H * 0.45,
        velocity: 0,
        rotation: 0
    };

    applyModeHud();
    state = "ready";

    showReadyMessage();

    draw();
}

// Contagem 3-2-1 antes de voltar da pausa, para o jogador se preparar.
const RESUME_STEP_MS = 650;
let resumeCountdownTimer = null;
let resumeCountdownElement = null;

function cancelResumeCountdown() {
    if (resumeCountdownTimer !== null) {
        clearTimeout(resumeCountdownTimer);
        resumeCountdownTimer = null;
    }

    if (resumeCountdownElement) resumeCountdownElement.hidden = true;
}

function resumeGame() {
    if (state !== "paused" || resumeCountdownTimer !== null) return;

    hideGameMessage();

    if (!resumeCountdownElement) {
        resumeCountdownElement = makeElement("div", "resume-countdown");
        resumeCountdownElement.setAttribute("aria-live", "assertive");
        gameScreen.append(resumeCountdownElement);
    }

    let count = 3;

    const tick = () => {
        if (count === 0) {
            resumeCountdownTimer = null;
            resumeCountdownElement.hidden = true;
            continueAfterPause();
            return;
        }

        // Recria o número para a animação recomeçar a cada passo.
        resumeCountdownElement.hidden = false;
        resumeCountdownElement.replaceChildren(makeElement("span", "", String(count)));
        playScoreSound();
        count--;
        resumeCountdownTimer = setTimeout(tick, RESUME_STEP_MS);
    };

    tick();
}

function continueAfterPause() {
    if (state !== "paused") return;

    state = "running";
    lastTime = 0;
    physicsAccumulator = 0;
    hideGameMessage();
    animationId = requestAnimationFrame(gameLoop);
}

function pauseGame() {
    // Também pausa de novo se a contagem para continuar estiver rodando.
    if (state !== "running" && resumeCountdownTimer === null) return;

    state = "paused";
    stopGame();
    draw();

    const zen = getZenState();

    showGameMessage(
        gameMode === "zen" ? t("Pausa zen 🧘") : t("Pausado ⏸️"),
        gameMode === "zen"
            ? t("Tempo: {time} · Moedas de hoje: {coins}/{cap}", {
                time: formatZenTime(Math.floor(elapsed / 1000)), coins: zen.coins, cap: ZEN_DAILY_CAP
            })
            : t("Toque para continuar."),
        t("CONTINUAR")
    );

    if (gameMode === "zen") savePlayer();

    const zenMode = gameMode === "zen";
    const menuButton = makeElement("button", "over-menu-button", zenMode ? t("🏁 ENCERRAR SESSÃO") : t("← VOLTAR AO MENU"));
    menuButton.type = "button";
    menuButton.addEventListener("click", event => {
        event.stopPropagation();

        if (zenMode) endZenSession();
        else backToMenu();
    });
    gameMessage.append(menuButton);
}

// Fim de uma sessão Zen: mostra quanto tempo durou e quantas moedas foram coletadas.
function endZenSession() {
    const zen = getZenState();
    const seconds = Math.floor(elapsed / 1000);

    stopGame();
    state = "ready";
    savePlayer();
    updateCoinsDisplay();
    trackEvent("zen/fim/" + minutesBucket(seconds));

    gameMessage.innerHTML = "";
    setGameOverLook(true);

    const stats = makeElement("div", "over-stats");
    const timeStat = makeElement("div", "over-stat");
    const coinStat = makeElement("div", "over-stat");

    timeStat.append(makeElement("small", "", t("TEMPO")), makeElement("b", "", `⏱ ${formatZenTime(seconds)}`));
    coinStat.append(makeElement("small", "", t("MOEDAS")), makeElement("b", "", `🪙 +${zenSessionCoins}`));
    stats.append(timeStat, coinStat);

    const tip = makeElement("p", "over-tip",
        zen.coins >= ZEN_DAILY_CAP
            ? t("Você já pegou todas as moedas do Zen de hoje. Volte amanhã!")
            : t("Hoje no Zen: {coins}/{cap} moedas. Tudo já está guardado.", { coins: zen.coins, cap: ZEN_DAILY_CAP }));

    const again = makeElement("button", "play-button", t("▶ NOVA SESSÃO"));
    again.type = "button";
    again.addEventListener("click", event => {
        event.stopPropagation();
        startGame();
    });

    const menuButton = makeElement("button", "over-menu-button", t("← VOLTAR AO MENU"));
    menuButton.type = "button";
    menuButton.addEventListener("click", event => {
        event.stopPropagation();
        backToMenu();
    });

    gameMessage.append(
        makeElement("div", "over-emoji", "🧘"),
        makeElement("h2", "", t("Sessão encerrada")),
        stats,
        tip,
        again,
        menuButton
    );
    gameMessage.hidden = false;
    vibrate(20);
}

function startGame() {
    if (state === "paused") {
        resumeGame();
        return;
    }

    if (state === "running") return;

    // Evita reiniciar sem querer com toques feitos logo após perder.
    if (state === "over" && performance.now() - gameOverTime < RESTART_DELAY) return;

    if (player.matches > 0 && state === "over") {
        player.restarts++;
    }

    stopGame();

    activeMods = getActiveMods();

    score = 0;
    elapsed = 0;
    pipeTimer = 0;
    pipesUntilSpecial = 0;
    pipes = [];
    zenCoins = [];
    zenTimer = 1200;
    zenSecond = -1;
    zenSessionCoins = 0;
    resetPowerups();
    applyStartingItems();
    currentPipeSpeed = gameMode === "zen" ? ZEN_SPEED : PIPE_SPEED * activeMods.speed;
    player.consecutivePipes = 0;
    recordBeatenThisMatch = false;
    matchCoins = 0;
    revivesThisMatch = 0;

    bird = {
        x: GAME_W * 0.28,
        y: GAME_H * 0.45,
        velocity: gameMode === "zen" ? ZEN_FLAP : FLAP_FORCE,
        rotation: 0
    };

    applyModeHud();

    state = "running";
    lastTime = 0;
    physicsAccumulator = 0;
    hideGameMessage();

    setMusicMode("game");

    // O Zen não conta como partida (nem para conquistas nem para missões).
    if (gameMode !== "zen") registerMatch();

    trackEvent("partida/inicio/" + (gameMode === "challenge" ? "desafio/" + getTodayChallenge().id : gameMode));

    animationId = requestAnimationFrame(gameLoop);
}

function stopGame() {
    cancelResumeCountdown();

    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    lastTime = 0;
    physicsAccumulator = 0;
}

function flap() {
    if (state !== "running") return;

    // Com o balão o gato flutua sozinho; toques não fazem efeito.
    if (powerups.balloon > 0) return;

    bird.velocity = gameMode === "zen" ? ZEN_FLAP : FLAP_FORCE * activeMods.flap;
    playJumpSound();
}

