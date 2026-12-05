"use strict";

// ========================================
// CANOS TEMÁTICOS
// ========================================
//
// Cada cenário tem um estilo de cano: um "tile" do corpo (que se repete na
// vertical) e uma "tampa" de 66x16. Eles são desenhados uma vez, em alta
// resolução, e reaproveitados a cada frame.

const PIPE_CAP_WIDTH = PIPE_WIDTH + 10;
const PIPE_CAP_HEIGHT = 16;
const PIPE_TILE = 96;
const pipeSprites = new Map();

function hGradient(g, width, stops) {
    const gradient = g.createLinearGradient(0, 0, width, 0);

    stops.forEach(([offset, color]) => gradient.addColorStop(offset, color));

    return gradient;
}

function pipeEdges(g, W, T, color) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(1, 0);
    g.lineTo(1, T);
    g.moveTo(W - 1, 0);
    g.lineTo(W - 1, T);
    g.stroke();
}

function capOutline(g, W, H, color) {
    g.strokeStyle = color;
    g.lineWidth = 2;
    g.strokeRect(1, 1, W - 2, H - 2);
}

const PIPE_STYLES = {
    // Tronco de árvore com musgo e copa de folhas.
    forest: {
        body: (g, W, T) => {
            g.fillStyle = hGradient(g, W, [[0, "#3a2210"], [0.22, "#7d4f2b"], [0.5, "#5f3b1f"], [0.85, "#46291a"], [1, "#2b190b"]]);
            g.fillRect(0, 0, W, T);

            const rng = makeRng("forest-bark");
            g.strokeStyle = "rgba(28,14,5,.5)";
            g.lineWidth = 1.4;

            for (let i = 0; i < 8; i++) {
                const x = 5 + rng() * (W - 10);
                const amp = 1 + rng() * 2;
                const k = 1 + Math.floor(rng() * 2);
                const phase = rng() * 6;

                g.beginPath();

                for (let y = 0; y <= T; y += 4) {
                    const xx = x + Math.sin((y / T) * SCENE_TAU * k + phase) * amp;
                    if (y === 0) g.moveTo(xx, y);
                    else g.lineTo(xx, y);
                }

                g.stroke();
            }

            [[22, 28], [38, 72]].forEach(([x, y]) => {
                g.fillStyle = "#2c170a";
                g.beginPath();
                g.ellipse(x, y, 5, 7, 0, 0, SCENE_TAU);
                g.fill();
                g.strokeStyle = "#9a6a3e";
                g.lineWidth = 1;
                g.beginPath();
                g.ellipse(x, y, 3, 4.5, 0, 0, SCENE_TAU);
                g.stroke();
            });

            g.fillStyle = "rgba(80,190,90,.7)";
            [[4, 18, 6, 9], [8, 62, 7, 11], [50, 40, 5, 8], [52, 86, 6, 7]].forEach(([x, y, rx, ry]) => {
                g.beginPath();
                g.ellipse(x, y, rx, ry, 0, 0, SCENE_TAU);
                g.fill();
            });

            pipeEdges(g, W, T, "#1d1108");
        },
        cap: (g, W, H) => {
            g.fillStyle = "#1e6a3a";
            g.fillRect(2, 8, W - 4, H - 8);

            for (let i = 0; i < 7; i++) {
                const cx = 6 + i * ((W - 12) / 6);

                g.fillStyle = "#2f9e55";
                g.beginPath();
                g.arc(cx, 8, 8, 0, SCENE_TAU);
                g.fill();
            }

            g.fillStyle = "#2f9e55";
            g.fillRect(2, 8, W - 4, 5);

            for (let i = 0; i < 7; i++) {
                const cx = 6 + i * ((W - 12) / 6);

                g.fillStyle = "rgba(160,245,175,.8)";
                g.beginPath();
                g.arc(cx - 2, 5, 3, 0, SCENE_TAU);
                g.fill();
            }

            g.fillStyle = "#124a28";
            g.fillRect(2, H - 3, W - 4, 3);
        }
    },

    // Tubo metálico com luz ciano.
    space: {
        body: (g, W, T) => {
            g.fillStyle = hGradient(g, W, [[0, "#1d2344"], [0.2, "#7384bd"], [0.5, "#4a5688"], [1, "#1a1f3c"]]);
            g.fillRect(0, 0, W, T);

            g.fillStyle = "rgba(127,240,255,.18)";
            g.fillRect(24, 0, 8, T);
            g.fillStyle = "#8ff6ff";
            g.fillRect(27, 0, 2, T);

            [0, T / 2].forEach(y => {
                g.fillStyle = "rgba(10,14,40,.7)";
                g.fillRect(0, y, W, 3);
                g.fillStyle = "rgba(190,205,255,.35)";
                g.fillRect(0, y + 3, W, 1);

                g.fillStyle = "#b5c2f0";
                [[6, y + 9], [W - 8, y + 9]].forEach(([x, yy]) => {
                    g.beginPath();
                    g.arc(x, yy, 1.8, 0, SCENE_TAU);
                    g.fill();
                });
            });

            g.strokeStyle = "rgba(10,14,40,.5)";
            g.lineWidth = 1.5;

            for (let i = 0; i < 4; i++) {
                const y = 20 + i * 5;
                g.beginPath();
                g.moveTo(8, y);
                g.lineTo(20, y);
                g.moveTo(W - 20, y);
                g.lineTo(W - 8, y);
                g.stroke();
            }

            pipeEdges(g, W, T, "#0b0f28");
        },
        cap: (g, W, H) => {
            g.fillStyle = hGradient(g, W, [[0, "#242a52"], [0.2, "#8a9bd6"], [0.55, "#56639a"], [1, "#1e2446"]]);
            g.fillRect(0, 0, W, H);

            g.fillStyle = "#8ff6ff";
            g.fillRect(2, 1, W - 4, 2);
            g.fillStyle = "rgba(127,240,255,.35)";
            g.fillRect(2, 3, W - 4, 3);

            g.fillStyle = "#c8d3ff";
            [7, 22, 44, 59].forEach(x => {
                g.beginPath();
                g.arc(x, 10, 1.7, 0, SCENE_TAU);
                g.fill();
            });

            capOutline(g, W, H, "#0b0f28");
        },
        live: (t, pipe, x, time) => {
            const light = y => {
                const blink = Math.max(0, Math.sin(time / 300 + y * 0.07));
                drawGlow(t, "127,240,255", x + 28, y, 8, 0.25 + blink * 0.6);
            };

            for (let y = 26; y < pipe.top - 22; y += 64) light(y);
            for (let y = pipe.bottom + 38; y < GAME_H - 12; y += 64) light(y);
        }
    },

    // Bengala de doce com cobertura de glacê.
    candy: {
        body: (g, W, T) => {
            g.fillStyle = "#fff6fa";
            g.fillRect(0, 0, W, T);

            const period = 24;
            g.fillStyle = "#ff4f86";

            for (let k = -3; k <= T / period + 3; k++) {
                const y0 = k * period;
                g.beginPath();
                g.moveTo(0, y0);
                g.lineTo(W, y0 - W);
                g.lineTo(W, y0 - W + period / 2);
                g.lineTo(0, y0 + period / 2);
                g.closePath();
                g.fill();
            }

            g.fillStyle = hGradient(g, W, [[0, "rgba(90,0,45,.28)"], [0.22, "rgba(255,255,255,.28)"], [0.55, "rgba(255,255,255,0)"], [1, "rgba(90,0,45,.35)"]]);
            g.fillRect(0, 0, W, T);

            pipeEdges(g, W, T, "#b62b62");
        },
        cap: (g, W, H) => {
            g.fillStyle = hGradient(g, W, [[0, "#e978ad"], [0.25, "#ffc4e0"], [1, "#e56ca2"]]);
            g.beginPath();
            g.roundRect(0, 0, W, H, 7);
            g.fill();

            g.fillStyle = "rgba(255,255,255,.55)";
            g.fillRect(6, 2, W - 12, 3);

            const colors = ["#ffe66d", "#7fe9ff", "#b8ff8a", "#ffffff", "#c79bff"];

            for (let i = 0; i < 12; i++) {
                g.save();
                g.translate(6 + i * 5, 9 + (i % 2) * 3);
                g.rotate(i * 0.9);
                g.fillStyle = colors[i % colors.length];
                g.fillRect(-2, -0.7, 4, 1.5);
                g.restore();
            }

            g.strokeStyle = "#c44a86";
            g.lineWidth = 2;
            g.beginPath();
            g.roundRect(1, 1, W - 2, H - 2, 7);
            g.stroke();
        }
    },

    // Viga de aço com treliça e neon.
    city: {
        body: (g, W, T) => {
            g.fillStyle = hGradient(g, W, [[0, "#1c2440"], [0.22, "#5d6d98"], [0.55, "#3b476b"], [1, "#171d34"]]);
            g.fillRect(0, 0, W, T);

            g.strokeStyle = "rgba(160,176,220,.7)";
            g.lineWidth = 2;

            [0, 48].forEach(y => {
                g.beginPath();
                g.moveTo(6, y + 3);
                g.lineTo(W - 6, y + 45);
                g.moveTo(W - 6, y + 3);
                g.lineTo(6, y + 45);
                g.stroke();

                g.fillStyle = "rgba(10,14,34,.7)";
                g.fillRect(0, y, W, 3);
            });

            g.fillStyle = "rgba(255,60,150,.25)";
            g.fillRect(7, 0, 4, T);
            g.fillStyle = "#ff5fb0";
            g.fillRect(8, 0, 2, T);

            g.fillStyle = "rgba(60,230,255,.25)";
            g.fillRect(W - 11, 0, 4, T);
            g.fillStyle = "#6ff0ff";
            g.fillRect(W - 10, 0, 2, T);

            pipeEdges(g, W, T, "#0a0e22");
        },
        cap: (g, W, H) => {
            g.fillStyle = "#14192e";
            g.fillRect(0, 0, W, H);

            g.save();
            g.beginPath();
            g.rect(1, 1, W - 2, H - 2);
            g.clip();
            g.fillStyle = "#ffc933";

            for (let x = -H; x < W + H; x += 14) {
                g.beginPath();
                g.moveTo(x, H);
                g.lineTo(x + 7, H);
                g.lineTo(x + 7 + H, 0);
                g.lineTo(x + H, 0);
                g.closePath();
                g.fill();
            }

            g.restore();
            capOutline(g, W, H, "#0a0e22");
        }
    },

    // Rocha vulcânica com rachaduras de lava.
    volcano: {
        body: (g, W, T) => {
            g.fillStyle = hGradient(g, W, [[0, "#0e0508"], [0.25, "#3d1b23"], [0.6, "#26111a"], [1, "#0a0306"]]);
            g.fillRect(0, 0, W, T);

            g.fillStyle = "rgba(255,255,255,.05)";

            [[8, 10, 14, 22], [30, 38, 16, 26], [12, 64, 18, 24]].forEach(([x, y, w, h]) => {
                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(x + w, y + 4);
                g.lineTo(x + w - 4, y + h);
                g.lineTo(x - 2, y + h - 6);
                g.closePath();
                g.fill();
            });

            const crack = (x0, offsets) => {
                const points = offsets.map((dx, i) => [x0 + dx, (i / (offsets.length - 1)) * T]);

                drawGlow(g, "255,110,40", x0, T / 2, 18, 0.35, T * 0.7);
                drawGlow(g, "255,110,40", x0, 0, 14, 0.2, 16);
                drawGlow(g, "255,110,40", x0, T, 14, 0.2, 16);

                [["#ff6a2e", 2.4], ["#ffd08a", 1]].forEach(([color, width]) => {
                    g.strokeStyle = color;
                    g.lineWidth = width;
                    g.lineJoin = "round";
                    g.beginPath();

                    points.forEach(([x, y], i) => {
                        if (i === 0) g.moveTo(x, y);
                        else g.lineTo(x, y);
                    });

                    g.stroke();
                });
            };

            crack(15, [0, 5, -4, 3, -3, 6, -2, 0, 0]);
            crack(41, [0, -5, 3, -4, 5, -3, 4, -2, 0]);

            pipeEdges(g, W, T, "#050204");
        },
        cap: (g, W, H) => {
            g.fillStyle = hGradient(g, W, [[0, "#14090d"], [0.25, "#4a232c"], [1, "#12070a"]]);
            g.beginPath();
            g.moveTo(0, H);
            g.lineTo(0, 5);

            for (let x = 0; x <= W; x += 6) {
                g.lineTo(x + 3, x % 12 === 0 ? 1 : 5);
            }

            g.lineTo(W, H);
            g.closePath();
            g.fill();

            g.strokeStyle = "rgba(255,122,58,.8)";
            g.lineWidth = 1.5;
            g.beginPath();

            for (let x = 0; x <= W; x += 6) {
                const y = x % 12 === 0 ? 1.5 : 5.5;
                if (x === 0) g.moveTo(x, y);
                else g.lineTo(x, y);
            }

            g.stroke();

            g.fillStyle = "rgba(255,110,40,.5)";
            g.fillRect(2, H - 4, W - 4, 2);
        }
    },

    // Pilar de gelo com neve no topo.
    snow: {
        body: (g, W, T) => {
            g.fillStyle = hGradient(g, W, [[0, "#4f93c4"], [0.22, "#d9f5ff"], [0.5, "#9ad5f2"], [0.85, "#69b1df"], [1, "#3a7bb0"]]);
            g.fillRect(0, 0, W, T);

            g.fillStyle = "rgba(255,255,255,.28)";

            [[10, 6, 8, 40], [34, 44, 10, 46], [20, 70, 6, 24]].forEach(([x, y, w, h]) => {
                g.beginPath();
                g.moveTo(x, y);
                g.lineTo(x + w, y + 6);
                g.lineTo(x + w - 3, y + h);
                g.lineTo(x - 3, y + h - 8);
                g.closePath();
                g.fill();
            });

            g.strokeStyle = "rgba(255,255,255,.55)";
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(22, 0);
            g.lineTo(26, 24);
            g.lineTo(21, 36);
            g.moveTo(44, 48);
            g.lineTo(40, 66);
            g.lineTo(45, 96);
            g.stroke();

            g.fillStyle = "#ffffff";

            [[14, 20], [38, 30], [30, 60], [46, 82]].forEach(([x, y]) => {
                g.beginPath();
                g.arc(x, y, 1.2, 0, SCENE_TAU);
                g.fill();
            });

            pipeEdges(g, W, T, "#2c5f8a");
        },
        cap: (g, W, H) => {
            g.fillStyle = "#cfe6f5";
            g.fillRect(0, 6, W, H - 6);

            g.fillStyle = "#ffffff";
            g.beginPath();
            g.moveTo(0, 12);
            g.quadraticCurveTo(4, 1, 14, 3);
            g.quadraticCurveTo(24, -1, 34, 3);
            g.quadraticCurveTo(46, -1, 54, 3);
            g.quadraticCurveTo(64, 1, W, 12);
            g.closePath();
            g.fill();

            g.fillStyle = "#ffffff";
            g.fillRect(0, 8, W, 5);

            g.fillStyle = "#bcdcf0";
            for (let x = 4; x < W; x += 9) {
                g.beginPath();
                g.moveTo(x, 12);
                g.lineTo(x + 3, 12);
                g.lineTo(x + 1.5, 12 + 3 + (x % 3));
                g.closePath();
                g.fill();
            }

            g.strokeStyle = "#8fb9d6";
            g.lineWidth = 1;
            g.strokeRect(0.5, 6.5, W - 1, H - 7);
        }
    },

    // Cacto com espinhos e flor.
    desert: {
        body: (g, W, T) => {
            g.fillStyle = hGradient(g, W, [[0, "#1f6b36"], [0.22, "#74d37f"], [0.5, "#43a455"], [0.85, "#2f8444"], [1, "#1a5a2e"]]);
            g.fillRect(0, 0, W, T);

            g.lineWidth = 2;

            [14, 28, 42].forEach(x => {
                g.strokeStyle = "rgba(0,45,12,.38)";
                g.beginPath();
                g.moveTo(x, 0);
                g.lineTo(x, T);
                g.stroke();

                g.strokeStyle = "rgba(190,255,190,.18)";
                g.beginPath();
                g.moveTo(x + 2, 0);
                g.lineTo(x + 2, T);
                g.stroke();
            });

            g.strokeStyle = "#f7f2c4";
            g.lineWidth = 1;

            [14, 28, 42].forEach((x, i) => {
                for (let y = 8 + i * 5; y < T; y += 16) {
                    g.beginPath();
                    g.moveTo(x - 2.5, y - 1.5);
                    g.lineTo(x + 2.5, y + 1.5);
                    g.moveTo(x + 2.5, y - 1.5);
                    g.lineTo(x - 2.5, y + 1.5);
                    g.stroke();
                }
            });

            pipeEdges(g, W, T, "#154a26");
        },
        cap: (g, W, H) => {
            g.fillStyle = hGradient(g, W, [[0, "#2c8a45"], [0.25, "#7fdc8b"], [0.6, "#47ac5a"], [1, "#216e37"]]);
            g.beginPath();
            g.roundRect(0, 0, W, H, 7);
            g.fill();

            g.strokeStyle = "rgba(0,45,12,.35)";
            g.lineWidth = 1.5;

            [18, 33, 48].forEach(x => {
                g.beginPath();
                g.moveTo(x, 2);
                g.lineTo(x, H - 2);
                g.stroke();
            });

            g.fillStyle = "#ff7ab0";

            for (let i = 0; i < 5; i++) {
                const a = (i / 5) * SCENE_TAU;
                g.beginPath();
                g.arc(33 + Math.cos(a) * 4, 5 + Math.sin(a) * 3, 2.4, 0, SCENE_TAU);
                g.fill();
            }

            g.fillStyle = "#ffe14d";
            g.beginPath();
            g.arc(33, 5, 2, 0, SCENE_TAU);
            g.fill();

            g.strokeStyle = "#154a26";
            g.lineWidth = 2;
            g.beginPath();
            g.roundRect(1, 1, W - 2, H - 2, 7);
            g.stroke();
        }
    },

    // Coral colorido.
    ocean: {
        body: (g, W, T) => {
            g.fillStyle = hGradient(g, W, [[0, "#9c2748"], [0.25, "#ff8fa0"], [0.55, "#e0546f"], [1, "#82203f"]]);
            g.fillRect(0, 0, W, T);

            const rng = makeRng("coral-body");

            for (let i = 0; i < 26; i++) {
                const x = 4 + rng() * (W - 8);
                const y = 6 + rng() * (T - 12);
                const r = 1.6 + rng() * 2.4;

                g.fillStyle = "rgba(120,20,50,.45)";
                g.beginPath();
                g.arc(x, y, r, 0, SCENE_TAU);
                g.fill();

                g.fillStyle = "rgba(255,225,230,.55)";
                g.beginPath();
                g.arc(x - 0.6, y - 0.7, r * 0.45, 0, SCENE_TAU);
                g.fill();
            }

            g.strokeStyle = "rgba(120,20,50,.35)";
            g.lineWidth = 1.5;
            g.beginPath();

            for (let y = 0; y <= T; y += 4) {
                const x = 30 + Math.sin((y / T) * SCENE_TAU * 2) * 8;
                if (y === 0) g.moveTo(x, y);
                else g.lineTo(x, y);
            }

            g.stroke();

            pipeEdges(g, W, T, "#6b1633");
        },
        cap: (g, W, H) => {
            g.fillStyle = hGradient(g, W, [[0, "#d9703a"], [0.25, "#ffc08a"], [0.6, "#f0925a"], [1, "#c05a2c"]]);
            g.beginPath();
            g.roundRect(0, 0, W, H, 8);
            g.fill();

            g.strokeStyle = "rgba(150,60,20,.5)";
            g.lineWidth = 1.2;

            for (let x = 6; x < W - 4; x += 8) {
                g.beginPath();
                g.moveTo(x, 3);
                g.quadraticCurveTo(x + 3, 8, x, 13);
                g.stroke();
            }

            g.strokeStyle = "#8a3a18";
            g.lineWidth = 2;
            g.beginPath();
            g.roundRect(1, 1, W - 2, H - 2, 8);
            g.stroke();
        }
    }
};

