"use strict";

// ---------- Definição de todos os cenários ----------

const SCENERY_DEFS = {
    forest: [
        {
            live: (t, W, H, hz, time) => {
                drawTwinkles(t, W, H * 0.4, time, 16, "#e8fff0");
                drawMoon(t, W * 0.74, H * 0.19, Math.min(W, H) * 0.06, "180,255,210");
            }
        },
        {
            speed: 0.08, top: 0.4,
            draw: (g, W, H, hz) => {
                g.fillStyle = "#12453a";
                hillPath(g, W, hz - H * 0.2, hz + 2, [[2, H * 0.03, 0.5], [5, H * 0.012, 1.7]]);
                g.fill();
            }
        },
        {
            speed: 0.16, top: 0.45,
            draw: (g, W, H, hz, rng) => drawPineRow(
                g, W, H, hz, rng, 24, 0.1, 0.16, 26, hz - H * 0.1,
                "#0f382c", "rgba(120,220,160,.09)"
            )
        },
        {
            // Névoa entre as árvores.
            live: (t, W, H, hz, time) => {
                for (let i = 0; i < 3; i++) {
                    const x = ((time * 0.008 * (i + 1) + i * W * 0.4) % (W + 260)) - 130;
                    drawGlow(t, "160,255,200", x, hz - H * (0.1 + i * 0.05), W * 0.45, 0.1, H * 0.06);
                }
            }
        },
        {
            speed: 0.34, top: 0.45,
            draw: (g, W, H, hz, rng) => drawPineRow(
                g, W, H, hz, rng, 46, 0.17, 0.27, 40, hz - H * 0.02,
                "#124a35", "rgba(150,255,190,.1)"
            )
        },
        {
            // Vaga-lumes passeando e piscando, com brilho de verdade.
            live: (t, W, H, hz, time, scroll) => {
                for (let i = 0; i < 16; i++) {
                    const baseX = ((i * 0.618034 + 0.13) % 1) * W;
                    const baseY = hz * (0.3 + ((i * 0.381966 + 0.07) % 1) * 0.58);
                    const x = (((baseX - scroll * 0.4 + Math.sin(time / (900 + i * 70) + i * 2) * 18) % W) + W) % W;
                    const y = baseY + Math.cos(time / (700 + i * 53) + i) * 13;
                    const blink = Math.max(0, Math.sin(time / (520 + i * 41) + i * 1.7));
                    const glow = 0.2 + 0.8 * blink * blink;

                    drawGlow(t, "205,255,120", x, y, 8 + blink * 5, 0.25 + glow * 0.6);
                    t.fillStyle = "#f6ffc8";
                    t.globalAlpha = 0.35 + glow * 0.65;
                    t.beginPath();
                    t.arc(x, y, 1.5, 0, SCENE_TAU);
                    t.fill();
                    t.globalAlpha = 1;
                }
            }
        },
        {
            // Folhas caindo devagar.
            live: (t, W, H, hz, time, scroll) => {
                for (let i = 0; i < 6; i++) {
                    const baseX = ((i * 0.37 + 0.2) % 1) * W;
                    const x = (((baseX - scroll * 0.55 + Math.sin(time / 700 + i) * 20) % W) + W) % W;
                    const y = (time * 0.022 * (0.6 + (i % 3) * 0.25) + i * 97) % hz;

                    t.save();
                    t.translate(x, y);
                    t.rotate(time / 420 + i);
                    t.fillStyle = "rgba(140,230,150,.55)";
                    t.beginPath();
                    t.ellipse(0, 0, 3.6, 1.8, 0, 0, SCENE_TAU);
                    t.fill();
                    t.restore();
                }
            }
        },
        {
            speed: 0.6, top: 0.86,
            draw: (g, W, H, hz, rng) => {
                g.fillStyle = "#07231a";
                const count = Math.ceil(W / 28);

                for (let i = 0; i < count; i++) {
                    const x = i * 28 + rng() * 28;
                    const r = 9 + rng() * 10;

                    wrapped(W, x, r, cx => {
                        g.beginPath();
                        g.arc(cx, hz + 2, r, Math.PI, 0);
                        g.fill();
                    });
                }

                g.strokeStyle = "#0b3a28";
                g.lineWidth = 1.2;

                for (let i = 0; i < 40; i++) {
                    const x = rng() * W;
                    const h = 5 + rng() * 8;
                    g.beginPath();
                    g.moveTo(x, hz);
                    g.lineTo(x + (rng() - 0.5) * 4, hz - h);
                    g.stroke();
                }
            }
        }
    ],

    space: [
        {
            speed: 0.03, top: 0,
            draw: (g, W, H, hz) => {
                [
                    { x: 0.2, y: 0.25, r: 0.55, c: "150,90,255", a: 0.3 },
                    { x: 0.82, y: 0.5, r: 0.5, c: "70,140,255", a: 0.22 },
                    { x: 0.45, y: 0.8, r: 0.5, c: "255,100,200", a: 0.17 }
                ].forEach(n => {
                    wrapped(W, n.x * W, n.r * W, cx => drawGlow(g, n.c, cx, n.y * H, n.r * W, n.a, n.r * H * 0.55));
                });
            }
        },
        {
            speed: 0.07, top: 0,
            draw: (g, W, H, hz, rng) => {
                g.fillStyle = "#ffffff";

                for (let i = 0; i < 70; i++) {
                    g.globalAlpha = 0.25 + rng() * 0.55;
                    g.beginPath();
                    g.arc(rng() * W, rng() * hz, 0.5 + rng() * 0.8, 0, SCENE_TAU);
                    g.fill();
                }

                g.globalAlpha = 1;
            }
        },
        {
            live: (t, W, H, hz, time) => {
                // Estrelas brilhantes piscando em cruz.
                for (let i = 0; i < 14; i++) {
                    const x = ((i * 0.618034 + 0.1) % 1) * W;
                    const y = ((i * 0.381966 + 0.05) % 1) * hz * 0.75;
                    const a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time / 420 + i * 2.3));
                    drawSparkle(t, x, y, 3 + (i % 3) * 1.5, a, "#f2eaff");
                }

                // Estrela cadente de tempos em tempos.
                const cycle = Math.floor(time / 6000);
                const p = (time % 6000) / 800;

                if (p < 1) {
                    const hx = W * (1.02 - p * 0.9);
                    const hy = H * (0.06 + ((cycle * 0.37) % 1) * 0.25) + p * H * 0.22;
                    const tail = t.createLinearGradient(hx, hy, hx + 56, hy - 18);
                    tail.addColorStop(0, "rgba(255,255,255,.95)");
                    tail.addColorStop(1, "rgba(180,160,255,0)");

                    t.globalAlpha = 1 - p * 0.6;
                    t.strokeStyle = tail;
                    t.lineWidth = 2;
                    t.lineCap = "round";
                    t.beginPath();
                    t.moveTo(hx, hy);
                    t.lineTo(hx + 56, hy - 18);
                    t.stroke();
                    t.globalAlpha = 1;
                }
            }
        },
        {
            speed: 0.1, top: 0.08,
            draw: (g, W, H, hz) => {
                // Planeta com anel.
                const px = W * 0.24;
                const py = H * 0.3;
                const pr = H * 0.075;

                g.strokeStyle = "rgba(225,195,255,.5)";
                g.lineWidth = 5;
                g.beginPath();
                g.ellipse(px, py, pr * 1.9, pr * 0.5, -0.3, Math.PI, SCENE_TAU);
                g.stroke();

                const body = g.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
                body.addColorStop(0, "#f2b6ff");
                body.addColorStop(0.6, "#9b5fe0");
                body.addColorStop(1, "#4a2a8a");
                g.fillStyle = body;
                g.beginPath();
                g.arc(px, py, pr, 0, SCENE_TAU);
                g.fill();

                g.beginPath();
                g.ellipse(px, py, pr * 1.9, pr * 0.5, -0.3, 0, Math.PI);
                g.stroke();

                // Lua pequena.
                const mx = W * 0.8;
                const my = H * 0.19;
                const moon = g.createRadialGradient(mx - 4, my - 4, 1, mx, my, H * 0.028);
                moon.addColorStop(0, "#f4f0ff");
                moon.addColorStop(1, "#8d86b8");
                g.fillStyle = moon;
                g.beginPath();
                g.arc(mx, my, H * 0.028, 0, SCENE_TAU);
                g.fill();
            }
        },
        {
            speed: 0.22, top: 0.68,
            draw: (g, W, H, hz, rng) => {
                g.fillStyle = "#1c1038";
                hillPath(g, W, hz - H * 0.09, hz + 2, [[2, H * 0.03, 0.8], [5, H * 0.012, 2.1]]);
                g.fill();

                g.fillStyle = "rgba(60,36,110,.8)";

                for (let i = 0; i < 7; i++) {
                    const x = rng() * W;
                    const y = hz - H * (0.015 + rng() * 0.05);
                    const rx = 8 + rng() * 6;
                    wrapped(W, x, 14, cx => {
                        g.beginPath();
                        g.ellipse(cx, y, rx, 2.5, 0, 0, SCENE_TAU);
                        g.fill();
                    });
                }

                // Cristais brilhando.
                for (let i = 0; i < 6; i++) {
                    const x = rng() * W;
                    const base = hillY(W, hz - H * 0.09, [[2, H * 0.03, 0.8], [5, H * 0.012, 2.1]], x) + 3;
                    const h = 10 + rng() * 14;

                    wrapped(W, x, 16, cx => {
                        drawGlow(g, "190,140,255", cx, base - h * 0.5, 16, 0.5);
                        g.fillStyle = "#c9a2ff";
                        g.beginPath();
                        g.moveTo(cx - 4, base);
                        g.lineTo(cx - 1, base - h);
                        g.lineTo(cx + 4, base);
                        g.closePath();
                        g.fill();
                        g.fillStyle = "#e9d6ff";
                        g.beginPath();
                        g.moveTo(cx + 1, base);
                        g.lineTo(cx + 4, base - h * 0.65);
                        g.lineTo(cx + 7, base);
                        g.closePath();
                        g.fill();
                    });
                }
            }
        },
        {
            speed: 0.5, top: 0.9,
            draw: (g, W, H, hz, rng) => {
                g.fillStyle = "#0f0723";
                hillPath(g, W, hz - H * 0.02, hz + 2, [[3, H * 0.012, 0.3], [7, H * 0.006, 1.1]]);
                g.fill();
            }
        }
    ],

    candy: [
        {
            live: (t, W, H, hz, time) => {
                // Sol fofo e arco-íris.
                drawGlow(t, "255,240,200", W * 0.8, H * 0.16, H * 0.16, 0.7);

                const bands = ["255,90,120", "255,170,90", "255,235,110", "120,235,150", "100,190,255", "180,130,255"];
                const cx = W * 0.5;
                const cy = hz * 0.8;

                t.lineWidth = 7;
                bands.forEach((band, i) => {
                    t.strokeStyle = `rgba(${band},.3)`;
                    t.beginPath();
                    t.arc(cx, cy, W * 0.62 - i * 7, Math.PI, SCENE_TAU);
                    t.stroke();
                });
            }
        },
        {
            live: (t, W, H, hz, time) => {
                // Nuvens de algodão-doce à deriva.
                for (let i = 0; i < 5; i++) {
                    const speed = 0.006 + (i % 3) * 0.004;
                    const x = ((i * W * 0.37 + time * speed) % (W + 240)) - 120;
                    const y = H * (0.1 + ((i * 0.31) % 0.35));
                    const s = 0.7 + (i % 3) * 0.25;

                    drawSoftCloud(t, x, y + 2, s, "rgba(190,120,220,.25)");
                    drawSoftCloud(t, x, y, s, "rgba(255,255,255,.62)");
                }
            }
        },
        {
            speed: 0.1, top: 0.5,
            draw: (g, W, H, hz) => {
                g.fillStyle = "#c993ee";
                hillPath(g, W, hz - H * 0.17, hz + 2, [[2, H * 0.04, 0.2], [4, H * 0.015, 2]]);
                g.fill();
            }
        },
        {
            speed: 0.22, top: 0.55,
            draw: (g, W, H, hz, rng) => {
                const waves = [[3, H * 0.03, 1], [6, H * 0.01, 0]];
                const baseY = hz - H * 0.09;

                g.fillStyle = "#ff9fd2";
                hillPath(g, W, baseY, hz + 2, waves);
                g.fill();

                const colors = ["#ffffff", "#ffe66d", "#7fe9ff", "#b8ff8a", "#c79bff"];

                for (let i = 0; i < 46; i++) {
                    const x = rng() * W;
                    const y = hillY(W, baseY, waves, x) + 5 + rng() * H * 0.07;

                    g.save();
                    g.translate(x, y);
                    g.rotate(rng() * Math.PI);
                    g.fillStyle = colors[i % colors.length];
                    g.fillRect(-3, -1, 6, 2.2);
                    g.restore();
                }
            }
        },
        {
            speed: 0.4, top: 0.55,
            draw: (g, W, H, hz, rng) => {
                const baseY = hz - H * 0.02;
                const palette = [["#ff5fa8", "#ffd1e6"], ["#7a6bff", "#d6d0ff"], ["#35c9ff", "#d2f3ff"], ["#ffb347", "#fff0cf"]];
                const count = 7;

                for (let i = 0; i < count; i++) {
                    const x = (i + 0.2 + rng() * 0.6) * (W / count);
                    const type = Math.floor(rng() * 5);
                    const [c1, c2] = palette[Math.floor(rng() * palette.length)];
                    const height = H * (0.1 + rng() * 0.07);
                    const size = 11 + rng() * 8;

                    wrapped(W, x, 30, cx => {
                        if (type === 0) drawLollipop(g, cx, baseY, height, size, c1, c2);
                        else if (type === 1) drawCandyCane(g, cx, baseY, height, c1);
                        else if (type === 2) drawGumdrop(g, cx, baseY, size + 2, c1);
                        else if (type === 3) drawCupcake(g, cx, baseY, size + 4, c1, c2);
                        else drawIceCream(g, cx, baseY, height * 0.6, size * 0.8, c1);
                    });
                }
            }
        },
        {
            live: (t, W, H, hz, time) => {
                for (let i = 0; i < 12; i++) {
                    const x = ((i * 0.618034 + 0.05) % 1) * W;
                    const y = ((i * 0.381966 + 0.1) % 1) * hz * 0.85;
                    const a = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(time / 450 + i * 2.1));
                    drawSparkle(t, x, y, 3 + (i % 3) * 1.5, a, "#ffffff");
                }
            }
        },
        {
            speed: 0.65, top: 0.92,
            draw: (g, W, H, hz) => {
                g.fillStyle = "#ffd3ed";
                hillPath(g, W, hz - H * 0.006, hz + 2, [[6, H * 0.008, 0.4], [11, H * 0.004, 1.3]]);
                g.fill();
            }
        }
    ],

    city: [
        {
            live: (t, W, H, hz, time) => {
                drawTwinkles(t, W, H * 0.4, time, 14, "#dbe6ff");
                drawMoon(t, W * 0.2, H * 0.18, Math.min(W, H) * 0.05, "170,195,255", "#f1f5ff", "rgba(150,165,205,.4)");

                // Brilho das luzes da cidade no horizonte.
                drawGlow(t, "255,190,110", W * 0.5, hz, W * 0.8, 0.22, H * 0.14);
            }
        },
        {
            speed: 0.1, top: 0.4,
            draw: (g, W, H, hz) => {
                getCityLayout(W, H, hz).far.forEach(b => drawBuilding(g, W, hz, b, "#1a2646", "#202d52", 0.08, "#ffd98a", "#9fdcff"));
            }
        },
        {
            // Nuvens finas passando.
            live: (t, W, H, hz, time) => {
                for (let i = 0; i < 3; i++) {
                    const x = ((i * W * 0.5 + time * (0.007 + i * 0.003)) % (W + 300)) - 150;
                    drawGlow(t, "160,180,255", x, H * (0.28 + i * 0.07), W * 0.35, 0.1, H * 0.025);
                }
            }
        },
        {
            speed: 0.22, top: 0.3,
            draw: (g, W, H, hz) => {
                getCityLayout(W, H, hz).mid.forEach(b => drawBuilding(g, W, hz, b, "#131b38", "#1b2447", 0.4, "#ffd66b", "#8fe3ff"));
            }
        },
        {
            // Luzes de aviso piscando no topo dos prédios e um avião.
            live: (t, W, H, hz, time, scroll) => {
                const off = (scroll * 0.22) % W;

                getCityLayout(W, H, hz).mid.forEach((b, index) => {
                    if (!b.beacon) return;

                    const blink = Math.max(0, Math.sin(time / 380 + index * 2));
                    wrapped(W, b.x + b.w / 2 - off, 8, cx => {
                        drawGlow(t, "255,60,60", cx, hz - b.h - 6, 9, 0.3 + blink * 0.7);
                        t.fillStyle = "#ff8a8a";
                        t.globalAlpha = 0.4 + blink * 0.6;
                        t.beginPath();
                        t.arc(cx, hz - b.h - 6, 1.5, 0, SCENE_TAU);
                        t.fill();
                        t.globalAlpha = 1;
                    });
                });

                const p = (time % 15000) / 15000;
                const px = W * (1.1 - p * 1.3);
                const py = H * 0.1 + p * H * 0.04;

                if (px > -10 && px < W + 10) {
                    const on = Math.sin(time / 260) > 0;
                    drawGlow(t, on ? "255,255,255" : "255,70,70", px, py, 5, on ? 0.9 : 0.6);
                }
            }
        },
        {
            speed: 0.42, top: 0.5,
            draw: (g, W, H, hz) => {
                getCityLayout(W, H, hz).near.forEach(b => drawBuilding(g, W, hz, b, "#0b1024", "#131a36", 0.3, "#ffcf5e", "#8fe3ff"));
            }
        }
    ],

    volcano: [
        {
            live: (t, W, H, hz, time) => {
                // Céu avermelhado pelo brilho da lava.
                drawGlow(t, "255,110,55", W * 0.5, hz * 0.6, W * 0.95, 0.4 + Math.sin(time / 900) * 0.06, H * 0.42);
            }
        },
        {
            speed: 0.06, top: 0.25,
            draw: (g, W, H, hz) => {
                const v = volcanoParams(W, H, hz);

                wrapped(W, W * 0.12, W * 0.32, cx => drawVolcano(g, cx, v.baseY, W * 0.6, H * 0.2, W * 0.08));
                wrapped(W, v.cx, v.w / 2, cx => drawVolcano(g, cx, v.baseY, v.w, v.h, v.craterW));
            }
        },
        {
            // Fumaça e brasas saindo da cratera.
            live: (t, W, H, hz, time, scroll) => {
                const v = volcanoParams(W, H, hz);
                const cx0 = (v.cx - (scroll * 0.06) % W + W) % W;

                [cx0 - W, cx0, cx0 + W].forEach(cx => {
                    if (cx < -80 || cx > W + 80) return;

                    drawGlow(t, "255,120,50", cx, v.peakY, v.craterW * 1.4, 0.35 + Math.sin(time / 500) * 0.12, v.craterW * 0.8);

                    for (let k = 0; k < 7; k++) {
                        const phase = (time / 5200 + k / 7) % 1;
                        const sx = cx + Math.sin(phase * 5 + k) * 10 + phase * 24;
                        const sy = v.peakY - phase * H * 0.26;
                        drawGlow(t, "70,45,52", sx, sy, 9 + phase * 26, (1 - phase) * 0.55);
                    }

                    for (let i = 0; i < 14; i++) {
                        const phase = (time / 3000 + i * 0.137) % 1;
                        const spread = (i % 2 ? 1 : -1) * phase * (18 + ((i * 13) % 38));
                        const ex = cx + spread;
                        const ey = v.peakY - Math.sin(phase * Math.PI) * H * (0.1 + (i % 3) * 0.05) + phase * phase * H * 0.1;
                        drawGlow(t, "255,160,70", ex, ey, 5, (1 - phase) * 0.95);
                    }
                });
            }
        },
        {
            speed: 0.14, top: 0.55,
            draw: (g, W, H, hz) => {
                g.fillStyle = "#2b0f16";
                hillPath(g, W, hz - H * 0.12, hz + 2, [[2, H * 0.025, 0.4], [5, H * 0.012, 1.4]]);
                g.fill();
            }
        },
        {
            speed: 0.3, top: 0.6,
            draw: (g, W, H, hz, rng) => {
                // Rochas pontiagudas, emendadas nas bordas.
                const n = Math.round(W / 16);
                const step = W / n;
                const ys = [];

                for (let i = 0; i < n; i++) ys.push(hz - H * (0.03 + rng() * 0.075));

                g.fillStyle = "#1c0a10";
                g.beginPath();
                g.moveTo(0, hz + 2);

                for (let i = 0; i <= n; i++) {
                    g.lineTo(i * step, ys[i % n]);

                    if (i < n) g.lineTo(i * step + step / 2, ys[i % n] + H * 0.018);
                }

                g.lineTo(W, hz + 2);
                g.closePath();
                g.fill();

                // Piso de lava brilhante.
                g.fillStyle = "#ff5a26";
                hillPath(g, W, hz - H * 0.02, hz + 2, [[4, H * 0.004, 0.5], [9, H * 0.002, 2]]);
                g.fill();

                g.fillStyle = "#ffb261";
                hillPath(g, W, hz - H * 0.008, hz + 2, [[5, H * 0.003, 1.2], [8, H * 0.002, 0.2]]);
                g.fill();
            }
        },
        {
            // Brasas subindo pela tela inteira.
            live: (t, W, H, hz, time, scroll) => {
                for (let i = 0; i < 12; i++) {
                    const baseX = ((i * 0.618034 + 0.1) % 1) * W;
                    const speed = 0.018 * (0.5 + (i % 4) * 0.25);
                    const y = hz - ((time * speed + i * 53) % hz);
                    const x = (((baseX - scroll * 0.3 + Math.sin(time / 800 + i) * 12) % W) + W) % W;
                    const fade = Math.min(1, y / (hz * 0.25));

                    drawGlow(t, "255,150,60", x, y, 4 + (i % 3), (0.35 + (i % 3) * 0.2) * fade);
                }
            }
        },
        {
            speed: 0.55, top: 0.88,
            draw: (g, W, H, hz, rng) => {
                g.fillStyle = "#12060a";
                const count = Math.ceil(W / 40);

                for (let i = 0; i < count; i++) {
                    const x = i * 40 + rng() * 40;
                    const r = 8 + rng() * 11;

                    wrapped(W, x, r, cx => {
                        g.beginPath();
                        g.moveTo(cx - r, hz + 2);
                        g.lineTo(cx - r * 0.5, hz - r * 0.9);
                        g.lineTo(cx + r * 0.3, hz - r * 1.1);
                        g.lineTo(cx + r, hz + 2);
                        g.closePath();
                        g.fill();
                    });
                }
            }
        }
    ]
};

