"use strict";

// ========================================
// DESENHO DO GATO
// ========================================

// ========================================
// RASTROS E ACESSÓRIOS DO GATO
// ========================================

function heartPath(t, x, y, s) {
    t.beginPath();
    t.moveTo(x, y + s * 0.9);
    t.bezierCurveTo(x - s * 1.5, y + s * 0.1, x - s * 1.0, y - s * 1.0, x, y - s * 0.3);
    t.bezierCurveTo(x + s * 1.0, y - s * 1.0, x + s * 1.5, y + s * 0.1, x, y + s * 0.9);
    t.closePath();
}

// Cada acessório é desenhado no mesmo sistema de coordenadas do gato
// (cabeça em torno de x = -15, y = -17; olhos em y = -22).
const ACCESSORY_DRAW = {
    cap(t) {
        t.fillStyle = "#3b82f6";
        t.strokeStyle = "#1e3a8a";
        t.lineWidth = 2;
        t.beginPath();
        t.ellipse(-15, -38, 20, 15, 0, Math.PI, 0);
        t.closePath();
        t.fill();
        t.stroke();

        t.fillStyle = "#2563eb";
        t.beginPath();
        t.ellipse(-32, -38, 13, 4.5, 0, 0, Math.PI * 2);
        t.fill();
        t.stroke();

        t.fillStyle = "#1e3a8a";
        t.beginPath();
        t.arc(-15, -53, 2.4, 0, Math.PI * 2);
        t.fill();

        t.strokeStyle = "rgba(255,255,255,.55)";
        t.lineWidth = 2;
        t.beginPath();
        t.moveTo(-31, -44);
        t.quadraticCurveTo(-15, -57, 0, -45);
        t.stroke();
    },

    tophat(t) {
        t.fillStyle = "#23233a";
        t.strokeStyle = "#0b0b14";
        t.lineWidth = 2;
        t.beginPath();
        t.ellipse(-15, -40, 26, 5.5, 0, 0, Math.PI * 2);
        t.fill();
        t.stroke();

        t.fillRect(-27, -76, 24, 36);
        t.strokeRect(-27, -76, 24, 36);

        t.fillStyle = "#e0405a";
        t.fillRect(-27, -51, 24, 7);

        t.fillStyle = "rgba(255,255,255,.2)";
        t.fillRect(-25, -74, 4, 30);

        t.fillStyle = "#2f2f4a";
        t.beginPath();
        t.ellipse(-15, -76, 12, 3.6, 0, 0, Math.PI * 2);
        t.fill();
        t.stroke();
    },

    wizard(t) {
        t.fillStyle = "#5b34c9";
        t.strokeStyle = "#2e1a73";
        t.lineWidth = 2;
        t.beginPath();
        t.ellipse(-15, -40, 29, 6.5, 0, 0, Math.PI * 2);
        t.fill();
        t.stroke();

        t.fillStyle = "#6d3fd0";
        t.beginPath();
        t.moveTo(-33, -41);
        t.quadraticCurveTo(-24, -62, -14, -96);
        t.quadraticCurveTo(-10, -98, -8, -92);
        t.quadraticCurveTo(-2, -66, 3, -41);
        t.closePath();
        t.fill();
        t.stroke();

        t.fillStyle = "#f2c94c";
        t.fillRect(-32, -49, 35, 6);

        drawSparkle(t, -18, -66, 4, 1, "#ffe066");
        drawSparkle(t, -9, -56, 3, 1, "#ffe066");
        drawSparkle(t, -22, -53, 2.4, 1, "#fff4b0");
    },

    crown(t) {
        t.fillStyle = "#ffd23f";
        t.strokeStyle = "#b7791f";
        t.lineWidth = 2;
        t.beginPath();
        t.moveTo(-32, -41);
        t.lineTo(-35, -62);
        t.lineTo(-25, -52);
        t.lineTo(-15, -66);
        t.lineTo(-5, -52);
        t.lineTo(5, -62);
        t.lineTo(2, -41);
        t.closePath();
        t.fill();
        t.stroke();

        t.fillStyle = "#ffe98a";
        t.fillRect(-31, -47, 32, 3);

        [[-24, "#ff4d6d"], [-15, "#4dabff"], [-6, "#5be37d"]].forEach(([x, color]) => {
            t.fillStyle = color;
            t.beginPath();
            t.arc(x, -50, 2.4, 0, Math.PI * 2);
            t.fill();
        });
    },

    round(t) {
        t.strokeStyle = "#c9a227";
        t.lineWidth = 2.2;
        t.fillStyle = "rgba(190,225,255,.22)";

        [-28, -10].forEach(x => {
            t.beginPath();
            t.arc(x, -22, 8.6, 0, Math.PI * 2);
            t.fill();
            t.stroke();
        });

        t.beginPath();
        t.moveTo(-19.4, -24);
        t.quadraticCurveTo(-19, -28, -18.6, -24);
        t.moveTo(-36.6, -24);
        t.lineTo(-42, -28);
        t.moveTo(-1.4, -24);
        t.lineTo(4, -28);
        t.stroke();

        t.strokeStyle = "rgba(255,255,255,.8)";
        t.lineWidth = 1.5;
        t.beginPath();
        t.arc(-28, -22, 5.6, Math.PI * 1.1, Math.PI * 1.45);
        t.arc(-10, -22, 5.6, Math.PI * 1.1, Math.PI * 1.45);
        t.stroke();
    },

    sun(t) {
        t.fillStyle = "#10121c";
        t.strokeStyle = "#000";
        t.lineWidth = 1.6;

        [[-36.5], [-18.5]].forEach(([x]) => {
            t.beginPath();
            t.roundRect(x, -30, 17.5, 15, 5);
            t.fill();
            t.stroke();
        });

        t.beginPath();
        t.moveTo(-19, -26);
        t.lineTo(-18.5, -26);
        t.moveTo(-36.5, -26);
        t.lineTo(-42, -29);
        t.moveTo(-1, -26);
        t.lineTo(4.5, -29);
        t.stroke();

        t.strokeStyle = "rgba(255,255,255,.45)";
        t.lineWidth = 1.6;
        t.beginPath();
        t.moveTo(-33, -27);
        t.lineTo(-28, -32 + 3);
        t.moveTo(-15, -27);
        t.lineTo(-10, -29);
        t.stroke();
    },

    heart(t) {
        t.fillStyle = "rgba(255,70,130,.62)";
        t.strokeStyle = "#c2255c";
        t.lineWidth = 2;

        [-28, -10].forEach(x => {
            heartPath(t, x, -22, 9);
            t.fill();
            t.stroke();
        });

        t.beginPath();
        t.moveTo(-20, -25);
        t.lineTo(-18, -25);
        t.moveTo(-38, -26);
        t.lineTo(-43, -29);
        t.moveTo(0, -26);
        t.lineTo(5, -29);
        t.stroke();
    },

    pinkbow(t) {
        const cx = -2;
        const cy = -45;

        t.fillStyle = "#ff6fa8";
        t.strokeStyle = "#c2417c";
        t.lineWidth = 1.8;

        [-1, 1].forEach(side => {
            t.beginPath();
            t.moveTo(cx, cy);
            t.lineTo(cx + side * 14, cy - 8);
            t.lineTo(cx + side * 14, cy + 8);
            t.closePath();
            t.fill();
            t.stroke();
        });

        t.fillStyle = "#ff4d94";
        t.beginPath();
        t.arc(cx, cy, 4, 0, Math.PI * 2);
        t.fill();
        t.stroke();
    },

    bowtie(t) {
        const cx = -16;
        const cy = 9;

        t.fillStyle = "#e5484d";
        t.strokeStyle = "#7a1212";
        t.lineWidth = 1.8;

        [-1, 1].forEach(side => {
            t.beginPath();
            t.moveTo(cx, cy);
            t.lineTo(cx + side * 13, cy - 7);
            t.lineTo(cx + side * 13, cy + 7);
            t.closePath();
            t.fill();
            t.stroke();
        });

        t.fillStyle = "#c92a2a";
        t.beginPath();
        t.arc(cx, cy, 3.6, 0, Math.PI * 2);
        t.fill();
        t.stroke();
    },

    bell(t) {
        t.lineCap = "round";
        t.strokeStyle = "#7a1212";
        t.lineWidth = 7;
        t.beginPath();
        t.moveTo(-37, 1);
        t.quadraticCurveTo(-16, 18, 5, 1);
        t.stroke();

        t.strokeStyle = "#e5484d";
        t.lineWidth = 4;
        t.stroke();

        t.fillStyle = "#ffd23f";
        t.strokeStyle = "#b7791f";
        t.lineWidth = 1.6;
        t.beginPath();
        t.arc(-16, 14, 4.6, 0, Math.PI * 2);
        t.fill();
        t.stroke();

        t.beginPath();
        t.moveTo(-19, 15);
        t.lineTo(-13, 15);
        t.stroke();
    }
};