function getPipeSprites(scenario, pr) {
    const key = `${scenario.id}|${pr}`;
    let sprites = pipeSprites.get(key);

    if (!sprites) {
        const style = PIPE_STYLES[scenario.decoration] || PIPE_STYLES.forest;

        const make = (width, height, draw) => {
            const spriteCanvas = document.createElement("canvas");
            spriteCanvas.width = Math.ceil(width * pr);
            spriteCanvas.height = Math.ceil(height * pr);

            const g = spriteCanvas.getContext("2d");
            g.scale(pr, pr);
            draw(g, width, height);

            return spriteCanvas;
        };

        sprites = {
            body: make(PIPE_WIDTH, PIPE_TILE, style.body),
            cap: make(PIPE_CAP_WIDTH, PIPE_CAP_HEIGHT, style.cap),
            style
        };

        pipeSprites.set(key, sprites);
    }

    return sprites;
}

function drawPipeBody(sprite, pr, x, y0, y1) {
    for (let y = y0; y < y1; y += PIPE_TILE) {
        const height = Math.min(PIPE_TILE, y1 - y);

        ctx.drawImage(sprite, 0, 0, sprite.width, height * pr, x, y, PIPE_WIDTH, height);
    }
}

function drawPipe(pipe) {
    const scenario = getCurrentScenario();
    const scale = ctx.getTransform().a;
    const pr = Math.min(3, Math.max(1, Math.round(scale)));
    const { body, cap, style } = getPipeSprites(scenario, pr);
    const x = Math.round(pipe.x * scale) / scale;
    const bottomY = pipe.bottom;

    // Cano de cima (tampa virada para baixo).
    drawPipeBody(body, pr, x, -4, pipe.top - 12);

    ctx.save();
    ctx.translate(x - 5, pipe.top);
    ctx.scale(1, -1);
    ctx.drawImage(cap, 0, 0, PIPE_CAP_WIDTH, PIPE_CAP_HEIGHT);
    ctx.restore();

    // Cano de baixo.
    drawPipeBody(body, pr, x, bottomY + 12, GAME_H);
    ctx.drawImage(cap, x - 5, bottomY, PIPE_CAP_WIDTH, PIPE_CAP_HEIGHT);

    if (style.live) style.live(ctx, pipe, x, elapsed);

    drawStarPipeGlow(pipe, x);
    drawStarCoin(pipe);

    if (pipe.special && !pipe.coinCollected) {
        const coinX = pipe.x + PIPE_WIDTH / 2 + (pipe.pullX || 0);
        const coinY = (pipe.top + pipe.bottom) / 2 + (pipe.pullY || 0);

        ctx.save();
        ctx.font = "24px Segoe UI Emoji, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.filter = "brightness(1.4) saturate(1.55)";
        ctx.shadowColor = "#ffea00";
        ctx.shadowBlur = 14;
        ctx.fillText("🪙", coinX, coinY);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.7;
        ctx.shadowBlur = 0;
        ctx.fillText("🪙", coinX, coinY);
        ctx.restore();
    }
}

