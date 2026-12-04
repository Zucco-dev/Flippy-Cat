"use strict";

// ========================================
// FLIPPY CAT - MOTOR DO JOGO
// ========================================

const $ = (id) => document.getElementById(id);

const nicknameInput = $("nickname");
const saveNicknameButton = $("saveNickname");
const playButton = $("playButton");
const backButton = $("backButton");

const skinsButton = $("skinsButton");
const skinsPanel = $("skinsPanel");
const closeSkinsButton = $("closeSkins");
const skinSelector = $("skinSelector");

const skinPreview = $("skinPreview");
const previewCanvas = $("previewCanvas");
const previewName = $("previewName");
const previewDescription = $("previewDescription");
const equipSkinButton = $("equipSkinButton");

const achievementsButton = $("achievementsButton");
const achievementsPanel = $("achievementsPanel");
const closeAchievementsButton = $("closeAchievements");
const achievementList = $("achievementList");
const achievementCount = $("achievementCount");
const achievementProgressFill = $("achievementProgressFill");

const missionsButton = $("missionsButton");
const missionsPanel = $("missionsPanel");
const closeMissionsButton = $("closeMissions");
const dailyLoginButton = $("dailyLoginButton");
const dailyLoginPanel = $("dailyLoginPanel");
const closeDailyLoginButton = $("closeDailyLogin");
const dailyLoginDescription = $("dailyLoginDescription");
const dailyLoginStreak = $("dailyLoginStreak");
const claimDailyLoginButton = $("claimDailyLogin");
const dailyRewardTrack = $("dailyRewardTrack");
const dailyMissionList = $("dailyMissionList");

const menu = $("menu");
const gameScreen = $("gameScreen");
const canvas = $("gameCanvas");
const ctx = canvas.getContext("2d");

// Tamanho lógico do jogo: a altura fica perto de 520 e a largura acompanha o
// formato da tela (o jogo ocupa a tela toda). Em telas largas, ele fica numa
// coluna centralizada. O canvas usa a resolução real da tela (nitidez).
let GAME_W = 360;
let GAME_H = 520;

const GAME_BASE_H = 520;
const GAME_MIN_W = 300;
const GAME_MAX_W = 420;
const GAME_MIN_H = 480;
const GAME_MAX_H = 620;

function computeGameSize() {
    const ratio = window.innerWidth / Math.max(1, window.innerHeight);
    const width = Math.round(Math.max(GAME_MIN_W, Math.min(GAME_MAX_W, GAME_BASE_H * ratio)));
    const height = Math.round(Math.max(GAME_MIN_H, Math.min(GAME_MAX_H, width / ratio)));

    return { width, height };
}

// Encaixa o canvas na tela, sem distorcer.
function layoutGameCanvas() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const aspect = GAME_W / GAME_H;

    let cssH = vh;
    let cssW = vh * aspect;

    if (cssW > vw) {
        cssW = vw;
        cssH = vw / aspect;
    }

    // Diferença pequena demais para notar: preenche a tela inteira (sem tarjas).
    if (cssW >= vw * 0.97 && cssH >= vh * 0.97) {
        cssW = vw;
        cssH = vh;
    }

    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    const gameTop = document.getElementById("gameTop");

    if (gameTop) gameTop.style.width = `${cssW}px`;
}

function setupCanvasResolution(allowResize = true) {
    if (allowResize) {
        const size = computeGameSize();

        GAME_W = size.width;
        GAME_H = size.height;
    }

    layoutGameCanvas();

    const cssWidth = canvas.clientWidth || GAME_W;
    const scale = Math.min(3, Math.max(1, (window.devicePixelRatio || 1) * cssWidth / GAME_W));
    const width = Math.round(GAME_W * scale);
    const height = Math.round(GAME_H * scale);

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }

    ctx.setTransform(width / GAME_W, 0, 0, height / GAME_H, 0, 0);
}

setupCanvasResolution();

window.addEventListener("resize", () => {
    // Só muda o tamanho lógico quando não há partida em andamento.
    setupCanvasResolution(state === "ready");

    if (state !== "running" && state !== "over") draw();
});
const menuFlightCanvas = $("menuFlightCanvas");
const menuFlightCtx = menuFlightCanvas.getContext("2d");
const menuCatArea = $("menuCatArea");

const scoreElement = $("score");
const levelElement = $("level");
const recordElement = $("record");
const gameMessage = $("gameMessage");
const toast = $("toast");

const previewCtx = previewCanvas.getContext("2d");

const STORAGE_KEY = "flippyCatPlayer";

// ========================================
// SISTEMA DE ÁUDIO - FLIPPY CAT
// ========================================

let audioContext = null;
let musicEnabled = true;
let musicMode = "menu";
let musicTimer = null;
let musicIndex = 0;
let nextNoteTime = 0;
let musicButton = null;

// Música mais suave para o menu.
const MENU_MELODY = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 523.25, 587.33, 659.25,
    523.25, 587.33, 659.25, 783.99,
    659.33, 587.33, 523.25, 0
];

// Música mais animada para a partida.
const GAME_MELODY = [
    523.25, 659.25, 783.99, 659.25,
    587.33, 698.46, 783.99, 698.46,
    523.25, 659.25, 880.00, 783.99,
    698.46, 659.25, 587.33, 523.25
];

function initializeAudio() {
    if (!audioContext) {
        const AudioContextClass =
            window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) return false;

        audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume().catch(() => {});
    }

    return true;
}

function playTone(frequency, duration, type = "square", volume = 0.08, delay = 0) {
    if (!audioContext || !musicEnabled) return;

    const startTime = audioContext.currentTime + delay;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + duration + 0.02);
}

function playJumpSound() {
    if (!musicEnabled || !initializeAudio()) return;

    playTone(520, 0.09, "square", 0.07);
    playTone(780, 0.10, "square", 0.045, 0.055);
}

function playClickSound() {
    if (!musicEnabled || !initializeAudio()) return;

    playTone(620, 0.055, "square", 0.035);
}

function playLoseSound() {
    if (!musicEnabled || !initializeAudio()) return;

    playTone(440, 0.15, "triangle", 0.08);
    playTone(330, 0.18, "triangle", 0.07, 0.13);
    playTone(220, 0.30, "triangle", 0.07, 0.28);
}

function playScoreSound() {
    if (!musicEnabled || !initializeAudio()) return;

    playTone(880, 0.07, "square", 0.035);
    playTone(1174.66, 0.09, "square", 0.035, 0.07);
}

function playPowerupSound() {
    if (!musicEnabled || !initializeAudio()) return;

    playTone(660, 0.08, "square", 0.04);
    playTone(990, 0.09, "square", 0.04, 0.07);
    playTone(1320, 0.12, "square", 0.04, 0.14);
}

function playShieldBreakSound() {
    if (!musicEnabled || !initializeAudio()) return;

    playTone(300, 0.1, "sawtooth", 0.05);
    playTone(180, 0.18, "triangle", 0.06, 0.08);
}

function scheduleMusicNote() {
    if (!audioContext || !musicEnabled) return;

    const isMenu = musicMode === "menu";
    const melody = isMenu ? MENU_MELODY : GAME_MELODY;

    while (nextNoteTime < audioContext.currentTime + 0.25) {
        const frequency = melody[musicIndex % melody.length];

        // Menu mais lento; partida mais rápida.
        const beat = isMenu ? 0.42 : 0.29;

        // Pausa musical quando a nota é zero.
        if (frequency > 0) {
            const melodyOscillator = audioContext.createOscillator();
            const melodyGain = audioContext.createGain();

            // Menu com timbre suave; partida com timbre animado.
            melodyOscillator.type = isMenu ? "triangle" : "square";
            melodyOscillator.frequency.setValueAtTime(
                frequency,
                nextNoteTime
            );

            const volume = isMenu ? 0.018 : 0.025;

            melodyGain.gain.setValueAtTime(0.001, nextNoteTime);
            melodyGain.gain.linearRampToValueAtTime(
                volume,
                nextNoteTime + 0.04
            );
            melodyGain.gain.setValueAtTime(
                volume,
                nextNoteTime + beat * 0.65
            );
            melodyGain.gain.linearRampToValueAtTime(
                0.001,
                nextNoteTime + beat * 0.85
            );

            melodyOscillator.connect(melodyGain);
            melodyGain.connect(audioContext.destination);

            melodyOscillator.start(nextNoteTime);
            melodyOscillator.stop(nextNoteTime + beat);
        }

        // A linha de baixo toca apenas durante a partida.
        if (!isMenu && musicIndex % 2 === 0) {
            const bass = audioContext.createOscillator();
            const bassGain = audioContext.createGain();

            bass.type = "triangle";
            bass.frequency.setValueAtTime(
                frequency / 2,
                nextNoteTime
            );

            bassGain.gain.setValueAtTime(0.001, nextNoteTime);
            bassGain.gain.linearRampToValueAtTime(
                0.035,
                nextNoteTime + 0.02
            );
            bassGain.gain.linearRampToValueAtTime(
                0.001,
                nextNoteTime + beat * 0.85
            );

            bass.connect(bassGain);
            bassGain.connect(audioContext.destination);

            bass.start(nextNoteTime);
            bass.stop(nextNoteTime + beat);
        }

        musicIndex++;
        nextNoteTime += beat;
    }
}

function stopMusic() {
    if (musicTimer !== null) {
        clearInterval(musicTimer);
        musicTimer = null;
    }
}

function startMusic() {
    if (!musicEnabled || !initializeAudio()) return;

    stopMusic();

    musicIndex = 0;
    nextNoteTime = audioContext.currentTime + 0.05;

    scheduleMusicNote();

    musicTimer = setInterval(scheduleMusicNote, 100);
}

function setMusicMode(mode) {
    const modeChanged = musicMode !== mode;
    musicMode = mode;

    if (modeChanged && musicEnabled && audioContext && audioContext.state === "running") {
        startMusic();
    }
}

function toggleMusic() {
    musicEnabled = !musicEnabled;

    try {
        localStorage.setItem("flippyCatMusicEnabled", String(musicEnabled));
    } catch (error) {
        console.warn("Não foi possível salvar a preferência de música.", error);
    }

    if (musicEnabled) {
        initializeAudio();
        startMusic();
    } else {
        stopMusic();
    }

    updateMusicButton();
}

// Atualiza somente o emoji e a descrição acessível do botão.
function updateMusicButton() {
    if (!musicButton) return;

    musicButton.textContent = musicEnabled ? "Ligado" : "Desligado";
    musicButton.classList.toggle("on", musicEnabled);
    musicButton.setAttribute("aria-checked", String(musicEnabled));

    const description = musicEnabled
        ? "Desativar som e música"
        : "Ativar som e música";

    musicButton.setAttribute("aria-label", description);
    musicButton.title = description;
}

// Carrega a preferência de música salva.
try {
    const savedMusic = localStorage.getItem("flippyCatMusicEnabled");

    if (savedMusic !== null) {
        musicEnabled = savedMusic === "true";
    }
} catch (error) {
    console.warn("Não foi possível carregar a preferência de música.", error);
}

// O navegador exige uma interação do jogador antes de liberar o áudio.
document.addEventListener("pointerdown", () => {
    if (!initializeAudio()) return;

    if (musicEnabled && musicTimer === null) {
        startMusic();
    }
}, { once: true });

document.addEventListener("keydown", () => {
    if (!initializeAudio()) return;

    if (musicEnabled && musicTimer === null) {
        startMusic();
    }
}, { once: true });

// Som nos botões do jogo.
document.addEventListener("click", event => {
    const button = event.target.closest("button");

    if (button && !button.disabled) {
        playClickSound();
    }
}, true);

// ========================================
// SKINS
// ========================================

const SKINS = [
    {
        id: "classic", name: "Clássico", emoji: "🐱", points: 0,
        body: "#f2a35a", dark: "#99552d", white: "#fffaf2",
        stripe: "#cf7b3d", eye: "#202b83", nose: "#713d35",
        cheek: "#ff9cae"
    },
    {
        id: "purple", name: "Roxo", emoji: "💜", points: 15,
        body: "#aa82e8", dark: "#563080", white: "#f5eaff",
        stripe: "#8057bd", eye: "#252080", nose: "#563080",
        cheek: "#efb4ff"
    },
    {
        id: "silver", name: "Prateado", emoji: "🩶", points: 30,
        body: "#c6d0df", dark: "#596273", white: "#ffffff",
        stripe: "#929eaf", eye: "#173c91", nose: "#596273",
        cheek: "#f3a8bb"
    },
    {
        id: "flame", name: "Flamejante", emoji: "🔥", points: 50,
        body: "#ff914d", dark: "#7d2b19", white: "#fff0dc",
        stripe: "#d94d25", eye: "#54234c", nose: "#7d2b19",
        cheek: "#ffb08a"
    },
    {
        id: "gold", name: "Dourado", emoji: "🌟", points: 100,
        body: "#ffd447", dark: "#8a5b12", white: "#fff8d9",
        stripe: "#dca92e", eye: "#34306e", nose: "#8a5b12",
        cheek: "#ffb0a6"
    },

    // Skins compradas com moedas (campo "price").
    {
        id: "snow", name: "Siamês", emoji: "🐈", points: 0, price: 160,
        body: "#f3e2c0", dark: "#5a3b2b", white: "#fff8ea",
        stripe: "#c9a273", eye: "#2f7bd8", nose: "#8a5547",
        cheek: "#ffb7a6"
    },
    {
        id: "shadow", name: "Sombra", emoji: "🖤", points: 0, price: 200,
        body: "#3a3a4a", dark: "#14141c", white: "#8f8fa6",
        stripe: "#25252f", eye: "#ffd84d", nose: "#e58aa0",
        cheek: "#7a5a8f"
    },
    {
        id: "chocolate", name: "Chocolate", emoji: "🍫", points: 0, price: 240,
        body: "#8a5a3c", dark: "#4a2a18", white: "#f3dcc4",
        stripe: "#6d4128", eye: "#1f4f2a", nose: "#3a1f12",
        cheek: "#e9a38a"
    },
    {
        id: "sky", name: "Azulzinho", emoji: "💙", points: 0, price: 300,
        body: "#6cb8ff", dark: "#1f4e8c", white: "#eaf6ff",
        stripe: "#4a97e6", eye: "#123a7a", nose: "#1f4e8c",
        cheek: "#ffb3c7"
    },
    {
        id: "mint", name: "Menta", emoji: "🍃", points: 0, price: 400,
        body: "#7fe3b5", dark: "#2c7a5a", white: "#f0fff8",
        stripe: "#55c999", eye: "#1d4f6e", nose: "#2c7a5a",
        cheek: "#ffb7b0"
    },
    {
        id: "cotton", name: "Algodão-doce", emoji: "🍬", points: 0, price: 500,
        body: "#ff9ccf", dark: "#a63d78", white: "#fff0f8",
        stripe: "#ec6fb0", eye: "#5a2a8c", nose: "#a63d78",
        cheek: "#ffd0e8"
    },
    {
        id: "ninja", name: "Ninja", emoji: "🥷", points: 0, price: 700,
        body: "#2b2f45", dark: "#0f1220", white: "#e7e9f5",
        stripe: "#4a5070", eye: "#ff4d6d", nose: "#ff4d6d",
        cheek: "#5a5f86"
    },
    {
        id: "galaxy", name: "Galáxia", emoji: "🌌", points: 0, price: 1000,
        body: "#5b3fb8", dark: "#1d1250", white: "#e6dcff",
        stripe: "#8d6bff", eye: "#7ff0ff", nose: "#ff8de0",
        cheek: "#ff8de0"
    },
    {
        id: "neon", name: "Neon", emoji: "⚡", points: 0, price: 1500,
        body: "#19e6c8", dark: "#0a5c66", white: "#eafffb",
        stripe: "#0fb39c", eye: "#ff2d95", nose: "#ff2d95",
        cheek: "#ff7ac0"
    }
];