function drawCatCosmetics(t, cosmetics) {
    if (!cosmetics) return;

    t.save();
    t.lineJoin = "round";
    t.lineCap = "round";

    // Do pescoço para cima: laço/coleira, óculos e chapéu por último.
    if (cosmetics.bow && ACCESSORY_DRAW[cosmetics.bow]) ACCESSORY_DRAW[cosmetics.bow](t);
    if (cosmetics.glasses && ACCESSORY_DRAW[cosmetics.glasses]) ACCESSORY_DRAW[cosmetics.glasses](t);
    if (cosmetics.hat && ACCESSORY_DRAW[cosmetics.hat]) ACCESSORY_DRAW[cosmetics.hat](t);

    t.restore();
}

// ---------- Rastros ----------

const TRAIL_RATE = { sparkle: 45, hearts: 13, fire: 90 };
const SPARK_COLORS = ["#fff4b0", "#ffe066", "#ffffff", "#ffd1f0", "#bfe9ff"];
const HEART_COLORS = ["#ff5c8a", "#ff8fb1", "#ff3d6e", "#ffb3c9"];
const RAINBOW_COLORS = ["#ff4d4d", "#ff9f43", "#ffe14d", "#5be37d", "#4dabff", "#a86bff"];
const RAINBOW_LIFE = 900;