// ---------- Cenários novos ----------

SCENERY_DEFS.desert = [
    {
        live: (t, W, H, hz, time) => {
            drawTwinkles(t, W, H * 0.28, time, 10, "#ffe9d6");

            const sx = W * 0.3;
            const sy = hz - H * 0.27;
            const r = H * 0.085;

            drawGlow(t, "255,150,70", sx, sy, r * 6, 0.55 + Math.sin(time / 1500) * 0.05, r * 4);
            drawGlow(t, "255,225,150", sx, sy, r * 2.4, 0.9);

            t.fillStyle = "#fff0b5";
            t.beginPath();
            t.arc(sx, sy, r, 0, SCENE_TAU);
            t.fill();
        }
    },
    {
        speed: 0.05, top: 0.4,
        draw: (g, W, H, hz, rng) => {
            const n = 4;
            const base = hz - H * 0.13;

            for (let i = 0; i < n; i++) {
                const cx = (i + 0.3 + rng() * 0.4) * (W / n);
                const w = 56 + rng() * 56;
                const h = H * (0.08 + rng() * 0.09);
                const grad = g.createLinearGradient(0, base - h, 0, base);
                grad.addColorStop(0, "#b0506a");
                grad.addColorStop(1, "#6d2f52");

                wrapped(W, cx, w / 2, x => {
                    g.fillStyle = grad;
                    g.beginPath();
                    g.moveTo(x - w / 2, base + 4);
                    g.lineTo(x - w * 0.36, base - h);
                    g.lineTo(x + w * 0.36, base - h);
                    g.lineTo(x + w / 2, base + 4);
                    g.closePath();
                    g.fill();

                    g.fillStyle = "rgba(255,170,140,.28)";
                    g.fillRect(x - w * 0.36, base - h, w * 0.72, 3);
                });
            }

            g.fillStyle = "#6d2f52";
            g.fillRect(0, base, W, hz + 2 - base);
        }
    },
    {
        live: (t, W, H, hz, time) => {
            for (let i = 0; i < 3; i++) {
                const x = ((i * W * 0.5 + time * (0.006 + i * 0.002)) % (W + 300)) - 150;
                drawGlow(t, "255,190,140", x, H * (0.2 + i * 0.07), W * 0.3, 0.14, H * 0.02);
            }
        }
    },
    {
        speed: 0.1, top: 0.5,
        draw: (g, W, H, hz) => {
            const waves = [[2, H * 0.03, 0.4], [5, H * 0.01, 1.2]];
            g.fillStyle = "#d9784a";
            hillPath(g, W, hz - H * 0.14, hz + 2, waves);
            g.fill();
            g.strokeStyle = "rgba(255,200,140,.55)";
            g.lineWidth = 1.5;
            hillStroke(g, W, hz - H * 0.14, waves);
        }
    },
    {
        speed: 0.22, top: 0.55,
        draw: (g, W, H, hz) => {
            const waves = [[3, H * 0.028, 2.1], [6, H * 0.008, 0.3]];
            g.fillStyle = "#c4663c";
            hillPath(g, W, hz - H * 0.08, hz + 2, waves);
            g.fill();
            g.strokeStyle = "rgba(255,190,130,.6)";
            g.lineWidth = 1.5;
            hillStroke(g, W, hz - H * 0.08, waves);
        }
    },
    {
        speed: 0.4, top: 0.45,
        draw: (g, W, H, hz, rng) => {
            const base = hz - H * 0.015;

            for (let i = 0; i < 5; i++) {
                const x = (i + 0.2 + rng() * 0.6) * (W / 5);
                const h = H * (0.1 + rng() * 0.09);
                const w = 9 + rng() * 4;
                wrapped(W, x, w * 3, cx => drawSaguaro(g, cx, base, h, w, "#2d7a46", "#8fe3a0"));
            }

            for (let i = 0; i < 6; i++) {
                const x = rng() * W;
                const r = 6 + rng() * 9;
                wrapped(W, x, r, cx => {
                    g.fillStyle = "#7a4630";
                    g.beginPath();
                    g.ellipse(cx, base + 1, r, r * 0.6, 0, Math.PI, 0);
                    g.fill();
                    g.fillStyle = "rgba(255,200,150,.25)";
                    g.beginPath();
                    g.ellipse(cx - r * 0.2, base - r * 0.15, r * 0.5, r * 0.2, 0, Math.PI, 0);
                    g.fill();
                });
            }
        }
    },
    {
        live: (t, W, H, hz, time, scroll) => {
            // Vento levantando areia.
            t.lineCap = "round";

            for (let i = 0; i < 14; i++) {
                const x = ((W - (time * 0.25 * (0.6 + (i % 3) * 0.3) + i * 77)) % W + W) % W;
                const y = hz * (0.55 + ((i * 0.37) % 0.4));
                t.strokeStyle = `rgba(255,225,175,${0.12 + (i % 3) * 0.06})`;
                t.lineWidth = 1.2;
                t.beginPath();
                t.moveTo(x, y);
                t.lineTo(x + 10 + (i % 4) * 4, y + 0.5);
                t.stroke();
            }

            // Bando de pássaros.
            for (let i = 0; i < 3; i++) {
                const x = ((i * 40 + time * 0.022) % (W + 120)) - 60;
                const y = H * (0.2 + i * 0.045) + Math.sin(time / 600 + i) * 6;
                const flap = Math.sin(time / 140 + i * 1.7) * 3;

                t.strokeStyle = "rgba(60,20,50,.8)";
                t.lineWidth = 1.6;
                t.beginPath();
                t.moveTo(x - 7, y - flap);
                t.quadraticCurveTo(x - 3, y + 1, x, y);
                t.quadraticCurveTo(x + 3, y + 1, x + 7, y - flap);
                t.stroke();
            }

            // Bola de mato rolando.
            const tx = W + 30 - ((time * 0.09) % (W + 80));
            const ty = hz - 9 - Math.abs(Math.sin(time / 280)) * 10;

            t.save();
            t.translate(tx, ty);
            t.rotate(-time / 220);
            t.strokeStyle = "#8a5a2c";
            t.lineWidth = 1.2;

            for (let k = 0; k < 6; k++) {
                t.beginPath();
                t.arc(0, 0, 7 - k * 0.7, k, k + 3.6);
                t.stroke();
            }

            t.restore();
        }
    },
    {
        speed: 0.6, top: 0.9,
        draw: (g, W, H, hz, rng) => {
            g.fillStyle = "#a85f35";
            hillPath(g, W, hz - H * 0.012, hz + 2, [[4, H * 0.01, 0.9], [9, H * 0.004, 0.2]]);
            g.fill();

            g.fillStyle = "#6e3b20";

            for (let i = 0; i < 18; i++) {
                g.beginPath();
                g.arc(rng() * W, hz - rng() * H * 0.01, 1 + rng() * 1.6, 0, SCENE_TAU);
                g.fill();
            }
        }
    }
];