// ========================================
// CENÁRIOS
// ========================================

// ---------- Modos de jogo: Zen e Desafio do dia ----------

const ZEN_SPEED = 0.085;       // o cenário passa devagar
const ZEN_GRAVITY = 0.00052;   // gravidade suave
const ZEN_FLAP = -0.27;        // pulo mais calmo
const ZEN_MAX_FALL = 0.26;
const ZEN_DAILY_CAP = 30;      // moedas que o Zen rende por dia

// Cada desafio muda uma regra do jogo; o do dia é sorteado pela data.
const DAILY_CHALLENGES = [
    { id: "fast", name: "Voo veloz", emoji: "💨", description: "Os canos vêm 25% mais rápido.", goal: 15, reward: 120, mods: { speed: 1.25 } },
    { id: "tight", name: "Vão apertado", emoji: "🎯", description: "O vão entre os canos é bem menor.", goal: 12, reward: 140, mods: { gap: -22 } },
    { id: "feather", name: "Pena ao vento", emoji: "🪶", description: "Gravidade leve: o gato flutua.", goal: 25, reward: 100, mods: { gravity: 0.72, flap: 0.8 } },
    { id: "zigzag", name: "Montanha-russa", emoji: "🎢", description: "Os vãos sobem e descem muito mais de um cano para o outro.", goal: 12, reward: 130, mods: { shift: 330 } },
    { id: "dark", name: "Noite escura", emoji: "🔦", description: "Só dá para ver ao redor do gato.", goal: 15, reward: 150, mods: { dark: true } },
    { id: "sprint", name: "Corrida", emoji: "🏃", description: "Canos mais juntos e mais rápidos.", goal: 18, reward: 130, mods: { spacing: 0.8, speed: 1.1 } },
    { id: "heavy", name: "Pesadão", emoji: "🪨", description: "Gravidade forte e pulos firmes.", goal: 15, reward: 120, mods: { gravity: 1.25, flap: 1.12 } },
    { id: "marathon", name: "Maratona", emoji: "🏁", description: "Sem regra extra: chegue longe!", goal: 40, reward: 180, mods: {} }
];

// Visual do gato vendido na loja: rastros e acessórios (um de cada tipo por vez).
const TRAILS = [
    { id: "sparkle", name: "Rastro de brilhos", emoji: "✨", price: 200 },
    { id: "hearts", name: "Rastro de corações", emoji: "💖", price: 300 },
    { id: "fire", name: "Rastro de fogo", emoji: "🔥", price: 500 },
    { id: "rainbow", name: "Rastro de arco-íris", emoji: "🌈", price: 800 }
];

const ACCESSORIES = [
    { id: "cap", slot: "hat", name: "Boné", emoji: "🧢", price: 150 },
    { id: "tophat", slot: "hat", name: "Cartola", emoji: "🎩", price: 300 },
    { id: "wizard", slot: "hat", name: "Chapéu de mago", emoji: "🧙", price: 450 },
    { id: "crown", slot: "hat", name: "Coroa", emoji: "👑", price: 800 },
    { id: "round", slot: "glasses", name: "Óculos redondos", emoji: "👓", price: 120 },
    { id: "sun", slot: "glasses", name: "Óculos escuros", emoji: "🕶️", price: 250 },
    { id: "heart", slot: "glasses", name: "Óculos de coração", emoji: "💗", price: 350 },
    { id: "pinkbow", slot: "bow", name: "Laço rosa", emoji: "🎀", price: 100 },
    { id: "bowtie", slot: "bow", name: "Gravata-borboleta", emoji: "🤵", price: 180 },
    { id: "bell", slot: "bow", name: "Coleira com sininho", emoji: "🔔", price: 300 }
];

const COSMETIC_CATALOG = [
    ...TRAILS.map(item => ({ ...item, slot: "trail" })),
    ...ACCESSORIES
];

function findCosmetic(slot, id) {
    return COSMETIC_CATALOG.find(item => item.slot === slot && item.id === id);
}

const SCENARIOS = [
    {
        id: "forest",
        name: "Floresta",
        emoji: "🌳",
        price: 0,
        description: "Uma floresta tranquila para começar sua aventura.",
        skyTop: "#174d3a",
        skyBottom: "#071e18",
        ground: "#174b2d",
        groundLine: "#64d982",
        pipe: "#27834d",
        pipeLight: "#76e69b",
        decoration: "forest"
    },
    {
        id: "space",
        name: "Espaço",
        emoji: "🌌",
        price: 200,
        description: "Viaje pelo espaço em meio às estrelas.",
        skyTop: "#281747",
        skyBottom: "#080b20",
        ground: "#21113c",
        groundLine: "#b78aff",
        pipe: "#6339a8",
        pipeLight: "#c39aff",
        decoration: "space"
    },
    {
        id: "candy",
        name: "Mundo Doce",
        emoji: "🍬",
        price: 400,
        description: "Um mundo colorido feito de doces e diversão.",
        skyTop: "#ffb4d9",
        skyBottom: "#9d69d0",
        ground: "#7e3c9c",
        groundLine: "#ffd3ed",
        pipe: "#d34d9b",
        pipeLight: "#ffc1e4",
        decoration: "candy"
    },
    {
        id: "city",
        name: "Cidade",
        emoji: "🌆",
        price: 600,
        description: "Sobrevoe uma cidade iluminada.",
        skyTop: "#344b79",
        skyBottom: "#11172e",
        ground: "#202844",
        groundLine: "#8daaff",
        pipe: "#3e5f9e",
        pipeLight: "#9dbaff",
        decoration: "city"
    },
    {
        id: "volcano",
        name: "Vulcão",
        emoji: "🌋",
        price: 1000,
        description: "Uma aventura em terras vulcânicas.",
        skyTop: "#762b28",
        skyBottom: "#210d16",
        ground: "#39151b",
        groundLine: "#ff7545",
        pipe: "#a53e32",
        pipeLight: "#ff9a60",
        decoration: "volcano"
    },
    {
        id: "desert",
        name: "Deserto",
        emoji: "🏜️",
        price: 800,
        description: "Um deserto ao pôr do sol, com cactos e dunas.",
        skyTop: "#4a2a7a",
        skyBottom: "#ff9a52",
        ground: "#a85f35",
        groundLine: "#f0c27a",
        pipe: "#3fa254",
        pipeLight: "#8ae29a",
        decoration: "desert"
    },
    {
        id: "snow",
        name: "Montanha Gelada",
        emoji: "🏔️",
        price: 1200,
        description: "Pilares de gelo sob a aurora boreal.",
        skyTop: "#0d1b3d",
        skyBottom: "#4a78b5",
        ground: "#e8f3fb",
        groundLine: "#ffffff",
        pipe: "#6fb7e6",
        pipeLight: "#d6f4ff",
        decoration: "snow"
    },
    {
        id: "ocean",
        name: "Fundo do Mar",
        emoji: "🌊",
        price: 1500,
        description: "Corais, peixes e águas-vivas no fundo do oceano.",
        skyTop: "#1b6aa5",
        skyBottom: "#041a36",
        ground: "#bfa66a",
        groundLine: "#e3cf94",
        pipe: "#e0546f",
        pipeLight: "#ff8a9c",
        decoration: "ocean"
    }
];

// ========================================
// 36 CONQUISTAS
// ========================================

const ACHIEVEMENTS = [
    { id: "first_flight", category: "🏆 Pontuação", name: "Primeiro voo", description: "Fazer 1 ponto.", emoji: "🐾", test: p => p.record >= 1 },
    { id: "starting", category: "🏆 Pontuação", name: "Está começando!", description: "Fazer 5 pontos em uma partida.", emoji: "⭐", test: p => p.record >= 5 },
    { id: "skilled_cat", category: "🏆 Pontuação", name: "Gato habilidoso", description: "Fazer 10 pontos em uma partida.", emoji: "🐱", test: p => p.record >= 10 },
    { id: "flying_high", category: "🏆 Pontuação", name: "Voando alto", description: "Fazer 25 pontos em uma partida.", emoji: "🚀", test: p => p.record >= 25 },
    { id: "unstoppable", category: "🏆 Pontuação", name: "Imparável", description: "Fazer 50 pontos em uma partida.", emoji: "🔥", test: p => p.record >= 50 },
    { id: "sky_legend", category: "🏆 Pontuação", name: "Lenda dos céus", description: "Fazer 80 pontos em uma partida.", emoji: "👑", test: p => p.record >= 80 },

    { id: "first_game", category: "🐱 Partidas", name: "Primeiro jogo", description: "Jogar pela primeira vez.", emoji: "🎮", test: p => p.matches >= 1 },
    { id: "persistent", category: "🐱 Partidas", name: "Persistente", description: "Jogar 10 partidas.", emoji: "🐾", test: p => p.matches >= 10 },
    { id: "never_give_up", category: "🐱 Partidas", name: "Não desiste nunca", description: "Jogar 50 partidas.", emoji: "💪", test: p => p.matches >= 50 },
    { id: "veteran", category: "🐱 Partidas", name: "Veterano", description: "Jogar 100 partidas.", emoji: "🎖️", test: p => p.matches >= 100 },
    { id: "one_more_try", category: "🐱 Partidas", name: "Mais uma tentativa", description: "Reiniciar uma partida 10 vezes.", emoji: "🔄", test: p => p.restarts >= 10 },

    { id: "new_look", category: "💜 Skins", name: "Novo visual", description: "Equipar uma skin pela primeira vez.", emoji: "✨", test: p => p.newSkinEquipped },
    { id: "collector", category: "💜 Skins", name: "Colecionador", description: "Desbloquear 2 skins.", emoji: "🎨", test: p => unlockedSkinCount() >= 2 },
    { id: "stylish", category: "💜 Skins", name: "Estiloso", description: "Desbloquear 3 skins.", emoji: "😎", test: p => unlockedSkinCount() >= 3 },
    { id: "golden_cat", category: "💜 Skins", name: "Gatinho de ouro", description: "Desbloquear a skin dourada.", emoji: "🌟", test: p => p.record >= 100 },
    { id: "all_styles", category: "💜 Skins", name: "Todos os estilos", description: "Desbloquear todas as skins.", emoji: "🐈", test: p => unlockedSkinCount() === SKINS.length },

    { id: "ten_without_losing", category: "⭐ Especiais", name: "Em sequência", description: "Fazer 10 pontos sem perder.", emoji: "⭐", test: () => score >= 10 },
    { id: "overcoming", category: "⭐ Especiais", name: "Superação", description: "Bater o próprio recorde.", emoji: "🏅", test: p => p.recordsBroken >= 1 },
    { id: "early_bird", category: "⭐ Especiais", name: "Madrugador", description: "Jogar 5 partidas no mesmo dia.", emoji: "🌅", test: p => p.dailyMatches >= 5 },
    { id: "determined", category: "⭐ Especiais", name: "Determinado", description: "Conseguir 20 pontos em uma partida.", emoji: "💜", test: () => score >= 20 },
    { id: "flippy_master", category: "⭐ Especiais", name: "Mestre Flippy", description: "Conseguir 100 pontos em uma partida.", emoji: "🏆", test: () => score >= 100 },

    { id: "perfect_flight", category: "🐾 Habilidade", name: "Voo perfeito", description: "Passar por 5 obstáculos seguidos.", emoji: "🪽", test: p => p.consecutivePipes >= 5 },
    { id: "fearless", category: "🐾 Habilidade", name: "Sem medo", description: "Passar por 20 obstáculos seguidos.", emoji: "🦁", test: p => p.consecutivePipes >= 20 },
    { id: "cat_reflexes", category: "🐾 Habilidade", name: "Reflexos felinos", description: "Fazer exatamente 15 pontos em uma partida.", emoji: "⚡", test: () => state === "over" && revivesThisMatch === 0 && score === 15 },
    { id: "almost_impossible", category: "🐾 Habilidade", name: "Quase impossível", description: "Fazer 30 pontos em uma partida.", emoji: "💫", test: () => score >= 30 },
    { id: "survivor", category: "🐾 Habilidade", name: "Sobrevivente", description: "Sobreviver por 2 minutos.", emoji: "⏱️", test: p => p.bestSurvival >= 120000 },

    { id: "faithful_companion", category: "🌙 Dedicação", name: "Companheiro fiel", description: "Jogar em 3 dias diferentes.", emoji: "🌙", test: p => p.daysPlayed.length >= 3 },
    { id: "always_here", category: "🌙 Dedicação", name: "Sempre por aqui", description: "Jogar em 7 dias diferentes.", emoji: "📅", test: p => p.daysPlayed.length >= 7 },
    { id: "cat_lover", category: "🌙 Dedicação", name: "Apaixonado por gatos", description: "Completar 200 partidas.", emoji: "💜", test: p => p.matches >= 200 },
    { id: "marathoner", category: "🌙 Dedicação", name: "Maratonista", description: "Jogar 20 partidas em um dia.", emoji: "🏃", test: p => p.dailyMatches >= 20 },
    { id: "legendary_veteran", category: "🌙 Dedicação", name: "Veterano lendário", description: "Acumular 500 partidas.", emoji: "🏅", test: p => p.matches >= 500 },

    { id: "lucky_cat", category: "✨ Secretas", name: "Sorte de gato", description: "Conseguir exatamente 3 pontos.", emoji: "🍀", secret: true, test: () => state === "over" && revivesThisMatch === 0 && score === 3 },
    { id: "magic_number", category: "✨ Secretas", name: "Número mágico", description: "Fazer exatamente 13 pontos.", emoji: "🔮", secret: true, test: () => state === "over" && revivesThisMatch === 0 && score === 13 },
    { id: "perfectionist", category: "✨ Secretas", name: "Perfeccionista", description: "Bater o próprio recorde 5 vezes.", emoji: "💎", secret: true, test: p => p.recordsBroken >= 5 },
    { id: "complete_collection", category: "✨ Secretas", name: "Coleção completa", description: "Equipar todas as skins pelo menos uma vez.", emoji: "🎭", secret: true, test: p => p.skinsUsed.length === SKINS.length },
    { id: "king_of_skies", category: "✨ Secretas", name: "Rei dos céus", description: "Alcançar 150 pontos em uma partida.", emoji: "👑", secret: true, test: () => score >= 150 }
];

