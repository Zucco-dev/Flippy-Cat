"use strict";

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
            ? (skin.price ? t("🪙 {n} moedas", { n: skin.price }) : t("{n} pontos", { n: skin.points }))
            : selected ? t("✓ Equipada") : t("Disponível");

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
    previewName.textContent = t("Gato {name}", { name: skin.name });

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
            ? t("Skin à venda por {price} moedas. Faltam {n} moeda(s).", { price: skin.price, n: missing })
            : t("Skin à venda por {price} moedas. Você tem moedas suficientes!", { price: skin.price });
        equipSkinButton.textContent = t("COMPRAR 🪙 {n}", { n: skin.price });
        equipSkinButton.disabled = missing > 0;
    } else if (!unlocked) {
        previewDescription.textContent =
            t("Essa skin está bloqueada. Faltam {n} ponto(s) para desbloquear.", { n: skin.points - player.record });
        equipSkinButton.textContent = t("SKIN BLOQUEADA");
        equipSkinButton.disabled = true;
    } else if (selected && skin.id !== "classic") {
        previewDescription.textContent = t("Essa é a skin que você está usando atualmente.");
        equipSkinButton.textContent = t("DESEQUIPAR");
        equipSkinButton.disabled = false;
    } else if (selected) {
        previewDescription.textContent = t("Essa é a aparência clássica do seu gatinho.");
        equipSkinButton.textContent = t("SKIN PADRÃO");
        equipSkinButton.disabled = true;
    } else {
        previewDescription.textContent =
            skin.price
                ? t("Skin comprada! Toque para equipar.")
                : t("Skin disponível! Desbloqueada com {n} pontos.", { n: skin.points });
        equipSkinButton.textContent = t("EQUIPAR");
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
            showToast(t("Você precisa de mais {n} moedas! 🪙", { n: skin.price - player.coins }));
            return;
        }

        player.coins -= skin.price;
        player.unlockedSkins.push(skin.id);
        updateCoinsDisplay();
        showToast(t("{name} comprada! 🎉", { name: skin.name }));
        trackEvent("compra/skin/" + skin.id);
    } else if (!isSkinUnlocked(skin)) {
        return;
    }

    if (player.selectedSkin === skin.id && skin.id !== "classic") {
        player.selectedSkin = "classic";
        player.skinsUsed.push("classic");
        showToast(t("Skin desequipada! Voltou ao clássico. 🐱"));
    } else {
        player.selectedSkin = skin.id;
        player.skinsUsed.push(skin.id);

        if (skin.id !== "classic") {
            player.newSkinEquipped = true;
        }

        showToast(t("{name} equipada! 💜", { name: skin.name }));
    }

    player.skinsUsed = [...new Set(player.skinsUsed)];

    savePlayer();
    checkAllAchievements();
    showSkinPreview(previewSkinId);
    draw();
});

