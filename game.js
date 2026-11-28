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

// Tamanho lógico do jogo. O canvas em si usa a resolução real da tela
// (setupCanvasResolution), então o desenho fica nítido em qualquer celular.
const GAME_W = 360;
const GAME_H = 520;

function setupCanvasResolution() {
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
    setupCanvasResolution();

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

    musicButton.textContent = musicEnabled ? "🔊" : "🔇";

    const description = musicEnabled
        ? "Desativar música"
        : "Ativar música";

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
        id: "snow", name: "Siamês", emoji: "🐈", points: 0, price: 80,
        body: "#f3e2c0", dark: "#5a3b2b", white: "#fff8ea",
        stripe: "#c9a273", eye: "#2f7bd8", nose: "#8a5547",
        cheek: "#ffb7a6"
    },
    {
        id: "shadow", name: "Sombra", emoji: "🖤", points: 0, price: 100,
        body: "#3a3a4a", dark: "#14141c", white: "#8f8fa6",
        stripe: "#25252f", eye: "#ffd84d", nose: "#e58aa0",
        cheek: "#7a5a8f"
    },
    {
        id: "chocolate", name: "Chocolate", emoji: "🍫", points: 0, price: 120,
        body: "#8a5a3c", dark: "#4a2a18", white: "#f3dcc4",
        stripe: "#6d4128", eye: "#1f4f2a", nose: "#3a1f12",
        cheek: "#e9a38a"
    },
    {
        id: "sky", name: "Azulzinho", emoji: "💙", points: 0, price: 150,
        body: "#6cb8ff", dark: "#1f4e8c", white: "#eaf6ff",
        stripe: "#4a97e6", eye: "#123a7a", nose: "#1f4e8c",
        cheek: "#ffb3c7"
    },
    {
        id: "mint", name: "Menta", emoji: "🍃", points: 0, price: 200,
        body: "#7fe3b5", dark: "#2c7a5a", white: "#f0fff8",
        stripe: "#55c999", eye: "#1d4f6e", nose: "#2c7a5a",
        cheek: "#ffb7b0"
    },
    {
        id: "cotton", name: "Algodão-doce", emoji: "🍬", points: 0, price: 250,
        body: "#ff9ccf", dark: "#a63d78", white: "#fff0f8",
        stripe: "#ec6fb0", eye: "#5a2a8c", nose: "#a63d78",
        cheek: "#ffd0e8"
    },
    {
        id: "ninja", name: "Ninja", emoji: "🥷", points: 0, price: 350,
        body: "#2b2f45", dark: "#0f1220", white: "#e7e9f5",
        stripe: "#4a5070", eye: "#ff4d6d", nose: "#ff4d6d",
        cheek: "#5a5f86"
    },
    {
        id: "galaxy", name: "Galáxia", emoji: "🌌", points: 0, price: 500,
        body: "#5b3fb8", dark: "#1d1250", white: "#e6dcff",
        stripe: "#8d6bff", eye: "#7ff0ff", nose: "#ff8de0",
        cheek: "#ff8de0"
    },
    {
        id: "neon", name: "Neon", emoji: "⚡", points: 0, price: 750,
        body: "#19e6c8", dark: "#0a5c66", white: "#eafffb",
        stripe: "#0fb39c", eye: "#ff2d95", nose: "#ff2d95",
        cheek: "#ff7ac0"
    }
];

// ========================================
// CENÁRIOS
// ========================================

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
    { id: "cat_reflexes", category: "🐾 Habilidade", name: "Reflexos felinos", description: "Fazer exatamente 15 pontos em uma partida.", emoji: "⚡", test: () => state === "over" && score === 15 },
    { id: "almost_impossible", category: "🐾 Habilidade", name: "Quase impossível", description: "Fazer 30 pontos em uma partida.", emoji: "💫", test: () => score >= 30 },
    { id: "survivor", category: "🐾 Habilidade", name: "Sobrevivente", description: "Sobreviver por 2 minutos.", emoji: "⏱️", test: p => p.bestSurvival >= 120000 },

    { id: "faithful_companion", category: "🌙 Dedicação", name: "Companheiro fiel", description: "Jogar em 3 dias diferentes.", emoji: "🌙", test: p => p.daysPlayed.length >= 3 },
    { id: "always_here", category: "🌙 Dedicação", name: "Sempre por aqui", description: "Jogar em 7 dias diferentes.", emoji: "📅", test: p => p.daysPlayed.length >= 7 },
    { id: "cat_lover", category: "🌙 Dedicação", name: "Apaixonado por gatos", description: "Completar 200 partidas.", emoji: "💜", test: p => p.matches >= 200 },
    { id: "marathoner", category: "🌙 Dedicação", name: "Maratonista", description: "Jogar 20 partidas em um dia.", emoji: "🏃", test: p => p.dailyMatches >= 20 },
    { id: "legendary_veteran", category: "🌙 Dedicação", name: "Veterano lendário", description: "Acumular 500 partidas.", emoji: "🏅", test: p => p.matches >= 500 },

    { id: "lucky_cat", category: "✨ Secretas", name: "Sorte de gato", description: "Conseguir exatamente 3 pontos.", emoji: "🍀", secret: true, test: () => state === "over" && score === 3 },
    { id: "magic_number", category: "✨ Secretas", name: "Número mágico", description: "Fazer exatamente 13 pontos.", emoji: "🔮", secret: true, test: () => state === "over" && score === 13 },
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
let gameOverTime = 0;
const RESTART_DELAY = 700;

