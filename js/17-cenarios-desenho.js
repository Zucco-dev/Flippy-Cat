"use strict";

// ========================================
// CENÁRIO
// ========================================

function getCurrentScenario() {
    return SCENARIOS.find(s => s.id === player.selectedScenario) || SCENARIOS[0];
}

// ========================================
// CENÁRIOS (camadas com paralaxe)
// ========================================
//
// Cada cenário é uma lista de camadas, de trás para frente:
//   - camadas estáticas ({ speed, top, draw }) são desenhadas uma vez
//     em um "tile" que se repete e rola com a velocidade da camada;
//   - camadas vivas ({ live }) são desenhadas a cada frame (brilhos,
//     vaga-lumes, fumaça, estrelas piscando...).
// O mesmo código desenha o fundo do jogo e o fundo do menu.

const SCENE_TAU = Math.PI * 2;

const sceneryTiles = new Map();
const glowSprites = {};

function makeRng(seedText) {
    let h = 1779033703 ^ seedText.length;

    for (let i = 0; i < seedText.length; i++) {
        h = Math.imul(h ^ seedText.charCodeAt(i), 3432918353);
        h = (h << 13) | (h >>> 19);
    }

    let a = h >>> 0;

    return function () {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function getGlowSprite(color) {
    if (!glowSprites[color]) {
        const size = 64;
        const sprite = document.createElement("canvas");
        sprite.width = size;
        sprite.height = size;

        const g = sprite.getContext("2d");
        const gradient = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        gradient.addColorStop(0, `rgba(${color},1)`);
        gradient.addColorStop(0.3, `rgba(${color},.4)`);
        gradient.addColorStop(1, `rgba(${color},0)`);
        g.fillStyle = gradient;
        g.fillRect(0, 0, size, size);

        glowSprites[color] = sprite;
    }

    return glowSprites[color];
}

// Brilho suave (sem shadowBlur, que é pesado em celular).
function drawGlow(t, color, x, y, rx, alpha, ry = rx) {
    t.globalAlpha = alpha;
    t.drawImage(getGlowSprite(color), x - rx, y - ry, rx * 2, ry * 2);
    t.globalAlpha = 1;
}

// Desenha algo no centro cx e também nas cópias que passam da borda do tile.
function wrapped(W, cx, halfWidth, fn) {
    for (const dx of [-W, 0, W]) {
        if (cx + dx + halfWidth > 0 && cx + dx - halfWidth < W) fn(cx + dx);
    }
}

function hillY(W, baseY, waves, x) {
    let y = baseY;

    for (const [k, amp, phase] of waves) {
        y -= Math.sin((x / W) * SCENE_TAU * k + phase) * amp;
    }

    return y;
}

// k inteiro nas ondas => o contorno se emenda perfeitamente no tile.
function hillPath(t, W, baseY, bottomY, waves) {
    t.beginPath();
    t.moveTo(0, bottomY);

    for (let x = 0; x <= W; x += 4) {
        t.lineTo(x, hillY(W, baseY, waves, x));
    }

    t.lineTo(W, bottomY);
    t.closePath();
}

function drawSparkle(t, x, y, size, alpha, color) {
    t.globalAlpha = alpha;
    t.fillStyle = color;
    t.beginPath();
    t.moveTo(x, y - size);
    t.quadraticCurveTo(x, y, x + size, y);
    t.quadraticCurveTo(x, y, x, y + size);
    t.quadraticCurveTo(x, y, x - size, y);
    t.quadraticCurveTo(x, y, x, y - size);
    t.fill();
    t.globalAlpha = 1;
}

function drawMoon(t, x, y, r, glowColor, body = "#f4fff8", crater = "rgba(140,185,160,.35)") {
    drawGlow(t, glowColor, x, y, r * 6, 0.5);

    t.fillStyle = body;
    t.beginPath();
    t.arc(x, y, r, 0, SCENE_TAU);
    t.fill();

    t.fillStyle = crater;
    [[-0.35, -0.2, 0.28], [0.3, 0.25, 0.2], [0.05, -0.45, 0.14]].forEach(([dx, dy, k]) => {
        t.beginPath();
        t.arc(x + dx * r, y + dy * r, k * r, 0, SCENE_TAU);
        t.fill();
    });
}

function drawTwinkles(t, W, limitY, time, count, color) {
    t.fillStyle = color;

    for (let i = 0; i < count; i++) {
        const x = ((i * 0.618034 + 0.07) % 1) * W;
        const y = ((i * 0.381966 + 0.11) % 1) * limitY;
        t.globalAlpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(time / 500 + i * 1.9));
        t.beginPath();
        t.arc(x, y, i % 3 === 0 ? 1.6 : 1, 0, SCENE_TAU);
        t.fill();
    }

    t.globalAlpha = 1;
}

function drawSoftCloud(t, x, y, scale, color) {
    t.fillStyle = color;
    t.beginPath();
    t.arc(x - 22 * scale, y + 4 * scale, 13 * scale, 0, SCENE_TAU);
    t.arc(x - 6 * scale, y - 6 * scale, 18 * scale, 0, SCENE_TAU);
    t.arc(x + 14 * scale, y - 2 * scale, 15 * scale, 0, SCENE_TAU);
    t.arc(x + 28 * scale, y + 5 * scale, 11 * scale, 0, SCENE_TAU);
    t.rect(x - 24 * scale, y + 2 * scale, 52 * scale, 14 * scale);
    t.fill();
}

// ---------- Floresta ----------

function drawPine(t, x, baseY, h, w, dark, light) {
    t.fillStyle = dark;
    t.fillRect(x - w * 0.05, baseY - h * 0.06, w * 0.1, h * 0.08);

    for (let i = 0; i < 4; i++) {
        const apexY = baseY - h * (1 - i * 0.2);
        const bottomY = apexY + h * 0.38;
        const half = (w / 2) * (0.5 + i * 0.17);

        t.fillStyle = dark;
        t.beginPath();
        t.moveTo(x, apexY);
        t.lineTo(x + half, bottomY);
        t.lineTo(x - half, bottomY);
        t.closePath();
        t.fill();

        t.fillStyle = light;
        t.beginPath();
        t.moveTo(x, apexY);
        t.lineTo(x + half, bottomY);
        t.lineTo(x, bottomY);
        t.closePath();
        t.fill();
    }
}

function drawPineRow(g, W, H, hz, rng, spacing, minH, maxH, width, baseY, dark, light) {
    g.fillStyle = dark;
    g.fillRect(0, baseY, W, hz + 2 - baseY);

    const count = Math.ceil(W / spacing);

    for (let i = 0; i < count; i++) {
        const x = i * spacing + rng() * spacing;
        const h = H * (minH + rng() * (maxH - minH));

        wrapped(W, x, width / 2, cx => drawPine(g, cx, baseY, h, width, dark, light));
    }
}

// ---------- Mundo Doce ----------

function drawLollipop(g, x, baseY, h, r, c1, c2) {
    const cy = baseY - h;

    g.strokeStyle = "#fff4fa";
    g.lineWidth = 3;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, baseY);
    g.lineTo(x, cy);
    g.stroke();

    g.fillStyle = c1;
    g.beginPath();
    g.arc(x, cy, r, 0, SCENE_TAU);
    g.fill();

    g.strokeStyle = c2;
    g.lineWidth = Math.max(2, r * 0.26);
    g.beginPath();

    for (let a = 0; a <= Math.PI * 4; a += 0.25) {
        const rr = r * 0.82 * (a / (Math.PI * 4));
        const px = x + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;

        if (a === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
    }

    g.stroke();

    g.fillStyle = "rgba(255,255,255,.4)";
    g.beginPath();
    g.arc(x - r * 0.38, cy - r * 0.38, r * 0.2, 0, SCENE_TAU);
    g.fill();
}

function drawCandyCane(g, x, baseY, h, color) {
    g.lineCap = "round";
    const draw = style => {
        g.strokeStyle = style;
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(x, baseY);
        g.lineTo(x, baseY - h + 9);
        g.arc(x + 9, baseY - h + 9, 9, Math.PI, 0);
        g.stroke();
    };

    draw("#fff7fb");
    g.lineCap = "butt";
    g.setLineDash([5, 6]);
    draw(color);
    g.setLineDash([]);
    g.lineCap = "round";
}

function drawGumdrop(g, x, baseY, r, color) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, baseY, r, Math.PI, 0);
    g.closePath();
    g.fill();

    g.fillStyle = "rgba(255,255,255,.55)";
    [[-0.45, -0.35], [0.1, -0.6], [0.5, -0.25], [-0.1, -0.2]].forEach(([dx, dy]) => {
        g.beginPath();
        g.arc(x + dx * r, baseY + dy * r, 1.3, 0, SCENE_TAU);
        g.fill();
    });
}

