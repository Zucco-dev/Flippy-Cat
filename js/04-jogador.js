"use strict";

// ========================================
// DADOS DO JOGADOR
// ========================================

const player = {
    nickname: "",
    level: 1,
    record: 0,
    coins: 0,
    selectedSkin: "classic",
    selectedScenario: "forest",
    unlockedScenarios: ["forest"],
    unlockedSkins: [],
    inventory: { shield: 0, slow: 0, magnet: 0 },
    upgrades: { magnet: 0, slow: 0, luck: 0, shrink: 0 },
    shopSeenDate: "",
    dailyDeal: null,
    unlockedCosmetics: [],
    equipped: { trail: "", hat: "", glasses: "", bow: "" },
    zen: { date: "", coins: 0, totalSeconds: 0 },
    challenge: { date: "", done: false, best: 0, streak: 0, lastDoneDate: "" },
    // Prêmio do ranking semanal já resgatado: { week: "2026-W49", place: 1 a 3 }.
    weeklyPrize: null,

    matches: 0,
    restarts: 0,
    dailyDate: "",
    dailyMatches: 0,
    dailyMissionDate: "",
    dailyMissionProgress: {},
    claimedDailyMissions: [],
    lastDailyLoginDate: "",
    dailyLoginStreak: 0,
    daysPlayed: [],
    unlockedAchievements: [],
    recordsBroken: 0,
    consecutivePipes: 0,
    bestSurvival: 0,
    newSkinEquipped: false,
    skinsUsed: ["classic"]
};

let previewSkinId = null;
let previewScenarioId = null;
let state = "ready";
let score = 0;
let bird = {};
let pipes = [];
let animationId = null;
let lastTime = 0;
let physicsAccumulator = 0;

// A física roda em passos fixos (120 por segundo), então o jogo se comporta
// igual em celulares de 30, 60 ou 120 fps.
const PHYSICS_STEP = 1000 / 120;
const MAX_STEPS_PER_FRAME = 12;
let elapsed = 0;
let pipeTimer = 0;
let pipesUntilSpecial = 0;
let toastTimer = null;
let recordBeatenThisMatch = false;
let matchCoins = 0;

// Power-ups da partida (itens que aparecem dentro dos canos).
const SLOW_MS = 6000;
const MAGNET_MS = 8000;
const SHIELD_INVULN_MS = 1500;
const SLOW_FACTOR = 0.62;

const BALLOON_MS = 3000;        // o gato flutua e atravessa os canos
const BALLOON_EXIT_MS = 800;    // proteção curta quando o balão acaba
const SHRINK_MS = 6000;         // o gato fica pequeno
const SHRINK_SCALE = 0.62;
const STAR_MS = 8000;           // cada vão ganha uma moeda-estrela
const STAR_COIN_VALUE = 3;

function makePowerups() {
    return {
        shield: false, invuln: 0, slow: 0, magnet: 0, balloon: 0, shrink: 0, star: 0,
        slowMax: SLOW_MS, magnetMax: MAGNET_MS, shrinkMax: SHRINK_MS
    };
}

let powerups = makePowerups();
let revivesThisMatch = 0;
// Criado em 99-inicio.js: createTrailState() fica em 20-gato.js, que carrega depois.
let gameTrail = null;

// Modo de jogo atual e regras ativas na partida.
const DEFAULT_MODS = { gravity: 1, flap: 1, speed: 1, gap: 0, spacing: 1, noPickups: false, dark: false, shift: 0 };
let gameMode = localStorage.getItem("flippyCatMode");

if (!["classic", "zen", "challenge"].includes(gameMode)) gameMode = "classic";

let activeMods = { ...DEFAULT_MODS };
let zenCoins = [];
let zenTimer = 0;
let zenSecond = -1;
let zenSessionCoins = 0;

// Trava os salvamentos enquanto um backup é restaurado (senão o jogo salvaria
// o progresso antigo por cima do restaurado ao recarregar a página).
let progressLocked = false;
let pickups = [];
let pipesSincePickup = 0;
let lastPipeTop = null;
let effects = [];
const MAX_PIPE_SHIFT = 170;

const POWERUP_INFO = {
    shield: { emoji: "🛡️", color: "120,230,255", toast: t("🛡️ Escudo! Aguenta uma batida.") },
    slow: { emoji: "🐢", color: "140,190,255", toast: t("🐢 Câmera lenta!") },
    magnet: { emoji: "🧲", color: "255,205,80", toast: t("🧲 Ímã! Moedas em dobro.") },
    balloon: { emoji: "🎈", color: "255,110,140", toast: t("🎈 Balão! Atravessa os canos por 3 segundos.") },
    shrink: { emoji: "🌀", color: "150,120,255", toast: t("🌀 Encolheu!") },
    star: { emoji: "⭐", color: "255,225,90", toast: t("⭐ Estrela dourada!") }
};

// Melhorias compradas na loja.
function getSlowDuration() {
    return SLOW_MS + player.upgrades.slow * 1500;
}

function getMagnetDuration() {
    return MAGNET_MS + player.upgrades.magnet * 2000;
}

function getShrinkDuration() {
    return SHRINK_MS + player.upgrades.shrink * 1500;
}

// Tamanho do gato: menor com o Encolher, com uma transição curta para não "pular".
function catScale() {
    if (powerups.shrink <= 0) return 1;

    const elapsedShrink = (powerups.shrinkMax || SHRINK_MS) - powerups.shrink;
    const ease = Math.min(1, elapsedShrink / 250, powerups.shrink / 250);

    return 1 - (1 - SHRINK_SCALE) * Math.max(0, ease);
}

function catHalfWidth() {
    return CAT_HALF_WIDTH * catScale();
}