SCENERY_DEFS.snow = [
    {
        live: (t, W, H, hz, time) => {
            drawTwinkles(t, W, H * 0.4, time, 18, "#ffffff");
            drawMoon(t, W * 0.8, H * 0.14, Math.min(W, H) * 0.04, "190,215,255", "#f4f8ff", "rgba(160,180,215,.4)");

            // Aurora boreal ondulando.
            [["90,255,190", 0.2, 26, 1], ["120,190,255", 0.27, 20, 2], ["190,140,255", 0.14, 16, 3]].forEach(([color, y0, amp, k], index) => {
                const top = H * y0;
                const thickness = H * 0.1;
                const dir = index % 2 ? 1 : -1;
                const gradient = t.createLinearGradient(0, top - amp, 0, top + thickness + amp);
                gradient.addColorStop(0, `rgba(${color},0)`);
                gradient.addColorStop(0.45, `rgba(${color},.3)`);
                gradient.addColorStop(1, `rgba(${color},0)`);

                t.fillStyle = gradient;
                t.beginPath();

                for (let x = 0; x <= W; x += 8) {
                    const y = top + Math.sin(x / W * SCENE_TAU * k + time / 2200 * dir + index) * amp;
                    if (x === 0) t.moveTo(x, y);
                    else t.lineTo(x, y);
                }

                for (let x = W; x >= 0; x -= 8) {
                    const y = top + thickness + Math.sin(x / W * SCENE_TAU * k + time / 2600 * dir + index + 1) * amp * 0.7;
                    t.lineTo(x, y);
                }

                t.closePath();
                t.fill();
            });
        }
    },
    {
        speed: 0.06, top: 0.3,
        draw: (g, W, H, hz, rng) => {
            const peaks = mountainRow(g, W, hz - H * 0.12, 4, H * 0.12, H * 0.26, rng, "#4a6fa8");
            g.fillStyle = "#f2f8ff";

            peaks.forEach(p => {
                const sw = p.step * 0.2;
                const ch = H * 0.06;

                wrapped(W, p.x, sw, cx => {
                    g.beginPath();
                    g.moveTo(cx, p.y);
                    g.lineTo(cx + sw, p.y + ch);
                    g.lineTo(cx + sw * 0.45, p.y + ch * 0.75);
                    g.lineTo(cx, p.y + ch * 1.1);
                    g.lineTo(cx - sw * 0.5, p.y + ch * 0.78);
                    g.lineTo(cx - sw, p.y + ch);
                    g.closePath();
                    g.fill();
                });
            });

            g.fillStyle = "#4a6fa8";
            g.fillRect(0, hz - H * 0.12, W, H * 0.12 + 2);
        }
    },
    {
        speed: 0.14, top: 0.4,
        draw: (g, W, H, hz, rng) => {
            const peaks = mountainRow(g, W, hz - H * 0.08, 5, H * 0.08, H * 0.18, rng, "#7aa0d4");
            g.fillStyle = "#ffffff";

            peaks.forEach(p => {
                const sw = p.step * 0.17;
                const ch = H * 0.045;

                wrapped(W, p.x, sw, cx => {
                    g.beginPath();
                    g.moveTo(cx, p.y);
                    g.lineTo(cx + sw, p.y + ch);
                    g.lineTo(cx + sw * 0.4, p.y + ch * 0.8);
                    g.lineTo(cx - sw * 0.3, p.y + ch * 1.05);
                    g.lineTo(cx - sw, p.y + ch);
                    g.closePath();
                    g.fill();
                });
            });

            g.fillStyle = "#7aa0d4";
            g.fillRect(0, hz - H * 0.08, W, H * 0.08 + 2);
        }
    },
    {
        // Neve caindo ao fundo (pequena e lenta).
        live: (t, W, H, hz, time, scroll) => {
            t.fillStyle = "#ffffff";

            for (let i = 0; i < 26; i++) {
                const x = (((i * 0.618034 + 0.2) % 1) * W + Math.sin(time / 1100 + i) * 10 - scroll * 0.1) % W;
                const y = (time * 0.018 * (0.7 + (i % 3) * 0.2) + i * 53) % hz;
                t.globalAlpha = 0.45;
                t.beginPath();
                t.arc((x + W) % W, y, 1.1, 0, SCENE_TAU);
                t.fill();
            }

            t.globalAlpha = 1;
        }
    },
    {
        speed: 0.3, top: 0.5,
        draw: (g, W, H, hz, rng) => {
            drawPineRow(g, W, H, hz, rng, 34, 0.14, 0.22, 32, hz - H * 0.025, "#1c4d63", "rgba(255,255,255,.55)");
        }
    },
    {
        speed: 0.45, top: 0.6,
        draw: (g, W, H, hz, rng) => {
            const base = hz - H * 0.008;

            wrapped(W, W * 0.22, 40, cx => drawIgloo(g, cx, base, 26));
            wrapped(W, W * 0.68, 20, cx => drawSnowman(g, cx, base, 15));
            wrapped(W, W * 0.9, 20, cx => drawSnowman(g, cx, base, 9));

            for (let i = 0; i < 6; i++) {
                const x = rng() * W;
                const r = 5 + rng() * 6;
                wrapped(W, x, r, cx => {
                    g.fillStyle = "#6d8fb8";
                    g.beginPath();
                    g.ellipse(cx, base + 1, r, r * 0.65, 0, Math.PI, 0);
                    g.fill();
                    g.fillStyle = "#ffffff";
                    g.beginPath();
                    g.ellipse(cx, base - r * 0.3, r * 0.8, r * 0.28, 0, Math.PI, 0);
                    g.fill();
                });
            }
        }
    },
    {
        // Neve caindo na frente (maior e mais rápida).
        live: (t, W, H, hz, time, scroll) => {
            t.fillStyle = "#ffffff";

            for (let i = 0; i < 16; i++) {
                const x = (((i * 0.381966 + 0.1) % 1) * W + Math.sin(time / 800 + i * 2) * 16 - scroll * 0.35) % W;
                const y = (time * 0.05 * (0.8 + (i % 4) * 0.15) + i * 71) % hz;
                t.globalAlpha = 0.85;
                t.beginPath();
                t.arc((x + W) % W, y, 1.5 + (i % 3) * 0.6, 0, SCENE_TAU);
                t.fill();
            }

            t.globalAlpha = 1;
        }
    },
    {
        speed: 0.6, top: 0.9,
        draw: (g, W, H, hz) => {
            g.fillStyle = "#f4fbff";
            hillPath(g, W, hz - H * 0.01, hz + 2, [[3, H * 0.012, 0.5], [7, H * 0.005, 1.8]]);
            g.fill();
        }
    }
];

