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

    // Estrela dourada ativa: o vão ganha uma moeda-estrela.
    if (!isSpecial && powerups.star > 0) pipe.starCoin = true;

    pipes.push(pipe);

    // Às vezes um item aparece no meio do vão de um cano comum.
    pipesSincePickup++;

    if (!isSpecial && !pipe.starCoin && score >= 2 && pipesSincePickup >= 4 && !activeMods.noPickups && Math.random() < getPickupChance()) {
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

    if (pickup.type === "balloon") {
        powerups.balloon = BALLOON_MS;
    }

    if (pickup.type === "shrink") {
        // Se já estava pequeno, só renova o tempo (sem refazer a animação de encolher).
        const alreadySmall = powerups.shrink > 250;

        powerups.shrinkMax = getShrinkDuration();
        powerups.shrink = alreadySmall ? powerups.shrinkMax - 250 : powerups.shrinkMax;
        toast = t("🌀 Encolheu por {n} segundos!", { n: (Math.round(powerups.shrinkMax / 100) / 10).toLocaleString(document.documentElement.lang) });
    }

    if (pickup.type === "star") {
        powerups.star = STAR_MS;
        toast = t("⭐ Estrela dourada! Moedas-estrela valem {n} nos próximos canos.", { n: STAR_COIN_VALUE });
    }

    // Reação do gato ao item (estrela e balão têm rosto próprio enquanto duram).
    const reaction = { shield: "confident", shrink: "surprised", magnet: "happy", slow: "happy" }[pickup.type];

    if (reaction) setCatFace(reaction, 700);

    trackEvent("powerup/" + pickup.type);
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
    setCatFace("scared", 650);
    showToast(t("🛡️ O escudo te salvou!"));
}

// Retorna true se a batida foi absorvida (o jogo continua) e false se acabou.
function absorbHit(kind) {
    // Com o balão o gato atravessa tudo.
    if (powerups.balloon > 0) return true;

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
    const halfWidth = CAT_HALF_WIDTH; // tamanho normal: vale também quando o gato volta a crescer

    return pipes.some(pipe =>
        bird.x + halfWidth > pipe.x &&
        bird.x - halfWidth < pipe.x + PIPE_WIDTH
    );
}

function tickPowerups(delta) {
    powerups.slow = Math.max(0, powerups.slow - delta);
    powerups.magnet = Math.max(0, powerups.magnet - delta);
    powerups.star = Math.max(0, powerups.star - delta);

    if (powerups.balloon > 0) {
        powerups.balloon = Math.max(0, powerups.balloon - delta);

        // Quando o balão estoura, o gato pisca um instante antes de voltar a bater.
        if (powerups.balloon === 0) {
            powerups.invuln = Math.max(powerups.invuln, BALLOON_EXIT_MS);
            bird.velocity = 0;
            addSparks(bird.x, bird.y - 34, "#ff8aa5", 10, 0.2);
        }
    }

    if (powerups.shrink > 0) {
        powerups.shrink = Math.max(0, powerups.shrink - delta);

        // Não volta a crescer no meio de um cano: espera sair dele.
        if (powerups.shrink < 250 && isOverlappingAnyPipe()) powerups.shrink = 250;
    }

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
        ctx.arc(bird.x, bird.y, 38 * catScale(), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }

    // Estrela dourada: brilho quente nas bordas e faíscas em volta do gato.
    if (powerups.star > 0) {
        const fade = Math.min(1, powerups.star / 600);
        const glow = ctx.createRadialGradient(GAME_W / 2, GAME_H / 2, GAME_H * 0.35, GAME_W / 2, GAME_H / 2, GAME_H * 0.9);

        glow.addColorStop(0, "rgba(255,215,90,0)");
        glow.addColorStop(1, `rgba(255,200,60,${0.16 * fade})`);
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, GAME_W, GAME_H);

        if (Math.random() < 0.25) addSparks(bird.x - 10, bird.y, "#ffe27a", 1, 0.06);
    }

    // Encolher: anel roxo girando enquanto o gato está pequeno.
    if (powerups.shrink > 0) {
        const radius = 30 * catScale();

        ctx.save();
        ctx.strokeStyle = "rgba(170,140,255,.75)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 6]);
        ctx.lineDashOffset = -elapsed / 30;
        ctx.beginPath();
        ctx.arc(bird.x, bird.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }
}

