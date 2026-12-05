"use strict";

// ========================================
// LOJA DE CENÁRIOS
// ========================================

function createScenarioShop() {
    scenariosButton = document.createElement("button");
    scenariosButton.type = "button";
    scenariosButton.className = skinsButton.className;
    scenariosButton.innerHTML =
        `<span class="nav-icon">🌍</span><span class="nav-label">${t("CENÁRIOS")}</span>`;
    scenariosButton.addEventListener("click", openScenarios);

    // Como o botão Jogar já está antes de Skins no HTML,
    // inserir Cenários depois de Skins mantém a ordem desejada.
    skinsButton.insertAdjacentElement("afterend", scenariosButton);

    coinsDisplay = document.createElement("div");
    coinsDisplay.id = "coinsDisplay";
    coinsDisplay.textContent = t("🪙 {n} moedas", { n: player.coins });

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
    title.textContent = t("🌍 Loja de cenários");
    title.style.cssText = "text-align:center;margin:0 0 8px;font-size:24px;";

    const description = document.createElement("p");
    description.textContent = t("Use suas moedas para desbloquear novos mundos!");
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
    closeButton.textContent = t("VOLTAR AO MENU");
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
        price.textContent = unlocked ? t("Desbloqueado") : t("🪙 {n} moedas", { n: scenario.price });
                price.style.cssText = "color:#f5dcff;margin:7px 0;font-size:11px;";

        const button = document.createElement("button");
        button.type = "button";

        if (selected) {
            button.textContent = t("EQUIPADO");
        } else if (unlocked) {
            button.textContent = t("EQUIPAR");
        } else {
            button.textContent = t("DESBLOQUEAR");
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
            showToast(t("Você precisa de mais {n} moedas! 🪙", { n: scenario.price - player.coins }));
            return;
        }

        player.coins -= scenario.price;
        player.unlockedScenarios.push(scenarioId);

        showToast(t("{name} desbloqueado! 🎉", { name: scenario.name }));
        trackEvent("compra/cenario/" + scenario.id);
    }

    const changed = player.selectedScenario !== scenarioId;

    player.selectedScenario = scenarioId;

    savePlayer();
    if (changed) refreshMusicTheme();
    renderScenarios();
    updateCoinsDisplay();

    showToast(t("{name} equipado! 🌍", { name: scenario.name }));
    draw();
}