SCENERY_DEFS.ocean = [
    {
        live: (t, W, H, hz, time) => {
            // Raios de luz vindos da superfície.
            for (let i = 0; i < 5; i++) {
                const x0 = (i + 0.3) * (W / 5) + Math.sin(time / 2600 + i * 1.7) * 14;
                const gradient = t.createLinearGradient(0, 0, 0, hz * 0.8);
                gradient.addColorStop(0, "rgba(190,240,255,.2)");
                gradient.addColorStop(1, "rgba(190,240,255,0)");

                t.fillStyle = gradient;
                t.beginPath();
                t.moveTo(x0 - 6, 0);
                t.lineTo(x0 + 26, 0);
                t.lineTo(x0 + 80, hz * 0.8);
                t.lineTo(x0 + 20, hz * 0.8);
                t.closePath();
                t.fill();
            }

            // Ondas da superfície.
            t.strokeStyle = "rgba(220,250,255,.35)";
            t.lineWidth = 2;
            t.beginPath();

            for (let x = 0; x <= W; x += 6) {
                const y = 6 + Math.sin(x / 26 + time / 500) * 2.5;
                if (x === 0) t.moveTo(x, y);
                else t.lineTo(x, y);
            }

            t.stroke();
        }
    },
    {
        speed: 0.08, top: 0.45,
        draw: (g, W, H, hz, rng) => {
            const base = hz - H * 0.06;

            g.fillStyle = "#0d3a63";
            hillPath(g, W, base - H * 0.06, hz + 2, [[2, H * 0.025, 0.7], [5, H * 0.01, 1.9]]);
            g.fill();

            // Navio naufragado ao longe.
            wrapped(W, W * 0.66, 70, cx => {
                g.fillStyle = "#082a4d";
                g.beginPath();
                g.moveTo(cx - 62, base - H * 0.045);
                g.lineTo(cx + 54, base - H * 0.07);
                g.lineTo(cx + 40, base - H * 0.012);
                g.lineTo(cx - 48, base - H * 0.008);
                g.closePath();
                g.fill();

                g.strokeStyle = "#082a4d";
                g.lineWidth = 3;
                g.beginPath();
                g.moveTo(cx - 6, base - H * 0.055);
                g.lineTo(cx - 14, base - H * 0.19);
                g.moveTo(cx + 22, base - H * 0.062);
                g.lineTo(cx + 34, base - H * 0.15);
                g.moveTo(cx - 14, base - H * 0.15);
                g.lineTo(cx + 18, base - H * 0.14);
                g.stroke();
            });
        }
    },
    {
        // Cardumes e águas-vivas.
        live: (t, W, H, hz, time) => {
            const schools = [
                { y: 0.26, speed: 0.028, size: 5, color: "rgba(255,190,110,.9)", dir: 1 },
                { y: 0.42, speed: 0.04, size: 4, color: "rgba(190,225,255,.75)", dir: -1 },
                { y: 0.58, speed: 0.022, size: 6, color: "rgba(255,150,170,.85)", dir: 1 }
            ];

            schools.forEach((school, s) => {
                for (let j = 0; j < 5; j++) {
                    const travel = (time * school.speed + s * 130 + j * 17) % (W + 140);
                    const x = school.dir > 0 ? travel - 70 : W + 70 - travel;
                    const y = H * school.y + Math.sin(time / 500 + j + s) * 5 + (j % 3) * 9;
                    const wiggle = Math.sin(time / 90 + j) * 2;

                    drawFish(t, x, y, school.size, school.dir, school.color, wiggle);
                }
            });

            for (let i = 0; i < 3; i++) {
                const x = ((i + 0.5) * W / 3 + Math.sin(time / 2000 + i * 2) * 22);
                const y = hz * 0.8 - ((time * 0.012 + i * 150) % (hz * 0.7));
                const pulse = 0.5 + 0.5 * Math.sin(time / 500 + i);

                drawGlow(t, "255,140,220", x, y, 24, 0.35 + pulse * 0.2);
                t.fillStyle = `rgba(255,170,235,${0.55 + pulse * 0.2})`;
                t.beginPath();
                t.ellipse(x, y, 11, 8 - pulse * 2, 0, Math.PI, 0);
                t.fill();

                t.strokeStyle = "rgba(255,190,240,.55)";
                t.lineWidth = 1.2;

                for (let k = -2; k <= 2; k++) {
                    t.beginPath();
                    t.moveTo(x + k * 3.5, y);
                    t.quadraticCurveTo(x + k * 3.5 + Math.sin(time / 300 + k) * 3, y + 9, x + k * 3, y + 18);
                    t.stroke();
                }
            }
        }
    },
    {
        // Floresta de algas balançando.
        live: (t, W, H, hz, time, scroll) => {
            t.lineCap = "round";
            t.lineJoin = "round";

            for (let i = 0; i < 9; i++) {
                const baseX = (((i + 0.4) * W / 9 - scroll * 0.25) % W + W) % W;
                const height = H * (0.16 + ((i * 0.37) % 0.14));
                const segments = 8;
                const color = i % 2 ? "#1f8f5a" : "#2fb06a";

                [color, "rgba(170,255,200,.35)"].forEach((strokeColor, pass) => {
                    t.strokeStyle = strokeColor;
                    t.lineWidth = pass ? 1.6 : 6.5 - (i % 3);
                    t.beginPath();

                    for (let s = 0; s <= segments; s++) {
                        const y = hz - (s / segments) * height;
                        const sway = Math.sin(time / 700 + s * 0.6 + i) * s * 1.7;
                        const x = baseX + sway + (pass ? -1.2 : 0);

                        if (s === 0) t.moveTo(x, y);
                        else t.lineTo(x, y);
                    }

                    t.stroke();
                });
            }
        }
    },
    {
        speed: 0.45, top: 0.55,
        draw: (g, W, H, hz, rng) => {
            const base = hz - H * 0.012;
            const colors = ["#ff7a8a", "#ff9f5a", "#b86bff", "#ffd45a"];

            g.fillStyle = "#b99d62";
            hillPath(g, W, base, hz + 2, [[3, H * 0.012, 0.6], [8, H * 0.004, 1.4]]);
            g.fill();

            for (let i = 0; i < 7; i++) {
                const x = (i + 0.2 + rng() * 0.6) * (W / 7);
                const len = H * (0.035 + rng() * 0.035);
                const color = colors[Math.floor(rng() * colors.length)];
                const type = rng();

                wrapped(W, x, 40, cx => {
                    if (type < 0.6) drawCoralTree(g, cx, base, len, 0, 4, color);
                    else drawAnemone(g, cx, base, 10 + len * 0.3, color);
                });
            }

            for (let i = 0; i < 6; i++) {
                const x = rng() * W;
                wrapped(W, x, 8, cx => {
                    g.fillStyle = "#f6e3c4";
                    g.beginPath();
                    g.arc(cx, base + 2, 5, Math.PI, 0);
                    g.fill();
                    g.strokeStyle = "#c9a56a";
                    g.lineWidth = 0.8;

                    for (let k = -2; k <= 2; k++) {
                        g.beginPath();
                        g.moveTo(cx, base + 2);
                        g.lineTo(cx + k * 2, base - 3);
                        g.stroke();
                    }
                });
            }
        }
    },
    {
        live: (t, W, H, hz, time, scroll) => {
            for (let i = 0; i < 18; i++) {
                const x = ((((i * 0.618034 + 0.1) % 1) * W + Math.sin(time / 700 + i) * 6 - scroll * 0.3) % W + W) % W;
                const y = hz - ((time * 0.03 * (0.5 + (i % 4) * 0.25) + i * 47) % hz);
                const r = 1.5 + (i % 3);

                t.strokeStyle = "rgba(210,240,255,.55)";
                t.fillStyle = "rgba(255,255,255,.12)";
                t.lineWidth = 1;
                t.beginPath();
                t.arc(x, y, r, 0, SCENE_TAU);
                t.fill();
                t.stroke();
            }
        }
    },
    {
        speed: 0.6, top: 0.9,
        draw: (g, W, H, hz) => {
            g.fillStyle = "#d3b878";
            hillPath(g, W, hz - H * 0.006, hz + 2, [[5, H * 0.007, 0.2], [10, H * 0.003, 1.6]]);
            g.fill();
        }
    }
];