// Balão preso no gato (desenhado antes do gato, para o fio ficar atrás).
function drawBalloon() {
    if (powerups.balloon <= 0) return;

    const sway = Math.sin(elapsed / 260) * 4;
    const bx = bird.x - 6 + sway;
    const by = bird.y - 58;
    // Pisca no último meio segundo, avisando que vai estourar.
    const ending = powerups.balloon < 500 && Math.floor(elapsed / 80) % 2 === 0;

    ctx.save();
    ctx.globalAlpha = ending ? 0.45 : 1;

    ctx.strokeStyle = "rgba(255,255,255,.75)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(bird.x - 2, bird.y - 14);
    ctx.quadraticCurveTo(bx + 6, by + 30, bx, by + 22);
    ctx.stroke();

    const fill = ctx.createRadialGradient(bx - 6, by - 8, 2, bx, by, 24);

    fill.addColorStop(0, "#ffd0dc");
    fill.addColorStop(0.35, "#ff6f91");
    fill.addColorStop(1, "#d8335f");
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(bx, by, 17, 21, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nó do balão.
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 23);
    ctx.lineTo(bx + 4, by + 23);
    ctx.lineTo(bx, by + 18);
    ctx.closePath();
    ctx.fill();

    // Reflexo.
    ctx.fillStyle = "rgba(255,255,255,.55)";
    ctx.beginPath();
    ctx.ellipse(bx - 7, by - 8, 4, 7, -0.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
}

// Moeda-estrela no meio do vão (Estrela dourada).
function drawStarCoin(pipe) {
    if (!pipe.starCoin || pipe.starTaken) return;

    const x = pipe.x + PIPE_WIDTH / 2;
    const y = (pipe.top + pipe.bottom) / 2 + Math.sin(elapsed / 220 + pipe.x * 0.03) * 3;

    drawGlow(ctx, "255,215,90", x, y, 24, 0.6);

    ctx.save();
    ctx.font = "22px Segoe UI Emoji, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff";
    ctx.fillText("⭐", x, y + 1);
    ctx.restore();
}

// Canos dourados enquanto a Estrela dourada está ativa.
function drawStarPipeGlow(pipe, x) {
    if (powerups.star <= 0) return;

    const alpha = 0.22 * Math.min(1, powerups.star / 600) * (0.75 + 0.25 * Math.sin(elapsed / 160));

    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgba(255,200,70,${alpha})`;
    ctx.fillRect(x, 0, PIPE_WIDTH, pipe.top);
    ctx.fillRect(x, pipe.bottom, PIPE_WIDTH, GAME_H - pipe.bottom);
    ctx.restore();
}

function drawPowerupHud() {
    const items = [];

    if (powerups.shield) items.push({ info: POWERUP_INFO.shield, fraction: 1 });
    if (powerups.slow > 0) items.push({ info: POWERUP_INFO.slow, fraction: powerups.slow / (powerups.slowMax || SLOW_MS) });
    if (powerups.magnet > 0) items.push({ info: POWERUP_INFO.magnet, fraction: powerups.magnet / (powerups.magnetMax || MAGNET_MS) });
    if (powerups.balloon > 0) items.push({ info: POWERUP_INFO.balloon, fraction: powerups.balloon / BALLOON_MS });
    if (powerups.shrink > 0) items.push({ info: POWERUP_INFO.shrink, fraction: powerups.shrink / (powerups.shrinkMax || SHRINK_MS) });
    if (powerups.star > 0) items.push({ info: POWERUP_INFO.star, fraction: powerups.star / STAR_MS });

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