function createTrailState() {
    return { particles: [], path: [], acc: 0, pathAcc: 0, scale: 1 };
}

function makeTrailParticle(type, x, y, scale) {
    const r = Math.random;

    if (type === "sparkle") {
        return {
            type, x: x + (r() - 0.5) * 10 * scale, y: y + (r() - 0.5) * 14 * scale,
            vx: (r() - 0.5) * 0.03 * scale, vy: (r() - 0.5) * 0.03 * scale,
            age: 0, life: 650 + r() * 350, size: (2.5 + r() * 3) * scale,
            color: SPARK_COLORS[Math.floor(r() * SPARK_COLORS.length)], phase: r() * 6
        };
    }

    if (type === "hearts") {
        return {
            type, x: x + (r() - 0.5) * 8 * scale, y: y + (r() - 0.5) * 8 * scale,
            vx: (r() - 0.5) * 0.012 * scale, vy: -(0.02 + r() * 0.025) * scale,
            age: 0, life: 900 + r() * 500, size: (4 + r() * 4) * scale,
            color: HEART_COLORS[Math.floor(r() * HEART_COLORS.length)], phase: r() * 6
        };
    }

    return {
        type: "fire", x: x + (r() - 0.5) * 6 * scale, y: y + (r() - 0.5) * 8 * scale,
        vx: (r() - 0.5) * 0.02 * scale, vy: -(0.01 + r() * 0.035) * scale,
        age: 0, life: 380 + r() * 260, size: (5 + r() * 5) * scale, phase: r() * 6
    };
}

// dt em ms; speed = quanto o "mundo" anda para a esquerda (px/ms).
function updateTrail(state, type, dt, x, y, speed, scale = 1) {
    dt = Math.min(dt, 50);
    state.scale = scale;

    for (const p of state.particles) {
        p.age += dt;
        p.x += (p.vx - speed) * dt;
        p.y += p.vy * dt;

        if (p.type === "hearts") p.x += Math.sin(p.age / 160 + p.phase) * 0.05 * scale * dt * 0.3;
    }

    state.particles = state.particles.filter(p => p.age < p.life);

    for (const point of state.path) {
        point.age += dt;
        point.x -= speed * dt;
    }

    state.path = state.path.filter(point => point.age < RAINBOW_LIFE);

    if (!type) {
        state.acc = 0;
        state.pathAcc = 0;
        return;
    }

    if (type === "rainbow") {
        state.pathAcc += dt;

        while (state.pathAcc >= 14) {
            state.pathAcc -= 14;
            state.path.push({ x, y, age: state.pathAcc });
        }

        return;
    }

    state.acc += dt;
    const interval = 1000 / TRAIL_RATE[type];

    while (state.acc >= interval) {
        state.acc -= interval;
        state.particles.push(makeTrailParticle(type, x, y, scale));
    }
}

function drawTrail(t, state, type) {
    if (state.path.length > 1) {
        t.save();
        t.lineCap = "round";
        t.lineWidth = 3.6 * state.scale;

        for (let i = 1; i < state.path.length; i++) {
            const a = state.path[i - 1];
            const b = state.path[i];
            const alpha = Math.max(0, 1 - b.age / RAINBOW_LIFE);

            if (alpha <= 0 || Math.abs(a.x - b.x) > 60 * state.scale) continue;

            t.globalAlpha = alpha * 0.92;

            RAINBOW_COLORS.forEach((color, band) => {
                const offset = (band - 2.5) * 3.2 * state.scale;

                t.strokeStyle = color;
                t.beginPath();
                t.moveTo(a.x, a.y + offset);
                t.lineTo(b.x, b.y + offset);
                t.stroke();
            });
        }

        t.restore();
    }

    if (!state.particles.length) return;

    t.save();

    for (const p of state.particles) {
        const k = p.age / p.life;

        if (p.type === "sparkle") {
            const twinkle = 0.6 + 0.4 * Math.sin(p.age / 70 + p.phase);
            drawSparkle(t, p.x, p.y, p.size * (1 - k * 0.5), (1 - k) * twinkle, p.color);
        } else if (p.type === "hearts") {
            t.globalAlpha = 1 - k * k;
            t.fillStyle = p.color;
            heartPath(t, p.x, p.y, p.size * (1 - k * 0.3));
            t.fill();
        } else {
            const color = k < 0.3 ? "255,230,130" : k < 0.65 ? "255,140,50" : "225,60,30";

            t.globalCompositeOperation = "lighter";
            drawGlow(t, color, p.x, p.y, p.size * (1 - k * 0.75) * 1.45, (1 - k) * 0.72);
            t.globalCompositeOperation = "source-over";
        }
    }

    t.restore();
}

// ========================================
// EXPRESSÕES DO GATO
// ========================================
//
// Rostos possíveis:
//   normal, blink (piscando), happy (^^), squint (>_<, passou raspando), scared (caindo rápido),
//   surprised, determined (subindo), confident (pegou escudo), starEyes (estrela dourada),
//   sparkle (novo recorde), dizzy (bateu), calm (Zen), yawn (bocejo), sleep (dormindo no menu).
//
// As coordenadas abaixo são as do desenho do gato (olhos em x = -28 e x = -10, y = -22).

