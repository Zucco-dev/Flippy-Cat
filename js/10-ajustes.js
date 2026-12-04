"use strict";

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
        throw new Error(t("Esse código não parece ser do Flippy Cat."));
    }

    const dash = code.lastIndexOf("-");
    const body = code.slice(BACKUP_PREFIX.length, dash);
    const sum = code.slice(dash + 1);

    if (dash <= BACKUP_PREFIX.length || checksum(body) !== sum) {
        throw new Error(t("O código está incompleto ou foi alterado. Copie de novo."));
    }

    let data;

    try {
        data = JSON.parse(decodeURIComponent(escape(atob(body))));
    } catch (error) {
        throw new Error(t("Não consegui ler esse código."));
    }

    if (!data || data.app !== "flippy-cat" || !data.player || typeof data.player !== "object") {
        throw new Error(t("Esse código não tem um progresso válido."));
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
    showToast(t("Código gerado! Copie ou baixe e guarde bem."));
}

async function copyBackupCode() {
    try {
        await navigator.clipboard.writeText(exportCodeBox.value);
    } catch (error) {
        exportCodeBox.select();
        document.execCommand("copy");
    }

    showToast(t("Código copiado! 📋"));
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
        t("Restaurar este progresso?\n\nMoedas: {coins}\nRecorde: {record}\n\nO progresso atual deste aparelho será substituído.", { coins, record })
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

    importStatus.textContent = t("✅ Progresso restaurado! Recarregando...");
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
        importStatus.textContent = t("Arquivo carregado. Toque em RESTAURAR.");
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