// ---------- Detalhes extras nos cenários atuais ----------
// (os índices são os das listas originais; aplicados do maior para o menor)

SCENERY_DEFS.forest.push(
    {
        speed: 0.6, top: 0.84,
        draw: (g, W, H, hz) => {
            getMushrooms(W, hz).forEach(m => {
                wrapped(W, m.x, m.r * 1.4, cx => {
                    g.fillStyle = "#e6f4ee";
                    g.fillRect(cx - m.r * 0.22, hz - m.r * 1.1, m.r * 0.44, m.r * 1.2);
                    g.fillStyle = `rgb(${m.color})`;
                    g.beginPath();
                    g.ellipse(cx, hz - m.r * 1.1, m.r, m.r * 0.75, 0, Math.PI, 0);
                    g.fill();
                    g.fillStyle = "rgba(255,255,255,.7)";
                    g.beginPath();
                    g.arc(cx - m.r * 0.35, hz - m.r * 1.45, m.r * 0.14, 0, SCENE_TAU);
                    g.arc(cx + m.r * 0.3, hz - m.r * 1.35, m.r * 0.1, 0, SCENE_TAU);
                    g.fill();
                });
            });
        }
    },
    {
        live: (t, W, H, hz, time, scroll) => {
            const off = (scroll * 0.6) % W;

            getMushrooms(W, hz).forEach((m, i) => {
                wrapped(W, m.x - off, m.r * 3, cx => {
                    drawGlow(t, m.color, cx, hz - m.r * 1.3, m.r * 3.6, 0.28 + 0.16 * Math.sin(time / 600 + i), m.r * 2.4);
                });
            });
        }
    }
);