// ---------- Cidade ----------

const cityLayouts = new Map();

function getCityLayout(W, H, hz) {
    const key = `${W}|${H}|${hz}`;

    if (cityLayouts.has(key)) return cityLayouts.get(key);

    const rng = makeRng("city-layout");

    const makeRow = (minW, maxW, minH, maxH) => {
        const row = [];
        let x = 0;

        while (x < W) {
            const w = minW + rng() * (maxW - minW);
            const h = H * (minH + rng() * (maxH - minH));
            const cols = Math.max(1, Math.floor((w - 6) / 8));
            const rows = Math.max(1, Math.floor((h - 10) / 11));
            const cells = [];

            for (let i = 0; i < cols * rows; i++) cells.push(rng());

            row.push({ x, w, h, cols, rows, cells });
            x += w + 2 + rng() * 6;
        }

        return row;
    };

    const layout = {
        far: makeRow(20, 36, 0.12, 0.28),
        mid: makeRow(28, 48, 0.17, 0.37),
        near: makeRow(40, 66, 0.1, 0.27)
    };

    // Os prédios mais altos do meio ganham uma luz de aviso.
    [...layout.mid]
        .sort((a, b) => b.h - a.h)
        .slice(0, 3)
        .forEach(building => { building.beacon = true; });

    cityLayouts.set(key, layout);
    return layout;
}

