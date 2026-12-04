"use strict";

// ========================================
// OBSTÁCULOS
// ========================================

function createPipe() {
    const margin = 65;
    const gap = getCurrentGap();

    // Canos especiais aparecem aleatoriamente, sem ficarem muito próximos.
    const isSpecial = pipesUntilSpecial === 0 && Math.random() < 0.22;
    const moveAmplitude = 55;
    const minTop = margin + (isSpecial ? moveAmplitude : 0);
    const maxTop = GAME_H - gap - margin - (isSpecial ? moveAmplitude : 0);
    let topHeight = minTop + Math.random() * Math.max(1, maxTop - minTop);

    // Em telas altas o vão não "pula" longe demais de um cano para o outro.
    if (lastPipeTop !== null) {
        const shift = activeMods.shift || MAX_PIPE_SHIFT;

        topHeight = Math.max(lastPipeTop - shift, Math.min(lastPipeTop + shift, topHeight));
        topHeight = Math.max(minTop, Math.min(maxTop, topHeight));
    }

    lastPipeTop = topHeight;

    if (isSpecial) {
        pipesUntilSpecial = 2 + Math.floor(Math.random() * 3);
    } else if (pipesUntilSpecial > 0) {
        pipesUntilSpecial--;
    }

    const pipe = {
        x: GAME_W + 10,
        top: topHeight,
        bottom: topHeight + gap,
        passed: false,
        special: isSpecial,
        coinCollected: false
    };

    if (isSpecial) {
        pipe.baseTop = pipe.top;
        pipe.baseBottom = pipe.bottom;
        pipe.moveTime = Math.random() * Math.PI * 2;
        pipe.moveAmplitude = moveAmplitude;
    }

    pipes.push(pipe);

    // Às vezes um item aparece no meio do vão de um cano comum.
    pipesSincePickup++;

    if (!isSpecial && score >= 2 && pipesSincePickup >= 4 && !activeMods.noPickups && Math.random() < getPickupChance()) {
        const types = Object.keys(POWERUP_INFO).filter(type => type !== "shield" || !powerups.shield);

        pickups.push({
            x: pipe.x + PIPE_WIDTH / 2,
            y: (pipe.top + pipe.bottom) / 2,
            type: types[Math.floor(Math.random() * types.length)]
        });

        pipesSincePickup = 0;
    }
}

// ========================================
// POWER-UPS
// ========================================

function collectPickup(pickup) {
    const info = POWERUP_INFO[pickup.type];

    let toast = info.toast;

    if (pickup.type === "shield") powerups.shield = true;

    if (pickup.type === "slow") {
        powerups.slowMax = getSlowDuration();
        powerups.slow = powerups.slowMax;
        toast = t("🐢 Câmera lenta por {n} segundos!", { n: Math.round(powerups.slowMax / 100) / 10 });
    }

    if (pickup.type === "magnet") {
        powerups.magnetMax = getMagnetDuration();
        powerups.magnet = powerups.magnetMax;
        toast = t("🧲 Ímã! Moedas em dobro por {n} segundos.", { n: Math.round(powerups.magnetMax / 100) / 10 });
    }

    showToast(toast);
    playPowerupSound();
    vibrate([20, 30, 20]);

    addRing(pickup.x, pickup.y, info.color, 10, 44);
    addSparks(pickup.x, pickup.y, `rgb(${info.color})`, 14, 0.24);
}

function breakShield() {
    powerups.shield = false;
    powerups.invuln = SHIELD_INVULN_MS;

    vibrate(60);
    playShieldBreakSound();
    showToast(t("🛡️ O escudo te salvou!"));
}

// Retorna true se a batida foi absorvida (o jogo continua) e false se acabou.
function absorbHit(kind) {
    if (kind === "bounds") {
        if (powerups.shield || powerups.invuln > 0) {
            const atBottom = bird.y > GAME_H / 2;

            bird.y = atBottom ? GAME_H - CAT_HALF_HEIGHT - 2 : CAT_HALF_HEIGHT + 2;
            bird.velocity = atBottom ? FLAP_FORCE : 0.05;

            if (powerups.shield) breakShield();

            return true;
        }

        endGame();
        return false;
    }

    if (powerups.invuln > 0) return true;

    if (powerups.shield) {
        breakShield();
        return true;
    }

    endGame();
    return false;
}

function isOverlappingAnyPipe() {
    return pipes.some(pipe =>
        bird.x + CAT_HALF_WIDTH > pipe.x &&
        bird.x - CAT_HALF_WIDTH < pipe.x + PIPE_WIDTH
    );
}

function tickPowerups(delta) {
    powerups.slow = Math.max(0, powerups.slow - delta);
    powerups.magnet = Math.max(0, powerups.magnet - delta);

    if (powerups.invuln > 0) {
        powerups.invuln -= delta;

        // Não acaba a proteção com o gato ainda dentro de um cano.
        if (powerups.invuln <= 0 && isOverlappingAnyPipe()) powerups.invuln = 1;
    }
}

function drawPickup(pickup) {
    const info = POWERUP_INFO[pickup.type];
    const bob = Math.sin(elapsed / 250 + pickup.x * 0.05) * 3;
    const y = pickup.y + bob;

    drawGlow(ctx, info.color, pickup.x, y, 30, 0.55 + Math.sin(elapsed / 200) * 0.15);

    ctx.fillStyle = "rgba(14,8,30,.65)";
    ctx.strokeStyle = `rgba(${info.color},.95)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pickup.x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = "19px Segoe UI Emoji, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(info.emoji, pickup.x, y + 1);
}

function drawPowerupEffects() {
    if (powerups.slow > 0) {
        ctx.fillStyle = "rgba(110,190,255,.10)";
        ctx.fillRect(0, 0, GAME_W, GAME_H);
    }

    if (powerups.magnet > 0) {
        const pulse = (elapsed % 700) / 700;

        ctx.strokeStyle = `rgba(255,205,80,${0.55 * (1 - pulse)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, 30 + pulse * 26, 0, Math.PI * 2);
        ctx.stroke();
    }

    if (powerups.shield) {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed / 180);

        ctx.fillStyle = `rgba(120,230,255,${0.12 + pulse * 0.08})`;
        ctx.strokeStyle = `rgba(150,240,255,${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
}

function drawPowerupHud() {
    const items = [];

    if (powerups.shield) items.push({ info: POWERUP_INFO.shield, fraction: 1 });
    if (powerups.slow > 0) items.push({ info: POWERUP_INFO.slow, fraction: powerups.slow / (powerups.slowMax || SLOW_MS) });
    if (powerups.magnet > 0) items.push({ info: POWERUP_INFO.magnet, fraction: powerups.magnet / (powerups.magnetMax || MAGNET_MS) });

    items.forEach((item, index) => {
        const x = 8;
        const y = 48 + index * 28;
        const w = 86;
        const h = 22;

        ctx.save();
        ctx.fillStyle = "rgba(10,6,24,.66)";
        ctx.strokeStyle = `rgba(${item.info.color},.85)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 11);
        ctx.fill();
        ctx.stroke();

        ctx.font = "13px Segoe UI Emoji, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#fff";
        ctx.fillText(item.info.emoji, x + 14, y + h / 2 + 1);

        ctx.fillStyle = "rgba(255,255,255,.18)";
        ctx.fillRect(x + 28, y + h / 2 - 2.5, w - 38, 5);
        ctx.fillStyle = `rgb(${item.info.color})`;
        ctx.fillRect(x + 28, y + h / 2 - 2.5, (w - 38) * item.fraction, 5);
        ctx.restore();
    });
}