SCENERY_DEFS.forest.splice(7, 0, {
    // Morcegos cruzando o céu.
    live: (t, W, H, hz, time) => {
        for (let i = 0; i < 3; i++) {
            const x = ((i * W * 0.5 + time * (0.05 + i * 0.012)) % (W + 120)) - 60;
            const y = H * (0.1 + i * 0.07) + Math.sin(time / 300 + i) * 8;
            const flap = Math.sin(time / 90 + i * 2);

            t.fillStyle = "#07140f";
            t.beginPath();
            t.ellipse(x, y, 3, 2.4, 0, 0, SCENE_TAU);
            t.fill();

            [-1, 1].forEach(side => {
                t.beginPath();
                t.moveTo(x, y - 1);
                t.quadraticCurveTo(x + side * 7, y - 6 * flap - 3, x + side * 13, y + 2 + flap * 2);
                t.quadraticCurveTo(x + side * 8, y + 1, x + side * 4, y + 2);
                t.closePath();
                t.fill();
            });
        }
    }
});

SCENERY_DEFS.forest.splice(1, 0, {
    // Raios de luar atravessando as árvores.
    live: (t, W, H, hz, time) => {
        const mx = W * 0.74;
        const my = H * 0.19;

        for (let i = 0; i < 3; i++) {
            const sway = Math.sin(time / 3000 + i * 1.6) * 18;
            const gradient = t.createLinearGradient(mx, my, mx - 90 - i * 40, hz);
            gradient.addColorStop(0, "rgba(200,255,225,.16)");
            gradient.addColorStop(1, "rgba(200,255,225,0)");

            t.fillStyle = gradient;
            t.beginPath();
            t.moveTo(mx - 6, my);
            t.lineTo(mx + 10, my);
            t.lineTo(mx - 70 - i * 70 + sway + 40, hz);
            t.lineTo(mx - 70 - i * 70 + sway - 20, hz);
            t.closePath();
            t.fill();
        }
    }
});