function drawBuilding(g, W, hz, b, wall, roof, litChance, warm, cool) {
    wrapped(W, b.x + b.w / 2, b.w / 2, cx => {
        const x = cx - b.w / 2;
        const top = hz - b.h;

        g.fillStyle = wall;
        g.fillRect(x, top, b.w, b.h + 2);

        g.fillStyle = roof;
        g.fillRect(x - 1, top - 2, b.w + 2, 3);

        for (let r = 0; r < b.rows; r++) {
            for (let c = 0; c < b.cols; c++) {
                const v = b.cells[r * b.cols + c];

                if (v > litChance) continue;

                g.fillStyle = v < litChance * 0.22 ? cool : warm;
                g.globalAlpha = 0.55 + v * 0.45;
                g.fillRect(x + 4 + c * 8, top + 6 + r * 11, 4, 5);
            }
        }

        g.globalAlpha = 1;
    });
}

// ---------- Vulcão ----------

function volcanoParams(W, H, hz) {
    const baseY = hz - H * 0.06;
    const h = H * 0.36;

    return { cx: W * 0.5, baseY, h, peakY: baseY - h, w: W * 0.95, craterW: W * 0.13 };
}

function drawVolcano(g, cx, baseY, w, h, craterW) {
    const cone = g.createLinearGradient(0, baseY - h, 0, baseY);
    cone.addColorStop(0, "#1f0910");
    cone.addColorStop(1, "#12050a");

    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(cx - w / 2, baseY + 4);
    g.quadraticCurveTo(cx - w * 0.17, baseY - h * 0.5, cx - craterW / 2, baseY - h);
    g.lineTo(cx + craterW / 2, baseY - h);
    g.quadraticCurveTo(cx + w * 0.17, baseY - h * 0.5, cx + w / 2, baseY + 4);
    g.closePath();
    g.fill();

    // Rios de lava descendo pela encosta.
    g.lineCap = "round";
    [[-0.3, -0.12], [0.1, 0.05], [0.32, 0.17]].forEach(([start, end], i) => {
        const x0 = cx + start * craterW;
        const x1 = cx + end * w;

        g.strokeStyle = "rgba(255,110,50,.85)";
        g.lineWidth = 2.6 - i * 0.4;
        g.beginPath();
        g.moveTo(x0, baseY - h + 3);
        g.quadraticCurveTo(x0 + (x1 - x0) * 0.2, baseY - h * 0.55, x1, baseY - h * 0.2);
        g.stroke();

        g.strokeStyle = "rgba(255,200,110,.6)";
        g.lineWidth = 1;
        g.stroke();
    });

    // Luz alaranjada na borda da encosta.
    g.strokeStyle = "rgba(255,120,60,.35)";
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx - w / 2, baseY + 4);
    g.quadraticCurveTo(cx - w * 0.17, baseY - h * 0.5, cx - craterW / 2, baseY - h);
    g.moveTo(cx + craterW / 2, baseY - h);
    g.quadraticCurveTo(cx + w * 0.17, baseY - h * 0.5, cx + w / 2, baseY + 4);
    g.stroke();

    g.fillStyle = "#ff8a3d";
    g.beginPath();
    g.ellipse(cx, baseY - h, craterW / 2, 4, 0, 0, SCENE_TAU);
    g.fill();

    drawGlow(g, "255,120,50", cx, baseY - h, craterW * 1.8, 0.7, craterW * 1.1);
}

