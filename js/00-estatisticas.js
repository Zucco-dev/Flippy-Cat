"use strict";

// ========================================
// ESTATÍSTICAS ANÔNIMAS DE USO
// ========================================
//
// Conta eventos como "partida/fim/classic/5-9" ou "compra/skin/mint" para
// saber quais modos e itens são usados e onde as partidas terminam.
// Não envia nickname, progresso, identificador do aparelho nem cookies.
//
// Os eventos vão para o Umami (umami.is, plano gratuito, sem cookies). Para ligar:
//   1. Crie uma conta em https://umami.is e adicione o site do jogo.
//   2. Copie o "Website ID" do site e coloque em STATS_UMAMI_WEBSITE_ID.
//   3. Veja os números no painel do Umami, na parte de eventos ("Events").
// Enquanto o ID estiver vazio, nada é enviado.

const STATS_UMAMI_WEBSITE_ID = "71ee91e6-ed9f-41ee-9a73-1f0ae07b46c5";
const STATS_UMAMI_SCRIPT = "https://cloud.umami.is/script.js";

let statsScriptState = "none"; // "none", "loading", "ready" ou "failed"
const statsQueue = [];

function isLocalHost() {
    const host = location.hostname;

    return host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");
}

function statsActive() {
    // Não conta os testes feitos no computador de quem desenvolve.
    return Boolean(STATS_UMAMI_WEBSITE_ID) &&
        location.protocol.startsWith("http") && !isLocalHost();
}

// Carrega o script do Umami só quando o primeiro evento precisa sair.
// data-auto-track="false": o Umami só registra os eventos que o jogo manda.
function loadStatsScript() {
    if (statsScriptState !== "none") return;

    statsScriptState = "loading";

    const script = document.createElement("script");

    script.src = STATS_UMAMI_SCRIPT;
    script.defer = true;
    script.dataset.websiteId = STATS_UMAMI_WEBSITE_ID;
    script.dataset.autoTrack = "false";

    script.onload = () => {
        statsScriptState = window.umami ? "ready" : "failed";
        flushStatsQueue();
    };

    // Bloqueador de anúncios ou sem internet: o jogo segue normalmente.
    script.onerror = () => {
        statsScriptState = "failed";
        statsQueue.length = 0;
    };

    document.head.appendChild(script);
}

function flushStatsQueue() {
    if (statsScriptState !== "ready") {
        statsQueue.length = 0;
        return;
    }

    while (statsQueue.length) {
        try {
            window.umami.track(statsQueue.shift());
        } catch (error) {
            // Estatística nunca pode atrapalhar o jogo.
        }
    }
}

function trackEvent(name) {
    // O Umami aceita nomes de evento com até 50 caracteres.
    const event = String(name)
        .toLowerCase()
        .replace(/[^a-z0-9/_+-]+/g, "-")
        .slice(0, 50);

    if (!statsActive()) {
        if (isLocalHost()) console.debug("[estatística]", event);
        return;
    }

    statsQueue.push(event);

    if (statsScriptState === "ready") flushStatsQueue();
    else loadStatsScript();
}

// Faixas de pontuação, para ver em que ponto as partidas costumam acabar.
function scoreBucket(points) {
    if (points <= 0) return "0";
    if (points <= 2) return "1-2";
    if (points <= 4) return "3-4";
    if (points <= 9) return "5-9";
    if (points <= 19) return "10-19";
    if (points <= 29) return "20-29";
    if (points <= 49) return "30-49";
    if (points <= 79) return "50-79";
    return "80+";
}

function minutesBucket(seconds) {
    const minutes = seconds / 60;

    if (minutes < 1) return "menos-de-1min";
    if (minutes < 5) return "1-4min";
    if (minutes < 15) return "5-14min";
    return "15min+";
}
