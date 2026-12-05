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

// ========================================
// TRILHA SONORA POR CENÁRIO
// ========================================
//
// Cada cenário tem a sua música, com uma versão calma (menu) e uma animada (partida).
// As notas são escritas como "C5 E5 G5 -" ("-" = pausa) e geradas pelo próprio jogo.
//   wave:  timbre (sine = suave, triangle = macio, square = 8 bits, sawtooth = forte)
//   beat:  duração de cada nota em segundos
//   bell:  nota que soa e vai sumindo, como um sino
//   echo:  repete a nota mais baixinho, dando sensação de espaço
//   bass:  linha de baixo da partida (uma nota a cada "bassEvery" notas da melodia)

const NOTE_INDEX = { C: 0, "C#": 1, Db: 1, D: 2, "D#": 3, Eb: 3, E: 4, F: 5, "F#": 6, Gb: 6, G: 7, "G#": 8, Ab: 8, A: 9, "A#": 10, Bb: 10, B: 11 };

function noteFrequency(name) {
    const match = /^([A-G][#b]?)(\d)$/.exec(name);

    if (!match) return 0;

    const midi = (Number(match[2]) + 1) * 12 + NOTE_INDEX[match[1]];

    return 440 * Math.pow(2, (midi - 69) / 12);
}

function notes(text) {
    return text.trim().split(/\s+/).map(noteFrequency);
}

const MUSIC_THEMES = {
    // Floresta: a música original do jogo.
    forest: {
        menu: { melody: notes("C5 E5 G5 E5 D5 C5 D5 E5 C5 D5 E5 G5 E5 D5 C5 -"), beat: 0.42, wave: "triangle", volume: 0.018 },
        game: { melody: notes("C5 E5 G5 E5 D5 F5 G5 F5 C5 E5 A5 G5 F5 E5 D5 C5"), beat: 0.29, wave: "square", volume: 0.025 },
        bass: { follow: true, wave: "triangle", bassEvery: 2 }
    },
    // Espaço: notas longas e com eco, como flutuar.
    space: {
        menu: { melody: notes("A4 - E5 - C5 - B4 - A4 - G4 - E4 - - -"), beat: 0.5, wave: "sine", volume: 0.03, echo: true },
        game: { melody: notes("A4 C5 E5 A5 G5 E5 C5 E5 F4 A4 C5 F5 E5 C5 G4 B4"), beat: 0.27, wave: "triangle", volume: 0.026, echo: true },
        bass: { melody: notes("A2 F2 C3 G2"), wave: "sine", bassEvery: 4, volume: 0.05 }
    },
    // Mundo Doce: saltitante e agudo.
    candy: {
        menu: { melody: notes("C5 E5 G5 E5 A5 G5 E5 - F5 A5 G5 E5 D5 E5 C5 -"), beat: 0.36, wave: "triangle", volume: 0.02, staccato: true },
        game: { melody: notes("C6 G5 E5 G5 C6 D6 E6 C6 A5 F5 A5 C6 B5 G5 D6 B5"), beat: 0.24, wave: "square", volume: 0.02, staccato: true },
        bass: { melody: notes("C3 G2 C3 G2 F2 C3 G2 D3"), wave: "square", bassEvery: 2, volume: 0.022 }
    },
    // Cidade: clima lo-fi, com baixo andando.
    city: {
        menu: { melody: notes("E5 - D5 B4 - A4 - G4 B4 - D5 - C5 - A4 -"), beat: 0.45, wave: "triangle", volume: 0.02 },
        game: { melody: notes("E5 G5 B5 A5 G5 E5 D5 E5 C5 E5 G5 F#5 E5 D5 B4 D5"), beat: 0.28, wave: "triangle", volume: 0.026 },
        bass: { melody: notes("C3 E3 A2 C3 D3 F3 G2 B2"), wave: "sawtooth", bassEvery: 2, volume: 0.014 }
    },
    // Vulcão: tenso e rápido, com baixo pulsando.
    volcano: {
        menu: { melody: notes("E4 F4 E4 - G4 F4 E4 - D4 E4 F4 - E4 - - -"), beat: 0.42, wave: "triangle", volume: 0.024 },
        game: { melody: notes("E5 E5 F5 E5 G5 F5 E5 D5 E5 E5 B4 C5 D5 C5 B4 C5"), beat: 0.22, wave: "square", volume: 0.02 },
        bass: { melody: notes("E2 E2 E2 E2 E2 E2 E2 E2 C2 C2 C2 C2 D2 D2 B1 B1"), wave: "sawtooth", bassEvery: 1, volume: 0.02 }
    },
    // Deserto: escala árabe com um baixo contínuo.
    desert: {
        menu: { melody: notes("E4 F4 G#4 A4 - G#4 F4 E4 - - B4 A4 G#4 F4 E4 -"), beat: 0.44, wave: "triangle", volume: 0.022 },
        game: { melody: notes("E5 F5 G#5 B5 A5 G#5 F5 E5 D5 E5 F5 G#5 F5 E5 D5 E5"), beat: 0.27, wave: "triangle", volume: 0.026 },
        bass: { melody: notes("E2 E2 D2 E2"), wave: "triangle", bassEvery: 4, volume: 0.05, hold: true }
    },
    // Montanha Gelada: sininhos.
    snow: {
        menu: { melody: notes("G5 - D6 - B5 - A5 - G5 - E5 - F#5 - D5 -"), beat: 0.46, wave: "sine", volume: 0.035, bell: true },
        game: { melody: notes("G5 B5 D6 B5 A5 C6 E6 C6 F#5 A5 D6 A5 G5 B5 D6 G6"), beat: 0.26, wave: "sine", volume: 0.03, bell: true },
        bass: { melody: notes("G2 E2 C3 D3"), wave: "triangle", bassEvery: 4, volume: 0.04 }
    },
    // Fundo do Mar: lento, ondulando, com eco.
    ocean: {
        menu: { melody: notes("D5 - F5 - A5 - G5 F5 - E5 - D5 - C5 - -"), beat: 0.55, wave: "sine", volume: 0.032, echo: true, wobble: true },
        game: { melody: notes("D5 F5 A5 C6 A5 F5 G5 A5 F5 D5 C5 D5 F5 E5 C5 A4"), beat: 0.3, wave: "sine", volume: 0.032, echo: true, wobble: true },
        bass: { melody: notes("D3 Bb2 F2 C3"), wave: "sine", bassEvery: 4, volume: 0.05 }
    }
};

function currentMusicTheme() {
    const id = typeof player !== "undefined" && player.selectedScenario;

    return MUSIC_THEMES[id] || MUSIC_THEMES.forest;
}

// Toca uma nota da trilha (com envelope de volume, sino, eco ou ondulação).
function playMusicNote(frequency, startTime, length, wave, volume, options = {}) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, startTime);

    if (options.wobble) {
        // Vibrato lento, como uma onda.
        const lfo = audioContext.createOscillator();
        const depth = audioContext.createGain();

        lfo.frequency.setValueAtTime(4.5, startTime);
        depth.gain.setValueAtTime(frequency * 0.012, startTime);
        lfo.connect(depth);
        depth.connect(oscillator.frequency);
        lfo.start(startTime);
        lfo.stop(startTime + length * 1.7);
    }

    gain.gain.setValueAtTime(0.001, startTime);

    if (options.bell) {
        gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + length * 1.6);
    } else {
        const holdEnd = options.staccato ? 0.35 : 0.65;

        gain.gain.linearRampToValueAtTime(volume, startTime + 0.03);
        gain.gain.setValueAtTime(volume, startTime + length * holdEnd);
        gain.gain.linearRampToValueAtTime(0.001, startTime + length * (holdEnd + 0.2));
    }

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(startTime);
    oscillator.stop(startTime + length * 1.7);
}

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
    const theme = currentMusicTheme();
    const part = isMenu ? theme.menu : theme.game;

    while (nextNoteTime < audioContext.currentTime + 0.25) {
        const frequency = part.melody[musicIndex % part.melody.length];
        const beat = part.beat;

        // Pausa musical quando a nota é zero.
        if (frequency > 0) {
            playMusicNote(frequency, nextNoteTime, beat, part.wave, part.volume, part);

            if (part.echo) {
                playMusicNote(frequency, nextNoteTime + beat * 0.5, beat, part.wave, part.volume * 0.35, part);
            }
        }

        // A linha de baixo toca apenas durante a partida.
        const bass = theme.bass;

        if (!isMenu && musicIndex % bass.bassEvery === 0) {
            const step = Math.floor(musicIndex / bass.bassEvery);
            const bassNote = bass.follow
                ? frequency / 2
                : bass.melody[step % bass.melody.length];
            const length = bass.hold ? beat * bass.bassEvery : beat;

            if (bassNote > 0) {
                playMusicNote(bassNote, nextNoteTime, length, bass.wave, bass.volume || 0.035);
            }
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

// Trocou de cenário: recomeça a música com o tema novo.
function refreshMusicTheme() {
    if (musicEnabled && musicTimer !== null && audioContext && audioContext.state === "running") {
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