const DAILY_MISSION_POOL = {
    matches: [
        { id: "play_once", title: "Primeira aventura", description: "Jogue 1 partida.", emoji: "🐾", type: "matches", target: 1, reward: 6 },
        { id: "play_three", title: "Gatinho persistente", description: "Jogue 3 partidas.", emoji: "🎮", type: "matches", target: 3, reward: 10 }
    ],
    score: [
        { id: "score_five", title: "Voo caprichado", description: "Faça 5 pontos em uma partida.", emoji: "🪽", type: "score", target: 5, reward: 8 },
        { id: "score_ten", title: "Nas alturas", description: "Faça 10 pontos em uma partida.", emoji: "🚀", type: "score", target: 10, reward: 14 }
    ],
    bonus: [
        { id: "special_coin", title: "Moeda da sorte", description: "Pegue uma moeda especial.", emoji: "🪙", type: "specialCoins", target: 1, reward: 10 },
        { id: "earn_ten_coins", title: "Junte moedinhas", description: "Ganhe 10 moedas jogando.", emoji: "💰", type: "coins", target: 10, reward: 8 },
        { id: "earn_twenty_coins", title: "Bolso cheio", description: "Ganhe 20 moedas jogando.", emoji: "🤑", type: "coins", target: 20, reward: 14 }
    ]
};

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
    upgrades: { magnet: 0, slow: 0, luck: 0 },
    shopSeenDate: "",
    dailyDeal: null,
    unlockedCosmetics: [],
    equipped: { trail: "", hat: "", glasses: "", bow: "" },
    zen: { date: "", coins: 0, totalSeconds: 0 },
    challenge: { date: "", done: false, best: 0, streak: 0, lastDoneDate: "" },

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

let powerups = { shield: false, invuln: 0, slow: 0, magnet: 0, slowMax: SLOW_MS, magnetMax: MAGNET_MS };
let revivesThisMatch = 0;
let gameTrail = createTrailState();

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
    shield: { emoji: "🛡️", color: "120,230,255", toast: "🛡️ Escudo! Aguenta uma batida." },
    slow: { emoji: "🐢", color: "140,190,255", toast: "🐢 Câmera lenta!" },
    magnet: { emoji: "🧲", color: "255,205,80", toast: "🧲 Ímã! Moedas em dobro." }
};

// Melhorias compradas na loja.
function getSlowDuration() {
    return SLOW_MS + player.upgrades.slow * 1500;
}

function getMagnetDuration() {
    return MAGNET_MS + player.upgrades.magnet * 2000;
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
    showToast(`Itens iniciais ativados: ${used.map(type => POWERUP_INFO[type].emoji).join(" ")}`);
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
    powerups = { shield: false, invuln: 0, slow: 0, magnet: 0, slowMax: SLOW_MS, magnetMax: MAGNET_MS };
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

// ========================================
// PERFIL E SALVAMENTO
// ========================================

function loadPlayer() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
            const data = JSON.parse(saved);

            player.nickname = typeof data.nickname === "string"
                ? data.nickname.slice(0, 20) : "";

            player.record = validNumber(data.record);
            player.coins = validNumber(data.coins);

            player.selectedSkin = SKINS.some(s => s.id === data.selectedSkin)
                ? data.selectedSkin : "classic";

            player.selectedScenario = SCENARIOS.some(s => s.id === data.selectedScenario)
                ? data.selectedScenario : "forest";

            player.unlockedScenarios = Array.isArray(data.unlockedScenarios)
                ? [...new Set(data.unlockedScenarios.filter(id =>
                    SCENARIOS.some(s => s.id === id)
                ))]
                : ["forest"];

            if (!player.unlockedScenarios.includes("forest")) {
                player.unlockedScenarios.push("forest");
            }

            if (!player.unlockedScenarios.includes(player.selectedScenario)) {
                player.selectedScenario = "forest";
            }

            player.matches = validNumber(data.matches);
            player.restarts = validNumber(data.restarts);
            player.dailyDate = typeof data.dailyDate === "string" ? data.dailyDate : "";
            player.dailyMatches = validNumber(data.dailyMatches);
            player.dailyMissionDate = typeof data.dailyMissionDate === "string" ? data.dailyMissionDate : "";
            player.dailyMissionProgress = data.dailyMissionProgress && typeof data.dailyMissionProgress === "object" && !Array.isArray(data.dailyMissionProgress)
                ? Object.fromEntries(Object.entries(data.dailyMissionProgress).map(([id, value]) => [id, validNumber(value)]))
                : {};
            player.claimedDailyMissions = Array.isArray(data.claimedDailyMissions)
                ? [...new Set(data.claimedDailyMissions.filter(id => typeof id === "string"))]
                : [];
            player.lastDailyLoginDate = typeof data.lastDailyLoginDate === "string" ? data.lastDailyLoginDate : "";
            player.dailyLoginStreak = validNumber(data.dailyLoginStreak);
            player.daysPlayed = Array.isArray(data.daysPlayed)
                ? [...new Set(data.daysPlayed.filter(d => typeof d === "string"))]
                : [];

            player.unlockedAchievements = Array.isArray(data.unlockedAchievements)
                ? [...new Set(data.unlockedAchievements.filter(id =>
                    ACHIEVEMENTS.some(a => a.id === id)
                ))]
                : [];

            player.recordsBroken = validNumber(data.recordsBroken);
            player.consecutivePipes = validNumber(data.consecutivePipes);
            player.bestSurvival = validNumber(data.bestSurvival);
            player.newSkinEquipped = data.newSkinEquipped === true;

            player.unlockedSkins = Array.isArray(data.unlockedSkins)
                ? [...new Set(data.unlockedSkins.filter(id =>
                    SKINS.some(s => s.id === id && s.price)
                ))]
                : [];

            // Itens e melhorias da loja.
            const savedItems = data.inventory && typeof data.inventory === "object" ? data.inventory : {};
            const savedUpgrades = data.upgrades && typeof data.upgrades === "object" ? data.upgrades : {};

            player.inventory = {
                shield: Math.min(99, Math.floor(validNumber(savedItems.shield))),
                slow: Math.min(99, Math.floor(validNumber(savedItems.slow))),
                magnet: Math.min(99, Math.floor(validNumber(savedItems.magnet)))
            };

            player.upgrades = {
                magnet: Math.min(3, Math.floor(validNumber(savedUpgrades.magnet))),
                slow: Math.min(3, Math.floor(validNumber(savedUpgrades.slow))),
                luck: Math.min(3, Math.floor(validNumber(savedUpgrades.luck)))
            };

            player.shopSeenDate = typeof data.shopSeenDate === "string" ? data.shopSeenDate.slice(0, 10) : "";

            const deal = data.dailyDeal;

            player.dailyDeal = deal && typeof deal === "object" &&
                typeof deal.date === "string" &&
                (deal.type === "skin" || deal.type === "scenario") &&
                typeof deal.id === "string"
                ? { date: deal.date.slice(0, 10), type: deal.type, id: deal.id.slice(0, 30), bought: deal.bought === true }
                : null;

            // Rastros e acessórios comprados e equipados.
            player.unlockedCosmetics = Array.isArray(data.unlockedCosmetics)
                ? [...new Set(data.unlockedCosmetics.filter(key =>
                    typeof key === "string" && COSMETIC_CATALOG.some(item => `${item.slot}:${item.id}` === key)
                ))]
                : [];

            const savedEquipped = data.equipped && typeof data.equipped === "object" ? data.equipped : {};

            player.equipped = { trail: "", hat: "", glasses: "", bow: "" };

            Object.keys(player.equipped).forEach(slot => {
                const id = savedEquipped[slot];

                if (typeof id === "string" && player.unlockedCosmetics.includes(`${slot}:${id}`)) {
                    player.equipped[slot] = id;
                }
            });

            // Modo Zen e desafio do dia.
            const savedZen = data.zen && typeof data.zen === "object" ? data.zen : {};
            const savedChallenge = data.challenge && typeof data.challenge === "object" ? data.challenge : {};

            player.zen = {
                date: typeof savedZen.date === "string" ? savedZen.date.slice(0, 10) : "",
                coins: Math.min(ZEN_DAILY_CAP, Math.floor(validNumber(savedZen.coins))),
                totalSeconds: Math.floor(validNumber(savedZen.totalSeconds))
            };

            player.challenge = {
                date: typeof savedChallenge.date === "string" ? savedChallenge.date.slice(0, 10) : "",
                done: savedChallenge.done === true,
                best: Math.floor(validNumber(savedChallenge.best)),
                streak: Math.min(999, Math.floor(validNumber(savedChallenge.streak))),
                lastDoneDate: typeof savedChallenge.lastDoneDate === "string" ? savedChallenge.lastDoneDate.slice(0, 10) : ""
            };

            player.skinsUsed = Array.isArray(data.skinsUsed)
                ? [...new Set(data.skinsUsed.filter(id =>
                    SKINS.some(s => s.id === id)
                ))]
                : ["classic"];
        }
    } catch (error) {
        console.warn("Não foi possível carregar o perfil.", error);
    }

    const selectedSkin = SKINS.find(s => s.id === player.selectedSkin);

    if (!selectedSkin || !isSkinUnlocked(selectedSkin)) {
        player.selectedSkin = "classic";
    }

    if (!player.skinsUsed.includes("classic")) {
        player.skinsUsed.push("classic");
    }

    nicknameInput.value = player.nickname;

    refreshDailyState();

    updateProgress();
    updateCoinsDisplay();
    checkAllAchievements();
    renderDailyPanel();
}

function validNumber(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

function savePlayer() {
    if (progressLocked) return false;

    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(player));
        return true;
    } catch (error) {
        console.warn("Não foi possível salvar os dados.", error);
        return false;
    }
}

// Skins comuns se desbloqueiam com recorde; skins com "price" são compradas com moedas.
function isSkinUnlocked(skin) {
    return skin.price
        ? player.unlockedSkins.includes(skin.id)
        : player.record >= skin.points;
}

function unlockedSkinCount() {
    return SKINS.filter(isSkinUnlocked).length;
}

function updateProgress() {
    player.level = Math.floor(player.record / 5) + 1;

    levelElement.textContent = player.level;
    recordElement.textContent = player.record;

    renderSkins();
    renderAchievements();
}

function saveNickname() {
    const nickname = nicknameInput.value.trim();

    if (!nickname) {
        showToast("Digite um nickname primeiro! 🐱");
        nicknameInput.focus();
        return;
    }

    player.nickname = nickname.slice(0, 20);
    nicknameInput.value = player.nickname;

    showToast(savePlayer()
        ? "Nickname salvo com sucesso! 💜"
        : "Não foi possível salvar os dados.");
}

saveNicknameButton.addEventListener("click", saveNickname);

nicknameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") saveNickname();
});

// ========================================
// MOEDAS
// ========================================

// Pontinho dourado nos botões quando já dá para comprar algo novo.
function updateShopHints() {
    const canBuySkin = SKINS.some(skin =>
        skin.price && !player.unlockedSkins.includes(skin.id) && player.coins >= skin.price
    );

    const canBuyScenario = SCENARIOS.some(scenario =>
        scenario.price && !player.unlockedScenarios.includes(scenario.id) && player.coins >= scenario.price
    );

    if (shopButton) shopButton.classList.toggle("has-hint", player.shopSeenDate !== getLocalDateKey());
    if (skinsButton) skinsButton.classList.toggle("has-hint", canBuySkin);
    if (scenariosButton) scenariosButton.classList.toggle("has-hint", canBuyScenario);
}