const CAT_EYES = [-28, -10];
const CAT_EYE_Y = -22;
const CAT_BLUSH_FACES = ["happy", "sparkle", "starEyes", "confident", "yawn"];

function drawStarShape(target, x, y, outer, inner, rotation = -Math.PI / 2) {
    target.beginPath();

    for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? outer : inner;
        const angle = rotation + (i * Math.PI) / 5;

        target.lineTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
    }

    target.closePath();
}

function drawNormalEye(target, skin, cx, cy, sizeBoost = 1) {
    target.fillStyle = skin.eye;
    target.beginPath();
    target.ellipse(cx, cy, 6.5 * sizeBoost, 8 * sizeBoost, -0.1, 0, Math.PI * 2);
    target.fill();

    target.fillStyle = "#ffffff";
    target.beginPath();
    target.arc(cx - 2, cy - 3, 2.3 * sizeBoost, 0, Math.PI * 2);
    target.fill();
}

function drawCatEyes(target, skin, face) {
    const cy = CAT_EYE_Y;

    target.lineCap = "round";
    target.lineJoin = "round";

    CAT_EYES.forEach((cx, index) => {
        // Direção do centro do rosto (para setinhas > < e sobrancelhas).
        const inward = index === 0 ? 1 : -1;

        switch (face) {
            case "blink":
            case "sleep":
                target.strokeStyle = skin.dark;
                target.lineWidth = 2.2;
                target.beginPath();
                target.moveTo(cx - 6, cy);
                target.quadraticCurveTo(cx, cy + 4, cx + 6, cy);
                target.stroke();
                break;

            case "happy":
            case "yawn":
                target.strokeStyle = skin.dark;
                target.lineWidth = 2.4;
                target.beginPath();
                target.moveTo(cx - 6, cy + 2);
                target.quadraticCurveTo(cx, cy - 6, cx + 6, cy + 2);
                target.stroke();
                break;

            case "squint":
                target.strokeStyle = skin.dark;
                target.lineWidth = 2.4;
                target.beginPath();
                target.moveTo(cx - 5 * inward, cy - 5);
                target.lineTo(cx + 4 * inward, cy);
                target.lineTo(cx - 5 * inward, cy + 5);
                target.stroke();
                break;

            case "scared":
            case "surprised":
                target.fillStyle = "#ffffff";
                target.strokeStyle = skin.dark;
                target.lineWidth = 1.4;
                target.beginPath();
                target.ellipse(cx, cy, 7.5, 8.5, 0, 0, Math.PI * 2);
                target.fill();
                target.stroke();

                target.fillStyle = skin.eye;
                target.beginPath();
                target.arc(cx, cy + (face === "scared" ? 2 : 0), face === "scared" ? 2.6 : 3.4, 0, Math.PI * 2);
                target.fill();
                break;

            case "starEyes":
                target.fillStyle = "#ffd447";
                target.strokeStyle = "#a8670f";
                target.lineWidth = 1.2;
                drawStarShape(target, cx, cy, 8, 3.6);
                target.fill();
                target.stroke();

                target.fillStyle = "#fff8d0";
                target.beginPath();
                target.arc(cx - 1.5, cy - 2, 1.3, 0, Math.PI * 2);
                target.fill();
                break;

            case "dizzy":
                target.strokeStyle = skin.dark;
                target.lineWidth = 2.4;
                target.beginPath();
                target.moveTo(cx - 5, cy - 5);
                target.lineTo(cx + 5, cy + 5);
                target.moveTo(cx + 5, cy - 5);
                target.lineTo(cx - 5, cy + 5);
                target.stroke();
                break;

            case "calm":
                // Olhos semicerrados: só a metade de baixo aparece.
                target.fillStyle = skin.eye;
                target.beginPath();
                target.ellipse(cx, cy + 1, 6.5, 5.5, 0, 0, Math.PI);
                target.closePath();
                target.fill();

                target.strokeStyle = skin.dark;
                target.lineWidth = 2;
                target.beginPath();
                target.moveTo(cx - 7, cy + 1);
                target.lineTo(cx + 7, cy + 1);
                target.stroke();
                break;

            case "sparkle":
                drawNormalEye(target, skin, cx, cy, 1.08);

                target.fillStyle = "#ffffff";
                drawStarShape(target, cx + 2.5, cy + 2.5, 2.6, 1);
                target.fill();
                break;

            default:
                drawNormalEye(target, skin, cx, cy);
        }

        // Sobrancelhas para dar emoção.
        if (["determined", "confident", "scared", "surprised"].includes(face)) {
            const worried = face === "scared" || face === "surprised";
            const innerY = worried ? cy - 17 : cy - 11;
            const outerY = worried ? cy - 12 : cy - 16;

            target.strokeStyle = skin.dark;
            target.lineWidth = 3.2;
            target.beginPath();
            target.moveTo(cx - 7 * inward, outerY);
            target.lineTo(cx + 6 * inward, innerY);
            target.stroke();
        }
    });
}