let scenariosPanel;
let scenariosButton;
let coinsDisplay;

const GRAVITY = 0.00085;
const FLAP_FORCE = -0.32;
const PIPE_SPEED = 0.13;          // velocidade inicial
const PIPE_SPEED_MAX = 0.175;     // velocidade máxima
const PIPE_SPACING = 214;         // distância entre canos (px), constante
const PIPE_WIDTH = 56;
const PIPE_GAP = 155;             // vão inicial
const PIPE_GAP_MIN = 126;         // vão mínimo
const DIFFICULTY_MAX_SCORE = 25;  // pontuação em que a dificuldade chega ao máximo

let currentPipeSpeed = PIPE_SPEED;

// 0 = começo do jogo, 1 = dificuldade máxima.
function getDifficulty() {
    return Math.min(1, score / DIFFICULTY_MAX_SCORE);
}

function getCurrentGap() {
    return Math.round(PIPE_GAP - (PIPE_GAP - PIPE_GAP_MIN) * getDifficulty());
}

function getTargetPipeSpeed() {
    return PIPE_SPEED + (PIPE_SPEED_MAX - PIPE_SPEED) * getDifficulty();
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

function updateCoinsDisplay() {
    if (coinsDisplay) {
        coinsDisplay.textContent = `🪙 ${player.coins} moedas`;
    }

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
    scenariosButton.textContent = "🌍 CENÁRIOS";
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

    scenariosButton.insertAdjacentElement("afterend", coinsDisplay);

    // BOTÃO DE MÚSICA: SOMENTE O EMOJI ABAIXO DO RECORDE.
    musicButton = document.createElement("button");
    musicButton.type = "button";
    musicButton.id = "musicButton";

    musicButton.style.cssText = `
        display: block;
        margin: 7px auto 0;
        padding: 3px 8px;
        border: 0;
        border-radius: 8px;
        background: transparent;
        color: white;
        font-size: 20px;
        line-height: 1.2;
        cursor: pointer;
        transition: transform 0.2s, background 0.2s;
    `;

    musicButton.addEventListener("mouseenter", () => {
        musicButton.style.transform = "scale(1.15)";
        musicButton.style.background = "rgba(166, 107, 255, 0.15)";
    });

    musicButton.addEventListener("mouseleave", () => {
        musicButton.style.transform = "scale(1)";
        musicButton.style.background = "transparent";
    });

    musicButton.addEventListener("click", toggleMusic);

    // Coloca o controle dentro do quadro do recorde, abaixo de "RECORDE".
    const musicSlot = document.getElementById("hudMusicSlot");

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

    drawCatCharacter(previewCtx, 120, 91, skin, 1.05, -0.08);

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

function showToast(message) {
    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.classList.add("show");

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

function setGameOverLook(on) {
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

// Tela de fim de jogo: só os botões recomeçam o jogo ou voltam ao menu.
function showGameOverMessage() {
    gameMessage.innerHTML = "";
    setGameOverLook(true);

    const newRecord = recordBeatenThisMatch && score > 0;

    const emoji = makeElement("div", "over-emoji", newRecord ? "🎉" : "😿");
    const title = makeElement("h2", "", newRecord ? "Novo recorde!" : "Fim de jogo");

    const scoreBox = makeElement("div", "over-score");
    const scoreLabel = makeElement("span", "over-label", "PONTOS");
    const scoreValue = makeElement("strong", "", "0");
    scoreBox.append(scoreLabel, scoreValue);

    const stats = makeElement("div", "over-stats");

    const recordStat = makeElement("div", "over-stat");
    recordStat.append(makeElement("small", "", "RECORDE"), makeElement("b", "", `🏆 ${player.record}`));

    const coinStat = makeElement("div", "over-stat");
    coinStat.append(makeElement("small", "", "MOEDAS"), makeElement("b", "", `🪙 +${matchCoins}`));

    stats.append(recordStat, coinStat);

    const tip = makeElement("p", "over-tip", newRecord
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

    gameMessage.append(tip, playAgain, menuButton);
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
    stopGame();

    gameScreen.hidden = true;
    menu.hidden = false;

    state = "ready";

    setMusicMode("menu");
}

playButton.addEventListener("click", openGame);
backButton.addEventListener("click", backToMenu);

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
    currentPipeSpeed = PIPE_SPEED;
    player.consecutivePipes = 0;

    bird = {
        x: GAME_W * 0.28,
        y: GAME_H * 0.45,
        velocity: 0,
        rotation: 0
    };

    scoreElement.textContent = score;
    state = "ready";

    showGameMessage(
        "Pronto para voar? 🐱",
        "Clique no jogo ou pressione ESPAÇO!",
        "COMEÇAR"
    );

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

    showGameMessage(
        "Pausado ⏸️",
        "Toque para continuar.",
        "CONTINUAR"
    );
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

    score = 0;
    elapsed = 0;
    pipeTimer = 0;
    pipesUntilSpecial = 0;
    pipes = [];
    currentPipeSpeed = PIPE_SPEED;
    player.consecutivePipes = 0;
    recordBeatenThisMatch = false;
    matchCoins = 0;

    bird = {
        x: GAME_W * 0.28,
        y: GAME_H * 0.45,
        velocity: FLAP_FORCE,
        rotation: 0
    };

    scoreElement.textContent = score;

    state = "running";
    lastTime = 0;
    physicsAccumulator = 0;
    hideGameMessage();

    setMusicMode("game");

    registerMatch();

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

    bird.velocity = FLAP_FORCE;
    playJumpSound();
}

// ========================================
// CONTROLES
// ========================================

canvas.addEventListener("pointerdown", event => {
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
    else updateRewardBadges();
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
    const topHeight = minTop + Math.random() * Math.max(1, maxTop - minTop);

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
}

// ========================================
// ATUALIZAÇÃO DA FÍSICA
// ========================================

function update(delta) {
    elapsed += delta;
    pipeTimer += delta;

    bird.velocity += GRAVITY * delta;
    bird.y += bird.velocity * delta;

    bird.rotation = Math.min(0.8, Math.max(-0.45, bird.velocity * 1.5));

    // A velocidade sobe suavemente; o espaçamento entre canos se mantém.
    currentPipeSpeed += (getTargetPipeSpeed() - currentPipeSpeed) * Math.min(1, delta * 0.002);

    if (pipeTimer >= PIPE_SPACING / currentPipeSpeed) {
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
                const coinX = pipe.x + PIPE_WIDTH / 2;
                const closeX = Math.abs(bird.x - coinX) < CAT_HALF_WIDTH + 11;
                const closeY = Math.abs(bird.y - pipe.coinY) < CAT_HALF_HEIGHT + 11;

                if (closeX && closeY) {
                    pipe.coinCollected = true;
                    earnCoin(10);
                    trackDailyMissionProgress("specialCoins", 1);
                    showToast("Moeda especial! +10 moedas 🪙");
                    playScoreSound();
                }
            }
        }

        if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
            pipe.passed = true;
            score++;
            player.consecutivePipes++;
            trackDailyMissionProgress("score", score, true);

            earnCoin();
            playScoreSound();

            scoreElement.textContent = score;

            if (score > player.record) {
                registerRecord();
                player.record = score;

                // Atualização leve; os painéis são redesenhados no fim da partida.
                player.level = Math.floor(player.record / 5) + 1;
                levelElement.textContent = player.level;
                recordElement.textContent = player.record;
            }

            checkAllAchievements();
        }
    }

    pipes = pipes.filter(pipe => pipe.x + PIPE_WIDTH > -10);

    if (
        bird.y - CAT_HALF_HEIGHT < 0 ||
        bird.y + CAT_HALF_HEIGHT > GAME_H
    ) {
        endGame();
        return;
    }

    for (const pipe of pipes) {
        const overlapsX =
            bird.x + CAT_HALF_WIDTH > pipe.x &&
            bird.x - CAT_HALF_WIDTH < pipe.x + PIPE_WIDTH;

        const hitsPipe =
            bird.y - CAT_HALF_HEIGHT < pipe.top ||
            bird.y + CAT_HALF_HEIGHT > pipe.bottom;

        if (overlapsX && hitsPipe) {
            endGame();
            return;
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
                    const type = Math.floor(rng() * 3);
                    const [c1, c2] = palette[Math.floor(rng() * palette.length)];
                    const height = H * (0.1 + rng() * 0.07);
                    const size = 11 + rng() * 8;

                    wrapped(W, x, 30, cx => {
                        if (type === 0) drawLollipop(g, cx, baseY, height, size, c1, c2);
                        else if (type === 1) drawCandyCane(g, cx, baseY, height, c1);
                        else drawGumdrop(g, cx, baseY, size + 2, c1);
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

function renderScenery(t, scenario, W, H, horizon, time, scroll) {
    const layers = SCENERY_DEFS[scenario.decoration] || SCENERY_DEFS.forest;
    const transform = t.getTransform ? t.getTransform() : null;
    const pr = Math.max(1, Math.round(transform ? transform.a : 1));

    const sky = t.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, scenario.skyTop);
    sky.addColorStop(1, scenario.skyBottom);
    t.fillStyle = sky;
    t.fillRect(0, 0, W, H);

    // Em telas muito altas (menu) o cenário mantém proporções agradáveis
    // e fica alinhado ao horizonte; o céu continua acima dele.
    const S = Math.min(H, W * 1.45);
    const sceneHorizon = S - 12;
    const dy = Math.round((horizon - sceneHorizon) * pr) / pr;

    t.save();
    t.translate(0, dy);

    layers.forEach((layer, index) => {
        if (layer.live) {
            layer.live(t, W, S, sceneHorizon, time, scroll);
            return;
        }

        const tile = getSceneryTile(scenario, index, layer, W, S, sceneHorizon, pr);
        const offset = (((scroll * layer.speed) % W) + W) % W;
        const x1 = Math.round(-offset * pr) / pr;
        const x2 = Math.round((W - offset) * pr) / pr;
        const w = tile.canvas.width / pr;
        const h = tile.canvas.height / pr;

        t.drawImage(tile.canvas, x1, tile.y0, w, h);
        t.drawImage(tile.canvas, x2, tile.y0, w, h);
    });

    t.restore();
}

function drawBackground() {
    const scenario = getCurrentScenario();
    const horizon = GAME_H - 12;

    renderScenery(ctx, scenario, GAME_W, GAME_H, horizon, elapsed, elapsed * 0.025);

    ctx.fillStyle = scenario.ground;
    ctx.fillRect(0, horizon, GAME_W, 12);

    ctx.fillStyle = scenario.groundLine;
    ctx.fillRect(0, horizon, GAME_W, 3);
}

function drawPipe(pipe) {
        const scenario = getCurrentScenario();
    const bottomY = pipe.bottom;
    const bottomHeight = GAME_H - bottomY;

    ctx.fillStyle = scenario.pipe;
    ctx.strokeStyle = scenario.pipeLight;
    ctx.lineWidth = 3;

    ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.top - 12);
    ctx.strokeRect(pipe.x, -3, PIPE_WIDTH, pipe.top - 9);

    ctx.fillStyle = scenario.pipeLight;
    ctx.fillRect(pipe.x - 5, pipe.top - 16, PIPE_WIDTH + 10, 16);
    ctx.strokeRect(pipe.x - 5, pipe.top - 16, PIPE_WIDTH + 10, 16);

    ctx.fillStyle = scenario.pipe;
    ctx.fillRect(pipe.x, bottomY + 12, PIPE_WIDTH, bottomHeight);
    ctx.strokeRect(pipe.x, bottomY + 12, PIPE_WIDTH, bottomHeight);

    ctx.fillStyle = scenario.pipeLight;
    ctx.fillRect(pipe.x - 5, bottomY, PIPE_WIDTH + 10, 16);
    ctx.strokeRect(pipe.x - 5, bottomY, PIPE_WIDTH + 10, 16);

    ctx.fillStyle = "rgba(255,255,255,.45)";
    ctx.fillRect(pipe.x + 9, 0, 4, Math.max(0, pipe.top - 20));
    ctx.fillRect(pipe.x + 9, bottomY + 20, 4, Math.max(0, bottomHeight - 20));

    if (pipe.special && !pipe.coinCollected) {
        const coinX = pipe.x + PIPE_WIDTH / 2;
        const coinY = (pipe.top + pipe.bottom) / 2;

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

function drawCatCharacter(target, x, y, skin, scale = 1, rotation = 0) {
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

    target.restore();
}

function drawCat() {
    const skin = SKINS.find(item => item.id === player.selectedSkin) || SKINS[0];
    drawCatCharacter(ctx, bird.x, bird.y, skin, 0.65, bird.rotation);
}

let menuFlightTime = 0;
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
        drawCatCharacter(menuFlightCtx, flyX, flyY, skin, 1, flyRotation);
    }

    requestAnimationFrame(animateMenuFlight);
}

function draw() {
    ctx.clearRect(0, 0, GAME_W, GAME_H);
    drawBackground();

    for (const pipe of pipes) {
        drawPipe(pipe);
    }

    drawCat();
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

    player.bestSurvival = Math.max(player.bestSurvival, elapsed);

    if (score > player.record) {
        registerRecord();
        player.record = score;
    }

    savePlayer();
    updateProgress();
    checkAllAchievements();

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
createStars();
resetGame();
requestAnimationFrame(animateMenuFlight);
