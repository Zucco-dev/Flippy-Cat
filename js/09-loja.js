"use strict";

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
    { type: "shield", name: t("Escudo inicial"), emoji: "🛡️", price: 60, description: t("Começa a próxima partida protegido: aguenta uma batida.") },
    { type: "slow", name: t("Câmera lenta inicial"), emoji: "🐢", price: 40, description: t("Começa a próxima partida em câmera lenta.") },
    { type: "magnet", name: t("Ímã inicial"), emoji: "🧲", price: 50, description: t("Começa a próxima partida com o ímã de moedas ativo.") }
];

const SHOP_UPGRADES = [
    {
        id: "magnet", name: t("Ímã duradouro"), emoji: "🧲", prices: [150, 300, 600],
        describe: level => t("O ímã dura {n} segundos", { n: 8 + level * 2 })
    },
    {
        id: "slow", name: t("Câmera lenta longa"), emoji: "🐢", prices: [120, 250, 500],
        describe: level => t("A câmera lenta dura {n} segundos", { n: (6 + level * 1.5).toLocaleString(document.documentElement.lang) })
    },
    {
        id: "shrink", name: t("Encolher duradouro"), emoji: "🌀", prices: [150, 300, 600],
        describe: level => t("O gato fica pequeno por {n} segundos", { n: (6 + level * 1.5).toLocaleString(document.documentElement.lang) })
    },
    {
        id: "luck", name: t("Sorte de gato"), emoji: "🍀", prices: [200, 400, 800],
        describe: level => t("Itens aparecem {n}% das vezes", { n: 40 + level * 8 })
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
        showToast(t("Você precisa de mais {n} moedas! 🪙", { n: price - player.coins }));
        return;
    }

    player.coins -= price;
    trackEvent("compra/oferta-do-dia/" + deal.type + "/" + deal.id);

    if (deal.type === "skin") player.unlockedSkins.push(deal.id);
    else player.unlockedScenarios.push(deal.id);

    deal.bought = true;

    savePlayer();
    updateCoinsDisplay();
    renderSkins();
    renderScenarios();
    renderShop();
    showToast(t("{name} comprado com desconto! 🎉", { name: item.name }));
    vibrate([20, 30, 20]);
}

function buyShopItem(item) {
    if (player.coins < item.price) {
        showToast(t("Você precisa de mais {n} moedas! 🪙", { n: item.price - player.coins }));
        return;
    }

    player.coins -= item.price;
    player.inventory[item.type]++;
    trackEvent("compra/item/" + item.type);

    savePlayer();
    updateCoinsDisplay();
    renderShop();
    showToast(t("{emoji} {name} guardado! Será usado na próxima partida.", { emoji: item.emoji, name: item.name }));
}

function buyUpgrade(upgrade) {
    const level = player.upgrades[upgrade.id];

    if (level >= upgrade.prices.length) return;

    const price = upgrade.prices[level];

    if (player.coins < price) {
        showToast(t("Você precisa de mais {n} moedas! 🪙", { n: price - player.coins }));
        return;
    }

    player.coins -= price;
    player.upgrades[upgrade.id]++;
    trackEvent("compra/melhoria/" + upgrade.id + "/nivel-" + (level + 1));

    savePlayer();
    updateCoinsDisplay();
    renderShop();
    showToast(t("{emoji} {name} nível {level}! {effect}.", {
        emoji: upgrade.emoji, name: upgrade.name, level: level + 1, effect: upgrade.describe(level + 1)
    }));
    vibrate([20, 30, 20]);
}

