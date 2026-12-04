"use strict";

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