// Compatibilidade: navegadores antigos não têm roundRect.
if (typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
        const radius = Math.min(Array.isArray(r) ? r[0] : r, w / 2, h / 2);

        this.moveTo(x + radius, y);
        this.arcTo(x + w, y, x + w, y + h, radius);
        this.arcTo(x + w, y + h, x, y + h, radius);
        this.arcTo(x, y + h, x, y, radius);
        this.arcTo(x, y, x + w, y, radius);
        this.closePath();
    };
}

// ---------- Ajudantes extras (cenários novos e detalhes) ----------

function hillStroke(t, W, baseY, waves) {
    t.beginPath();

    for (let x = 0; x <= W; x += 4) {
        const y = hillY(W, baseY, waves, x);

        if (x === 0) t.moveTo(x, y);
        else t.lineTo(x, y);
    }

    t.stroke();
}

// Desenha várias montanhas pontudas que se emendam no tile.
function mountainRow(g, W, baseY, count, minH, maxH, rng, bodyColor, capColor) {
    const step = W / count;
    const peaks = [];

    g.fillStyle = bodyColor;
    g.beginPath();
    g.moveTo(0, baseY + 2);

    for (let i = 0; i < count; i++) {
        const valleyY = baseY - minH * 0.25 * rng();
        const peakY = baseY - minH - rng() * (maxH - minH);
        const peakX = i * step + step * (0.35 + rng() * 0.3);

        g.lineTo(i * step, valleyY);
        g.lineTo(peakX, peakY);
        peaks.push({ x: peakX, y: peakY, step });
    }

    g.lineTo(W, baseY - minH * 0.1);
    g.lineTo(W, baseY + 2);
    g.closePath();
    g.fill();

    return peaks;
}

function drawSaguaro(g, x, baseY, h, w, color, light) {
    g.lineCap = "round";
    g.lineJoin = "round";

    const arm = (dir, y, reach, rise) => {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + dir * reach, y);
        g.lineTo(x + dir * reach, y - rise);
        g.stroke();
    };

    g.strokeStyle = color;
    g.lineWidth = w;
    g.beginPath();
    g.moveTo(x, baseY);
    g.lineTo(x, baseY - h);
    g.stroke();

    g.lineWidth = w * 0.7;
    arm(-1, baseY - h * 0.45, w * 1.5, h * 0.28);
    arm(1, baseY - h * 0.62, w * 1.4, h * 0.22);

    g.strokeStyle = light;
    g.lineWidth = w * 0.22;
    g.globalAlpha = 0.5;
    g.beginPath();
    g.moveTo(x - w * 0.18, baseY - 2);
    g.lineTo(x - w * 0.18, baseY - h + 3);
    g.stroke();
    g.globalAlpha = 1;
}

