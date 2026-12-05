"use strict";

// ========================================
// LOOP PRINCIPAL
// ========================================

function gameLoop(timestamp) {
    if (state !== "running") return;

    if (lastTime === 0) lastTime = timestamp;

    const frameTime = Math.min(timestamp - lastTime, PHYSICS_STEP * MAX_STEPS_PER_FRAME);
    lastTime = timestamp;

    physicsAccumulator += frameTime;

    while (physicsAccumulator >= PHYSICS_STEP && state === "running") {
        update(PHYSICS_STEP);
        physicsAccumulator -= PHYSICS_STEP;
    }

    draw();

    if (state === "running") {
        animationId = requestAnimationFrame(gameLoop);
    }
}

// ========================================
// FIM DA PARTIDA
// ========================================

function endGame() {
    if (state !== "running") return;

    state = "over";
    gameOverTime = performance.now();
    stopGame();

    playLoseSound();
    vibrate([70, 40, 120]);

    if (gameMode === "classic") {
        player.bestSurvival = Math.max(player.bestSurvival, elapsed);

        if (score > player.record) {
            registerRecord();
            player.record = score;
        }
    }

    savePlayer();
    updateProgress();

    if (gameMode === "classic") checkAllAchievements();

    // Onde as partidas terminam (pontuação em faixas), para equilibrar a dificuldade.
    const modeName = gameMode === "challenge" ? "desafio/" + getTodayChallenge().id : gameMode;
    trackEvent("partida/fim/" + modeName + "/" + scoreBucket(score));

    // Ranking online: só o modo clássico conta.
    if (gameMode === "classic" && typeof submitRankingScore === "function") {
        submitRankingScore(score, elapsed);
    }

    startDeathAnimation();
}

// ========================================
// ANIMAÇÃO DE MORTE
// ========================================

const DEATH_MESSAGE_DELAY = 600; // ms até aparecer "Fim de jogo"
const DEATH_SHAKE_TIME = 350;    // ms de tremor da tela
const DEATH_FLASH_TIME = 180;    // ms do flash branco

function startDeathAnimation() {
    const reducedMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const death = {
        time: 0,
        last: null,
        spin: (Math.random() < 0.5 ? -1 : 1) * 0.012,
        reducedMotion
    };

    // O gato dá um pulinho para cima e cai.
    bird.velocity = -0.22;

    function frame(timestamp) {
        if (state !== "over") return;

        if (death.last === null) death.last = timestamp;

        const delta = Math.min(timestamp - death.last, 32);
        death.last = timestamp;
        death.time += delta;

        bird.velocity += GRAVITY * delta;
        bird.y += bird.velocity * delta;

        if (!death.reducedMotion) {
            bird.rotation += death.spin * delta;
        }

        drawDeathFrame(death);

        if (death.time >= DEATH_MESSAGE_DELAY) {
            animationId = null;

            showGameOverMessage();
            return;
        }

        animationId = requestAnimationFrame(frame);
    }

    animationId = requestAnimationFrame(frame);
}

function drawDeathFrame(death) {
    ctx.save();

    // Tremor da tela, diminuindo até parar.
    if (!death.reducedMotion && death.time < DEATH_SHAKE_TIME) {
        const strength = 8 * (1 - death.time / DEATH_SHAKE_TIME);
        ctx.translate(
            (Math.random() * 2 - 1) * strength,
            (Math.random() * 2 - 1) * strength
        );
    }

    ctx.clearRect(-20, -20, GAME_W + 40, GAME_H + 40);
    drawBackground();

    for (const pipe of pipes) {
        drawPipe(pipe);
    }

    pickups.forEach(drawPickup);

    drawCat();

    ctx.restore();

    // Flash branco rápido no impacto.
    if (death.time < DEATH_FLASH_TIME) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * (1 - death.time / DEATH_FLASH_TIME)})`;
        ctx.fillRect(0, 0, GAME_W, GAME_H);
    }
}

// ========================================
// ESTRELAS DO MENU
// ========================================

function createStars() {
    const container = $("stars");
    if (!container) return;

    for (let i = 0; i < 55; i++) {
        const star = document.createElement("span");

        star.className = "star";
        star.style.left = Math.random() * 100 + "%";
        star.style.top = Math.random() * 100 + "%";
        star.style.animationDelay = Math.random() * 3 + "s";

        container.appendChild(star);
    }
}