function openMysteryBox() {
    if (player.coins < MYSTERY_BOX_PRICE) {
        showToast(t("Você precisa de mais {n} moedas! 🪙", { n: MYSTERY_BOX_PRICE - player.coins }));
        return;
    }

    player.coins -= MYSTERY_BOX_PRICE;
    trackEvent("compra/caixa-surpresa");

    const roll = Math.random();
    let reward;

    if (roll < 0.55) {
        const amount = 40 + Math.floor(Math.random() * 101);

        player.coins += amount;
        reward = { emoji: "🪙", text: t("{n} moedas", { n: amount }) };
    } else if (roll < 0.85) {
        const item = SHOP_ITEMS[Math.floor(Math.random() * SHOP_ITEMS.length)];

        player.inventory[item.type]++;
        reward = { emoji: item.emoji, text: t("{name} (1 unidade)", { name: item.name }) };
    } else if (roll < 0.93) {
        const pool = SKINS.filter(skin => skin.price && !player.unlockedSkins.includes(skin.id));

        if (pool.length) {
            const skin = pool[Math.floor(Math.random() * pool.length)];

            player.unlockedSkins.push(skin.id);
            reward = { emoji: skin.emoji, text: t("Skin {name}!", { name: skin.name }) };
            renderSkins();
        } else {
            player.coins += 150;
            reward = { emoji: "🪙", text: t("{n} moedas", { n: 150 }) };
        }
    } else {
        player.coins += 300;
        reward = { emoji: "💎", text: t("Prêmio máximo: 300 moedas!") };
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
        showToast(t("Você precisa de mais {n} moedas! 🪙", { n: item.price - player.coins }));
        return;
    }

    player.coins -= item.price;
    player.unlockedCosmetics.push(key);
    player.equipped[item.slot] = item.id;
    trackEvent("compra/visual/" + item.slot + "/" + item.id);

    if (shopPreview) shopPreview[item.slot] = item.id;

    savePlayer();
    updateCoinsDisplay();
    renderShop();
    showToast(t("{emoji} {name} comprado e equipado!", { emoji: item.emoji, name: item.name }));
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
    canvasEl.setAttribute("aria-label", t("Pré-visualização do gato"));

    card.append(canvasEl, makeElement("small", "shop-preview-hint", t("Toque em um item para ver no gato antes de comprar.")));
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
                ? makeShopButton(equipped ? t("REMOVER") : t("EQUIPAR"), () => toggleCosmetic(item))
                : makeShopButton(`🪙 ${item.price}`, () => buyCosmetic(item), player.coins < item.price);

            if (equipped) button.classList.add("equipped");

            const row = makeShopRow(
                item.emoji,
                item.name,
                [owned ? (equipped ? t("Equipado ✓") : t("Você tem este item")) : t("Toque para ver no gato")],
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

    addGroup(t("✨ Rastros"), COSMETIC_CATALOG.filter(item => item.slot === "trail"));
    addGroup(t("🎩 Chapéus"), COSMETIC_CATALOG.filter(item => item.slot === "hat"));
    addGroup(t("🕶️ Óculos"), COSMETIC_CATALOG.filter(item => item.slot === "glasses"));
    addGroup(t("🎀 Laços e coleiras"), COSMETIC_CATALOG.filter(item => item.slot === "bow"));
}

function renderShop(reward = null) {
    shopContent.innerHTML = "";
    shopBalance.textContent = t("🪙 {n} moedas", { n: player.coins });

    // Prêmio da caixa surpresa.
    if (reward) {
        const reveal = makeElement("div", "shop-reveal");

        reveal.append(
            makeElement("div", "shop-reveal-emoji", reward.emoji),
            makeElement("strong", "", t("Você ganhou:")),
            makeElement("span", "", reward.text)
        );
        shopContent.append(reveal);
    }

    // Abas: ofertas e visual do gato.
    const tabs = makeElement("div", "shop-tabs");

    [["deals", t("🔥 Ofertas")], ["visual", t("🎨 Visual")]].forEach(([id, label]) => {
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
        const heading = makeElement("h3", "", t("🔥 Oferta do dia"));

        heading.append(makeElement("span", "shop-timer", t("muda em {time}", { time: timeUntilMidnight() })));
        section.append(heading);

        const kind = deal.type === "skin" ? t("Skin") : t("Cenário");
        const button = deal.bought
            ? makeShopButton(t("COMPRADO ✓"), () => {}, true)
            : makeShopButton(`🪙 ${price}`, buyDailyDeal, player.coins < price);

        const row = makeShopRow(
            item.emoji,
            `${kind}: ${item.name}`,
            deal.bought ? [t("Você já aproveitou a oferta de hoje.")] : [t("De 🪙 {old} por 🪙 {price}", { old: item.price, price })],
            button
        );

        row.classList.add("shop-deal");

        if (!deal.bought) row.append(makeElement("span", "shop-tag", "-30%"));

        section.append(row);
        shopContent.append(section);
    }

    // Itens para a próxima partida.
    const items = makeElement("div", "shop-section");

    items.append(makeElement("h3", "", t("🎒 Itens para a próxima partida")));

    SHOP_ITEMS.forEach(item => {
        items.append(makeShopRow(
            item.emoji,
            item.name,
            [item.description, t("Você tem: {n}", { n: player.inventory[item.type] })],
            makeShopButton(`🪙 ${item.price}`, () => buyShopItem(item), player.coins < item.price)
        ));
    });

    shopContent.append(items);

    // Melhorias permanentes.
    const upgrades = makeElement("div", "shop-section");

    upgrades.append(makeElement("h3", "", t("⚡ Melhorias permanentes")));

    SHOP_UPGRADES.forEach(upgrade => {
        const level = player.upgrades[upgrade.id];
        const maxed = level >= upgrade.prices.length;
        const pips = "●".repeat(level) + "○".repeat(upgrade.prices.length - level);
        const price = maxed ? 0 : upgrade.prices[level];
        const next = maxed ? t("Nível máximo!") : t("Próximo: {effect}", { effect: upgrade.describe(level + 1) });

        upgrades.append(makeShopRow(
            upgrade.emoji,
            `${upgrade.name}  ${pips}`,
            [upgrade.describe(level), next],
            maxed
                ? makeShopButton(t("MÁXIMO"), () => {}, true)
                : makeShopButton(`🪙 ${price}`, () => buyUpgrade(upgrade), player.coins < price)
        ));
    });

    shopContent.append(upgrades);

    // Caixa surpresa.
    const box = makeElement("div", "shop-section");

    box.append(makeElement("h3", "", t("🎁 Caixa surpresa")));
    box.append(makeShopRow(
        "🎁",
        t("Caixa surpresa"),
        [t("Moedas, itens ou até uma skin rara!")],
        makeShopButton(`🪙 ${MYSTERY_BOX_PRICE}`, openMysteryBox, player.coins < MYSTERY_BOX_PRICE)
    ));
    shopContent.append(box);

    // Dica sobre a segunda chance.
    shopContent.append(makeElement("p", "shop-note",
        t("💖 Dica: ao perder com 3 pontos ou mais, você pode gastar moedas para continuar a partida.")));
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