function drawIgloo(g, x, baseY, r) {
    g.fillStyle = "#e9f6ff";
    g.beginPath();
    g.arc(x, baseY, r, Math.PI, 0);
    g.closePath();
    g.fill();

    g.strokeStyle = "#b5d6ea";
    g.lineWidth = 1.2;

    for (let i = 1; i <= 3; i++) {
        g.beginPath();
        g.arc(x, baseY, r * (i / 3.6), Math.PI, 0);
        g.stroke();
    }

    for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(x + i * r * 0.32, baseY);
        g.lineTo(x + i * r * 0.2, baseY - r * 0.9);
        g.stroke();
    }

    g.fillStyle = "#274a6a";
    g.beginPath();
    g.arc(x + r * 0.55, baseY, r * 0.32, Math.PI, 0);
    g.closePath();
    g.fill();
}

function drawSnowman(g, x, baseY, s) {
    g.fillStyle = "#f6fbff";
    g.strokeStyle = "#b5d6ea";
    g.lineWidth = 1;

    [[0, -s * 0.5, s * 0.55], [0, -s * 1.3, s * 0.4], [0, -s * 1.95, s * 0.3]].forEach(([dx, dy, r]) => {
        g.beginPath();
        g.arc(x + dx, baseY + dy, r, 0, SCENE_TAU);
        g.fill();
        g.stroke();
    });

    g.fillStyle = "#ff8a3d";
    g.beginPath();
    g.moveTo(x, baseY - s * 1.95);
    g.lineTo(x + s * 0.5, baseY - s * 1.88);
    g.lineTo(x, baseY - s * 1.82);
    g.fill();

    g.fillStyle = "#222";
    g.beginPath();
    g.arc(x - s * 0.1, baseY - s * 2.02, 1.2, 0, SCENE_TAU);
    g.arc(x + s * 0.1, baseY - s * 2.02, 1.2, 0, SCENE_TAU);
    g.fill();

    g.fillStyle = "#e5484d";
    g.fillRect(x - s * 0.33, baseY - s * 1.7, s * 0.66, s * 0.12);
}

function drawCoralTree(g, x, y, len, angle, depth, color) {
    if (depth <= 0 || len < 3) return;

    const x2 = x + Math.sin(angle) * len;
    const y2 = y - Math.cos(angle) * len;

    g.strokeStyle = color;
    g.lineWidth = Math.max(1.6, depth * 1.7);
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x2, y2);
    g.stroke();

    drawCoralTree(g, x2, y2, len * 0.72, angle - 0.55, depth - 1, color);
    drawCoralTree(g, x2, y2, len * 0.72, angle + 0.55, depth - 1, color);

    if (depth === 1) {
        g.fillStyle = "rgba(255,255,255,.5)";
        g.beginPath();
        g.arc(x2, y2, 2, 0, SCENE_TAU);
        g.fill();
    }
}

function drawAnemone(g, x, baseY, r, color) {
    g.strokeStyle = color;
    g.lineWidth = 2.2;
    g.lineCap = "round";

    for (let i = -5; i <= 5; i++) {
        g.beginPath();
        g.moveTo(x + i * 1.4, baseY);
        g.quadraticCurveTo(x + i * r * 0.28, baseY - r * 0.8, x + i * r * 0.18, baseY - r * 1.5);
        g.stroke();
    }

    g.fillStyle = "rgba(255,255,255,.7)";
    for (let i = -5; i <= 5; i += 2) {
        g.beginPath();
        g.arc(x + i * r * 0.18, baseY - r * 1.5, 1.6, 0, SCENE_TAU);
        g.fill();
    }
}