function updateCoinsDisplay() {
    if (coinsDisplay) {
        coinsDisplay.textContent = `🪙 ${player.coins} moedas`;
    }

    updateShopHints();

    const panelCoins = $("scenarioCoins");

    if (panelCoins) {
        panelCoins.textContent = `🪙 ${player.coins} moedas`;
    }
}

function earnCoin(amount = 1) {
    player.coins += amount;

    if (state === "running") matchCoins += amount;

    trackDailyMissionProgress("coins", amount);

    // Durante a partida o progresso é salvo no fim (ou ao sair do jogo).
    if (state !== "running") savePlayer();

    updateCoinsDisplay();
}

// ========================================
// LOJA DE CENÁRIOS
// ========================================

function createScenarioShop() {
    scenariosButton = document.createElement("button");
    scenariosButton.type = "button";
    scenariosButton.className = skinsButton.className;
    scenariosButton.innerHTML =
        '<span class="nav-icon">🌍</span><span class="nav-label">CENÁRIOS</span>';
    scenariosButton.addEventListener("click", openScenarios);

    // Como o botão Jogar já está antes de Skins no HTML,
    // inserir Cenários depois de Skins mantém a ordem desejada.
    skinsButton.insertAdjacentElement("afterend", scenariosButton);

    coinsDisplay = document.createElement("div");
    coinsDisplay.id = "coinsDisplay";
    coinsDisplay.textContent = `🪙 ${player.coins} moedas`;

    coinsDisplay.style.cssText = `
        color: #f3d6ff;
        font-weight: 900;
        font-size: 14px;
        text-align: center;
        margin: 10px auto;
        padding: 9px 14px;
        background: rgba(113, 65, 157, 0.28);
        border: 1px solid rgba(205, 166, 255, 0.3);
        border-radius: 12px;
        width: fit-content;
    `;

    // As moedas ficam na barra superior do menu.
    const coinsSlot = document.getElementById("hudCoinsSlot");

    if (coinsSlot) coinsSlot.appendChild(coinsDisplay);
    else scenariosButton.insertAdjacentElement("afterend", coinsDisplay);

    // Interruptor de som e música (fica dentro dos ajustes).
    musicButton = document.createElement("button");
    musicButton.type = "button";
    musicButton.id = "musicButton";
    musicButton.className = "toggle-button";
    musicButton.setAttribute("role", "switch");
    musicButton.addEventListener("click", toggleMusic);

    const musicSlot = document.getElementById("settingsMusicSlot");

    if (musicSlot) {
        musicSlot.appendChild(musicButton);
    }

    updateMusicButton();

    scenariosPanel = document.createElement("section");
    scenariosPanel.id = "scenariosPanel";
    scenariosPanel.hidden = true;

    scenariosPanel.style.cssText = `
        position: fixed;
        inset: 0;
        z-index: 10000;
        background: rgba(9, 5, 18, 0.96);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        overflow-y: auto;
        box-sizing: border-box;
    `;

    const content = document.createElement("div");

    content.style.cssText = `
        width: min(100%, 760px);
        height: auto;
        min-height: 0;
        max-height: 90vh;
        overflow-y: auto;
        background: linear-gradient(145deg, #291641, #120c20);
        border: 1px solid #8054ad;
        border-radius: 22px;
        padding: max(18px, env(safe-area-inset-top)) max(18px, env(safe-area-inset-right)) max(18px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left));
        color: white;
        box-shadow: 0 15px 60px rgba(0,0,0,.5);
        box-sizing: border-box;
        font-family: inherit;
    `;

    const title = document.createElement("h2");
    title.textContent = "🌍 Loja de cenários";
    title.style.cssText = "text-align:center;margin:0 0 8px;font-size:24px;";

    const description = document.createElement("p");
    description.textContent = "Use suas moedas para desbloquear novos mundos!";
    description.style.cssText = "text-align:center;color:#d3b9ed;font-size:13px;margin:0 0 12px;";

    const balance = document.createElement("div");
    balance.id = "scenarioCoins";
    balance.style.cssText = `
        text-align:center;
        color:#ffe08a;
        font-weight:900;
        margin:12px 0 18px;
        font-size:16px;
    `;

    const list = document.createElement("div");
    list.id = "scenarioList";
    list.style.cssText = `
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        width:100%;
        gap:16px;
    `;

    const closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.textContent = "VOLTAR AO MENU";
    closeButton.style.cssText = `
        display:block;
        width:100%;
        margin-top:20px;
        padding:13px;
        border:0;
        border-radius:12px;
        background:#7545a8;
        color:white;
        font-weight:900;
        cursor:pointer;
    `;

    closeButton.addEventListener("click", closeScenarios);

    content.append(title, description, balance, list, closeButton);
    scenariosPanel.appendChild(content);
    document.body.appendChild(scenariosPanel);

    updateCoinsDisplay();
    renderScenarios();
}

function openScenarios() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    achievementsPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    scenariosPanel.hidden = false;

    renderScenarios();
}

function closeScenarios() {
    scenariosPanel.hidden = true;
    menu.hidden = false;
}

function renderScenarios() {
    const list = $("scenarioList");
    if (!list) return;

    list.innerHTML = "";

    SCENARIOS.forEach(scenario => {
        const unlocked = player.unlockedScenarios.includes(scenario.id);
        const selected = player.selectedScenario === scenario.id;

        const card = document.createElement("div");

        card.style.cssText = `
            background:radial-gradient(circle at 50% 12%,rgba(255,255,255,.2),transparent 45%),linear-gradient(145deg,${scenario.skyTop},${scenario.skyBottom});
            border:2px solid ${selected ? "#d5adff" : "rgba(255,255,255,.16)"};
            border-radius:15px;
            padding:14px 10px;
            text-align:center;
            min-height:145px;
            display:flex;
            flex-direction:column;
            align-items:center;
            justify-content:center;
            box-sizing:border-box;
            overflow:hidden;
            box-shadow:inset 0 1px 0 rgba(255,255,255,.18),0 9px 22px ${scenario.pipe}30;
        `;

        const emoji = document.createElement("div");
        emoji.textContent = scenario.emoji;
        emoji.style.cssText = "font-size:38px;margin-bottom:7px;filter:drop-shadow(0 5px 7px rgba(0,0,0,.28));";

        const name = document.createElement("strong");
        name.textContent = scenario.name;
        name.style.cssText = "font-size:14px;color:white;";

        const tagline = document.createElement("small");
        tagline.textContent = scenario.description;
        tagline.style.cssText = "font-size:10px;line-height:1.3;color:rgba(255,255,255,.78);margin:6px 0;";

        const price = document.createElement("small");
        price.textContent = unlocked ? "Desbloqueado" : `🪙 ${scenario.price} moedas`;
                price.style.cssText = "color:#f5dcff;margin:7px 0;font-size:11px;";

        const button = document.createElement("button");
        button.type = "button";

        if (selected) {
            button.textContent = "EQUIPADO";
        } else if (unlocked) {
            button.textContent = "EQUIPAR";
        } else {
            button.textContent = "DESBLOQUEAR";
        }

        button.style.cssText = `
            width:100%;
            padding:9px 5px;
            border:0;
            border-radius:9px;
            background:${selected ? "#438b63" : "#8050b3"};
            color:white;
            font-size:10px;
            font-weight:900;
            cursor:pointer;
        `;

        button.addEventListener("click", () => selectScenario(scenario.id));

        card.append(emoji, name, tagline, price, button);
        list.appendChild(card);
    });

    updateCoinsDisplay();
}

function selectScenario(scenarioId) {
    const scenario = SCENARIOS.find(item => item.id === scenarioId);
    if (!scenario) return;

    const unlocked = player.unlockedScenarios.includes(scenarioId);

    if (!unlocked) {
        if (player.coins < scenario.price) {
            showToast(`Você precisa de mais ${scenario.price - player.coins} moedas! 🪙`);
            return;
        }

        player.coins -= scenario.price;
        player.unlockedScenarios.push(scenarioId);

        showToast(`${scenario.name} desbloqueado! 🎉`);
    }

    player.selectedScenario = scenarioId;

    savePlayer();
    renderScenarios();
    updateCoinsDisplay();

    showToast(`${scenario.name} equipado! 🌍`);
    draw();
}

// ========================================
// PAINEL DE SKINS
// ========================================

function openSkins() {
    menu.hidden = true;
    achievementsPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    scenariosPanel.hidden = true;
    skinsPanel.hidden = false;

    previewSkinId = null;
    skinPreview.hidden = true;
    renderSkins();
}

function closeSkins() {
    skinsPanel.hidden = true;
    menu.hidden = false;
    previewSkinId = null;
    skinPreview.hidden = true;
}

skinsButton.addEventListener("click", openSkins);
closeSkinsButton.addEventListener("click", closeSkins);

// A prévia fica logo abaixo da linha da skin clicada; só uma fica aberta.
function placeSkinPreview(buttons) {
    if (!previewSkinId || skinPreview.hidden) return;

    const index = SKINS.findIndex(skin => skin.id === previewSkinId);
    const columns = Math.max(1, getComputedStyle(skinSelector).gridTemplateColumns.split(" ").length);
    const rowEnd = Math.min(buttons.length - 1, (Math.floor(index / columns) + 1) * columns - 1);

    skinSelector.insertBefore(skinPreview, buttons[rowEnd].nextSibling);
}

function toggleSkinPreview(skinId) {
    if (previewSkinId === skinId && !skinPreview.hidden) {
        previewSkinId = null;
        skinPreview.hidden = true;
        renderSkins();
        return;
    }

    showSkinPreview(skinId);
    skinPreview.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function renderSkins() {
    // Tira a prévia da lista antes de reconstruí-la (innerHTML apagaria o elemento).
    if (skinPreview.parentElement === skinSelector) {
        skinSelector.removeChild(skinPreview);
    }

    skinSelector.innerHTML = "";

    const buttons = [];

    SKINS.forEach(skin => {
        const unlocked = isSkinUnlocked(skin);
        const selected = player.selectedSkin === skin.id;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "skin-option";

        if (selected) button.classList.add("selected");
        if (!unlocked) button.classList.add("locked");
        if (previewSkinId === skin.id && !skinPreview.hidden) button.classList.add("active");

        const emoji = document.createElement("span");
        emoji.className = "skin-emoji";
        emoji.textContent = unlocked || skin.price ? skin.emoji : "🔒";

        const name = document.createElement("span");
        name.className = "skin-name";
        name.textContent = skin.name;

        const status = document.createElement("small");
        status.className = "skin-status";

        status.textContent = !unlocked
            ? (skin.price ? `🪙 ${skin.price} moedas` : `${skin.points} pontos`)
            : selected ? "✓ Equipada" : "Disponível";

        button.append(emoji, name, status);
        button.addEventListener("click", () => toggleSkinPreview(skin.id));
        skinSelector.appendChild(button);
        buttons.push(button);
    });

    placeSkinPreview(buttons);
}

// ========================================
// PRÉVIA DAS SKINS
// ========================================

function showSkinPreview(skinId) {
    const skin = SKINS.find(item => item.id === skinId);
    if (!skin) return;

    previewSkinId = skinId;

    const unlocked = isSkinUnlocked(skin);
    const selected = player.selectedSkin === skin.id;

    skinPreview.hidden = false;
    previewName.textContent = `Gato ${skin.name}`;

    previewCtx.clearRect(0, 0, previewCanvas.width, previewCanvas.height);

    const gradient = previewCtx.createLinearGradient(0, 0, 0, previewCanvas.height);
    gradient.addColorStop(0, "#3a2257");
    gradient.addColorStop(1, "#170e25");

    previewCtx.fillStyle = gradient;
    previewCtx.fillRect(0, 0, previewCanvas.width, previewCanvas.height);

    previewCtx.fillStyle = "#e5ceff";

    for (let i = 0; i < 12; i++) {
        const x = (i * 37 + 17) % 230;
        const y = (i * 23 + 12) % 155;

        previewCtx.beginPath();
        previewCtx.arc(x, y, 1.5, 0, Math.PI * 2);
        previewCtx.fill();
    }

    drawCatCharacter(previewCtx, 120, 91, skin, 1.05, -0.08, player.equipped);

    if (!unlocked && skin.price) {
        const missing = skin.price - player.coins;

        previewDescription.textContent = missing > 0
            ? `Skin à venda por ${skin.price} moedas. Faltam ${missing} moeda(s).`
            : `Skin à venda por ${skin.price} moedas. Você tem moedas suficientes!`;
        equipSkinButton.textContent = `COMPRAR 🪙 ${skin.price}`;
        equipSkinButton.disabled = missing > 0;
    } else if (!unlocked) {
        previewDescription.textContent =
            `Essa skin está bloqueada. Faltam ${skin.points - player.record} ponto(s) para desbloquear.`;
        equipSkinButton.textContent = "SKIN BLOQUEADA";
        equipSkinButton.disabled = true;
    } else if (selected && skin.id !== "classic") {
        previewDescription.textContent = "Essa é a skin que você está usando atualmente.";
        equipSkinButton.textContent = "DESEQUIPAR";
        equipSkinButton.disabled = false;
    } else if (selected) {
        previewDescription.textContent = "Essa é a aparência clássica do seu gatinho.";
        equipSkinButton.textContent = "SKIN PADRÃO";
        equipSkinButton.disabled = true;
    } else {
        previewDescription.textContent =
            skin.price
                ? "Skin comprada! Toque para equipar."
                : `Skin disponível! Desbloqueada com ${skin.points} pontos.`;
        equipSkinButton.textContent = "EQUIPAR";
        equipSkinButton.disabled = false;
    }

    renderSkins();
}

equipSkinButton.addEventListener("click", () => {
    if (!previewSkinId) return;

    const skin = SKINS.find(item => item.id === previewSkinId);
    if (!skin) return;

    // Compra de skin com moedas.
    if (skin.price && !isSkinUnlocked(skin)) {
        if (player.coins < skin.price) {
            showToast(`Você precisa de mais ${skin.price - player.coins} moedas! 🪙`);
            return;
        }

        player.coins -= skin.price;
        player.unlockedSkins.push(skin.id);
        updateCoinsDisplay();
        showToast(`${skin.name} comprada! 🎉`);
    } else if (!isSkinUnlocked(skin)) {
        return;
    }

    if (player.selectedSkin === skin.id && skin.id !== "classic") {
        player.selectedSkin = "classic";
        player.skinsUsed.push("classic");
        showToast("Skin desequipada! Voltou ao clássico. 🐱");
    } else {
        player.selectedSkin = skin.id;
        player.skinsUsed.push(skin.id);

        if (skin.id !== "classic") {
            player.newSkinEquipped = true;
        }

        showToast(`${skin.name} equipada! 💜`);
    }

    player.skinsUsed = [...new Set(player.skinsUsed)];

    savePlayer();
    checkAllAchievements();
    showSkinPreview(previewSkinId);
    draw();
});

// ========================================
// PAINEL DE CONQUISTAS
// ========================================

function openAchievements() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    achievementsPanel.hidden = false;
    renderAchievements();
}