SCENERY_DEFS.space.splice(4, 0,
    {
        speed: 0.12, top: 0.35,
        draw: (g, W, H, hz) => {
            // Estação espacial distante.
            wrapped(W, W * 0.58, 60, cx => {
                const cy = H * 0.5;

                g.fillStyle = "#3a3566";
                g.fillRect(cx - 5, cy - 10, 10, 20);
                g.fillRect(cx - 34, cy - 2, 68, 4);
                g.fillStyle = "#4a4a8a";
                g.fillRect(cx - 50, cy - 12, 14, 24);
                g.fillRect(cx + 36, cy - 12, 14, 24);
                g.strokeStyle = "#2a2650";
                g.lineWidth = 1;

                for (let i = 1; i < 3; i++) {
                    g.beginPath();
                    g.moveTo(cx - 50 + i * 4.6, cy - 12);
                    g.lineTo(cx - 50 + i * 4.6, cy + 12);
                    g.moveTo(cx + 36 + i * 4.6, cy - 12);
                    g.lineTo(cx + 36 + i * 4.6, cy + 12);
                    g.stroke();
                }

                g.fillStyle = "#ffe08a";
                g.fillRect(cx - 2, cy - 6, 2, 2);
                g.fillRect(cx + 1, cy + 2, 2, 2);
            });
        }
    },
    {
        // Asteroides à deriva.
        live: (t, W, H, hz, time) => {
            for (let i = 0; i < 6; i++) {
                const x = ((i * W * 0.37 - time * 0.012 * (1 + (i % 3) * 0.5)) % (W + 80) + W + 80) % (W + 80) - 40;
                const y = H * (0.3 + i * 0.07);
                const r = 5 + (i % 3) * 3;

                t.save();
                t.translate(x, y);
                t.rotate(time / (1800 + i * 300));
                t.fillStyle = "#3b3358";
                t.strokeStyle = "#7a6fb0";
                t.lineWidth = 1;
                t.beginPath();

                for (let k = 0; k < 7; k++) {
                    const a = (k / 7) * SCENE_TAU;
                    const rr = r * (0.75 + 0.35 * Math.sin(k * 2.3 + i));
                    const px = Math.cos(a) * rr;
                    const py = Math.sin(a) * rr;

                    if (k === 0) t.moveTo(px, py);
                    else t.lineTo(px, py);
                }

                t.closePath();
                t.fill();
                t.stroke();
                t.restore();
            }
        }
    },
    {
        // Disco voador passando de tempos em tempos.
        live: (t, W, H, hz, time) => {
            const p = (time % 18000) / 5000;

            if (p >= 1) return;

            const x = W * (1.1 - p * 1.3);
            const y = H * 0.17 + Math.sin(p * 14) * 8;

            drawGlow(t, "120,255,200", x, y + 6, 26, 0.35);

            t.fillStyle = "rgba(170,255,240,.55)";
            t.beginPath();
            t.ellipse(x, y - 3, 9, 7, 0, Math.PI, 0);
            t.fill();

            t.fillStyle = "#9aa4c8";
            t.beginPath();
            t.ellipse(x, y, 17, 5, 0, 0, SCENE_TAU);
            t.fill();

            for (let i = -2; i <= 2; i++) {
                const on = Math.sin(time / 120 + i * 1.3) > 0;
                t.fillStyle = on ? "#fff39a" : "#d96b8a";
                t.beginPath();
                t.arc(x + i * 6, y + 1.5, 1.4, 0, SCENE_TAU);
                t.fill();
            }
        }
    }
);

SCENERY_DEFS.space.splice(1, 0, {
    speed: 0.04, top: 0.1,
    draw: (g, W, H, hz) => {
        // Galáxia espiral distante.
        wrapped(W, W * 0.72, 90, cx => {
            const cy = H * 0.4;

            g.save();
            g.translate(cx, cy);
            g.rotate(-0.5);
            g.scale(1, 0.45);
            drawGlow(g, "255,190,230", 0, 0, 70, 0.5);
            drawGlow(g, "150,160,255", 0, 0, 100, 0.25);

            for (let arm = 0; arm < 2; arm++) {
                for (let i = 0; i < 90; i++) {
                    const a = i * 0.14 + arm * Math.PI;
                    const r = 4 + i * 0.7;
                    const x = Math.cos(a) * r + Math.sin(i * 12.9) * 3;
                    const y = Math.sin(a) * r + Math.cos(i * 7.7) * 3;

                    g.fillStyle = `rgba(${i % 3 ? "210,220,255" : "255,210,240"},${0.75 - i / 160})`;
                    g.beginPath();
                    g.arc(x, y, 1.1, 0, SCENE_TAU);
                    g.fill();
                }
            }

            g.restore();
        });
    }
});

SCENERY_DEFS.candy.splice(6, 0, {
    // Granulado caindo.
    live: (t, W, H, hz, time, scroll) => {
        const colors = ["#ffffff", "#ffe66d", "#7fe9ff", "#b8ff8a", "#c79bff", "#ff8fb8"];

        for (let i = 0; i < 16; i++) {
            const x = ((((i * 0.618034 + 0.1) % 1) * W + Math.sin(time / 900 + i) * 12 - scroll * 0.3) % W + W) % W;
            const y = (time * 0.03 * (0.7 + (i % 3) * 0.25) + i * 61) % hz;

            t.save();
            t.translate(x, y);
            t.rotate(time / 500 + i);
            t.fillStyle = colors[i % colors.length];
            t.fillRect(-3, -1, 6, 2.2);
            t.restore();
        }
    }
});

SCENERY_DEFS.candy.splice(4, 0, {
    speed: 0.3, top: 0.5,
    draw: (g, W, H, hz, rng) => {
        // Árvores de algodão-doce.
        const base = hz - H * 0.035;

        for (let i = 0; i < 6; i++) {
            const x = (i + 0.3 + rng() * 0.4) * (W / 6);
            const h = H * (0.06 + rng() * 0.05);
            const pink = rng() < 0.5;

            wrapped(W, x, 30, cx => drawCottonTree(g, cx, base, h, pink ? "#ff9fd2" : "#9fd8ff", pink ? "#ffc4e4" : "#c6ebff"));
        }
    }
});

SCENERY_DEFS.candy.splice(2, 0, {
    // Balão de ar quente doce.
    live: (t, W, H, hz, time) => {
        const x = ((time * 0.008) % (W + 120)) - 40 + Math.sin(time / 1500) * 6;
        const y = H * 0.3 + Math.sin(time / 1100) * 9;

        t.strokeStyle = "rgba(120,70,40,.8)";
        t.lineWidth = 1;
        t.beginPath();
        t.moveTo(x - 9, y + 17);
        t.lineTo(x - 5, y + 30);
        t.moveTo(x + 9, y + 17);
        t.lineTo(x + 5, y + 30);
        t.stroke();

        t.fillStyle = "#b9743a";
        t.fillRect(x - 6, y + 30, 12, 8);

        const colors = ["#ff5fa8", "#ffffff", "#7a6bff", "#ffffff", "#ff5fa8"];

        colors.forEach((c, i) => {
            t.fillStyle = c;
            t.beginPath();
            t.ellipse(x + (i - 2) * 5, y, 5.2 - Math.abs(i - 2) * 0.9, 20 - Math.abs(i - 2) * 2.2, 0, 0, SCENE_TAU);
            t.fill();
        });

        t.fillStyle = "rgba(255,255,255,.4)";
        t.beginPath();
        t.ellipse(x - 5, y - 6, 2.5, 8, 0, 0, SCENE_TAU);
        t.fill();
    }
});

SCENERY_DEFS.city.push(
    {
        speed: 0.55, top: 0.88,
        draw: (g, W, H, hz) => {
            // Avenida com postes de luz.
            g.fillStyle = "#0d1126";
            g.fillRect(0, hz - 12, W, 14);
            g.fillStyle = "rgba(255,255,255,.35)";

            for (let x = 0; x < W; x += 22) {
                g.fillRect(x, hz - 6, 11, 1.5);
            }

            const count = Math.round(W / 90);

            for (let i = 0; i < count; i++) {
                const x = (i + 0.5) * (W / count);

                g.strokeStyle = "#232b48";
                g.lineWidth = 2;
                g.beginPath();
                g.moveTo(x, hz - 12);
                g.lineTo(x, hz - 40);
                g.lineTo(x + 8, hz - 42);
                g.stroke();

                drawGlow(g, "255,210,130", x + 9, hz - 41, 16, 0.7);
            }
        }
    },
    {
        // Carros com faróis passando pela avenida.
        live: (t, W, H, hz, time) => {
            for (let i = 0; i < 5; i++) {
                const dir = i % 2 ? 1 : -1;
                const travel = (time * (0.05 + (i % 3) * 0.02) + i * 83) % (W + 60);
                const x = dir > 0 ? travel - 30 : W + 30 - travel;
                const y = dir > 0 ? hz - 4 : hz - 9;

                t.fillStyle = "#1a2040";
                t.fillRect(x - 7, y - 3, 14, 4);
                drawGlow(t, dir > 0 ? "255,240,200" : "255,70,70", x + dir * 7, y - 1, 8, 0.85);
            }
        }
    },
    {
        // Letreiros de neon piscando nos prédios da frente.
        live: (t, W, H, hz, time, scroll) => {
            const near = getCityLayout(W, H, hz).near;
            const off = (scroll * 0.42) % W;
            const colors = ["255,60,150", "60,230,255", "255,190,60"];

            [1, 3, 5].forEach((index, n) => {
                const b = near[index % near.length];
                const pulse = 0.55 + 0.45 * Math.max(0, Math.sin(time / 420 + n * 2));

                wrapped(W, b.x + b.w / 2 - off, b.w / 2, cx => {
                    const y = hz - b.h * 0.55;

                    drawGlow(t, colors[n], cx, y, 22, 0.5 * pulse, 12);
                    t.strokeStyle = `rgba(${colors[n]},${0.55 + pulse * 0.45})`;
                    t.lineWidth = 2;
                    t.lineCap = "round";
                    t.beginPath();
                    t.moveTo(cx - 8, y - 3);
                    t.lineTo(cx + 8, y - 3);
                    t.moveTo(cx - 8, y + 3);
                    t.lineTo(cx + 4, y + 3);
                    t.stroke();
                });
            });
        }
    }
);

