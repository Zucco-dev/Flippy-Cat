"use strict";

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

    musicButton.textContent = musicEnabled ? t("Ligado") : t("Desligado");
    musicButton.classList.toggle("on", musicEnabled);
    musicButton.setAttribute("aria-checked", String(musicEnabled));

    const description = musicEnabled
        ? t("Desativar som e música")
        : t("Ativar som e música");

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

