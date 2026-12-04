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

// Tamanho lógico do jogo: a altura fica perto de 520 e a largura acompanha o
// formato da tela (o jogo ocupa a tela toda). Em telas largas, ele fica numa
// coluna centralizada. O canvas usa a resolução real da tela (nitidez).
let GAME_W = 360;
let GAME_H = 520;

const GAME_BASE_H = 520;
const GAME_MIN_W = 300;
const GAME_MAX_W = 420;
const GAME_MIN_H = 480;
const GAME_MAX_H = 620;

function computeGameSize() {
    const ratio = window.innerWidth / Math.max(1, window.innerHeight);
    const width = Math.round(Math.max(GAME_MIN_W, Math.min(GAME_MAX_W, GAME_BASE_H * ratio)));
    const height = Math.round(Math.max(GAME_MIN_H, Math.min(GAME_MAX_H, width / ratio)));

    return { width, height };
}

// Encaixa o canvas na tela, sem distorcer.
function layoutGameCanvas() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const aspect = GAME_W / GAME_H;

    let cssH = vh;
    let cssW = vh * aspect;

    if (cssW > vw) {
        cssW = vw;
        cssH = vw / aspect;
    }

    // Diferença pequena demais para notar: preenche a tela inteira (sem tarjas).
    if (cssW >= vw * 0.97 && cssH >= vh * 0.97) {
        cssW = vw;
        cssH = vh;
    }

    canvas.style.width = `${cssW}px`;
    canvas.style.height = `${cssH}px`;

    const gameTop = document.getElementById("gameTop");

    if (gameTop) gameTop.style.width = `${cssW}px`;
}

function setupCanvasResolution(allowResize = true) {
    if (allowResize) {
        const size = computeGameSize();

        GAME_W = size.width;
        GAME_H = size.height;
    }

    layoutGameCanvas();

    const cssWidth = canvas.clientWidth || GAME_W;
    const scale = Math.min(3, Math.max(1, (window.devicePixelRatio || 1) * cssWidth / GAME_W));
    const width = Math.round(GAME_W * scale);
    const height = Math.round(GAME_H * scale);

    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }

    ctx.setTransform(width / GAME_W, 0, 0, height / GAME_H, 0, 0);
}

setupCanvasResolution();

window.addEventListener("resize", () => {
    // Só muda o tamanho lógico quando não há partida em andamento.
    setupCanvasResolution(state === "ready");

    if (state !== "running" && state !== "over") draw();
});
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