function drawCatMouth(target, skin, face) {
    target.strokeStyle = skin.dark;
    target.lineWidth = 1.5;

    // Risquinho do nariz até a boca.
    target.beginPath();
    target.moveTo(-19, -5);
    target.lineTo(-19, -2);
    target.stroke();

    if (face === "scared" || face === "surprised" || face === "yawn") {
        // Boca aberta em "O".
        const big = face === "yawn";

        target.fillStyle = "#7a2840";
        target.beginPath();
        target.ellipse(-19, big ? 3 : 2, big ? 4.5 : 3, big ? 6 : 3.8, 0, 0, Math.PI * 2);
        target.fill();
        target.stroke();

        if (big) {
            target.fillStyle = "#ff6f91";
            target.beginPath();
            target.ellipse(-19, 6.5, 3, 2, 0, 0, Math.PI * 2);
            target.fill();
        }

        return;
    }

    if (face === "happy" || face === "sparkle" || face === "starEyes" || face === "confident") {
        // Sorrisão aberto.
        target.fillStyle = "#7a2840";
        target.beginPath();
        target.moveTo(-25, -2);
        target.quadraticCurveTo(-19, 8, -13, -2);
        target.closePath();
        target.fill();
        target.stroke();

        target.fillStyle = "#ff6f91";
        target.beginPath();
        target.ellipse(-19, 2.5, 2.6, 1.8, 0, 0, Math.PI * 2);
        target.fill();
        return;
    }

    if (face === "dizzy") {
        // Boca em zigue-zague.
        target.beginPath();
        target.moveTo(-25, 0);
        target.lineTo(-22, -2);
        target.lineTo(-19, 0);
        target.lineTo(-16, -2);
        target.lineTo(-13, 0);
        target.stroke();
        return;
    }

    if (face === "squint" || face === "determined") {
        // Boca fechada e apertada.
        target.beginPath();
        target.moveTo(-23, -1);
        target.quadraticCurveTo(-19, 0.5, -15, -1);
        target.stroke();
        return;
    }

    // Boquinha "w" de gato.
    target.beginPath();
    target.moveTo(-19, -2);
    target.quadraticCurveTo(-23, 1, -25, -2);
    target.moveTo(-19, -2);
    target.quadraticCurveTo(-15, 1, -12, -2);
    target.stroke();

    if (face !== "sleep" && face !== "calm") {
        target.fillStyle = "#ff6f91";
        target.beginPath();
        target.ellipse(-19, 1, 2.3, 3, 0, 0, Math.PI * 2);
        target.fill();
    }
}

// Gotinha de suor e estrelinhas de tontura.
function drawCatFaceExtras(target, face) {
    const now = performance.now();

    if (face === "squint" || face === "scared") {
        target.fillStyle = "#9fdcff";
        target.strokeStyle = "#3d7fb0";
        target.lineWidth = 1;
        target.beginPath();
        target.moveTo(6, -40);
        target.quadraticCurveTo(12, -31, 6, -28);
        target.quadraticCurveTo(0, -31, 6, -40);
        target.fill();
        target.stroke();
    }

    if (face === "dizzy") {
        for (let i = 0; i < 3; i++) {
            const angle = now / 260 + (i * Math.PI * 2) / 3;
            const x = -15 + Math.cos(angle) * 20;
            const y = -50 + Math.sin(angle) * 6;

            target.fillStyle = "#ffe066";
            target.strokeStyle = "#a8670f";
            target.lineWidth = 1;
            drawStarShape(target, x, y, 5, 2.2, angle);
            target.fill();
            target.stroke();
        }
    }
}

// ----- Qual rosto mostrar -----

const catFace = { temp: "", tempUntil: 0, nextBlink: 0, blinkUntil: 0 };
let menuLastInteraction = performance.now();

// Expressão rápida por um tempo (ex.: pegou moeda, passou raspando).
function setCatFace(face, ms) {
    catFace.temp = face;
    catFace.tempUntil = performance.now() + ms;
}

function isBlinking(now) {
    if (now > catFace.nextBlink) {
        catFace.blinkUntil = now + 130;
        catFace.nextBlink = now + 2200 + Math.random() * 3200;
    }

    return now < catFace.blinkUntil;
}

function getGameCatFace() {
    const now = performance.now();

    if (state === "over") return "dizzy";

    if (gameMode === "zen") return isBlinking(now) ? "blink" : "calm";

    if (catFace.temp && now < catFace.tempUntil) return catFace.temp;

    if (powerups.star > 0) return "starEyes";
    if (powerups.balloon > 0) return "happy";

    if (state === "running" || state === "paused") {
        if (bird.velocity > 0.42) return "scared";
        if (bird.velocity < -0.15) return "determined";
    }

    return isBlinking(now) ? "blink" : "normal";
}

// No menu: pisca; parado por um tempo, boceja e cochila.
function getMenuCatFace() {
    const now = performance.now();
    const idle = now - menuLastInteraction;

    if (idle > 22500) return "sleep";
    if (idle > 20000) return "yawn";

    return isBlinking(now) ? "blink" : "normal";
}

function wakeMenuCat() {
    menuLastInteraction = performance.now();
}

document.addEventListener("pointerdown", wakeMenuCat);
document.addEventListener("keydown", wakeMenuCat);

