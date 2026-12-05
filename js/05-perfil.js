"use strict";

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

            // Versões antigas gravavam "Visitante" quando o jogador não escolhia um nome.
            if (player.nickname === "Visitante") player.nickname = "";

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
                luck: Math.min(3, Math.floor(validNumber(savedUpgrades.luck))),
                shrink: Math.min(3, Math.floor(validNumber(savedUpgrades.shrink)))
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

            const prize = data.weeklyPrize;

            player.weeklyPrize = prize && typeof prize === "object" &&
                typeof prize.week === "string" && [1, 2, 3].includes(prize.place)
                ? { week: prize.week.slice(0, 10), place: prize.place }
                : null;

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

        // Avisa a conta (js/23-conta.js) para mandar o progresso para a nuvem.
        if (typeof onPlayerSaved === "function") onPlayerSaved();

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

// ========================================
// FILTRO DE NICKNAME
// ========================================
//
// O nickname aparece para todo mundo no ranking, então palavrões e ofensas
// (em português, inglês e espanhol) são bloqueados. Também pega truques como
// "p0rr4", "f.u.c.k" ou "puuuta".

// Palavras bloqueadas em qualquer parte do nome (longas o bastante para não pegar palavras normais).
const BLOCKED_PARTS = [
    "caralho", "buceta", "boceta", "arrombad", "punheta", "xoxota", "xereca", "cuzao", "filhodaputa",
    "putaria", "vagabunda", "piroca", "viado", "fuck", "shit", "bitch", "cunt", "pussy", "nigg",
    "whore", "slut", "asshole", "nazi", "hitler", "mierda", "joder", "cabron", "pendej",
    "gilipollas", "culero", "chinga", "maricon"
];

// Palavras curtas: bloqueadas só quando aparecem sozinhas (assim "computador" não é barrado por "puta").
const BLOCKED_WORDS = [
    "porra", "puta", "puto", "foda", "fodase", "foder", "merda", "bosta", "cu", "cacete", "pica",
    "rola", "corno", "fdp", "vsf", "pqp", "tnc", "bicha", "cock", "dick", "fag", "rape", "porn",
    "sex", "sexo", "polla", "verga", "zorra", "cono"
];

const LEET_LETTERS = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", "$": "s", "!": "i" };

function normalizeForFilter(text) {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[013457@$!]/g, char => LEET_LETTERS[char]);
}

function collapseRepeats(text) {
    return text.replace(/(.)\1+/g, "$1");
}

const BLOCKED_WORDS_COLLAPSED = BLOCKED_WORDS.map(collapseRepeats);

function isNicknameAllowed(name) {
    const normal = normalizeForFilter(name);
    const lettersOnly = normal.replace(/[^a-z]/g, "");

    if (BLOCKED_PARTS.some(part => lettersOnly.includes(part) || collapseRepeats(lettersOnly).includes(collapseRepeats(part)))) {
        return false;
    }

    const words = normal.split(/[^a-z]+/).filter(Boolean);

    return !words.some(word =>
        BLOCKED_WORDS.includes(word) || BLOCKED_WORDS_COLLAPSED.includes(collapseRepeats(word))
    );
}

function saveNickname() {
    const nickname = nicknameInput.value.trim();

    if (!nickname) {
        showToast(t("Digite um nickname primeiro! 🐱"));
        nicknameInput.focus();
        return;
    }

    if (!isNicknameAllowed(nickname)) {
        showToast(t("Esse nickname não é permitido. Escolha outro, por favor. 🙏"));
        nicknameInput.value = player.nickname;
        return;
    }

    player.nickname = nickname.slice(0, 20);
    nicknameInput.value = player.nickname;

    showToast(savePlayer()
        ? t("Nickname salvo com sucesso! 💜")
        : t("Não foi possível salvar os dados."));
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
        coinsDisplay.textContent = t("🪙 {n} moedas", { n: player.coins });
    }

    updateShopHints();

    const panelCoins = $("scenarioCoins");

    if (panelCoins) {
        panelCoins.textContent = t("🪙 {n} moedas", { n: player.coins });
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

