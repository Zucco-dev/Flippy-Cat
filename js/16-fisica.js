"use strict";

// ========================================
// ATUALIZAÇÃO DA FÍSICA
// ========================================

function update(delta) {
    if (gameMode === "zen") {
        updateZen(delta);
        return;
    }

    tickPowerups(delta);
    updateEffects(delta);

    // Câmera lenta: o mundo anda mais devagar (a duração do efeito é em tempo real).
    if (powerups.slow > 0) delta *= SLOW_FACTOR;

    elapsed += delta;
    pipeTimer += delta;

    updateTrail(gameTrail, player.equipped.trail, delta, bird.x - 22, bird.y + 4, currentPipeSpeed);

    if (powerups.balloon > 0) {
        // Balão: o gato sobe suave até a altura de cruzeiro e flutua lá, sem gravidade.
        const cruiseY = GAME_H * 0.4 + Math.sin(elapsed / 300) * 6;

        bird.velocity = 0;
        bird.y += (cruiseY - bird.y) * Math.min(1, delta * 0.004);
        bird.rotation += (-0.12 - bird.rotation) * Math.min(1, delta * 0.01);
    } else {
        bird.velocity += GRAVITY * activeMods.gravity * delta;
        bird.y += bird.velocity * delta;

        bird.rotation = Math.min(0.8, Math.max(-0.45, bird.velocity * 1.5));
    }

    // Tamanho do gato (muda com o Encolher).
    const halfW = catHalfWidth();
    const halfH = catHalfHeight();

    // A velocidade sobe suavemente; o espaçamento entre canos se mantém.
    currentPipeSpeed += (getTargetPipeSpeed() - currentPipeSpeed) * Math.min(1, delta * 0.002);

    if (pipeTimer >= (PIPE_SPACING * activeMods.spacing) / currentPipeSpeed) {
        createPipe();
        pipeTimer = 0;
    }

    for (const pipe of pipes) {
        pipe.x -= currentPipeSpeed * delta;

        if (pipe.special) {
            pipe.moveTime += delta * 0.0018;
            const offset = Math.sin(pipe.moveTime) * pipe.moveAmplitude;

            pipe.top = pipe.baseTop + offset;
            pipe.bottom = pipe.baseBottom + offset;

            // A moeda acompanha o centro do espaço livre entre os canos.
            pipe.coinY = (pipe.top + pipe.bottom) / 2;

            if (!pipe.coinCollected) {
                const magnet = powerups.magnet > 0;

                pipe.pullX = pipe.pullX || 0;
                pipe.pullY = pipe.pullY || 0;

                let coinX = pipe.x + PIPE_WIDTH / 2 + pipe.pullX;
                let coinY = pipe.coinY + pipe.pullY;

                // Com o ímã ativo, a moeda voa em direção ao gato deixando um rastro.
                if (magnet && Math.hypot(bird.x - coinX, bird.y - coinY) < 200) {
                    const pull = Math.min(1, delta * 0.011);

                    pipe.pullX += (bird.x - coinX) * pull;
                    pipe.pullY += (bird.y - coinY) * pull;
                    coinX = pipe.x + PIPE_WIDTH / 2 + pipe.pullX;
                    coinY = pipe.coinY + pipe.pullY;

                    if (Math.random() < 0.7) addSparks(coinX, coinY, "#ffe58a", 1, 0.05);
                }

                const closeX = Math.abs(bird.x - coinX) < halfW + 11;
                const closeY = Math.abs(bird.y - coinY) < halfH + 11;

                if (closeX && closeY) {
                    const reward = magnet ? 20 : 10;

                    pipe.coinCollected = true;
                    earnCoin(reward);
                    trackDailyMissionProgress("specialCoins", 1);
                    showToast(t("Moeda especial! +{n} moedas 🪙", { n: reward }));
                    setCatFace("happy", 500);
                    playScoreSound();
                    vibrate(25);
                    burstCoin(coinX, coinY, reward);
                }
            }
        }

        // Moeda-estrela no meio do vão (Estrela dourada).
        if (pipe.starCoin && !pipe.starTaken) {
            const starX = pipe.x + PIPE_WIDTH / 2;
            const starY = (pipe.top + pipe.bottom) / 2;

            if (Math.abs(bird.x - starX) < halfW + 12 && Math.abs(bird.y - starY) < halfH + 12) {
                pipe.starTaken = true;
                setCatFace("happy", 350);
                earnCoin(STAR_COIN_VALUE);
                addFloatingText(starX + 20, starY - 20, `+${STAR_COIN_VALUE} 🪙`, "#ffd45a");
                addSparks(starX, starY, "#ffe27a", 12, 0.22);
                playScoreSound();
                vibrate(15);
            }
        }

        if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
            pipe.passed = true;

            // Passou raspando? O gato fecha os olhos de nervoso.
            // (Com balão ou piscando de proteção ele atravessa, então não conta.)
            if (pipe.closest !== undefined && pipe.closest < 9 && pipe.closest > -halfH &&
                powerups.balloon <= 0 && powerups.invuln <= 0) {
                setCatFace("squint", 550);
            }
            score++;
            player.consecutivePipes++;
            if (gameMode === "classic") trackDailyMissionProgress("score", score, true);

            earnCoin(powerups.magnet > 0 ? 2 : 1);
            playScoreSound();
            vibrate(12);

            if (powerups.magnet > 0) {
                addFloatingText(bird.x + 30, bird.y - 24, "+2 🪙", "#ffd45a");
                addSparks(bird.x + 18, bird.y - 10, "#ffd45a", 6, 0.16);
            }

            scoreElement.textContent = score;

            // Só o modo clássico vale para recorde, nível, conquistas e missões de pontos.
            if (gameMode === "classic" && score > player.record) {
                registerRecord();
                player.record = score;

                // Atualização leve; os painéis são redesenhados no fim da partida.
                player.level = Math.floor(player.record / 5) + 1;
                levelElement.textContent = player.level;
                recordElement.textContent = player.record;
            }

            if (gameMode === "classic") checkAllAchievements();
            checkChallengeGoal();
        }
    }

    pipes = pipes.filter(pipe => pipe.x + PIPE_WIDTH > -10);

    // Itens: andam com os canos e são pegos ao encostar.
    for (const pickup of pickups) {
        pickup.x -= currentPipeSpeed * delta;

        if (
            !pickup.taken &&
            Math.abs(bird.x - pickup.x) < halfW + 12 &&
            Math.abs(bird.y - pickup.y) < halfH + 12
        ) {
            pickup.taken = true;
            collectPickup(pickup);
        }
    }

    pickups = pickups.filter(pickup => !pickup.taken && pickup.x > -30);

    if (
        bird.y - halfH < 0 ||
        bird.y + halfH > GAME_H
    ) {
        if (!absorbHit("bounds")) return;
    }

    for (const pipe of pipes) {
        const overlapsX =
            bird.x + halfW > pipe.x &&
            bird.x - halfW < pipe.x + PIPE_WIDTH;

        const hitsPipe =
            bird.y - halfH < pipe.top ||
            bird.y + halfH > pipe.bottom;

        // Menor folga entre o gato e o cano enquanto passa por ele.
        if (overlapsX && !pipe.passed) {
            const gap = Math.min(bird.y - halfH - pipe.top, pipe.bottom - (bird.y + halfH));

            pipe.closest = pipe.closest === undefined ? gap : Math.min(pipe.closest, gap);
        }

        if (overlapsX && hitsPipe) {
            if (!absorbHit("pipe")) return;
            break;
        }
    }
}