function closeAchievements() {
    achievementsPanel.hidden = true;
    menu.hidden = false;
}

achievementsButton.addEventListener("click", openAchievements);
closeAchievementsButton.addEventListener("click", closeAchievements);

function renderAchievements() {
    if (!achievementList) return;

    achievementList.innerHTML = "";

    let unlockedCount = 0;

    const categories = [...new Set(ACHIEVEMENTS.map(a => a.category))];

    categories.forEach(category => {
        const heading = document.createElement("h3");
        heading.textContent = category;
        heading.style.cssText =
            "font-size:14px;margin:12px 0 2px;color:#d9baff;font-weight:900;";
        achievementList.appendChild(heading);

        ACHIEVEMENTS.filter(a => a.category === category).forEach(achievement => {
            const unlocked = player.unlockedAchievements.includes(achievement.id);

            if (unlocked) unlockedCount++;

            const hiddenSecret = achievement.secret && !unlocked;

            const item = document.createElement("div");
            item.className = "achievement-item";

            if (unlocked) item.classList.add("unlocked");

            const icon = document.createElement("div");
            icon.className = "achievement-icon";
            icon.textContent = hiddenSecret ? "❔" : unlocked ? achievement.emoji : "🔒";

            const info = document.createElement("div");
            info.className = "achievement-info";

            const name = document.createElement("h3");
            name.textContent = hiddenSecret ? "???" : achievement.name;

            const description = document.createElement("p");
            description.textContent = hiddenSecret
                ? "Conquista secreta. Descubra como desbloquear!"
                : achievement.description;

            info.append(name, description);

            const status = document.createElement("div");
            status.className = "achievement-status";
            status.textContent = unlocked ? "DESBLOQUEADA" : "BLOQUEADA";

            item.append(icon, info, status);
            achievementList.appendChild(item);
        });
    });

    achievementCount.textContent = `${unlockedCount}/${ACHIEVEMENTS.length}`;

    const percentage = (unlockedCount / ACHIEVEMENTS.length) * 100;
    achievementProgressFill.style.width = `${percentage}%`;
}

function unlockAchievement(achievement) {
    if (player.unlockedAchievements.includes(achievement.id)) return;

    player.unlockedAchievements.push(achievement.id);
    savePlayer();

    showToast(`🏆 Conquista desbloqueada: ${achievement.name}!`);
    renderAchievements();
}

function checkAllAchievements() {
    ACHIEVEMENTS.forEach(achievement => {
        if (
            !player.unlockedAchievements.includes(achievement.id) &&
            achievement.test(player)
        ) {
            unlockAchievement(achievement);
        }
    });

    renderAchievements();
}

function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getTodayMissions() {
    const dateNumber = Number(getLocalDateKey().replaceAll("-", ""));
    const matchMission = DAILY_MISSION_POOL.matches[dateNumber % DAILY_MISSION_POOL.matches.length];
    const scoreMission = DAILY_MISSION_POOL.score[Math.floor(dateNumber / 2) % DAILY_MISSION_POOL.score.length];
    const bonusMission = DAILY_MISSION_POOL.bonus[Math.floor(dateNumber / 3) % DAILY_MISSION_POOL.bonus.length];
    return [matchMission, scoreMission, bonusMission];
}

function refreshDailyState() {
    const today = getLocalDateKey();
    if (player.dailyMissionDate !== today) {
        player.dailyMissionDate = today;
        player.dailyMissionProgress = {};
        player.claimedDailyMissions = [];
        savePlayer();
    }
}

function trackDailyMissionProgress(type, amount, useMaximum = false) {
    refreshDailyState();
    let changed = false;

    getTodayMissions().forEach(mission => {
        if (mission.type !== type || player.claimedDailyMissions.includes(mission.id)) return;
        const current = validNumber(player.dailyMissionProgress[mission.id]);
        const next = Math.min(mission.target, useMaximum ? Math.max(current, amount) : current + amount);
        if (next !== current) {
            player.dailyMissionProgress[mission.id] = next;
            changed = true;
        }
    });

    if (changed) {
        savePlayer();
        renderDailyPanel();
    }
}

function openMissions() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    missionsPanel.hidden = false;
    renderDailyPanel();
}

function closeMissions() {
    missionsPanel.hidden = true;
    menu.hidden = false;
}

function openDailyLogin() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = false;
    renderDailyPanel();
}

function closeDailyLogin() {
    dailyLoginPanel.hidden = true;
    menu.hidden = false;
}

missionsButton.addEventListener("click", openMissions);
closeMissionsButton.addEventListener("click", closeMissions);
dailyLoginButton.addEventListener("click", openDailyLogin);
closeDailyLoginButton.addEventListener("click", closeDailyLogin);
claimDailyLoginButton.addEventListener("click", claimDailyLogin);

// Bolinha vermelha nos atalhos quando há algo para resgatar.
function setRewardBadge(button, count, label, baseLabel) {
    if (!button) return;

    let badge = button.querySelector(".reward-badge");

    if (!badge) {
        badge = document.createElement("span");
        badge.className = "reward-badge";
        badge.setAttribute("aria-hidden", "true");
        button.appendChild(badge);
    }

    badge.hidden = count === 0;
    badge.textContent = label;
    button.classList.toggle("has-reward", count > 0);
    button.setAttribute(
        "aria-label",
        count > 0 ? `${baseLabel} - recompensa disponível!` : baseLabel
    );
}

function updateRewardBadges() {
    refreshDailyState();

    const giftReady = player.lastDailyLoginDate !== getLocalDateKey();

    const missionsReady = getTodayMissions().filter(mission =>
        !player.claimedDailyMissions.includes(mission.id) &&
        validNumber(player.dailyMissionProgress[mission.id]) >= mission.target
    ).length;

    setRewardBadge(missionsButton, missionsReady, String(missionsReady), "Abrir missões diárias");
    setRewardBadge(dailyLoginButton, giftReady ? 1 : 0, "!", "Abrir bônus diário");
}

function renderDailyPanel() {
    if (!dailyMissionList) return;
    refreshDailyState();
    updateRewardBadges();

    const today = getLocalDateKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const continuesStreak = player.lastDailyLoginDate === getLocalDateKey(yesterday);
    const alreadyClaimedLogin = player.lastDailyLoginDate === today;
    const nextStreak = alreadyClaimedLogin
        ? player.dailyLoginStreak
        : continuesStreak ? player.dailyLoginStreak + 1 : 1;
    const loginReward = 5 + Math.min(nextStreak - 1, 6);

    dailyLoginDescription.textContent = alreadyClaimedLogin
        ? "Recompensa de hoje já resgatada. Volte amanhã!"
        : `Resgate ${loginReward} moedas hoje!`;
    dailyLoginStreak.textContent = `🔥 Sequência: ${nextStreak} dia(s)`;
    claimDailyLoginButton.textContent = alreadyClaimedLogin ? "RESGATADO ✓" : `RESGATAR 🪙 ${loginReward}`;
    claimDailyLoginButton.disabled = alreadyClaimedLogin;

    dailyRewardTrack.innerHTML = "";
    const firstRewardDay = Math.max(1, nextStreak - 6);
    for (let index = 0; index < 7; index++) {
        const dayNumber = firstRewardDay + index;
        const claimed = alreadyClaimedLogin
            ? dayNumber <= nextStreak
            : dayNumber < nextStreak;
        const isToday = dayNumber === nextStreak;
        const dayCard = document.createElement("div");
        dayCard.className = `daily-reward-day${claimed ? " claimed" : ""}${isToday ? " today" : ""}`;
        if (isToday) dayCard.setAttribute("aria-current", "date");

        const dayLabel = document.createElement("span");
        dayLabel.className = "daily-reward-day-label";
        dayLabel.textContent = `DIA ${dayNumber}`;
        const coinIcon = document.createElement("span");
        coinIcon.className = "daily-reward-coin";
        coinIcon.textContent = "🪙";
        const amount = document.createElement("span");
        amount.className = "daily-reward-amount";
        amount.textContent = `+${5 + Math.min(dayNumber - 1, 6)}`;
        dayCard.append(dayLabel, coinIcon, amount);

        if (claimed) {
            const check = document.createElement("span");
            check.className = "daily-reward-check";
            check.textContent = "✓";
            dayCard.appendChild(check);
        }

        dailyRewardTrack.appendChild(dayCard);
    }

    dailyMissionList.innerHTML = "";
    getTodayMissions().forEach(mission => {
        const progress = Math.min(mission.target, validNumber(player.dailyMissionProgress[mission.id]));
        const completed = progress >= mission.target;
        const claimed = player.claimedDailyMissions.includes(mission.id);
        const card = document.createElement("article");
        card.className = `daily-mission-card${completed ? " completed" : ""}`;

        const top = document.createElement("div");
        top.className = "daily-mission-top";
        const copy = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = `${mission.emoji} ${mission.title}`;
        const description = document.createElement("p");
        description.textContent = mission.description;
        copy.append(title, description);
        const reward = document.createElement("span");
        reward.className = "daily-mission-reward";
        reward.textContent = `🪙 ${mission.reward}`;
        top.append(copy, reward);

        const progressText = document.createElement("div");
        progressText.className = "daily-mission-progress-text";
        const status = document.createElement("span");
        status.textContent = claimed ? "Recompensa resgatada" : completed ? "Missão concluída!" : "Progresso";
        const count = document.createElement("span");
        count.textContent = `${progress}/${mission.target}`;
        progressText.append(status, count);

        const bar = document.createElement("div");
        bar.className = "daily-mission-progress";
        const fill = document.createElement("div");
        fill.className = "daily-mission-progress-fill";
        fill.style.width = `${(progress / mission.target) * 100}%`;
        bar.appendChild(fill);

        const claimButton = document.createElement("button");
        claimButton.type = "button";
        claimButton.className = "reward-button";
        claimButton.disabled = !completed || claimed;
        claimButton.textContent = claimed ? "RESGATADA ✓" : completed ? `RESGATAR 🪙 ${mission.reward}` : "CONCLUA A MISSÃO";
        claimButton.addEventListener("click", () => claimDailyMission(mission));

        card.append(top, progressText, bar, claimButton);
        dailyMissionList.appendChild(card);
    });
}

function claimDailyLogin() {
    refreshDailyState();
    const today = getLocalDateKey();
    if (player.lastDailyLoginDate === today) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const nextStreak = player.lastDailyLoginDate === getLocalDateKey(yesterday)
        ? player.dailyLoginStreak + 1
        : 1;
    const reward = 5 + Math.min(nextStreak - 1, 6);
    player.lastDailyLoginDate = today;
    player.dailyLoginStreak = nextStreak;
    player.coins += reward;
    savePlayer();
    updateCoinsDisplay();
    renderDailyPanel();
    showToast(`Login diário! +${reward} moedas 🪙`);
}

function claimDailyMission(mission) {
    refreshDailyState();
    if (
        !mission || player.claimedDailyMissions.includes(mission.id) ||
        validNumber(player.dailyMissionProgress[mission.id]) < mission.target
    ) return;

    player.claimedDailyMissions.push(mission.id);
    player.coins += mission.reward;
    savePlayer();
    updateCoinsDisplay();
    renderDailyPanel();
    showToast(`Missão concluída! +${mission.reward} moedas 🪙`);
}

// ========================================
// MENSAGENS
// ========================================

// ========================================
// LOJA
// ========================================

const shopButton = $("shopButton");
const shopPanel = $("shopPanel");
const closeShopButton = $("closeShop");
const shopContent = $("shopContent");
const shopBalance = $("shopBalance");

const SHOP_ITEMS = [
    { type: "shield", name: "Escudo inicial", emoji: "🛡️", price: 60, description: "Começa a próxima partida protegido: aguenta uma batida." },
    { type: "slow", name: "Câmera lenta inicial", emoji: "🐢", price: 40, description: "Começa a próxima partida em câmera lenta." },
    { type: "magnet", name: "Ímã inicial", emoji: "🧲", price: 50, description: "Começa a próxima partida com o ímã de moedas ativo." }
];

const SHOP_UPGRADES = [
    {
        id: "magnet", name: "Ímã duradouro", emoji: "🧲", prices: [150, 300, 600],
        describe: level => `O ímã dura ${8 + level * 2} segundos`
    },
    {
        id: "slow", name: "Câmera lenta longa", emoji: "🐢", prices: [120, 250, 500],
        describe: level => `A câmera lenta dura ${6 + level * 1.5} segundos`
    },
    {
        id: "luck", name: "Sorte de gato", emoji: "🍀", prices: [200, 400, 800],
        describe: level => `Itens aparecem ${40 + level * 8}% das vezes`
    }
];