// "Z z z" subindo da cabeça do gato dormindo (fora do desenho espelhado do gato).
function drawSleepZs(target, x, y, scale) {
    const now = performance.now();

    target.save();
    target.textAlign = "center";
    target.textBaseline = "middle";

    for (let i = 0; i < 3; i++) {
        const k = ((now / 1600) + i / 3) % 1;
        const size = (9 + i * 3) * scale;

        target.globalAlpha = Math.sin(k * Math.PI) * 0.9;
        target.fillStyle = "#ffffff";
        target.font = `900 ${size}px Nunito, sans-serif`;
        target.fillText("z", x + (12 + k * 26) * scale, y - (k * 40) * scale);
    }

    target.restore();
}

function drawCatCharacter(target, x, y, skin, scale = 1, rotation = 0, cosmetics = null, face = "normal") {
    target.save();
    target.translate(x, y);
    target.rotate(rotation);
    target.scale(-scale, scale);

    target.lineJoin = "round";
    target.lineCap = "round";

    target.lineWidth = 7;
    target.strokeStyle = skin.dark;
    target.beginPath();
    target.moveTo(27, 5);
    target.bezierCurveTo(39, 1, 43, -10, 43, -20);
    target.bezierCurveTo(43, -29, 50, -34, 54, -38);
    target.stroke();

    target.lineWidth = 4.5;
    target.strokeStyle = skin.body;
    target.beginPath();
    target.moveTo(27, 5);
    target.bezierCurveTo(39, 1, 43, -10, 43, -20);
    target.bezierCurveTo(43, -29, 50, -34, 54, -38);
    target.stroke();

    target.fillStyle = skin.white;
    target.beginPath();
    target.arc(54, -38, 3, 0, Math.PI * 2);
    target.fill();

    target.fillStyle = skin.body;
    target.strokeStyle = skin.dark;
    target.lineWidth = 2.5;
    target.beginPath();
    target.ellipse(12, 8, 27, 19, -0.12, 0, Math.PI * 2);
    target.fill();
    target.stroke();

    target.fillStyle = skin.white;
    target.beginPath();
    target.ellipse(14, 19, 15, 5, -0.12, 0, Math.PI * 2);
    target.fill();

    target.strokeStyle = skin.stripe;
    target.lineWidth = 3;
    target.beginPath();
    target.moveTo(-4, -7);
    target.quadraticCurveTo(1, 1, -4, 7);
    target.moveTo(13, -10);
    target.quadraticCurveTo(18, -2, 13, 4);
    target.moveTo(27, -3);
    target.quadraticCurveTo(31, 4, 27, 8);
    target.stroke();

    target.fillStyle = skin.body;
    target.strokeStyle = skin.dark;
    target.lineWidth = 2.5;
    target.beginPath();
    target.ellipse(29, 20, 8, 10, -0.5, 0, Math.PI * 2);
    target.fill();
    target.stroke();

    target.beginPath();
    target.ellipse(38, 25, 6, 7, -0.5, 0, Math.PI * 2);
    target.fill();
    target.stroke();

    target.fillStyle = skin.white;
    target.beginPath();
    target.ellipse(38, 29, 4, 3, -0.5, 0, Math.PI * 2);
    target.fill();

    target.fillStyle = skin.body;
    target.strokeStyle = skin.dark;
    target.beginPath();
    target.moveTo(-15, 5);
    target.quadraticCurveTo(-31, 9, -29, 20);
    target.quadraticCurveTo(-26, 28, -14, 26);
    target.quadraticCurveTo(-3, 23, -1, 15);
    target.closePath();
    target.fill();
    target.stroke();

    target.fillStyle = skin.white;
    target.beginPath();
    target.ellipse(-23, 20, 7, 5, 0.3, 0, Math.PI * 2);
    target.fill();

    target.strokeStyle = skin.dark;
    target.lineWidth = 1.2;
    target.beginPath();
    target.moveTo(-26, 18);
    target.quadraticCurveTo(-29, 22, -25, 24);
    target.moveTo(-21, 18);
    target.quadraticCurveTo(-24, 23, -20, 25);
    target.stroke();

    target.fillStyle = skin.body;
    target.strokeStyle = skin.dark;
    target.lineWidth = 2.8;
    target.beginPath();
    target.ellipse(-15, -17, 23, 25, -0.08, 0, Math.PI * 2);
    target.fill();
    target.stroke();

    target.fillStyle = skin.body;
    target.beginPath();
    target.moveTo(-35, -34);
    target.lineTo(-34, -53);
    target.quadraticCurveTo(-33, -58, -28, -52);
    target.lineTo(-17, -36);
    target.closePath();
    target.fill();
    target.stroke();

    target.beginPath();
    target.moveTo(-13, -37);
    target.lineTo(-5, -55);
    target.quadraticCurveTo(0, -60, 4, -52);
    target.lineTo(5, -35);
    target.closePath();
    target.fill();
    target.stroke();

    target.fillStyle = skin.cheek;
    target.beginPath();
    target.moveTo(-31, -39);
    target.lineTo(-31, -50);
    target.lineTo(-23, -38);
    target.closePath();
    target.fill();

    target.beginPath();
    target.moveTo(-9, -39);
    target.lineTo(-5, -51);
    target.lineTo(0, -38);
    target.closePath();
    target.fill();

    target.strokeStyle = skin.stripe;
    target.lineWidth = 3.5;
    target.beginPath();
    target.moveTo(-18, -36);
    target.lineTo(-15, -30);
    target.moveTo(-5, -36);
    target.lineTo(-2, -30);
    target.stroke();

    target.fillStyle = skin.white;
    target.beginPath();
    target.moveTo(-37, -13);
    target.bezierCurveTo(-40, -5, -34, 5, -25, 7);
    target.bezierCurveTo(-17, 10, -8, 6, -6, -1);
    target.bezierCurveTo(-5, -7, -10, -14, -18, -16);
    target.bezierCurveTo(-26, -18, -33, -17, -37, -13);
    target.fill();

    drawCatEyes(target, skin, face);

    target.fillStyle = skin.white;
    target.beginPath();
    target.ellipse(-19, -5, 8, 5, 0, 0, Math.PI * 2);
    target.fill();

    target.fillStyle = skin.nose;
    target.beginPath();
    target.moveTo(-22, -9);
    target.quadraticCurveTo(-19, -12, -16, -9);
    target.quadraticCurveTo(-18, -5, -21, -7);
    target.closePath();
    target.fill();

    drawCatMouth(target, skin, face);

    // Bochechas mais coradas quando está feliz.
    target.globalAlpha = CAT_BLUSH_FACES.includes(face) ? 1 : 0.8;
    target.fillStyle = skin.cheek;
    target.beginPath();
    target.ellipse(-34, -5, 3, 2.3, 0, 0, Math.PI * 2);
    target.ellipse(-5, -5, 3, 2.3, 0, 0, Math.PI * 2);
    target.fill();
    target.globalAlpha = 1;

    target.strokeStyle = skin.dark;
    target.lineWidth = 1;
    target.beginPath();
    target.moveTo(-34, -3);
    target.lineTo(-41, -5);
    target.moveTo(-34, 1);
    target.lineTo(-40, 3);
    target.moveTo(-5, -3);
    target.lineTo(1, -5);
    target.stroke();

    if (skin.id === "gold") {
        target.fillStyle = "#fff4b0";
        target.beginPath();
        target.arc(25, -24, 2, 0, Math.PI * 2);
        target.arc(-42, -39, 1.7, 0, Math.PI * 2);
        target.fill();
    }

    // Brilhos soltos ao redor do gato (cada ponto em seu próprio caminho).
    const sparkles = {
        galaxy: [["#cfe9ff", [[28, -26, 1.8], [-44, -36, 1.5], [-30, 12, 1.3], [38, 10, 1.4]]]],
        neon: [
            ["#ff6ac1", [[27, -25, 2], [-43, -37, 1.7]]],
            ["#7ffcf0", [[-32, 11, 1.6], [37, 9, 1.5]]]
        ]
    }[skin.id];

    if (sparkles) {
        sparkles.forEach(([color, points]) => {
            target.fillStyle = color;

            points.forEach(([x, y, r]) => {
                target.beginPath();
                target.arc(x, y, r, 0, Math.PI * 2);
                target.fill();
            });
        });
    }

    if (skin.id === "flame") {
        target.fillStyle = "#ffd166";
        target.beginPath();
        target.moveTo(25, -3);
        target.quadraticCurveTo(35, -12, 30, -20);
        target.quadraticCurveTo(40, -10, 34, 1);
        target.fill();
    }

    drawCatCosmetics(target, cosmetics);
    drawCatFaceExtras(target, face);

    target.restore();
}