function drawFish(t, x, y, size, dir, color, wiggle) {
    t.save();
    t.translate(x, y);
    t.scale(dir, 1);
    t.fillStyle = color;

    t.beginPath();
    t.ellipse(0, 0, size, size * 0.5, 0, 0, SCENE_TAU);
    t.fill();

    t.beginPath();
    t.moveTo(-size * 0.8, 0);
    t.lineTo(-size * 1.6, -size * 0.6 + wiggle);
    t.lineTo(-size * 1.6, size * 0.6 + wiggle);
    t.closePath();
    t.fill();

    t.fillStyle = "#06223d";
    t.beginPath();
    t.arc(size * 0.5, -size * 0.1, size * 0.1, 0, SCENE_TAU);
    t.fill();
    t.restore();
}

function drawCupcake(g, x, baseY, r, color, frosting) {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - r * 0.85, baseY - r * 0.2);
    g.lineTo(x - r * 0.6, baseY);
    g.lineTo(x + r * 0.6, baseY);
    g.lineTo(x + r * 0.85, baseY - r * 0.2);
    g.closePath();
    g.fill();

    g.strokeStyle = "rgba(0,0,0,.15)";
    g.lineWidth = 1;

    for (let i = -2; i <= 2; i++) {
        g.beginPath();
        g.moveTo(x + i * r * 0.3, baseY - r * 0.2);
        g.lineTo(x + i * r * 0.22, baseY);
        g.stroke();
    }

    g.fillStyle = frosting;
    [[-0.45, -0.55, 0.5], [0.45, -0.55, 0.5], [0, -0.95, 0.55], [0, -0.45, 0.6]].forEach(([dx, dy, k]) => {
        g.beginPath();
        g.arc(x + dx * r, baseY + dy * r, k * r, 0, SCENE_TAU);
        g.fill();
    });

    g.fillStyle = "#ff3d6e";
    g.beginPath();
    g.arc(x, baseY - r * 1.5, r * 0.18, 0, SCENE_TAU);
    g.fill();
}

function drawIceCream(g, x, baseY, h, r, color) {
    g.fillStyle = "#e8b676";
    g.beginPath();
    g.moveTo(x - r * 0.75, baseY - h);
    g.lineTo(x + r * 0.75, baseY - h);
    g.lineTo(x, baseY);
    g.closePath();
    g.fill();

    g.strokeStyle = "#c98f4f";
    g.lineWidth = 1;

    for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.moveTo(x - r * 0.75 + (i + 1) * r * 0.75, baseY - h);
        g.lineTo(x, baseY);
        g.stroke();
    }

    g.fillStyle = color;
    g.beginPath();
    g.arc(x, baseY - h - r * 0.2, r * 0.85, 0, SCENE_TAU);
    g.fill();

    g.beginPath();
    g.arc(x, baseY - h - r * 0.95, r * 0.6, 0, SCENE_TAU);
    g.fill();

    g.fillStyle = "rgba(255,255,255,.4)";
    g.beginPath();
    g.arc(x - r * 0.3, baseY - h - r * 0.5, r * 0.18, 0, SCENE_TAU);
    g.fill();
}

function drawCottonTree(g, x, baseY, h, c1, c2) {
    g.strokeStyle = "#fff4fa";
    g.lineWidth = 3;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, baseY);
    g.lineTo(x, baseY - h);
    g.stroke();

    [[0, -h, 17, c1], [-13, -h + 8, 12, c2], [13, -h + 8, 12, c2], [0, -h - 12, 11, c2]].forEach(([dx, dy, r, c]) => {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x + dx, baseY + dy, r, 0, SCENE_TAU);
        g.fill();
    });

    g.fillStyle = "rgba(255,255,255,.4)";
    g.beginPath();
    g.arc(x - 5, baseY - h - 4, 5, 0, SCENE_TAU);
    g.fill();
}

const mushroomCache = new Map();

function getMushrooms(W, hz) {
    const key = `${W}|${hz}`;

    if (!mushroomCache.has(key)) {
        const rng = makeRng("mushrooms");
        const colors = ["90,230,255", "190,140,255", "120,255,170"];
        const list = [];

        for (let i = 0; i < 8; i++) {
            list.push({ x: rng() * W, r: 5 + rng() * 5, color: colors[i % colors.length] });
        }

        mushroomCache.set(key, list);
    }

    return mushroomCache.get(key);
}