const MYSTERY_BOX_PRICE = 150;
const DEAL_DISCOUNT = 0.7;

function dealOwned(deal) {
    return deal.type === "skin"
        ? player.unlockedSkins.includes(deal.id)
        : player.unlockedScenarios.includes(deal.id);
}

function dealItem(deal) {
    return deal.type === "skin"
        ? SKINS.find(skin => skin.id === deal.id)
        : SCENARIOS.find(scenario => scenario.id === deal.id);
}

function dealPrice(item) {
    return Math.max(5, Math.round((item.price * DEAL_DISCOUNT) / 5) * 5);
}

// Uma oferta por dia: um item com desconto, sorteado a partir da data.
function getDailyDeal() {
    const today = getLocalDateKey();
    const current = player.dailyDeal;

    if (current && current.date === today && dealItem(current) && (current.bought || !dealOwned(current))) {
        return current;
    }

    const pool = [
        ...SKINS.filter(skin => skin.price && !player.unlockedSkins.includes(skin.id))
            .map(skin => ({ type: "skin", id: skin.id })),
        ...SCENARIOS.filter(scenario => scenario.price && !player.unlockedScenarios.includes(scenario.id))
            .map(scenario => ({ type: "scenario", id: scenario.id }))
    ];

    if (!pool.length) return null;

    const seed = Number(today.replaceAll("-", ""));
    const pick = pool[seed % pool.length];

    player.dailyDeal = { date: today, type: pick.type, id: pick.id, bought: false };
    savePlayer();

    return player.dailyDeal;
}

