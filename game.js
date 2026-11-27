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
        price: 100,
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
        price: 200,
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
        price: 300,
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
        price: 500,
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
    { id: "sky_legend", category: "🏆 Pontuação", name: "Lenda dos céus", description: "Fazer 100 pontos em uma partida.", emoji: "👑", test: p => p.record >= 100 },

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
    { id: "cat_reflexes", category: "🐾 Habilidade", name: "Reflexos felinos", description: "Fazer exatamente 15 pontos em uma partida.", emoji: "⚡", test: () => score === 15 },
    { id: "almost_impossible", category: "🐾 Habilidade", name: "Quase impossível", description: "Fazer 30 pontos em uma partida.", emoji: "💫", test: () => score >= 30 },
    { id: "survivor", category: "🐾 Habilidade", name: "Sobrevivente", description: "Sobreviver por 2 minutos.", emoji: "⏱️", test: p => p.bestSurvival >= 120000 },

    { id: "faithful_companion", category: "🌙 Dedicação", name: "Companheiro fiel", description: "Jogar em 3 dias diferentes.", emoji: "🌙", test: p => p.daysPlayed.length >= 3 },
    { id: "always_here", category: "🌙 Dedicação", name: "Sempre por aqui", description: "Jogar em 7 dias diferentes.", emoji: "📅", test: p => p.daysPlayed.length >= 7 },
    { id: "cat_lover", category: "🌙 Dedicação", name: "Apaixonado por gatos", description: "Completar 200 partidas.", emoji: "💜", test: p => p.matches >= 200 },
    { id: "marathoner", category: "🌙 Dedicação", name: "Maratonista", description: "Jogar 20 partidas em um dia.", emoji: "🏃", test: p => p.dailyMatches >= 20 },
    { id: "legendary_veteran", category: "🌙 Dedicação", name: "Veterano lendário", description: "Acumular 500 partidas.", emoji: "🏅", test: p => p.matches >= 500 },

    { id: "lucky_cat", category: "✨ Secretas", name: "Sorte de gato", description: "Conseguir exatamente 3 pontos.", emoji: "🍀", secret: true, test: () => false },
    { id: "magic_number", category: "✨ Secretas", name: "Número mágico", description: "Fazer exatamente 13 pontos.", emoji: "🔮", secret: true, test: () => score === 13 },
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
let elapsed = 0;
let pipeTimer = 0;
let pipesUntilSpecial = 0;
let toastTimer = null;
let recordBeatenThisMatch = false;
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

    if (!selectedSkin || player.record < selectedSkin.points) {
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

function unlockedSkinCount() {
    return SKINS.filter(skin => player.record >= skin.points).length;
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

function renderSkins() {
    skinSelector.innerHTML = "";

    SKINS.forEach(skin => {
        const unlocked = player.record >= skin.points;
        const selected = player.selectedSkin === skin.id;

        const button = document.createElement("button");
        button.type = "button";
        button.className = "skin-option";

        if (selected) button.classList.add("selected");
        if (!unlocked) button.classList.add("locked");

        const emoji = document.createElement("span");
        emoji.className = "skin-emoji";
        emoji.textContent = unlocked ? skin.emoji : "🔒";

        const name = document.createElement("span");
        name.className = "skin-name";
        name.textContent = skin.name;

        const status = document.createElement("small");
        status.className = "skin-status";

        status.textContent = !unlocked
            ? `${skin.points} pontos`
            : selected ? "✓ Equipada" : "Disponível";

        button.append(emoji, name, status);
        button.addEventListener("click", () => showSkinPreview(skin.id));
        skinSelector.appendChild(button);
    });
}

// ========================================
// PRÉVIA DAS SKINS
// ========================================

function showSkinPreview(skinId) {
    const skin = SKINS.find(item => item.id === skinId);
    if (!skin) return;

    previewSkinId = skinId;

    const unlocked = player.record >= skin.points;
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

    if (!unlocked) {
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
            `Skin disponível! Desbloqueada com ${skin.points} pontos.`;
        equipSkinButton.textContent = "EQUIPAR";
        equipSkinButton.disabled = false;
    }

    renderSkins();
}

equipSkinButton.addEventListener("click", () => {
    if (!previewSkinId) return;

    const skin = SKINS.find(item => item.id === previewSkinId);
    if (!skin || player.record < skin.points) return;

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

function renderDailyPanel() {
    if (!dailyMissionList) return;
    refreshDailyState();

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

function showGameMessage(title, description, buttonText) {
    gameMessage.innerHTML = "";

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
    const nickname = nicknameInput.value.trim();

    if (!nickname) {
        showToast("Escolha seu nickname antes de jogar!");
        nicknameInput.focus();
        return;
    }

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
    stopGame();

    score = 0;
    elapsed = 0;
    pipeTimer = 0;
    pipesUntilSpecial = 0;
    pipes = [];
    currentPipeSpeed = PIPE_SPEED;
    player.consecutivePipes = 0;

    bird = {
        x: canvas.width * 0.28,
        y: canvas.height * 0.45,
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
    gameMessage.hidden = true;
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

    bird = {
        x: canvas.width * 0.28,
        y: canvas.height * 0.45,
        velocity: FLAP_FORCE,
        rotation: 0
    };

    scoreElement.textContent = score;

    state = "running";
    lastTime = 0;
    gameMessage.hidden = true;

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
    } else if (state === "over") {
        if (performance.now() - gameOverTime >= RESTART_DELAY) resetGame();
    }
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
    const maxTop = canvas.height - gap - margin - (isSpecial ? moveAmplitude : 0);
    const topHeight = minTop + Math.random() * Math.max(1, maxTop - minTop);

    if (isSpecial) {
        pipesUntilSpecial = 2 + Math.floor(Math.random() * 3);
    } else if (pipesUntilSpecial > 0) {
        pipesUntilSpecial--;
    }

    const pipe = {
        x: canvas.width + 10,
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

            if (score === 3) {
                const luckyAchievement = ACHIEVEMENTS.find(
                    achievement => achievement.id === "lucky_cat"
                );

                if (luckyAchievement) {
                    unlockAchievement(luckyAchievement);
                }
            }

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
        bird.y + CAT_HALF_HEIGHT > canvas.height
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

// Cenários sem animação própria: a decoração é desenhada uma vez e reaproveitada.
const STATIC_SCENERY = new Set(["candy", "city", "volcano"]);
const sceneryCache = {};

function getSceneryTile(scenario, drawDecorations) {
    if (!STATIC_SCENERY.has(scenario.decoration)) return null;

    const key = `${scenario.id}-${canvas.width}x${canvas.height}`;

    if (!sceneryCache[key]) {
        const tile = document.createElement("canvas");
        tile.width = canvas.width;
        tile.height = canvas.height;

        // Desenha a decoração sozinha no canvas principal e copia o resultado.
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        drawDecorations();
        tile.getContext("2d").drawImage(canvas, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();

        sceneryCache[key] = tile;
    }

    return sceneryCache[key];
}

function drawBackground() {
    const scenario = getCurrentScenario();

    // Monta o cache antes de pintar o céu, para não apagar nada.
    const sceneryTile = getSceneryTile(scenario, () => {
        if (scenario.decoration === "candy") drawCandyDecorations();
        else if (scenario.decoration === "city") drawCityDecorations();
        else if (scenario.decoration === "volcano") drawVolcanoDecorations();
    });

    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, scenario.skyTop);
    gradient.addColorStop(1, scenario.skyBottom);

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawDecorations = () => {
        if (scenario.decoration === "space") {
            drawSpaceDecorations();
        } else if (scenario.decoration === "forest") {
            drawForestDecorations();
        } else if (scenario.decoration === "candy") {
            drawCandyDecorations();
        } else if (scenario.decoration === "city") {
            drawCityDecorations();
        } else if (scenario.decoration === "volcano") {
            drawVolcanoDecorations();
        }
    };

    const scrolling = state === "running" || state === "over";
    const sceneryOffset = scrolling
        ? (elapsed * 0.025) % canvas.width
        : 0;

    if (sceneryTile) {
        ctx.drawImage(sceneryTile, -sceneryOffset, 0);
        ctx.drawImage(sceneryTile, canvas.width - sceneryOffset, 0);
    } else {
        ctx.save();
        ctx.translate(-sceneryOffset, 0);
        drawDecorations();
        ctx.translate(canvas.width, 0);
        drawDecorations();
        ctx.restore();
    }

    ctx.fillStyle = scenario.ground;
    ctx.fillRect(0, canvas.height - 12, canvas.width, 12);

    ctx.fillStyle = scenario.groundLine;
    ctx.fillRect(0, canvas.height - 12, canvas.width, 3);
}

function drawStars() {
    for (let i = 0; i < 30; i++) {
        const x = (i * 97 + 25) % canvas.width;
        const y = (i * 67 + 18) % (canvas.height - 25);

        ctx.globalAlpha = 0.35 + Math.sin(elapsed / 350 + i) * 0.2;
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

function drawSpaceDecorations() {
    drawStars();

    const planetX = canvas.width * 0.78;
    const planetY = canvas.height * 0.22;
    const glow = ctx.createRadialGradient(planetX, planetY, 10, planetX, planetY, 62);
    glow.addColorStop(0, "rgba(211,178,255,.3)");
    glow.addColorStop(1, "rgba(142,91,218,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(planetX, planetY, 62, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(planetX, planetY);
    ctx.rotate(-0.25);
    ctx.strokeStyle = "rgba(210,175,255,.7)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 0, 37, 12, 0, 0, Math.PI * 2);
    ctx.stroke();

    const planet = ctx.createRadialGradient(-9, -10, 2, 0, 0, 25);
    planet.addColorStop(0, "#fff6ff");
    planet.addColorStop(1, "#ad88df");
    ctx.fillStyle = planet;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(112,76,157,.35)";
    ctx.beginPath();
    ctx.arc(-8, -7, 6, 0, Math.PI * 2);
    ctx.arc(10, 8, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

function drawForestDecorations() {
    const y = canvas.height - 12;

    ctx.fillStyle = "#103c2e";
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(72, y - 40, 145, y - 13);
    ctx.quadraticCurveTo(252, y - 55, canvas.width, y - 18);
    ctx.lineTo(canvas.width, y);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 6; i++) {
        const x = i * 76 - 24;
        const height = 82 + (i % 3) * 18;
        const width = 68 + (i % 2) * 10;

        const leaves = ctx.createLinearGradient(x, y - height, x + width, y);
        leaves.addColorStop(0, i % 2 ? "#398958" : "#2e7d50");
        leaves.addColorStop(1, i % 2 ? "#145335" : "#10472f");
        ctx.fillStyle = leaves;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + width / 2, y - height);
        ctx.lineTo(x + width, y);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "#4b3522";
        ctx.fillRect(x + width * 0.43, y - 31, 9, 31);

        ctx.fillStyle = i % 2 ? "#54a968" : "#45975d";
        ctx.beginPath();
        ctx.moveTo(x + 9, y - 18);
        ctx.lineTo(x + width / 2, y - height + 22);
        ctx.lineTo(x + width - 8, y - 18);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(194,255,161,.8)";
        ctx.beginPath();
        ctx.arc(x + width * 0.34, y - height * 0.64, 3, 0, Math.PI * 2);
        ctx.arc(x + width * 0.68, y - height * 0.42, 2.5, 0, Math.PI * 2);
        ctx.fill();
    }

    drawCloud(55, 100, 0.62);
    drawCloud(250, 175, 0.52);

    for (let i = 0; i < 7; i++) {
        const x = (i * 59 + 28) % canvas.width;
        const fy = 180 + ((i * 43) % 150) + Math.sin(elapsed / 500 + i) * 5;
        ctx.fillStyle = "rgba(205,255,123,.75)";
        ctx.shadowColor = "#baff78";
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.arc(x, fy, 2, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.shadowBlur = 0;
}

function drawCandyDecorations() {
    drawCloud(55, 100, 0.8);
    drawCloud(260, 170, 0.7);
    drawCloud(145, 300, 0.55);

    const hill = ctx.createLinearGradient(0, canvas.height - 118, 0, canvas.height - 12);
    hill.addColorStop(0, "#ed8bc5");
    hill.addColorStop(1, "#a54fc0");
    ctx.fillStyle = hill;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height - 12);
    ctx.lineTo(0, canvas.height - 75);
    ctx.quadraticCurveTo(90, canvas.height - 145, 175, canvas.height - 72);
    ctx.quadraticCurveTo(270, canvas.height - 128, canvas.width, canvas.height - 65);
    ctx.lineTo(canvas.width, canvas.height - 12);
    ctx.closePath();
    ctx.fill();

    const drawLollipop = (x, y, color, scale) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.strokeStyle = "#ffe7f5";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 8);
        ctx.lineTo(5, 37);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff1fa";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 9, -0.8, 1.8);
        ctx.stroke();
        ctx.restore();
    };

    drawLollipop(36, canvas.height - 91, "#ff709d", 0.8);
    drawLollipop(315, canvas.height - 100, "#ffc94f", 0.72);

    ctx.fillStyle = "#ffefad";

    for (let i = 0; i < 8; i++) {
        const x = (i * 53 + 20) % canvas.width;
        const y = (i * 71 + 40) % (canvas.height - 50);

        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
    }
}

function drawCityDecorations() {
    const baseY = canvas.height - 12;
    const sunset = ctx.createRadialGradient(canvas.width * 0.74, 145, 6, canvas.width * 0.74, 145, 90);
    sunset.addColorStop(0, "rgba(255,209,139,.8)");
    sunset.addColorStop(1, "rgba(255,166,111,0)");
    ctx.fillStyle = sunset;
    ctx.beginPath();
    ctx.arc(canvas.width * 0.74, 145, 90, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#ffd493";
    ctx.beginPath();
    ctx.arc(canvas.width * 0.74, 145, 22, 0, Math.PI * 2);
    ctx.fill();

    // Silhuetas distantes dão profundidade antes dos prédios iluminados.
    for (let i = 0; i < 9; i++) {
        const x = i * 45 - 12;
        const width = 34 + (i % 2) * 8;
        const height = 42 + (i % 4) * 17;
        ctx.fillStyle = "rgba(28,39,70,.62)";
        ctx.fillRect(x, baseY - height, width, height);
    }

    for (let i = 0; i < 7; i++) {
        const width = 35 + (i % 3) * 12;
        const height = 65 + (i % 4) * 22;
        const x = i * 55 - 8;

        ctx.fillStyle = i % 2 === 0 ? "#18223d" : "#202c4d";
        ctx.fillRect(x, baseY - height, width, height);

        ctx.fillStyle = "#f5d68a";

        for (let row = 0; row < 4; row++) {
            for (let col = 0; col < 2; col++) {
                ctx.globalAlpha = 0.4 + ((i + row + col) % 2) * 0.5;
                ctx.fillRect(
                    x + 8 + col * 15,
                    baseY - height + 12 + row * 17,
                    5,
                    7
                );
            }
        }
    }

    ctx.globalAlpha = 1;
}

function drawVolcanoDecorations() {
    const baseY = canvas.height - 12;

    const eruptionGlow = ctx.createRadialGradient(215, baseY - 145, 2, 215, baseY - 145, 95);
    eruptionGlow.addColorStop(0, "rgba(255,121,47,.48)");
    eruptionGlow.addColorStop(1, "rgba(255,73,34,0)");
    ctx.fillStyle = eruptionGlow;
    ctx.beginPath();
    ctx.arc(215, baseY - 145, 95, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#39171c";
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.lineTo(70, baseY - 115);
    ctx.lineTo(145, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#542026";
    ctx.beginPath();
    ctx.moveTo(110, baseY);
    ctx.lineTo(215, baseY - 155);
    ctx.lineTo(320, baseY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ff7b38";
    ctx.beginPath();
    ctx.arc(215, baseY - 145, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#ff653b";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(215, baseY - 136);
    ctx.lineTo(206, baseY - 100);
    ctx.lineTo(218, baseY - 78);
    ctx.moveTo(121, baseY - 42);
    ctx.lineTo(135, baseY - 62);
    ctx.lineTo(130, baseY - 78);
    ctx.stroke();

    ctx.fillStyle = "rgba(66,48,55,.72)";
    ctx.beginPath();
    ctx.arc(199, baseY - 190, 15, 0, Math.PI * 2);
    ctx.arc(217, baseY - 205, 20, 0, Math.PI * 2);
    ctx.arc(237, baseY - 190, 14, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 12; i++) {
        const x = (i * 47 + 20) % canvas.width;
        const y = (i * 61 + 30) % (canvas.height - 65);

        ctx.globalAlpha = 0.5;
        ctx.fillStyle = "#ffb15c";
        ctx.beginPath();
        ctx.arc(x, y, 2, 0, Math.PI * 2);
        ctx.fill();
    }

    ctx.globalAlpha = 1;
}

function drawCloud(x, y, scale) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);

    ctx.fillStyle = "rgba(255,255,255,.35)";
    ctx.beginPath();
    ctx.arc(-15, 0, 12, 0, Math.PI * 2);
    ctx.arc(0, -8, 16, 0, Math.PI * 2);
    ctx.arc(16, 0, 12, 0, Math.PI * 2);
    ctx.rect(-15, -2, 31, 14);
    ctx.fill();

    ctx.restore();
}

function drawPipe(pipe) {
        const scenario = getCurrentScenario();
    const bottomY = pipe.bottom;
    const bottomHeight = canvas.height - bottomY;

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

function drawMenuCloud(target, x, y, scale, color = "rgba(255,255,255,.42)") {
    target.save();
    target.translate(x, y);
    target.scale(scale, scale);
    target.fillStyle = color;
    target.beginPath();
    target.arc(-22, 3, 16, 0, Math.PI * 2);
    target.arc(-3, -8, 22, 0, Math.PI * 2);
    target.arc(20, 1, 17, 0, Math.PI * 2);
    target.rect(-25, -3, 48, 21);
    target.fill();
    target.restore();
}

function drawMenuLobbyBackground(target, width, height, scenario, time, offset) {
    const sky = target.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, scenario.skyTop);
    sky.addColorStop(1, scenario.skyBottom);
    target.fillStyle = sky;
    target.fillRect(0, 0, width, height);

    const horizon = height * 0.82;
    const drift = offset;

    if (scenario.decoration === "forest") {
        const sun = target.createRadialGradient(width * .72, height * .3, 2, width * .72, height * .3, height * .45);
        sun.addColorStop(0, "rgba(157,255,183,.22)");
        sun.addColorStop(1, "rgba(86,213,147,0)");
        target.fillStyle = sun;
        target.fillRect(0, 0, width, height);

        for (let layer = 0; layer < 2; layer++) {
            const spacing = Math.max(72, height * (layer ? .2 : .25));
            const count = Math.ceil(width / spacing) + 7;
            const baseY = horizon + layer * height * .035;
            const speed = layer ? .9 : .48;
            const phase = (offset * speed) % (spacing * 3);
            for (let i = 0; i < count; i++) {
                const x = i * spacing - phase - spacing * 2;
                const treeH = height * (.15 + ((i * 37 + layer * 19) % 7) * .018);
                const treeW = spacing * .82;
                const green = layer ? ["#145239", "#1a6945", "#1c754b"][i % 3] : ["#103d31", "#15513a", "#19583d"][i % 3];
                target.fillStyle = green;
                target.beginPath();
                target.moveTo(x, baseY);
                target.lineTo(x + treeW / 2, baseY - treeH);
                target.lineTo(x + treeW, baseY);
                target.closePath();
                target.fill();

                if (layer) {
                    target.fillStyle = "#4b3522";
                    target.fillRect(x + treeW * .46, baseY - height * .035, treeW * .08, height * .04);
                    target.fillStyle = "rgba(183,255,150,.55)";
                    target.beginPath();
                    target.arc(x + treeW * .35, baseY - treeH * .58, Math.max(1.5, height * .003), 0, Math.PI * 2);
                    target.fill();
                }
            }
        }

        for (let i = 0; i < 7; i++) {
            const x = ((i * width / 6 - offset * .24) % width + width) % width;
            const y = height * (.17 + (i % 3) * .09);
            const size = .42 + (i % 2) * .12;
            drawMenuCloud(target, x, y, size, "rgba(226,255,238,.28)");
            if (x < 90) drawMenuCloud(target, x + width, y, size, "rgba(226,255,238,.28)");
            if (x > width - 90) drawMenuCloud(target, x - width, y, size, "rgba(226,255,238,.28)");
        }

        for (let i = 0; i < 20; i++) {
            const x = (i * 193 + 47) % width;
            const y = height * (.32 + ((i * 29) % 40) / 100) + Math.sin(time / 800 + i) * 5;
            target.fillStyle = "rgba(212,255,128,.8)";
            target.shadowColor = "#baff78";
            target.shadowBlur = 10;
            target.beginPath();
            target.arc(x, y, Math.max(1.5, height * .002), 0, Math.PI * 2);
            target.fill();
        }
        target.shadowBlur = 0;
    } else if (scenario.decoration === "space") {
        for (let i = 0; i < 100; i++) {
            const x = ((i * 193 + 29 - drift * .58) % width + width) % width;
            const y = ((i * 137 + 17) % Math.max(height * .9, 1));
            const radius = i % 9 === 0 ? 2.3 : 1.2;
            target.globalAlpha = .35 + (Math.sin(time / 900 + i) + 1) * .28;
            target.fillStyle = i % 8 === 0 ? "#d8bdff" : "#ffffff";
            target.beginPath();
            target.arc(x, y, radius, 0, Math.PI * 2);
            target.fill();
        }
        target.globalAlpha = 1;

        const px = width * .72 + Math.sin(time / 9000) * width * .012;
        const py = height * .24;
        const glow = target.createRadialGradient(px, py, 4, px, py, height * .22);
        glow.addColorStop(0, "rgba(201,166,255,.34)");
        glow.addColorStop(1, "rgba(118,70,190,0)");
        target.fillStyle = glow;
        target.fillRect(px - height * .22, py - height * .22, height * .44, height * .44);
        target.save();
        target.translate(px, py);
        target.rotate(-.24);
        target.strokeStyle = "rgba(220,194,255,.72)";
        target.lineWidth = Math.max(2, height * .006);
        target.beginPath();
        target.ellipse(0, 0, height * .085, height * .028, 0, 0, Math.PI * 2);
        target.stroke();
        const moon = target.createRadialGradient(-height * .025, -height * .035, 1, 0, 0, height * .06);
        moon.addColorStop(0, "#fff7ff");
        moon.addColorStop(1, "#aa83d8");
        target.fillStyle = moon;
        target.beginPath();
        target.arc(0, 0, height * .06, 0, Math.PI * 2);
        target.fill();
        target.restore();
    } else if (scenario.decoration === "candy") {
        for (let i = 0; i < 8; i++) {
            const x = ((i * width / 8 - offset * .48) % width + width) % width;
            const y = height * (.13 + (i % 3) * .12);
            const size = .58 + (i % 2) * .12;
            drawMenuCloud(target, x, y, size, "rgba(255,255,255,.62)");
            if (x < 110) drawMenuCloud(target, x + width, y, size, "rgba(255,255,255,.62)");
            if (x > width - 110) drawMenuCloud(target, x - width, y, size, "rgba(255,255,255,.62)");
        }
        const hill = target.createLinearGradient(0, horizon - height * .12, 0, height);
        hill.addColorStop(0, "#f18bc7");
        hill.addColorStop(1, "#8848b1");
        target.fillStyle = hill;
        target.beginPath();
        target.moveTo(0, horizon);
        target.quadraticCurveTo(width * .16, horizon - height * .16, width * .34, horizon - height * .02);
        target.quadraticCurveTo(width * .65, horizon - height * .2, width, horizon - height * .04);
        target.lineTo(width, height);
        target.lineTo(0, height);
        target.closePath();
        target.fill();

        const candySpacing = Math.max(150, height * .2);
        const candyPhase = (offset * .62) % (candySpacing * 3);
        for (let i = 0; i < Math.ceil(width / candySpacing) + 7; i++) {
            const x = i * candySpacing - candyPhase - candySpacing * 2;
            const y = horizon - height * (.08 + (i % 3) * .035);
            const r = height * (.02 + (i % 3) * .003);
            target.strokeStyle = "#fff0f8";
            target.lineWidth = Math.max(3, height * .009);
            target.beginPath();
            target.moveTo(x, y + r * .45);
            target.lineTo(x + r * .12, y + r * 2.3);
            target.stroke();
            target.fillStyle = ["#ff669e", "#ffc84c", "#8ce5df"][i % 3];
            target.beginPath();
            target.arc(x, y, r, 0, Math.PI * 2);
            target.fill();
            target.strokeStyle = "rgba(255,255,255,.8)";
            target.lineWidth = Math.max(2, height * .005);
            target.beginPath();
            target.arc(x, y, r * .56, -.8, 1.8);
            target.stroke();
        }
        target.fillStyle = "rgba(255,250,197,.85)";
        for (let i = 0; i < 34; i++) {
            const x = (i * 173 + 22) % width;
            const y = (i * 109 + 34) % (height * .78);
            target.beginPath();
            target.arc(x, y, i % 4 === 0 ? 2.2 : 1.2, 0, Math.PI * 2);
            target.fill();
        }
    } else if (scenario.decoration === "city") {
        const sunX = width * .73;
        const sunY = height * .25;
        const glow = target.createRadialGradient(sunX, sunY, 2, sunX, sunY, height * .23);
        glow.addColorStop(0, "rgba(255,214,151,.65)");
        glow.addColorStop(1, "rgba(255,144,115,0)");
        target.fillStyle = glow;
        target.fillRect(sunX - height * .23, sunY - height * .23, height * .46, height * .46);
        target.fillStyle = "#ffe0a2";
        target.beginPath();
        target.arc(sunX, sunY, height * .04, 0, Math.PI * 2);
        target.fill();

        for (let layer = 0; layer < 2; layer++) {
            const spacing = Math.max(62, height * (layer ? .12 : .16));
            const patternLength = layer ? 4 : 4;
            const phase = (offset * (layer ? 1 : .55)) % (spacing * patternLength);
            const count = Math.ceil(width / spacing) + patternLength + 4;
            for (let i = 0; i < count; i++) {
                const x = i * spacing - phase - spacing * 2;
                const buildingW = spacing * (.68 + (i % 2) * .08);
                const buildingH = height * ((layer ? .14 : .09) + (i % 4) * .017);
                const base = horizon + layer * height * .025;
                target.fillStyle = layer ? (i % 2 ? "#202946" : "#273456") : "rgba(36,49,79,.7)";
                target.fillRect(x, base - buildingH, buildingW, buildingH);
                if (layer) {
                    const rows = Math.floor(buildingH / Math.max(14, height * .027));
                    const cols = Math.floor(buildingW / Math.max(14, height * .025));
                    for (let row = 0; row < rows; row++) {
                        for (let col = 0; col < cols; col++) {
                            target.globalAlpha = .42 + ((i + row + col) % 3) * .18;
                            target.fillStyle = (i + row + col) % 4 === 0 ? "#9de4ff" : "#ffd77c";
                            target.fillRect(x + 8 + col * 15, base - buildingH + 10 + row * 16, 5, 7);
                        }
                    }
                    target.globalAlpha = 1;
                }
            }
        }
    } else if (scenario.decoration === "volcano") {
        const glow = target.createRadialGradient(width * .55, horizon - height * .22, 2, width * .55, horizon - height * .22, height * .38);
        glow.addColorStop(0, "rgba(255,116,46,.42)");
        glow.addColorStop(1, "rgba(255,57,37,0)");
        target.fillStyle = glow;
        target.fillRect(0, 0, width, height);

        for (let i = 0; i < 4; i++) {
            const x = width * (i * .34 - .12) + Math.sin(time / 4200 + i) * height * .02;
            const peakY = horizon - height * (.13 + (i % 2) * .09);
            target.fillStyle = i % 2 ? "#401c27" : "#55202a";
            target.beginPath();
            target.moveTo(x - width * .16, height);
            target.lineTo(x, peakY);
            target.lineTo(x + width * .2, height);
            target.closePath();
            target.fill();
        }

        target.fillStyle = "rgba(76,57,64,.7)";
        for (let i = 0; i < 9; i++) {
            const x = width * .55 + Math.sin(i * 1.7) * height * .055;
            const y = horizon - height * (.23 + i * .035) + Math.sin(time / 1300 + i) * height * .018;
            const r = height * (.025 + (i % 3) * .006);
            target.beginPath();
            target.arc(x, y, r, 0, Math.PI * 2);
            target.fill();
        }

        for (let i = 0; i < 34; i++) {
            const x = ((i * 181 + 29 - drift * .58) % width + width) % width;
            const y = (i * 127 + time * (.012 + (i % 3) * .004)) % (height * .78);
            target.fillStyle = i % 3 ? "#ff8b49" : "#ffd166";
            target.shadowColor = "#ff6b32";
            target.shadowBlur = 9;
            target.beginPath();
            target.arc(x, height - y, i % 5 === 0 ? 2.3 : 1.3, 0, Math.PI * 2);
            target.fill();
        }
        target.shadowBlur = 0;
    }

    const shade = target.createLinearGradient(0, 0, 0, height);
    shade.addColorStop(0, "rgba(8,5,18,.12)");
    shade.addColorStop(.65, "rgba(8,5,18,0)");
    shade.addColorStop(1, "rgba(8,5,18,.22)");
    target.fillStyle = shade;
    target.fillRect(0, 0, width, height);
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
    ctx.clearRect(0, 0, canvas.width, canvas.height);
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

    const delta = Math.min(timestamp - lastTime, 32);
    lastTime = timestamp;

    update(delta);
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

            showGameMessage(
                "Fim de jogo! 🐱",
                `Você fez ${score} ponto(s)! Recorde: ${player.record}.`,
                "JOGAR NOVAMENTE"
            );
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

    ctx.clearRect(-20, -20, canvas.width + 40, canvas.height + 40);
    drawBackground();

    for (const pipe of pipes) {
        drawPipe(pipe);
    }

    drawCat();

    ctx.restore();

    // Flash branco rápido no impacto.
    if (death.time < DEATH_FLASH_TIME) {
        ctx.fillStyle = `rgba(255, 255, 255, ${0.6 * (1 - death.time / DEATH_FLASH_TIME)})`;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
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
