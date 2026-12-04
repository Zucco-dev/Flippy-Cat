"use strict";

// ========================================
// MODOS DE JOGO: ZEN E DESAFIO DO DIA
// ========================================

const scoreLabelElement = document.querySelector(".game-score span");
const gameGoalElement = $("gameGoal");
const modePicker = $("modePicker");

function localDateKeyOffset(days) {
    const date = new Date();

    date.setDate(date.getDate() + days);

    return getLocalDateKey(date);
}

function getTodayChallenge() {
    const today = new Date();
    const dayNumber = Math.floor(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()) / 86400000);

    return DAILY_CHALLENGES[dayNumber % DAILY_CHALLENGES.length];
}

function getChallengeState() {
    const today = getLocalDateKey();

    if (player.challenge.date !== today) {
        player.challenge.date = today;
        player.challenge.done = false;
        player.challenge.best = 0;
    }

    return player.challenge;
}

function getZenState() {
    const today = getLocalDateKey();

    if (player.zen.date !== today) {
        player.zen.date = today;
        player.zen.coins = 0;
    }

    return player.zen;
}

function getActiveMods() {
    // No desafio não há power-ups nem itens iniciais, só habilidade.
    if (gameMode === "challenge") return { ...DEFAULT_MODS, ...getTodayChallenge().mods, noPickups: true };

    return { ...DEFAULT_MODS };
}

// Pontinho dourado no botão "Desafio" enquanto o desafio de hoje não foi concluído.
function updateModeBadges() {
    const chip = modePicker.querySelector('[data-mode="challenge"]');

    chip.classList.toggle("has-hint", !getChallengeState().done);
}

function updateModeUi() {
    modePicker.querySelectorAll(".mode-chip").forEach(chip => {
        const active = chip.dataset.mode === gameMode;

        chip.classList.toggle("active", active);
        chip.setAttribute("aria-checked", String(active));
    });

    updateModeBadges();
}

function setGameMode(mode) {
    gameMode = mode;
    localStorage.setItem("flippyCatMode", mode);
    updateModeUi();
}

modePicker.addEventListener("click", event => {
    const chip = event.target.closest(".mode-chip");

    if (chip) setGameMode(chip.dataset.mode);
});

function formatZenTime(seconds) {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// Texto do contador de baixo da pontuação (meta do desafio ou moedas do Zen).
function updateGoalHud() {
    if (gameMode === "challenge") {
        const challenge = getTodayChallenge();
        const done = getChallengeState().done;

        gameGoalElement.hidden = false;
        gameGoalElement.textContent = done
            ? t("✓ Meta de {n} cumprida", { n: challenge.goal })
            : t("Meta: {n} pontos", { n: challenge.goal });
    } else if (gameMode === "zen") {
        gameGoalElement.hidden = false;
        gameGoalElement.textContent = t("🪙 {coins}/{cap} hoje", { coins: getZenState().coins, cap: ZEN_DAILY_CAP });
    } else {
        gameGoalElement.hidden = true;
    }
}

// Ajusta o placar e o rótulo para o modo escolhido.
function applyModeHud() {
    scoreLabelElement.textContent = gameMode === "zen" ? t("TEMPO ZEN") : t("PONTOS");
    scoreElement.textContent = gameMode === "zen" ? formatZenTime(0) : score;
    updateGoalHud();
}

function showReadyMessage() {
    if (gameMode === "zen") {
        showGameMessage(
            t("Modo Zen 🧘"),
            t("Sem canos e sem pressa: voe, relaxe e colete moedas (até {n} por dia).", { n: ZEN_DAILY_CAP }),
            t("RELAXAR")
        );
    } else if (gameMode === "challenge") {
        const challenge = getTodayChallenge();
        const state = getChallengeState();
        const streakBonus = state.streak > 0 && state.lastDoneDate === localDateKeyOffset(-1);
        const status = state.done
            ? t("✓ Concluído hoje! Jogue só por diversão.")
            : streakBonus
                ? t("Recompensa: 🪙 {n} + bônus de sequência", { n: challenge.reward })
                : t("Recompensa: 🪙 {n}", { n: challenge.reward });

        showGameMessage(
            `${challenge.emoji} ${challenge.name}`,
            t("{description} Sem power-ups. Meta: {goal} pontos. {status}", {
                description: challenge.description, goal: challenge.goal, status
            }),
            t("COMEÇAR")
        );
    } else {
        showGameMessage(
            t("Pronto para voar? 🐱"),
            t("Clique no jogo ou pressione ESPAÇO!"),
            t("COMEÇAR")
        );
    }
}

// ---------- Desafio do dia ----------

function completeChallenge(challenge, state) {
    state.streak = state.lastDoneDate === localDateKeyOffset(-1) ? state.streak + 1 : 1;
    state.lastDoneDate = getLocalDateKey();
    state.done = true;

    const bonus = Math.min(7, state.streak - 1) * 10;
    const total = challenge.reward + bonus;

    earnCoin(total);
    savePlayer();

    showToast(bonus
        ? t("🏆 Desafio concluído! +{n} moedas (sequência de {days} dias)", { n: total, days: state.streak })
        : t("🏆 Desafio concluído! +{n} moedas", { n: total }));
    trackEvent("desafio/concluido/" + challenge.id);
    addSparks(bird.x, bird.y, "#ffd45a", 26, 0.3);
    addFloatingText(bird.x + 30, bird.y - 30, `+${total} 🪙`, "#ffd45a");
    playPowerupSound();
    vibrate([30, 40, 30, 40, 80]);
    updateModeBadges();
}

function checkChallengeGoal() {
    if (gameMode !== "challenge") return;

    const challenge = getTodayChallenge();
    const state = getChallengeState();

    state.best = Math.max(state.best, score);

    if (!state.done && score >= challenge.goal) completeChallenge(challenge, state);

    updateGoalHud();
}

// Escurece a tela, deixando só um círculo de luz em volta do gato.
function drawDarkness() {
    if (!activeMods.dark) return;

    const light = ctx.createRadialGradient(bird.x, bird.y, 90, bird.x, bird.y, 240);

    light.addColorStop(0, "rgba(4,6,16,0)");
    light.addColorStop(1, "rgba(4,6,16,.93)");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, GAME_W, GAME_H);
}