function timeUntilMidnight() {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const minutes = Math.max(1, Math.floor((midnight - now) / 60000));

    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}min`;
}

function buyDailyDeal() {
    const deal = getDailyDeal();

    if (!deal || deal.bought) return;

    const item = dealItem(deal);
    const price = dealPrice(item);

    if (player.coins < price) {
        showToast(`Você precisa de mais ${price - player.coins} moedas! 🪙`);
        return;
    }

    player.coins -= price;

    if (deal.type === "skin") player.unlockedSkins.push(deal.id);
    else player.unlockedScenarios.push(deal.id);

    deal.bought = true;

    savePlayer();
    updateCoinsDisplay();
    renderSkins();
    renderScenarios();
    renderShop();
    showToast(`${item.name} comprado com desconto! 🎉`);
    vibrate([20, 30, 20]);
}

function buyShopItem(item) {
    if (player.coins < item.price) {
        showToast(`Você precisa de mais ${item.price - player.coins} moedas! 🪙`);
        return;
    }

    player.coins -= item.price;
    player.inventory[item.type]++;

    savePlayer();
    updateCoinsDisplay();
    renderShop();
    showToast(`${item.emoji} ${item.name} guardado! Será usado na próxima partida.`);
}

function buyUpgrade(upgrade) {
    const level = player.upgrades[upgrade.id];

    if (level >= upgrade.prices.length) return;

    const price = upgrade.prices[level];

    if (player.coins < price) {
        showToast(`Você precisa de mais ${price - player.coins} moedas! 🪙`);
        return;
    }

    player.coins -= price;
    player.upgrades[upgrade.id]++;

    savePlayer();
    updateCoinsDisplay();
    renderShop();
    showToast(`${upgrade.emoji} ${upgrade.name} nível ${level + 1}! ${upgrade.describe(level + 1)}.`);
    vibrate([20, 30, 20]);
}

function openMysteryBox() {
    if (player.coins < MYSTERY_BOX_PRICE) {
        showToast(`Você precisa de mais ${MYSTERY_BOX_PRICE - player.coins} moedas! 🪙`);
        return;
    }

    player.coins -= MYSTERY_BOX_PRICE;

    const roll = Math.random();
    let reward;

    if (roll < 0.55) {
        const amount = 40 + Math.floor(Math.random() * 101);

        player.coins += amount;
        reward = { emoji: "🪙", text: `${amount} moedas` };
    } else if (roll < 0.85) {
        const item = SHOP_ITEMS[Math.floor(Math.random() * SHOP_ITEMS.length)];

        player.inventory[item.type]++;
        reward = { emoji: item.emoji, text: `${item.name} (1 unidade)` };
    } else if (roll < 0.93) {
        const pool = SKINS.filter(skin => skin.price && !player.unlockedSkins.includes(skin.id));

        if (pool.length) {
            const skin = pool[Math.floor(Math.random() * pool.length)];

            player.unlockedSkins.push(skin.id);
            reward = { emoji: skin.emoji, text: `Skin ${skin.name}!` };
            renderSkins();
        } else {
            player.coins += 150;
            reward = { emoji: "🪙", text: "150 moedas" };
        }
    } else {
        player.coins += 300;
        reward = { emoji: "💎", text: "Prêmio máximo: 300 moedas!" };
    }

    savePlayer();
    updateCoinsDisplay();
    renderShop(reward);
    vibrate([25, 40, 25, 40, 60]);
}

function makeShopButton(label, onClick, disabled = false) {
    const button = makeElement("button", "shop-buy", label);

    button.type = "button";
    button.disabled = disabled;
    button.addEventListener("click", onClick);

    return button;
}

function makeShopRow(emoji, title, lines, button) {
    const row = makeElement("div", "shop-row");
    const icon = makeElement("div", "shop-icon", emoji);
    const info = makeElement("div", "shop-info");

    info.append(makeElement("strong", "", title));
    lines.forEach(line => info.append(makeElement("small", "", line)));
    row.append(icon, info, button);

    return row;
}

let shopTab = "deals";
let shopPreview = null;
let shopPreviewFrame = null;

function buyCosmetic(item) {
    const key = `${item.slot}:${item.id}`;

    if (player.unlockedCosmetics.includes(key)) return;

    if (player.coins < item.price) {
        showToast(`Você precisa de mais ${item.price - player.coins} moedas! 🪙`);
        return;
    }

    player.coins -= item.price;
    player.unlockedCosmetics.push(key);
    player.equipped[item.slot] = item.id;

    if (shopPreview) shopPreview[item.slot] = item.id;

    savePlayer();
    updateCoinsDisplay();
    renderShop();
    showToast(`${item.emoji} ${item.name} comprado e equipado!`);
    vibrate([20, 30, 20]);
}

function toggleCosmetic(item) {
    const wasEquipped = player.equipped[item.slot] === item.id;

    player.equipped[item.slot] = wasEquipped ? "" : item.id;

    if (shopPreview) shopPreview[item.slot] = player.equipped[item.slot];

    savePlayer();
    renderShop();
}

// Toque no item para ver no gato antes de comprar.
function previewCosmetic(item) {
    if (!shopPreview) shopPreview = { ...player.equipped };

    shopPreview[item.slot] = shopPreview[item.slot] === item.id ? player.equipped[item.slot] : item.id;
    renderShop();
}

function startShopPreview(canvasEl) {
    if (shopPreviewFrame) cancelAnimationFrame(shopPreviewFrame);

    const g = canvasEl.getContext("2d");
    const trail = createTrailState();
    const scale = 1.1;
    let last = null;

    function frame(now) {
        if (!canvasEl.isConnected || shopPanel.hidden || shopTab !== "visual") {
            shopPreviewFrame = null;
            return;
        }

        const dt = last === null ? 16 : Math.min(now - last, 50);

        last = now;

        const W = 320;
        const H = 180;

        g.setTransform(canvasEl.width / W, 0, 0, canvasEl.height / H, 0, 0);

        const scenario = getCurrentScenario();
        const sky = g.createLinearGradient(0, 0, 0, H);

        sky.addColorStop(0, scenario.skyTop);
        sky.addColorStop(1, scenario.skyBottom);
        g.fillStyle = sky;
        g.fillRect(0, 0, W, H);

        const skin = SKINS.find(item => item.id === player.selectedSkin) || SKINS[0];
        const cx = 205;
        const cy = 122 + Math.sin(now / 420) * 4;

        updateTrail(trail, shopPreview.trail, dt, cx - 34 * scale, cy + 6 * scale, 0.11 * (scale / 0.65), scale / 0.65);
        drawTrail(g, trail, shopPreview.trail);
        drawCatCharacter(g, cx, cy, skin, scale, 0, shopPreview);

        shopPreviewFrame = requestAnimationFrame(frame);
    }

    shopPreviewFrame = requestAnimationFrame(frame);
}

function renderShopVisual() {
    if (!shopPreview) shopPreview = { ...player.equipped };

    const card = makeElement("div", "shop-section shop-preview-card");
    const canvasEl = document.createElement("canvas");

    canvasEl.width = 640;
    canvasEl.height = 360;
    canvasEl.className = "shop-preview-canvas";
    canvasEl.setAttribute("aria-label", "Pré-visualização do gato");

    card.append(canvasEl, makeElement("small", "shop-preview-hint", "Toque em um item para ver no gato antes de comprar."));
    shopContent.append(card);
    startShopPreview(canvasEl);

    const addGroup = (title, items) => {
        const section = makeElement("div", "shop-section");

        section.append(makeElement("h3", "", title));

        items.forEach(item => {
            const key = `${item.slot}:${item.id}`;
            const owned = player.unlockedCosmetics.includes(key);
            const equipped = player.equipped[item.slot] === item.id;

            const button = owned
                ? makeShopButton(equipped ? "REMOVER" : "EQUIPAR", () => toggleCosmetic(item))
                : makeShopButton(`🪙 ${item.price}`, () => buyCosmetic(item), player.coins < item.price);

            if (equipped) button.classList.add("equipped");

            const row = makeShopRow(
                item.emoji,
                item.name,
                [owned ? (equipped ? "Equipado ✓" : "Você tem este item") : "Toque para ver no gato"],
                button
            );

            row.classList.add("shop-tryable");

            if (shopPreview[item.slot] === item.id) row.classList.add("previewing");

            row.querySelector(".shop-icon").addEventListener("click", () => previewCosmetic(item));
            row.querySelector(".shop-info").addEventListener("click", () => previewCosmetic(item));
            section.append(row);
        });

        shopContent.append(section);
    };

    addGroup("✨ Rastros", COSMETIC_CATALOG.filter(item => item.slot === "trail"));
    addGroup("🎩 Chapéus", COSMETIC_CATALOG.filter(item => item.slot === "hat"));
    addGroup("🕶️ Óculos", COSMETIC_CATALOG.filter(item => item.slot === "glasses"));
    addGroup("🎀 Laços e coleiras", COSMETIC_CATALOG.filter(item => item.slot === "bow"));
}

function renderShop(reward = null) {
    shopContent.innerHTML = "";
    shopBalance.textContent = `🪙 ${player.coins} moedas`;

    // Prêmio da caixa surpresa.
    if (reward) {
        const reveal = makeElement("div", "shop-reveal");

        reveal.append(
            makeElement("div", "shop-reveal-emoji", reward.emoji),
            makeElement("strong", "", "Você ganhou:"),
            makeElement("span", "", reward.text)
        );
        shopContent.append(reveal);
    }

    // Abas: ofertas e visual do gato.
    const tabs = makeElement("div", "shop-tabs");

    [["deals", "🔥 Ofertas"], ["visual", "🎨 Visual"]].forEach(([id, label]) => {
        const tab = makeElement("button", `shop-tab${shopTab === id ? " active" : ""}`, label);

        tab.type = "button";
        tab.addEventListener("click", () => {
            shopTab = id;
            renderShop();
        });
        tabs.append(tab);
    });

    shopContent.append(tabs);

    if (shopTab === "visual") {
        renderShopVisual();
        return;
    }

    // Oferta do dia.
    const deal = getDailyDeal();

    if (deal) {
        const item = dealItem(deal);
        const price = dealPrice(item);
        const section = makeElement("div", "shop-section");
        const heading = makeElement("h3", "", "🔥 Oferta do dia");

        heading.append(makeElement("span", "shop-timer", `muda em ${timeUntilMidnight()}`));
        section.append(heading);

        const kind = deal.type === "skin" ? "Skin" : "Cenário";
        const button = deal.bought
            ? makeShopButton("COMPRADO ✓", () => {}, true)
            : makeShopButton(`🪙 ${price}`, buyDailyDeal, player.coins < price);

        const row = makeShopRow(
            item.emoji,
            `${kind}: ${item.name}`,
            deal.bought ? ["Você já aproveitou a oferta de hoje."] : [`De 🪙 ${item.price} por 🪙 ${price}`],
            button
        );

        row.classList.add("shop-deal");

        if (!deal.bought) row.append(makeElement("span", "shop-tag", "-30%"));

        section.append(row);
        shopContent.append(section);
    }

    // Itens para a próxima partida.
    const items = makeElement("div", "shop-section");

    items.append(makeElement("h3", "", "🎒 Itens para a próxima partida"));

    SHOP_ITEMS.forEach(item => {
        items.append(makeShopRow(
            item.emoji,
            item.name,
            [item.description, `Você tem: ${player.inventory[item.type]}`],
            makeShopButton(`🪙 ${item.price}`, () => buyShopItem(item), player.coins < item.price)
        ));
    });

    shopContent.append(items);

    // Melhorias permanentes.
    const upgrades = makeElement("div", "shop-section");

    upgrades.append(makeElement("h3", "", "⚡ Melhorias permanentes"));

    SHOP_UPGRADES.forEach(upgrade => {
        const level = player.upgrades[upgrade.id];
        const maxed = level >= upgrade.prices.length;
        const pips = "●".repeat(level) + "○".repeat(upgrade.prices.length - level);
        const price = maxed ? 0 : upgrade.prices[level];
        const next = maxed ? "Nível máximo!" : `Próximo: ${upgrade.describe(level + 1)}`;

        upgrades.append(makeShopRow(
            upgrade.emoji,
            `${upgrade.name}  ${pips}`,
            [upgrade.describe(level), next],
            maxed
                ? makeShopButton("MÁXIMO", () => {}, true)
                : makeShopButton(`🪙 ${price}`, () => buyUpgrade(upgrade), player.coins < price)
        ));
    });

    shopContent.append(upgrades);

    // Caixa surpresa.
    const box = makeElement("div", "shop-section");

    box.append(makeElement("h3", "", "🎁 Caixa surpresa"));
    box.append(makeShopRow(
        "🎁",
        "Caixa surpresa",
        ["Moedas, itens ou até uma skin rara!"],
        makeShopButton(`🪙 ${MYSTERY_BOX_PRICE}`, openMysteryBox, player.coins < MYSTERY_BOX_PRICE)
    ));
    shopContent.append(box);

    // Dica sobre a segunda chance.
    shopContent.append(makeElement("p", "shop-note",
        "💖 Dica: ao perder com 3 pontos ou mais, você pode gastar moedas para continuar a partida."));
}

function openShop() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    missionsPanel.hidden = true;
    shopPanel.hidden = false;

    player.shopSeenDate = getLocalDateKey();
    savePlayer();
    updateShopHints();
    shopPreview = { ...player.equipped };
    renderShop();
}

function closeShop() {
    shopPanel.hidden = true;
    menu.hidden = false;
}

shopButton.addEventListener("click", openShop);
closeShopButton.addEventListener("click", closeShop);

// ========================================
// AJUSTES E BACKUP DO PROGRESSO
// ========================================

const settingsButton = $("settingsButton");
const settingsPanel = $("settingsPanel");
const closeSettingsButton = $("closeSettings");
const vibrationToggle = $("vibrationToggle");
const exportProgressButton = $("exportProgress");
const exportCodeBox = $("exportCode");
const exportActions = $("exportActions");
const copyCodeButton = $("copyCode");
const downloadCodeButton = $("downloadCode");
const importCodeBox = $("importCode");
const importProgressButton = $("importProgress");
const importFileInput = $("importFile");
const importStatus = $("importStatus");

const BACKUP_PREFIX = "FLIPPYCAT1-";

function openSettings() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    missionsPanel.hidden = true;
    settingsPanel.hidden = false;

    exportCodeBox.hidden = true;
    exportActions.hidden = true;
    importStatus.textContent = "";
    updateVibrationToggle();
}

function closeSettings() {
    settingsPanel.hidden = true;
    menu.hidden = false;
}

function updateVibrationToggle() {
    vibrationToggle.textContent = vibrationEnabled ? "Ligada" : "Desligada";
    vibrationToggle.setAttribute("aria-checked", String(vibrationEnabled));
    vibrationToggle.classList.toggle("on", vibrationEnabled);
}

function checksum(text) {
    let hash = 2166136261;

    for (let i = 0; i < text.length; i++) {
        hash ^= text.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
    }

    return (hash >>> 0).toString(16).padStart(8, "0");
}

function buildBackupCode() {
    savePlayer();

    const data = {
        app: "flippy-cat",
        version: 1,
        savedAt: new Date().toISOString(),
        player: JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"),
        settings: {
            music: localStorage.getItem("flippyCatMusicEnabled"),
            vibration: localStorage.getItem("flippyCatVibration")
        }
    };

    const body = btoa(unescape(encodeURIComponent(JSON.stringify(data))));

    return `${BACKUP_PREFIX}${body}-${checksum(body)}`;
}

// Devolve os dados do backup ou lança um erro com a mensagem para o jogador.
function readBackupCode(rawCode) {
    const code = rawCode.replace(/\s+/g, "");

    if (!code.startsWith(BACKUP_PREFIX)) {
        throw new Error("Esse código não parece ser do Flippy Cat.");
    }

    const dash = code.lastIndexOf("-");
    const body = code.slice(BACKUP_PREFIX.length, dash);
    const sum = code.slice(dash + 1);

    if (dash <= BACKUP_PREFIX.length || checksum(body) !== sum) {
        throw new Error("O código está incompleto ou foi alterado. Copie de novo.");
    }

    let data;

    try {
        data = JSON.parse(decodeURIComponent(escape(atob(body))));
    } catch (error) {
        throw new Error("Não consegui ler esse código.");
    }

    if (!data || data.app !== "flippy-cat" || !data.player || typeof data.player !== "object") {
        throw new Error("Esse código não tem um progresso válido.");
    }

    return data;
}

function showBackupCode() {
    exportCodeBox.value = buildBackupCode();
    exportCodeBox.hidden = false;
    exportActions.hidden = false;
    exportCodeBox.focus();
    exportCodeBox.select();
    exportCodeBox.scrollTop = 0;
    showToast("Código gerado! Copie ou baixe e guarde bem.");
}

async function copyBackupCode() {
    try {
        await navigator.clipboard.writeText(exportCodeBox.value);
    } catch (error) {
        exportCodeBox.select();
        document.execCommand("copy");
    }

    showToast("Código copiado! 📋");
}

function downloadBackupCode() {
    const blob = new Blob([exportCodeBox.value], { type: "text/plain" });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "flippy-cat-progresso.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function restoreBackup() {
    importStatus.textContent = "";

    let data;

    try {
        data = readBackupCode(importCodeBox.value);
    } catch (error) {
        importStatus.textContent = "⚠️ " + error.message;
        return;
    }

    const coins = Number(data.player.coins) || 0;
    const record = Number(data.player.record) || 0;

    const ok = window.confirm(
        `Restaurar este progresso?\n\nMoedas: ${coins}\nRecorde: ${record}\n\n` +
        "O progresso atual deste aparelho será substituído."
    );

    if (!ok) return;

    progressLocked = true;

    // Guarda o progresso atual, por segurança, antes de substituir.
    const current = localStorage.getItem(STORAGE_KEY);

    if (current) localStorage.setItem("flippyCatBackupBeforeImport", current);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(data.player));

    const settings = data.settings || {};

    ["music:flippyCatMusicEnabled", "vibration:flippyCatVibration"].forEach(pair => {
        const [name, key] = pair.split(":");

        if (settings[name] === "true" || settings[name] === "false") {
            localStorage.setItem(key, settings[name]);
        }
    });

    importStatus.textContent = "✅ Progresso restaurado! Recarregando...";
    setTimeout(() => location.reload(), 600);
}

settingsButton.addEventListener("click", openSettings);
closeSettingsButton.addEventListener("click", closeSettings);

vibrationToggle.addEventListener("click", () => {
    vibrationEnabled = !vibrationEnabled;
    localStorage.setItem("flippyCatVibration", String(vibrationEnabled));
    updateVibrationToggle();
    vibrate(40);
});

exportProgressButton.addEventListener("click", showBackupCode);
copyCodeButton.addEventListener("click", copyBackupCode);
downloadCodeButton.addEventListener("click", downloadBackupCode);
importProgressButton.addEventListener("click", restoreBackup);

importFileInput.addEventListener("change", () => {
    const file = importFileInput.files[0];

    if (!file) return;

    const reader = new FileReader();

    reader.onload = () => {
        importCodeBox.value = String(reader.result || "").trim();
        importStatus.textContent = "Arquivo carregado. Toque em RESTAURAR.";
    };

    reader.readAsText(file);
    importFileInput.value = "";
});

function showToast(message) {
    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.classList.add("show");

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

function setGameOverLook(on) {
    gameScreen.classList.toggle("is-over", on);
    gameMessage.classList.toggle("game-over", on);
    canvas.classList.toggle("dimmed", on);
}

function hideGameMessage() {
    gameMessage.hidden = true;
    setGameOverLook(false);
}

// Conta de 0 até o valor final (sem animação se o aparelho pede menos movimento).
function animateCount(element, target, prefix = "") {
    const reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced || target <= 0) {
        element.textContent = prefix + target;
        return;
    }

    const duration = Math.min(900, 250 + target * 40);
    const start = performance.now();

    function step(now) {
        const progress = Math.min(1, (now - start) / duration);
        element.textContent = prefix + Math.round(target * (1 - Math.pow(1 - progress, 3)));

        if (progress < 1 && element.isConnected) requestAnimationFrame(step);
    }

    requestAnimationFrame(step);
}

function makeElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;

    return element;
}

// Segunda chance: continua a partida gastando moedas (custo dobra a cada uso).
function getReviveCost() {
    return Math.min(320, 40 * Math.pow(2, revivesThisMatch));
}

function reviveGame() {
    if (state !== "over") return;

    const cost = getReviveCost();

    if (player.coins < cost) {
        showToast(`Você precisa de mais ${cost - player.coins} moedas! 🪙`);
        return;
    }

    player.coins -= cost;
    revivesThisMatch++;
    updateCoinsDisplay();
    savePlayer();

    // Coloca o gato no meio do próximo vão e dá uma proteção temporária.
    const ahead = pipes
        .filter(pipe => pipe.x + PIPE_WIDTH > bird.x - CAT_HALF_WIDTH)
        .sort((a, b) => a.x - b.x)[0];

    bird.y = ahead ? (ahead.top + ahead.bottom) / 2 : GAME_H * 0.45;
    bird.velocity = FLAP_FORCE;
    bird.rotation = 0;
    powerups.invuln = 2200;
    effects = [];

    stopGame();
    hideGameMessage();

    state = "running";
    lastTime = 0;
    physicsAccumulator = 0;
    animationId = requestAnimationFrame(gameLoop);

    showToast("💖 Segunda chance! Boa sorte!");
    vibrate([30, 30, 30]);
}

// Tela de fim de jogo: só os botões recomeçam o jogo ou voltam ao menu.
function showGameOverMessage() {
    gameMessage.innerHTML = "";
    setGameOverLook(true);

    const challenge = gameMode === "challenge" ? getTodayChallenge() : null;
    const challengeDone = challenge ? getChallengeState().done : false;
    const newRecord = !challenge && recordBeatenThisMatch && score > 0;

    const emoji = makeElement("div", "over-emoji", challenge ? (challengeDone ? "🏆" : challenge.emoji) : newRecord ? "🎉" : "😿");
    const title = makeElement("h2", "", challenge ? (challengeDone ? "Desafio concluído!" : challenge.name) : newRecord ? "Novo recorde!" : "Fim de jogo");

    const scoreBox = makeElement("div", "over-score");
    const scoreLabel = makeElement("span", "over-label", "PONTOS");
    const scoreValue = makeElement("strong", "", "0");
    scoreBox.append(scoreLabel, scoreValue);

    const stats = makeElement("div", "over-stats");

    const recordStat = makeElement("div", "over-stat");

    if (challenge) {
        recordStat.append(makeElement("small", "", "META"), makeElement("b", "", `🎯 ${challenge.goal}`));
    } else {
        recordStat.append(makeElement("small", "", "RECORDE"), makeElement("b", "", `🏆 ${player.record}`));
    }

    const coinStat = makeElement("div", "over-stat");
    coinStat.append(makeElement("small", "", "MOEDAS"), makeElement("b", "", `🪙 +${matchCoins}`));

    stats.append(recordStat, coinStat);

    const tip = makeElement("p", "over-tip", challenge
        ? (challengeDone
            ? `Meta cumprida! Melhor de hoje: ${getChallengeState().best} pontos.`
            : `Faltaram ${Math.max(1, challenge.goal - score)} ponto(s) para a meta.`)
        : newRecord
        ? "Você superou seu melhor resultado!"
        : score === 0
            ? "Toque para voar e passe pelos canos!"
            : `Faltaram ${player.record - score + 1} ponto(s) para bater o recorde.`);

    const playAgain = makeElement("button", "play-button", "▶ JOGAR NOVAMENTE");
    playAgain.id = "startButton";
    playAgain.type = "button";
    playAgain.addEventListener("click", event => {
        event.stopPropagation();
        startGame();
    });

    const menuButton = makeElement("button", "over-menu-button", "← VOLTAR AO MENU");
    menuButton.type = "button";
    menuButton.addEventListener("click", event => {
        event.stopPropagation();
        backToMenu();
    });

    gameMessage.append(emoji, title, scoreBox, stats);

    if (missionsButton.classList.contains("has-reward")) {
        gameMessage.append(makeElement("div", "over-reward", "📋 Missão concluída! Resgate no menu."));
    }

    gameMessage.append(tip);

    const reviveCost = getReviveCost();

    if (gameMode === "classic" && score >= 3 && player.coins >= reviveCost) {
        const reviveButton = makeElement("button", "revive-button", `💖 CONTINUAR · 🪙 ${reviveCost}`);
        reviveButton.type = "button";
        reviveButton.addEventListener("click", event => {
            event.stopPropagation();
            reviveGame();
        });
        gameMessage.append(reviveButton);
    }

    gameMessage.append(playAgain, menuButton);
    gameMessage.hidden = false;

    animateCount(scoreValue, score);
}

function showGameMessage(title, description, buttonText) {
    gameMessage.innerHTML = "";
    setGameOverLook(false);

    const heading = document.createElement("h2");
    heading.textContent = title;

    const paragraph = document.createElement("p");
    paragraph.textContent = description;

    const button = document.createElement("button");
    button.id = "startButton";
    button.className = "play-button";
    button.textContent = buttonText;

    button.addEventListener("click", event => {
        event.stopPropagation();
        startGame();
    });

    gameMessage.append(heading, paragraph, button);
    gameMessage.hidden = false;
}

// ========================================
// MENU
// ========================================

function openGame() {
    // O nickname é opcional: sem nome, o jogador entra como "Visitante".
    const nickname = nicknameInput.value.trim() || player.nickname || "Visitante";

    player.nickname = nickname.slice(0, 20);
    savePlayer();

    menu.hidden = true;
    skinsPanel.hidden = true;
    achievementsPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    scenariosPanel.hidden = true;
    gameScreen.hidden = false;

    setMusicMode("game");

    resetGame();
    draw();
}

function backToMenu() {
    setGameOverLook(false);
    stopGame();

    gameScreen.hidden = true;
    menu.hidden = false;

    state = "ready";

    setMusicMode("menu");
}

playButton.addEventListener("click", openGame);
// Durante a partida o botão pausa; fora dela, volta ao menu.
backButton.addEventListener("click", () => {
    if (state === "running") pauseGame();
    else backToMenu();
});

// ========================================
// CONTROLE DE PARTIDAS E DIAS
// ========================================

function registerMatch() {
    const today = getLocalDateKey();

    player.matches++;

    if (player.dailyDate !== today) {
        player.dailyDate = today;
        player.dailyMatches = 0;
    }

    player.dailyMatches++;
    trackDailyMissionProgress("matches", 1);

    if (!player.daysPlayed.includes(today)) {
        player.daysPlayed.push(today);
    }

    savePlayer();
    checkAllAchievements();
}

function registerRecord() {
    if (recordBeatenThisMatch) return;

    recordBeatenThisMatch = true;
    player.recordsBroken++;
    checkAllAchievements();
}

// ========================================
// PREPARAÇÃO DA PARTIDA
// ========================================

function resetGame() {
    setupCanvasResolution();
    stopGame();

    score = 0;
    elapsed = 0;
    pipeTimer = 0;
    pipesUntilSpecial = 0;
    pipes = [];
    zenCoins = [];
    resetPowerups();
    activeMods = getActiveMods();
    currentPipeSpeed = gameMode === "zen" ? ZEN_SPEED : PIPE_SPEED * activeMods.speed;
    player.consecutivePipes = 0;

    bird = {
        x: GAME_W * 0.28,
        y: GAME_H * 0.45,
        velocity: 0,
        rotation: 0
    };

    applyModeHud();
    state = "ready";

    showReadyMessage();

    draw();
}

function resumeGame() {
    if (state !== "paused") return;

    state = "running";
    lastTime = 0;
    physicsAccumulator = 0;
    hideGameMessage();
    animationId = requestAnimationFrame(gameLoop);
}

function pauseGame() {
    if (state !== "running") return;

    state = "paused";
    stopGame();
    draw();

    const zen = getZenState();

    showGameMessage(
        gameMode === "zen" ? "Pausa zen 🧘" : "Pausado ⏸️",
        gameMode === "zen"
            ? `Tempo: ${formatZenTime(Math.floor(elapsed / 1000))} · Moedas de hoje: ${zen.coins}/${ZEN_DAILY_CAP}`
            : "Toque para continuar.",
        "CONTINUAR"
    );

    if (gameMode === "zen") savePlayer();

    const zenMode = gameMode === "zen";
    const menuButton = makeElement("button", "over-menu-button", zenMode ? "🏁 ENCERRAR SESSÃO" : "← VOLTAR AO MENU");
    menuButton.type = "button";
    menuButton.addEventListener("click", event => {
        event.stopPropagation();

        if (zenMode) endZenSession();
        else backToMenu();
    });
    gameMessage.append(menuButton);
}

// Fim de uma sessão Zen: mostra quanto tempo durou e quantas moedas foram coletadas.
function endZenSession() {
    const zen = getZenState();
    const seconds = Math.floor(elapsed / 1000);

    stopGame();
    state = "ready";
    savePlayer();
    updateCoinsDisplay();

    gameMessage.innerHTML = "";
    setGameOverLook(true);

    const stats = makeElement("div", "over-stats");
    const timeStat = makeElement("div", "over-stat");
    const coinStat = makeElement("div", "over-stat");

    timeStat.append(makeElement("small", "", "TEMPO"), makeElement("b", "", `⏱ ${formatZenTime(seconds)}`));
    coinStat.append(makeElement("small", "", "MOEDAS"), makeElement("b", "", `🪙 +${zenSessionCoins}`));
    stats.append(timeStat, coinStat);

    const tip = makeElement("p", "over-tip",
        zen.coins >= ZEN_DAILY_CAP
            ? "Você já pegou todas as moedas do Zen de hoje. Volte amanhã!"
            : `Hoje no Zen: ${zen.coins}/${ZEN_DAILY_CAP} moedas. Tudo já está guardado.`);

    const again = makeElement("button", "play-button", "▶ NOVA SESSÃO");
    again.type = "button";
    again.addEventListener("click", event => {
        event.stopPropagation();
        startGame();
    });

    const menuButton = makeElement("button", "over-menu-button", "← VOLTAR AO MENU");
    menuButton.type = "button";
    menuButton.addEventListener("click", event => {
        event.stopPropagation();
        backToMenu();
    });

    gameMessage.append(
        makeElement("div", "over-emoji", "🧘"),
        makeElement("h2", "", "Sessão encerrada"),
        stats,
        tip,
        again,
        menuButton
    );
    gameMessage.hidden = false;
    vibrate(20);
}

function startGame() {
    if (state === "paused") {
        resumeGame();
        return;
    }

    if (state === "running") return;

    // Evita reiniciar sem querer com toques feitos logo após perder.
    if (state === "over" && performance.now() - gameOverTime < RESTART_DELAY) return;

    if (player.matches > 0 && state === "over") {
        player.restarts++;
    }

    stopGame();

    activeMods = getActiveMods();

    score = 0;
    elapsed = 0;
    pipeTimer = 0;
    pipesUntilSpecial = 0;
    pipes = [];
    zenCoins = [];
    zenTimer = 1200;
    zenSecond = -1;
    zenSessionCoins = 0;
    resetPowerups();
    applyStartingItems();
    currentPipeSpeed = gameMode === "zen" ? ZEN_SPEED : PIPE_SPEED * activeMods.speed;
    player.consecutivePipes = 0;
    recordBeatenThisMatch = false;
    matchCoins = 0;
    revivesThisMatch = 0;

    bird = {
        x: GAME_W * 0.28,
        y: GAME_H * 0.45,
        velocity: gameMode === "zen" ? ZEN_FLAP : FLAP_FORCE,
        rotation: 0
    };

    applyModeHud();

    state = "running";
    lastTime = 0;
    physicsAccumulator = 0;
    hideGameMessage();

    setMusicMode("game");

    // O Zen não conta como partida (nem para conquistas nem para missões).
    if (gameMode !== "zen") registerMatch();

    animationId = requestAnimationFrame(gameLoop);
}

function stopGame() {
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }

    lastTime = 0;
    physicsAccumulator = 0;
}

function flap() {
    if (state !== "running") return;

    bird.velocity = gameMode === "zen" ? ZEN_FLAP : FLAP_FORCE * activeMods.flap;
    playJumpSound();
}

// ========================================
// CONTROLES
// ========================================

gameScreen.addEventListener("pointerdown", event => {
    // Botões (pausa, menu, jogar...) têm a própria ação.
    if (event.target.closest("button")) return;

    event.preventDefault();

    if (state === "ready") {
        startGame();
    } else if (state === "running") {
        flap();
    } else if (state === "paused") {
        resumeGame();
    }
    // Em "over" só os botões da tela de fim de jogo recomeçam ou voltam ao menu.
});

document.addEventListener("keydown", event => {
    if (
        event.code !== "Space" ||
        menu.hidden === false ||
        gameScreen.hidden
    ) {
        return;
    }

    event.preventDefault();

    if (state === "ready") {
        startGame();
    } else if (state === "running") {
        flap();
    } else if (state === "paused") {
        resumeGame();
    }
});

document.addEventListener("visibilitychange", () => {
    if (document.hidden && state === "running") {
        pauseGame();
    }
});

// Garante que nada se perde se o navegador fechar a página no meio da partida.
document.addEventListener("visibilitychange", () => {
    if (document.hidden) savePlayer();
    else {
        updateRewardBadges();
        updateShopHints();
        updateModeBadges();
    }
});

window.addEventListener("pagehide", savePlayer);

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
        toast = `🐢 Câmera lenta por ${Math.round(powerups.slowMax / 100) / 10} segundos!`;
    }

    if (pickup.type === "magnet") {
        powerups.magnetMax = getMagnetDuration();
        powerups.magnet = powerups.magnetMax;
        toast = `🧲 Ímã! Moedas em dobro por ${Math.round(powerups.magnetMax / 100) / 10} segundos.`;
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
    showToast("🛡️ O escudo te salvou!");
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
        gameGoalElement.textContent = done ? `✓ Meta de ${challenge.goal} cumprida` : `Meta: ${challenge.goal} pontos`;
    } else if (gameMode === "zen") {
        gameGoalElement.hidden = false;
        gameGoalElement.textContent = `🪙 ${getZenState().coins}/${ZEN_DAILY_CAP} hoje`;
    } else {
        gameGoalElement.hidden = true;
    }
}

// Ajusta o placar e o rótulo para o modo escolhido.
function applyModeHud() {
    scoreLabelElement.textContent = gameMode === "zen" ? "TEMPO ZEN" : "PONTOS";
    scoreElement.textContent = gameMode === "zen" ? formatZenTime(0) : score;
    updateGoalHud();
}

function showReadyMessage() {
    if (gameMode === "zen") {
        showGameMessage(
            "Modo Zen 🧘",
            `Sem canos e sem pressa: voe, relaxe e colete moedas (até ${ZEN_DAILY_CAP} por dia).`,
            "RELAXAR"
        );
    } else if (gameMode === "challenge") {
        const challenge = getTodayChallenge();
        const state = getChallengeState();
        const status = state.done
            ? "✓ Concluído hoje! Jogue só por diversão."
            : `Recompensa: 🪙 ${challenge.reward}${state.streak > 0 && state.lastDoneDate === localDateKeyOffset(-1) ? " + bônus de sequência" : ""}`;

        showGameMessage(
            `${challenge.emoji} ${challenge.name}`,
            `${challenge.description} Sem power-ups. Meta: ${challenge.goal} pontos. ${status}`,
            "COMEÇAR"
        );
    } else {
        showGameMessage(
            "Pronto para voar? 🐱",
            "Clique no jogo ou pressione ESPAÇO!",
            "COMEÇAR"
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

    showToast(`🏆 Desafio concluído! +${total} moedas${bonus ? ` (sequência de ${state.streak} dias)` : ""}`);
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
            showToast("Limite de moedas do Zen de hoje atingido! Continue só relaxando 🧘");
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

    bird.velocity += GRAVITY * activeMods.gravity * delta;
    bird.y += bird.velocity * delta;

    bird.rotation = Math.min(0.8, Math.max(-0.45, bird.velocity * 1.5));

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

                const closeX = Math.abs(bird.x - coinX) < CAT_HALF_WIDTH + 11;
                const closeY = Math.abs(bird.y - coinY) < CAT_HALF_HEIGHT + 11;

                if (closeX && closeY) {
                    const reward = magnet ? 20 : 10;

                    pipe.coinCollected = true;
                    earnCoin(reward);
                    trackDailyMissionProgress("specialCoins", 1);
                    showToast(`Moeda especial! +${reward} moedas 🪙`);
                    playScoreSound();
                    vibrate(25);
                    burstCoin(coinX, coinY, reward);
                }
            }
        }

        if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
            pipe.passed = true;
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
            Math.abs(bird.x - pickup.x) < CAT_HALF_WIDTH + 12 &&
            Math.abs(bird.y - pickup.y) < CAT_HALF_HEIGHT + 12
        ) {
            pickup.taken = true;
            collectPickup(pickup);
        }
    }

    pickups = pickups.filter(pickup => !pickup.taken && pickup.x > -30);

    if (
        bird.y - CAT_HALF_HEIGHT < 0 ||
        bird.y + CAT_HALF_HEIGHT > GAME_H
    ) {
        if (!absorbHit("bounds")) return;
    }

    for (const pipe of pipes) {
        const overlapsX =
            bird.x + CAT_HALF_WIDTH > pipe.x &&
            bird.x - CAT_HALF_WIDTH < pipe.x + PIPE_WIDTH;

        const hitsPipe =
            bird.y - CAT_HALF_HEIGHT < pipe.top ||
            bird.y + CAT_HALF_HEIGHT > pipe.bottom;

        if (overlapsX && hitsPipe) {
            if (!absorbHit("pipe")) return;
            break;
        }
    }
}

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

function drawCatCharacter(target, x, y, skin, scale = 1, rotation = 0, cosmetics = null) {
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

    target.fillStyle = skin.eye;
    target.beginPath();
    target.ellipse(-28, -22, 6.5, 8, -0.1, 0, Math.PI * 2);
    target.ellipse(-10, -22, 6.5, 8, -0.1, 0, Math.PI * 2);
    target.fill();

    target.fillStyle = "#ffffff";
    target.beginPath();
    target.arc(-30, -25, 2.3, 0, Math.PI * 2);
    target.arc(-12, -25, 2.3, 0, Math.PI * 2);
    target.fill();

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

    target.strokeStyle = skin.dark;
    target.lineWidth = 1.5;
    target.beginPath();
    target.moveTo(-19, -5);
    target.lineTo(-19, -2);
    target.quadraticCurveTo(-23, 1, -25, -2);
    target.moveTo(-19, -2);
    target.quadraticCurveTo(-15, 1, -12, -2);
    target.stroke();

    target.fillStyle = "#ff6f91";
    target.beginPath();
    target.ellipse(-19, 1, 2.3, 3, 0, 0, Math.PI * 2);
    target.fill();

    target.globalAlpha = 0.8;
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

    target.restore();
}

function drawCat() {
    const skin = SKINS.find(item => item.id === player.selectedSkin) || SKINS[0];
    drawCatCharacter(ctx, bird.x, bird.y, skin, 0.65, bird.rotation, player.equipped);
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

        drawCatCharacter(menuFlightCtx, flyX, flyY, skin, catScale, flyRotation, player.equipped);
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

// ========================================
// INICIALIZAÇÃO
// ========================================

createScenarioShop();
loadPlayer();
updateModeUi();
createStars();
resetGame();
requestAnimationFrame(animateMenuFlight);