SCENERY_DEFS.city.splice(3, 0, {
    // Dirigível iluminado.
    live: (t, W, H, hz, time) => {
        const x = W * (1.2 - ((time % 45000) / 45000) * 1.5);
        const y = H * 0.16 + Math.sin(time / 1800) * 4;

        drawGlow(t, "255,200,130", x, y, 44, 0.18, 20);

        t.fillStyle = "#3a4a78";
        t.beginPath();
        t.ellipse(x, y, 30, 10, 0, 0, SCENE_TAU);
        t.fill();

        t.fillStyle = "#6f82b8";
        t.beginPath();
        t.ellipse(x, y - 2, 26, 5, 0, Math.PI, 0);
        t.fill();

        t.fillStyle = "#ffd98a";
        t.fillRect(x - 12, y - 1, 24, 3);

        t.fillStyle = "#2c3860";
        t.fillRect(x - 5, y + 9, 10, 4);

        t.fillStyle = "#3a4a78";
        t.beginPath();
        t.moveTo(x - 28, y);
        t.lineTo(x - 38, y - 8);
        t.lineTo(x - 36, y + 7);
        t.closePath();
        t.fill();
    }
});

SCENERY_DEFS.volcano.splice(5, 0, {
    // Bolhas de lava estourando no chão.
    live: (t, W, H, hz, time, scroll) => {
        for (let i = 0; i < 7; i++) {
            const phase = (time / 1700 + i * 0.17) % 1;
            const x = (((i * 0.618034 + 0.05) % 1) * W - scroll * 0.3 + W * 4) % W;
            const r = 1 + phase * 6;

            drawGlow(t, "255,150,60", x, hz - 3, r * 2.4, (1 - phase) * 0.6);
            t.strokeStyle = `rgba(255,210,130,${1 - phase})`;
            t.lineWidth = 1.4;
            t.beginPath();
            t.arc(x, hz - 3, r, Math.PI, 0);
            t.stroke();
        }
    }
});

SCENERY_DEFS.volcano.splice(2, 0, {
    // Relâmpagos dentro da nuvem de cinzas.
    live: (t, W, H, hz, time) => {
        const phase = time % 7000;
        const flash = phase < 160 ? 1 - phase / 160 : (phase > 260 && phase < 380 ? 1 - (phase - 260) / 120 : 0);

        if (flash <= 0) return;

        t.fillStyle = `rgba(255,205,170,${0.18 * flash})`;
        t.fillRect(0, 0, W, hz);

        const bx = W * (0.25 + (Math.floor(time / 7000) * 0.23) % 0.6);

        t.strokeStyle = `rgba(255,240,210,${flash})`;
        t.lineWidth = 2.2;
        t.lineJoin = "round";
        t.beginPath();
        t.moveTo(bx, 0);
        t.lineTo(bx - 12, H * 0.09);
        t.lineTo(bx + 6, H * 0.12);
        t.lineTo(bx - 10, H * 0.22);
        t.lineTo(bx + 4, H * 0.25);
        t.lineTo(bx - 14, H * 0.38);
        t.stroke();
    }
});

function getSceneryTile(scenario, index, layer, W, H, horizon, pr) {
    const key = `${scenario.id}|${index}|${W}|${H}|${horizon}|${pr}`;
    let tile = sceneryTiles.get(key);

    if (!tile) {
        if (sceneryTiles.size > 60) sceneryTiles.clear();

        const y0 = Math.floor(H * layer.top);
        const tileHeight = Math.ceil(horizon + 2 - y0);
        const tileCanvas = document.createElement("canvas");

        tileCanvas.width = Math.ceil(W * pr);
        tileCanvas.height = Math.ceil(tileHeight * pr);

        const g = tileCanvas.getContext("2d");
        g.scale(pr, pr);
        g.translate(0, -y0);
        layer.draw(g, W, H, horizon, makeRng(`${scenario.id}-${index}`));

        tile = { canvas: tileCanvas, y0 };
        sceneryTiles.set(key, tile);
    }

    return tile;
}

const SCENE_DESIGN_H = 520;

// fill = true (jogo em tela cheia): o cenário é desenhado numa altura fixa de
// 520 e ampliado para preencher a tela toda, então o céu, a lua, as ondas etc.
// ficam no lugar certo em qualquer formato de celular.
// fill = false (menu): o cenário fica alinhado ao horizonte.
function renderScenery(t, scenario, W, H, horizon, time, scroll, fill = false) {
    const layers = SCENERY_DEFS[scenario.decoration] || SCENERY_DEFS.forest;
    const transform = t.getTransform ? t.getTransform() : null;
    const pr = Math.max(1, Math.round(transform ? transform.a : 1));

    const sky = t.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, scenario.skyTop);
    sky.addColorStop(1, scenario.skyBottom);
    t.fillStyle = sky;
    t.fillRect(0, 0, W, H);

    let zoom = 1;
    let sceneW = W;
    let sceneH;
    let sceneHorizon;

    t.save();

    if (fill) {
        zoom = H / SCENE_DESIGN_H;
        sceneW = W / zoom;
        sceneH = SCENE_DESIGN_H;
        sceneHorizon = horizon / zoom;
        t.scale(zoom, zoom);
    } else {
        // Em telas muito altas o cenário mantém proporções agradáveis e fica
        // alinhado ao horizonte; o céu continua acima dele.
        sceneH = Math.min(H, W * 1.45);
        sceneHorizon = sceneH - 12;
        t.translate(0, Math.round((horizon - sceneHorizon) * pr) / pr);
    }

    const tilePr = Math.min(4, Math.max(1, Math.round(pr * zoom)));
    const sceneScroll = scroll / zoom;

    layers.forEach((layer, index) => {
        if (layer.live) {
            layer.live(t, sceneW, sceneH, sceneHorizon, time, sceneScroll);
            return;
        }

        const tile = getSceneryTile(scenario, index, layer, sceneW, sceneH, sceneHorizon, tilePr);
        const offset = (((sceneScroll * layer.speed) % sceneW) + sceneW) % sceneW;
        const x1 = Math.round(-offset * tilePr) / tilePr;
        const x2 = Math.round((sceneW - offset) * tilePr) / tilePr;
        const w = tile.canvas.width / tilePr;
        const h = tile.canvas.height / tilePr;

        t.drawImage(tile.canvas, x1, tile.y0, w, h);
        t.drawImage(tile.canvas, x2, tile.y0, w, h);
    });

    t.restore();
}

function drawBackground() {
    const scenario = getCurrentScenario();
    const horizon = GAME_H - 12;

    renderScenery(ctx, scenario, GAME_W, GAME_H, horizon, elapsed, elapsed * 0.025, true);

    ctx.fillStyle = scenario.ground;
    ctx.fillRect(0, horizon, GAME_W, 12);

    ctx.fillStyle = scenario.groundLine;
    ctx.fillRect(0, horizon, GAME_W, 3);
}