// ---------- Modo Zen ----------

function spawnZenWave() {
    const pattern = ["arc", "line", "zigzag", "ring"][Math.floor(Math.random() * 4)];
    const baseX = GAME_W + 30;
    const centerY = GAME_H * (0.3 + Math.random() * 0.38);
    const coins = [];

    if (pattern === "arc") {
        for (let i = 0; i < 7; i++) coins.push({ x: baseX + i * 34, y: centerY - Math.sin((i / 6) * Math.PI) * 70 });
    } else if (pattern === "line") {
        for (let i = 0; i < 5; i++) coins.push({ x: baseX + i * 36, y: centerY });
    } else if (pattern === "zigzag") {
        for (let i = 0; i < 6; i++) coins.push({ x: baseX + i * 34, y: centerY + (i % 2 ? 36 : -36) });
    } else {
        for (let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2;

            coins.push({ x: baseX + 60 + Math.cos(angle) * 46, y: centerY + Math.sin(angle) * 46 });
        }
    }

    coins.forEach(coin => zenCoins.push({ ...coin, taken: false, phase: Math.random() * 6 }));
}

function takeZenCoin(coin) {
    const zen = getZenState();

    coin.taken = true;

    if (zen.coins < ZEN_DAILY_CAP) {
        earnCoin(1);
        zen.coins++;
        zenSessionCoins++;

        // O Zen nunca "termina" sozinho: salva a cada moeda para não perder nada.
        savePlayer();

        addFloatingText(coin.x + 12, coin.y - 16, "+1 🪙", "#ffd45a");
        addSparks(coin.x, coin.y, "#ffe58a", 6, 0.12);

        if (zen.coins === ZEN_DAILY_CAP) {
            showToast(t("Limite de moedas do Zen de hoje atingido! Continue só relaxando 🧘"));
        }
    } else {
        addSparks(coin.x, coin.y, "#bfe9ff", 6, 0.12);
    }

    if (musicEnabled && initializeAudio()) playTone(990, 0.08, "sine", 0.035);

    vibrate(8);
    updateGoalHud();
}

function updateZen(delta) {
    elapsed += delta;
    currentPipeSpeed = ZEN_SPEED;
    updateEffects(delta);

    updateTrail(gameTrail, player.equipped.trail, delta, bird.x - 22, bird.y + 4, ZEN_SPEED);

    bird.velocity = Math.min(ZEN_MAX_FALL, bird.velocity + ZEN_GRAVITY * delta);
    bird.y += bird.velocity * delta;
    bird.rotation = Math.min(0.5, Math.max(-0.35, bird.velocity * 1.4));

    // Sem morte: no teto e no chão o gato só é empurrado de volta.
    const topLimit = CAT_HALF_HEIGHT;
    const bottomLimit = GAME_H - 12 - CAT_HALF_HEIGHT;

    if (bird.y < topLimit) {
        bird.y = topLimit;
        bird.velocity = Math.max(bird.velocity, 0.04);
    } else if (bird.y > bottomLimit) {
        bird.y = bottomLimit;
        bird.velocity = ZEN_FLAP * 0.7;
    }

    zenTimer += delta;

    if (zenTimer >= 2300) {
        zenTimer = 0;
        spawnZenWave();
    }

    for (const coin of zenCoins) {
        coin.x -= ZEN_SPEED * delta;

        if (
            !coin.taken &&
            Math.abs(bird.x - coin.x) < CAT_HALF_WIDTH + 12 &&
            Math.abs(bird.y - coin.y) < CAT_HALF_HEIGHT + 12
        ) {
            takeZenCoin(coin);
        }
    }

    zenCoins = zenCoins.filter(coin => !coin.taken && coin.x > -30);

    const seconds = Math.floor(elapsed / 1000);

    if (seconds !== zenSecond) {
        zenSecond = seconds;
        scoreElement.textContent = formatZenTime(seconds);
        player.zen.totalSeconds++;
    }
}

function drawZenCoin(coin) {
    const rewarded = getZenState().coins < ZEN_DAILY_CAP;
    const y = coin.y + Math.sin(elapsed / 300 + coin.phase) * 3;

    drawGlow(ctx, rewarded ? "255,215,90" : "190,230,255", coin.x, y, 20, 0.5);

    ctx.font = "22px Segoe UI Emoji, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText(rewarded ? "🪙" : "⭐", coin.x, y);
}

modePicker.querySelectorAll(".mode-chip").forEach(chip => chip.setAttribute("tabindex", "0"));
updateModeUi();