function drawCat() {
    const skin = SKINS.find(item => item.id === player.selectedSkin) || SKINS[0];
    drawCatCharacter(ctx, bird.x, bird.y, skin, 0.65 * catScale(), bird.rotation, player.equipped, getGameCatFace());
}

let menuFlightTime = 0;
let menuTrail = createTrailState();
let menuFlightLastTime = null;
let menuFlightOffset = 0;

function drawMenuLobbyBackground(target, width, height, scenario, time, offset) {
    const horizon = height * 0.82;

    renderScenery(target, scenario, width, height, horizon, time, offset);

    // Chão do menu, escurecendo para dar leitura aos botões.
    target.fillStyle = scenario.ground;
    target.fillRect(0, horizon, width, height - horizon);

    const shade = target.createLinearGradient(0, horizon, 0, height);
    shade.addColorStop(0, "rgba(0,0,0,0)");
    shade.addColorStop(1, "rgba(0,0,0,.35)");
    target.fillStyle = shade;
    target.fillRect(0, horizon, width, height - horizon);

    target.fillStyle = scenario.groundLine;
    target.globalAlpha = 0.55;
    target.fillRect(0, horizon, width, 2);
    target.globalAlpha = 1;

    // Vinheta e degradês: escurecem o topo e a base para dar leitura e profundidade.
    const vignette = target.createRadialGradient(width / 2, height * 0.42, height * 0.22, width / 2, height * 0.42, height * 0.78);
    vignette.addColorStop(0, "rgba(0,0,0,0)");
    vignette.addColorStop(1, "rgba(0,0,0,.42)");
    target.fillStyle = vignette;
    target.fillRect(0, 0, width, height);

    const topShade = target.createLinearGradient(0, 0, 0, height * 0.24);
    topShade.addColorStop(0, "rgba(0,0,0,.35)");
    topShade.addColorStop(1, "rgba(0,0,0,0)");
    target.fillStyle = topShade;
    target.fillRect(0, 0, width, height * 0.24);

    const bottomShade = target.createLinearGradient(0, height * 0.7, 0, height);
    bottomShade.addColorStop(0, "rgba(0,0,0,0)");
    bottomShade.addColorStop(1, "rgba(0,0,0,.5)");
    target.fillStyle = bottomShade;
    target.fillRect(0, height * 0.7, width, height * 0.3);
}