function catHalfHeight() {
    return CAT_HALF_HEIGHT * catScale();
}

function getPickupChance() {
    return 0.4 + player.upgrades.luck * 0.08;
}

// Itens comprados na loja entram em ação no começo da partida.
function applyStartingItems() {
    // No Zen e no desafio os itens ficam guardados para outra partida.
    if (gameMode === "zen" || activeMods.noPickups) return;

    const used = [];

    ["shield", "slow", "magnet"].forEach(type => {
        if (player.inventory[type] > 0) {
            player.inventory[type]--;
            used.push(type);
        }
    });

    if (!used.length) return;

    if (used.includes("shield")) powerups.shield = true;

    if (used.includes("slow")) {
        powerups.slowMax = getSlowDuration();
        powerups.slow = powerups.slowMax;
    }

    if (used.includes("magnet")) {
        powerups.magnetMax = getMagnetDuration();
        powerups.magnet = powerups.magnetMax;
    }

    savePlayer();
    showToast(t("Itens iniciais ativados: {items}", { items: used.map(type => POWERUP_INFO[type].emoji).join(" ") }));
}

// Vibração (celulares que suportam).
let vibrationEnabled = localStorage.getItem("flippyCatVibration") !== "false";

function vibrate(pattern) {
    if (!vibrationEnabled || !navigator.vibrate) return;

    try {
        navigator.vibrate(pattern);
    } catch (error) {
        // Ignora: alguns navegadores bloqueiam a vibração.
    }
}

function resetPowerups() {
    powerups = makePowerups();
    pickups = [];
    pipesSincePickup = 0;
    lastPipeTop = null;
    effects = [];
    gameTrail = createTrailState();
}

// ---------- Efeitos visuais ----------

function addSparks(x, y, color, count, speed = 0.18) {
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
        const velocity = speed * (0.5 + Math.random() * 0.7);

        effects.push({
            type: "spark",
            x, y,
            vx: Math.cos(angle) * velocity,
            vy: Math.sin(angle) * velocity,
            size: 2 + Math.random() * 2.2,
            color,
            life: 0,
            max: 380 + Math.random() * 220
        });
    }
}

function addRing(x, y, color, size = 8, grow = 34) {
    effects.push({ type: "ring", x, y, size, grow, color, life: 0, max: 420 });
}

function addFloatingText(x, y, text, color) {
    effects.push({ type: "text", x, y, vx: 0, vy: -0.05, text, color, life: 0, max: 900 });
}

// Explosão dourada ao pegar uma moeda: faíscas, anel e "+N" subindo.
function burstCoin(x, y, reward) {
    addSparks(x, y, "#ffd45a", 12, 0.22);
    addRing(x, y, "255,212,90");
    addFloatingText(bird.x + 6, bird.y - 30, `+${reward}`, "#ffd45a");
}

function updateEffects(delta) {
    for (const effect of effects) {
        effect.life += delta;
        effect.x += (effect.vx || 0) * delta;
        effect.y += (effect.vy || 0) * delta;

        if (effect.type === "spark") {
            effect.vx *= 0.97;
            effect.vy = effect.vy * 0.97 + 0.0003 * delta;
        }
    }

    effects = effects.filter(effect => effect.life < effect.max);
}

function drawEffects() {
    for (const effect of effects) {
        const t = effect.life / effect.max;

        if (effect.type === "spark") {
            ctx.globalAlpha = 1 - t;
            ctx.fillStyle = effect.color;
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, effect.size * (1 - t * 0.5), 0, Math.PI * 2);
            ctx.fill();
        } else if (effect.type === "ring") {
            ctx.globalAlpha = 1;
            ctx.strokeStyle = `rgba(${effect.color},${0.9 * (1 - t)})`;
            ctx.lineWidth = 1 + 3 * (1 - t);
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, effect.size + effect.grow * t, 0, Math.PI * 2);
            ctx.stroke();
        } else if (effect.type === "text") {
            ctx.globalAlpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
            ctx.font = '900 19px Georgia, "Palatino Linotype", serif';
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.lineJoin = "round";
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#0e2a38";
            ctx.strokeText(effect.text, effect.x, effect.y);
            ctx.fillStyle = effect.color;
            ctx.fillText(effect.text, effect.x, effect.y);
        }
    }

    ctx.globalAlpha = 1;
}
let gameOverTime = 0;
const RESTART_DELAY = 700;

let scenariosPanel;
let scenariosButton;
let coinsDisplay;

const GRAVITY = 0.00085;
const FLAP_FORCE = -0.32;
const PIPE_SPEED = 0.13;          // velocidade inicial
const PIPE_SPEED_MAX = 0.17;      // velocidade máxima
const PIPE_SPACING = 260;         // distância entre canos (px), constante
const PIPE_WIDTH = 56;
const PIPE_GAP = 160;             // vão inicial
const PIPE_GAP_MIN = 134;         // vão mínimo
const DIFFICULTY_MAX_SCORE = 30;  // pontuação em que a dificuldade chega ao máximo

let currentPipeSpeed = PIPE_SPEED;

// 0 = começo do jogo, 1 = dificuldade máxima.
function getDifficulty() {
    return Math.min(1, score / DIFFICULTY_MAX_SCORE);
}

function getCurrentGap() {
    return Math.max(110, Math.round(PIPE_GAP - (PIPE_GAP - PIPE_GAP_MIN) * getDifficulty()) + activeMods.gap);
}

function getTargetPipeSpeed() {
    return (PIPE_SPEED + (PIPE_SPEED_MAX - PIPE_SPEED) * getDifficulty()) * activeMods.speed;
}
const CAT_HALF_WIDTH = 27;
const CAT_HALF_HEIGHT = 25;

