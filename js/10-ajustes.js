"use strict";

// ========================================
// AJUSTES
// ========================================
// (O progresso é guardado na conta Google: veja js/23-conta.js.)

const settingsButton = $("settingsButton");
const settingsPanel = $("settingsPanel");
const closeSettingsButton = $("closeSettings");
const vibrationToggle = $("vibrationToggle");

function openSettings() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    missionsPanel.hidden = true;
    settingsPanel.hidden = false;

    updateVibrationToggle();
    renderLanguageOptions();
}

function closeSettings() {
    settingsPanel.hidden = true;
    menu.hidden = false;
}

function updateVibrationToggle() {
    vibrationToggle.textContent = vibrationEnabled ? t("Ligada") : t("Desligada");
    vibrationToggle.setAttribute("aria-checked", String(vibrationEnabled));
    vibrationToggle.classList.toggle("on", vibrationEnabled);
}

// ---------- Idioma ----------

const languageOptions = $("languageOptions");

function renderLanguageOptions() {
    if (!languageOptions) return;

    languageOptions.innerHTML = "";

    LANGUAGES.forEach(language => {
        const active = language.id === currentLanguage;
        const button = makeElement("button", "toggle-button" + (active ? " on" : ""), language.label);

        button.type = "button";
        button.setAttribute("role", "radio");
        button.setAttribute("aria-checked", String(active));
        button.lang = language.id;
        button.addEventListener("click", () => setLanguage(language.id));
        languageOptions.append(button);
    });
}

settingsButton.addEventListener("click", openSettings);
closeSettingsButton.addEventListener("click", closeSettings);

vibrationToggle.addEventListener("click", () => {
    vibrationEnabled = !vibrationEnabled;
    localStorage.setItem("flippyCatVibration", String(vibrationEnabled));
    updateVibrationToggle();
    vibrate(40);
});

function showToast(message) {
    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.classList.add("show");

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 2500);
}