function animateMenuFlight(timestamp) {
    if (!menu.hidden && !document.hidden) {
        // Limita a animação do menu a ~30 fps para poupar bateria.
        if (menuFlightLastTime !== null && timestamp - menuFlightLastTime < 30) {
            requestAnimationFrame(animateMenuFlight);
            return;
        }

        const delta = menuFlightLastTime === null
            ? 16
            : Math.min(timestamp - menuFlightLastTime, 50);
        menuFlightLastTime = timestamp;
        menuFlightTime += delta;

        const menuRect = menu.getBoundingClientRect();
        const width = menuRect.width;
        const height = menuRect.height;
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const backingWidth = Math.round(width * pixelRatio);
        const backingHeight = Math.round(height * pixelRatio);

        if (menuFlightCanvas.width !== backingWidth || menuFlightCanvas.height !== backingHeight) {
            menuFlightCanvas.width = backingWidth;
            menuFlightCanvas.height = backingHeight;
        }
        menuFlightCtx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        menuFlightCtx.clearRect(0, 0, width, height);

        const scenario = getCurrentScenario();
        menuFlightOffset += delta * 0.022;
        drawMenuLobbyBackground(menuFlightCtx, width, height, scenario, menuFlightTime, menuFlightOffset);

        const skin = SKINS.find(item => item.id === player.selectedSkin) || SKINS[0];
        const areaRect = menuCatArea.getBoundingClientRect();
        const flyX = areaRect.left - menuRect.left + areaRect.width * 0.46;
        const flyY = areaRect.top - menuRect.top + areaRect.height * 0.52 + Math.sin(menuFlightTime / 520) * 10;
        const flyRotation = Math.sin(menuFlightTime / 700) * 0.05;
        const catScale = Math.max(1.1, Math.min(1.7, areaRect.height / 180, areaRect.width / 240));

        // Brilho quente atrás do gato e faíscas girando ao redor dele.
        const halo = menuFlightCtx.createRadialGradient(flyX, flyY, 0, flyX, flyY, 120 * catScale);
        halo.addColorStop(0, "rgba(255,236,190,.30)");
        halo.addColorStop(1, "rgba(255,236,190,0)");
        menuFlightCtx.fillStyle = halo;
        menuFlightCtx.fillRect(flyX - 130 * catScale, flyY - 130 * catScale, 260 * catScale, 260 * catScale);

        for (let i = 0; i < 6; i++) {
            const angle = menuFlightTime / 1800 + (i * Math.PI * 2) / 6;
            const radius = (72 + Math.sin(menuFlightTime / 700 + i) * 10) * catScale;
            const twinkle = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(menuFlightTime / 420 + i * 2.1));

            drawSparkle(
                menuFlightCtx,
                flyX + Math.cos(angle) * radius,
                flyY + Math.sin(angle) * radius * 0.65,
                3 + (i % 3),
                twinkle,
                "#fff4d2"
            );
        }

        // Rastro do gato (o que estiver equipado) e acessórios.
        const trailScale = catScale / 0.65;

        updateTrail(menuTrail, player.equipped.trail, delta, flyX - 34 * catScale, flyY + 6 * catScale, 0.1 * trailScale, trailScale);
        drawTrail(menuFlightCtx, menuTrail, player.equipped.trail);

        const face = getMenuCatFace();

        drawCatCharacter(menuFlightCtx, flyX, flyY, skin, catScale, flyRotation, player.equipped, face);

        if (face === "sleep") drawSleepZs(menuFlightCtx, flyX, flyY - 45 * catScale, catScale);
    }

    requestAnimationFrame(animateMenuFlight);
}

function draw() {
    const mode = state === "running" ? "pause" : "menu";

    if (backButton.dataset.mode !== mode) backButton.dataset.mode = mode;

    ctx.clearRect(0, 0, GAME_W, GAME_H);
    drawBackground();

    for (const pipe of pipes) {
        drawPipe(pipe);
    }

    pickups.forEach(drawPickup);
    zenCoins.forEach(drawZenCoin);

    drawTrail(ctx, gameTrail, player.equipped.trail);
    drawBalloon();

    // Pisca enquanto está protegido depois de perder o escudo.
    if (powerups.invuln > 0 && Math.floor(elapsed / 90) % 2 === 0) {
        ctx.globalAlpha = 0.4;
    }

    drawCat();
    ctx.globalAlpha = 1;

    drawEffects();
    drawPowerupEffects();
    drawDarkness();
    drawPowerupHud();
}

