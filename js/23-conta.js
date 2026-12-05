"use strict";

// ========================================
// CONTA, NUVEM E RANKING (FIREBASE)
// ========================================
//
// - Na primeira vez que o jogo abre, aparece a tela de boas-vindas oferecendo entrar com Google.
//   Se a pessoa tocar em "Agora não", a opção fica só em ⚙️ Ajustes.
// - Com a conta conectada, o progresso vai para a nuvem (Firestore) e volta em outro aparelho.
//   Se a conta e o aparelho tiverem progressos diferentes, o jogador escolhe qual manter.
// - Ranking do modo clássico: geral e da semana. Só aparece quem entrou com a conta,
//   usando o nickname do jogo (nunca o nome da conta Google).
//
// O Firebase só é baixado quando precisa (quem nunca entrou não carrega nada a mais).
// As regras de segurança do banco ficam em "firestore.rules" e são coladas no console do Firebase.

// Bloco "firebaseConfig" do console do Firebase. Não é senha: esses dados ficam visíveis no site de qualquer forma.
const FIREBASE_CONFIG = {
    apiKey: "AIzaSyC_3ODcJciRbBJf8Gm3U0_U9rU5v27bNKY",
    authDomain: "flippy-cat.firebaseapp.com",
    projectId: "flippy-cat",
    storageBucket: "flippy-cat.firebasestorage.app",
    messagingSenderId: "901550052432",
    appId: "1:901550052432:web:5ffe3c7fc66c26758bad55"
};

const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/12.6.0/";

const WELCOME_SEEN_KEY = "flippyCatWelcomeSeen";
const ACCOUNT_KNOWN_KEY = "flippyCatAccountKnown";
const CLOUD_UID_KEY = "flippyCatCloudUid";        // conta dona do progresso deste aparelho
const CLOUD_REV_KEY = "flippyCatCloudRev";        // última versão da nuvem que este aparelho conhece
const CLOUD_DIRTY_KEY = "flippyCatCloudDirty";    // há mudanças ainda não enviadas
const CLOUD_LOADED_KEY = "flippyCatCloudLoaded";  // mostra o aviso depois de recarregar
const RANK_CACHE_KEY = "flippyCatRankCache";

const CLOUD_UPLOAD_DELAY = 12000;
const RANKING_SIZE = 50;

const welcomeModal = $("welcomeModal");
const welcomeGoogleButton = $("welcomeGoogle");
const welcomeLaterButton = $("welcomeLater");
const welcomeStatus = $("welcomeStatus");
const accountCard = $("accountCard");
const accountStatus = $("accountStatus");
const accountSignInButton = $("accountSignIn");
const accountSignOutButton = $("accountSignOut");
const accountDeleteButton = $("accountDelete");
const syncModal = $("syncModal");
const syncCloudInfo = $("syncCloudInfo");
const syncDeviceInfo = $("syncDeviceInfo");
const syncUseCloudButton = $("syncUseCloud");
const syncUseDeviceButton = $("syncUseDevice");
const rankingButton = $("rankingButton");
const rankingPanel = $("rankingPanel");
const closeRankingButton = $("closeRanking");
const rankingTabWeek = $("rankingTabWeek");
const rankingTabAll = $("rankingTabAll");
const rankingInfo = $("rankingInfo");
const rankingList = $("rankingList");
const rankingMe = $("rankingMe");

let firebaseModules = null;
let firebaseLoading = null;
let firebaseAuth = null;
let firestoreDb = null;
let accountUser = null;
let accountBusy = false;
let cloudReady = false;       // a primeira sincronização desta conta terminou
let cloudUploadTimer = null;
let cloudUploading = false;
let pendingCloudSave = null;  // progresso da conta esperando a escolha do jogador
let rankingPeriod = "week";
// Momento em que a tela de boas-vindas fechou (o aviso de instalar espera um pouco depois disso).
let welcomeClosedAt = 0;

function accountAvailable() {
    return Boolean(FIREBASE_CONFIG && FIREBASE_CONFIG.apiKey);
}

function readText(key) {
    try {
        return localStorage.getItem(key) || "";
    } catch (error) {
        return "";
    }
}

function writeText(key, value) {
    try {
        if (value === "" || value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, String(value));
    } catch (error) {
        // Sem armazenamento: vale só nesta visita.
    }
}

// ----- Carregar o Firebase -----

function loadFirebase() {
    if (firebaseModules) return Promise.resolve(firebaseModules);
    if (firebaseLoading) return firebaseLoading;

    firebaseLoading = Promise.all([
        import(FIREBASE_SDK + "firebase-app.js"),
        import(FIREBASE_SDK + "firebase-auth.js"),
        import(FIREBASE_SDK + "firebase-firestore-lite.js")
    ]).then(([appModule, authModule, dbModule]) => {
        const app = appModule.initializeApp(FIREBASE_CONFIG);

        firebaseAuth = authModule.getAuth(app);
        firebaseAuth.languageCode = currentLanguage === "pt" ? "pt-BR" : currentLanguage;
        firestoreDb = dbModule.getFirestore(app);
        firebaseModules = { app, authModule, dbModule };

        authModule.onAuthStateChanged(firebaseAuth, handleAuthChange);

        return firebaseModules;
    }).catch(error => {
        firebaseLoading = null;
        throw error;
    });

    return firebaseLoading;
}

function handleAuthChange(user) {
    const changed = (accountUser && accountUser.uid) !== (user && user.uid);

    accountUser = user;
    writeFlag(ACCOUNT_KNOWN_KEY, Boolean(user));
    updateAccountUi();

    if (changed) {
        cloudReady = false;
        if (user) startCloudSync();
    }

    if (!rankingPanel.hidden) renderRanking();
}

// ----- Interface da conta -----

function firstName(user) {
    const name = (user && (user.displayName || user.email)) || "";

    return name.split(/[\s@]/)[0];
}

function updateAccountUi() {
    accountCard.hidden = !accountAvailable();
    rankingButton.hidden = !accountAvailable();

    if (accountUser) {
        accountStatus.textContent = t("Conectado como {name}. Seu progresso fica salvo na nuvem.", { name: accountUser.displayName || accountUser.email || "" });
        accountSignInButton.hidden = true;
        accountSignOutButton.hidden = false;
        accountDeleteButton.hidden = false;
    } else {
        accountStatus.textContent = t("Entre com Google para salvar seu progresso na nuvem e aparecer no ranking.");
        accountSignInButton.hidden = false;
        accountSignOutButton.hidden = true;
        accountDeleteButton.hidden = true;
    }

    accountSignInButton.disabled = accountBusy;
    accountDeleteButton.disabled = accountBusy;
    welcomeGoogleButton.disabled = accountBusy;
}

function accountErrorMessage(error) {
    const code = (error && error.code) || "";

    if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        return t("Login cancelado.");
    }

    if (code === "auth/network-request-failed" || !navigator.onLine) {
        return t("Sem internet. Tente de novo quando estiver conectado.");
    }

    return t("Não deu para entrar agora. Tente de novo mais tarde.");
}

async function signInWithGoogle(source) {
    if (!accountAvailable() || accountBusy) return false;

    accountBusy = true;
    updateAccountUi();
    trackEvent("conta/entrar/" + source);

    try {
        const { authModule } = await loadFirebase();
        const provider = new authModule.GoogleAuthProvider();

        provider.setCustomParameters({ prompt: "select_account" });

        try {
            await authModule.signInWithPopup(firebaseAuth, provider);
        } catch (error) {
            // Alguns celulares e apps bloqueiam a janelinha: usa o redirecionamento.
            if (error && (error.code === "auth/popup-blocked" || error.code === "auth/operation-not-supported-in-this-environment")) {
                // Marca para, ao voltar do Google, o jogo carregar o Firebase e concluir o login.
                writeFlag(ACCOUNT_KNOWN_KEY, true);
                await authModule.signInWithRedirect(firebaseAuth, provider);
                return false;
            }

            throw error;
        }

        trackEvent("conta/entrou");
        showToast(t("Olá, {name}! Conta conectada ✅", { name: firstName(firebaseAuth.currentUser) }));
        return true;
    } catch (error) {
        const message = accountErrorMessage(error);

        if (source === "boas-vindas") welcomeStatus.textContent = message;
        else showToast(message);

        return false;
    } finally {
        accountBusy = false;
        updateAccountUi();
    }
}

async function signOutAccount() {
    if (!firebaseAuth) return;

    // Manda o que faltar antes de sair.
    await uploadCloudSave().catch(() => {});

    try {
        await firebaseModules.authModule.signOut(firebaseAuth);
        trackEvent("conta/saiu");
        showToast(t("Você saiu da conta. O progresso continua neste aparelho."));
    } catch (error) {
        showToast(t("Não deu para sair agora. Tente de novo."));
    }
}

// ----- Excluir conta e dados (direito do usuário pela LGPD; exigido pela Play Store) -----

// O ranking semanal começou nesta semana; daqui em diante cada semana tem a sua pasta.
const RANKING_LAUNCH_DATE = new Date(Date.UTC(2026, 11, 1));

function weeksSinceLaunch() {
    const weeks = new Set();
    const end = Date.now() + 7 * 86400000;

    for (let time = RANKING_LAUNCH_DATE.getTime(); time <= end; time += 7 * 86400000) {
        weeks.add(currentWeekKey(new Date(time)));
    }

    return [...weeks].slice(-450);
}

function forgetCloudOnThisDevice() {
    [CLOUD_UID_KEY, CLOUD_REV_KEY, RANK_CACHE_KEY].forEach(key => writeText(key, ""));
    writeFlag(CLOUD_DIRTY_KEY, false);
    writeFlag(ACCOUNT_KNOWN_KEY, false);
}

async function deleteAccountAndData() {
    if (!accountUser || accountBusy) return;

    const ok = window.confirm(t("Excluir sua conta e seus dados?\n\nIsso apaga para sempre o progresso salvo na nuvem e suas pontuações no ranking. O progresso deste aparelho continua aqui.\n\nEssa ação não pode ser desfeita."));

    if (!ok) return;

    const { dbModule, authModule } = firebaseModules;
    const uid = accountUser.uid;

    accountBusy = true;
    cloudReady = false;
    updateAccountUi();

    if (cloudUploadTimer !== null) {
        clearTimeout(cloudUploadTimer);
        cloudUploadTimer = null;
    }

    try {
        // Apaga progresso, ranking geral e rankings semanais de uma vez.
        const batch = dbModule.writeBatch(firestoreDb);

        batch.delete(dbModule.doc(firestoreDb, "users", uid));
        batch.delete(dbModule.doc(firestoreDb, "ranking", uid));
        weeksSinceLaunch().forEach(week => batch.delete(dbModule.doc(firestoreDb, "weekly", week, "scores", uid)));
        await batch.commit();

        // Apaga a conta. O Google pode pedir para confirmar o login antes.
        try {
            await authModule.deleteUser(accountUser);
        } catch (error) {
            if (!error || error.code !== "auth/requires-recent-login") throw error;

            await authModule.reauthenticateWithPopup(accountUser, new authModule.GoogleAuthProvider());
            await authModule.deleteUser(firebaseAuth.currentUser);
        }

        forgetCloudOnThisDevice();
        trackEvent("conta/excluiu");
        showToast(t("Sua conta e seus dados foram excluídos."));
    } catch (error) {
        cloudReady = Boolean(accountUser);
        showToast(t("Não deu para excluir agora. Tente de novo mais tarde."));
    } finally {
        accountBusy = false;
        updateAccountUi();
    }
}

// ----- Tela de boas-vindas -----

function openWelcome() {
    welcomeStatus.textContent = t("Você pode entrar depois em ⚙️ Ajustes.");
    welcomeModal.classList.add("active");
    trackEvent("conta/boas-vindas");
    setTimeout(() => welcomeGoogleButton.focus(), 50);
}

function closeWelcome() {
    welcomeModal.classList.remove("active");
    welcomeClosedAt = Date.now();
}

function maybeShowWelcome() {
    if (!accountAvailable() || readFlag(WELCOME_SEEN_KEY) || readFlag(ACCOUNT_KNOWN_KEY)) return;

    writeFlag(WELCOME_SEEN_KEY, true);
    openWelcome();
}

// ========================================
// PROGRESSO NA NUVEM
// ========================================
//
// users/{uid} = { save: "<progresso em JSON>", rev: número da versão, updatedAt }

function userDocRef() {
    const { dbModule } = firebaseModules;

    return dbModule.doc(firestoreDb, "users", accountUser.uid);
}

function localRev() {
    return Number(readText(CLOUD_REV_KEY)) || 0;
}

function isLocalProgressEmpty() {
    return player.matches === 0 && player.coins === 0 && player.record === 0 &&
        player.unlockedSkins.length === 0 && player.unlockedAchievements.length === 0;
}

function describeSave(json) {
    let data = {};

    try {
        data = JSON.parse(json) || {};
    } catch (error) {
        // Progresso ilegível: mostra zeros.
    }

    return t("🪙 {coins} moedas · 🏆 recorde {record} · 🎮 {matches} partidas", {
        coins: Number(data.coins) || 0,
        record: Number(data.record) || 0,
        matches: Number(data.matches) || 0
    });
}

// Chamado por savePlayer() sempre que o progresso muda.
function onPlayerSaved() {
    writeFlag(CLOUD_DIRTY_KEY, true);

    if (accountUser && cloudReady) scheduleCloudUpload();
}

function scheduleCloudUpload(delay = CLOUD_UPLOAD_DELAY) {
    if (cloudUploadTimer !== null) return;

    cloudUploadTimer = setTimeout(() => {
        cloudUploadTimer = null;
        uploadCloudSave().catch(() => {});
    }, delay);
}

async function uploadCloudSave(force = false) {
    if (!accountUser || !cloudReady || cloudUploading) return;
    if (!force && !readFlag(CLOUD_DIRTY_KEY)) return;

    const { dbModule } = firebaseModules;
    const ref = userDocRef();

    cloudUploading = true;

    try {
        // Outro aparelho salvou depois do que este conhece? Então não sobrescreve sem perguntar.
        const snap = await dbModule.getDoc(ref);
        const cloudRev = snap.exists() ? Number(snap.data().rev) || 0 : 0;

        if (!force && cloudRev > localRev()) {
            cloudReady = false;
            askWhichSave(snap.data());
            return;
        }

        const rev = Math.max(cloudRev, localRev()) + 1;

        writeFlag(CLOUD_DIRTY_KEY, false);

        await dbModule.setDoc(ref, {
            save: readText(STORAGE_KEY) || "{}",
            rev,
            updatedAt: dbModule.serverTimestamp()
        });

        writeText(CLOUD_REV_KEY, rev);
        writeText(CLOUD_UID_KEY, accountUser.uid);
    } catch (error) {
        // Sem internet ou erro: tenta de novo mais tarde.
        writeFlag(CLOUD_DIRTY_KEY, true);
        scheduleCloudUpload(30000);
    } finally {
        cloudUploading = false;
    }
}

// Primeira sincronização depois de entrar (ou ao abrir o jogo já conectado).
async function startCloudSync() {
    const uid = accountUser.uid;
    const { dbModule } = firebaseModules;

    try {
        const snap = await dbModule.getDoc(userDocRef());

        if (!accountUser || accountUser.uid !== uid) return;

        if (!snap.exists()) {
            // Conta nova: o progresso deste aparelho vira o da conta.
            cloudReady = true;
            await uploadCloudSave(true);
            onCloudReady();
            return;
        }

        const cloud = snap.data();
        const cloudRev = Number(cloud.rev) || 0;
        const linked = readText(CLOUD_UID_KEY) === uid;

        if (linked) {
            if (cloudRev > localRev()) {
                // Outro aparelho salvou depois.
                if (readFlag(CLOUD_DIRTY_KEY)) askWhichSave(cloud);
                else applyCloudSave(cloud);
                return;
            }

            cloudReady = true;
            uploadCloudSave().catch(() => {});
            onCloudReady();
            return;
        }

        // Primeira vez desta conta neste aparelho.
        if (isLocalProgressEmpty() || cloud.save === readText(STORAGE_KEY)) applyCloudSave(cloud);
        else askWhichSave(cloud);
    } catch (error) {
        // Sem internet: tenta de novo daqui a pouco.
        setTimeout(() => {
            if (accountUser && accountUser.uid === uid && !cloudReady) startCloudSync();
        }, 30000);
    }
}

// Troca o progresso deste aparelho pelo da conta e recarrega o jogo.
function applyCloudSave(cloud) {
    // Não interrompe uma partida: espera ela acabar.
    if (state === "running" || state === "paused") {
        setTimeout(() => applyCloudSave(cloud), 2000);
        return;
    }

    progressLocked = true;

    const current = readText(STORAGE_KEY);

    if (current && current !== cloud.save) writeText("flippyCatBackupBeforeCloud", current);

    writeText(STORAGE_KEY, cloud.save || "{}");
    writeText(CLOUD_UID_KEY, accountUser.uid);
    writeText(CLOUD_REV_KEY, Number(cloud.rev) || 0);
    writeFlag(CLOUD_DIRTY_KEY, false);

    if (cloud.save === current) {
        // Já era o mesmo progresso: não precisa recarregar.
        progressLocked = false;
        cloudReady = true;
        onCloudReady();
        return;
    }

    writeFlag(CLOUD_LOADED_KEY, true);
    trackEvent("conta/nuvem-carregada");
    setTimeout(() => location.reload(), 300);
}

function askWhichSave(cloud) {
    pendingCloudSave = cloud;
    syncCloudInfo.textContent = describeSave(cloud.save);
    syncDeviceInfo.textContent = describeSave(readText(STORAGE_KEY));
    syncModal.classList.add("active");
    trackEvent("conta/escolher-progresso");
}

syncUseCloudButton.addEventListener("click", () => {
    syncModal.classList.remove("active");
    trackEvent("conta/escolheu-nuvem");
    if (pendingCloudSave) applyCloudSave(pendingCloudSave);
    pendingCloudSave = null;
});

syncUseDeviceButton.addEventListener("click", async () => {
    syncModal.classList.remove("active");
    trackEvent("conta/escolheu-aparelho");
    pendingCloudSave = null;
    cloudReady = true;
    await uploadCloudSave(true).catch(() => {});
    showToast(t("☁️ Progresso deste aparelho salvo na conta!"));
    onCloudReady();
});

// Progresso da conta e do aparelho combinados: agora dá para entregar prêmios.
function onCloudReady() {
    updateChampionBadge();
    setTimeout(() => checkWeeklyPrize().catch(() => {}), 1500);
}

// ========================================
// PRÊMIO DA SEMANA
// ========================================
//
// Os 3 primeiros do ranking semanal ganham moedas e uma moldura de campeão,
// que fica no nome durante a semana seguinte.

const WEEKLY_PRIZES = [300, 200, 100];
const CHAMPIONS_CACHE_KEY = "flippyCatChampions";
const CHAMPION_MEDALS = ["🥇", "🥈", "🥉"];
const prizeModal = $("prizeModal");
const hudChampion = $("hudChampion");
const rankingChampions = $("rankingChampions");
let championsLoading = null;

// Segunda-feira 00:00 (UTC) desta semana, em milissegundos.
function startOfCurrentWeek(now = new Date()) {
    const weekday = now.getUTCDay() || 7;

    return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - (weekday - 1));
}

function previousWeekKey() {
    return currentWeekKey(new Date(Date.now() - 7 * 86400000));
}

function championTitle(place) {
    return [t("Campeão da semana"), t("2º lugar da semana"), t("3º lugar da semana")][place - 1];
}

// Top 3 da semana passada (guardado no aparelho: o resultado não muda mais).
function loadLastWeekChampions() {
    const week = previousWeekKey();

    try {
        const cached = JSON.parse(readText(CHAMPIONS_CACHE_KEY) || "{}");

        if (cached.week === week && Array.isArray(cached.list)) return Promise.resolve(cached.list);
    } catch (error) {
        // Cache estragado: busca de novo.
    }

    if (championsLoading) return championsLoading;

    championsLoading = loadFirebase()
        .then(({ dbModule }) => dbModule.getDocs(dbModule.query(
            dbModule.collection(firestoreDb, "weekly", week, "scores"),
            dbModule.orderBy("score", "desc"),
            dbModule.limit(20)
        )))
        .then(snap => {
            // Pontuação enviada depois que a semana acabou não vale (seria trapaça).
            // 2 minutos de folga para a partida que terminou bem na virada.
            const weekEnd = startOfCurrentWeek() + 2 * 60000;
            const list = [];

            snap.forEach(entry => {
                const data = entry.data();
                const sentAt = data.updatedAt && typeof data.updatedAt.toMillis === "function"
                    ? data.updatedAt.toMillis()
                    : Infinity;

                if (list.length >= 3 || sentAt > weekEnd) return;

                list.push({
                    uid: entry.id,
                    name: String(data.name || "?").slice(0, 20),
                    score: Number(data.score) || 0
                });
            });

            writeText(CHAMPIONS_CACHE_KEY, JSON.stringify({ week, list }));
            return list;
        })
        .finally(() => {
            championsLoading = null;
        });

    return championsLoading;
}

async function checkWeeklyPrize() {
    if (!accountUser || !cloudReady) return;

    const week = previousWeekKey();

    if (player.weeklyPrize && player.weeklyPrize.week === week) return;

    const champions = await loadLastWeekChampions();
    const place = champions.findIndex(entry => entry.uid === accountUser.uid) + 1;

    if (!place || !accountUser || !cloudReady) return;
    if (player.weeklyPrize && player.weeklyPrize.week === week) return;

    const prize = WEEKLY_PRIZES[place - 1];

    player.weeklyPrize = { week, place };
    player.coins += prize;
    savePlayer();
    updateCoinsDisplay();
    updateChampionBadge();
    trackEvent("ranking/premio/" + place);

    $("prizeModalIcon").textContent = CHAMPION_MEDALS[place - 1];
    $("prizeModalText").textContent = t("Você ficou em {place}º lugar no ranking da semana passada!", { place });
    $("prizeModalCoins").textContent = `+${prize} 🪙`;
    prizeModal.classList.add("active");
    playPowerupSound();
    vibrate([40, 60, 40]);
}

function closePrizeModal() {
    prizeModal.classList.remove("active");
}

// Moldura no nome do jogador durante a semana seguinte ao prêmio.
function updateChampionBadge() {
    const prize = player.weeklyPrize;
    const active = Boolean(prize && prize.week === previousWeekKey());

    const nickname = $("hudNickname");

    hudChampion.hidden = !active;
    nickname.classList.remove("champion-1", "champion-2", "champion-3");
    hudChampion.classList.remove("champion-1", "champion-2", "champion-3");

    if (active) {
        nickname.classList.add("champion-" + prize.place);
        hudChampion.classList.add("champion-" + prize.place);
    }

    if (active) hudChampion.textContent = `${CHAMPION_MEDALS[prize.place - 1]} ${championTitle(prize.place)}`;
}

// Bloco "Campeões da semana passada" no topo do ranking semanal.
// Devolve os campeões para a lista também marcar o nome deles.
async function renderLastWeekChampions(period) {
    let champions = [];

    try {
        champions = await loadLastWeekChampions();
    } catch (error) {
        return [];
    }

    if (period !== "week" || period !== rankingPeriod || !champions.length) return champions;

    rankingChampions.replaceChildren(
        makeElement("strong", "ranking-champions-title", t("🏆 Campeões da semana passada")),
        ...champions.map((entry, index) => {
            const row = makeElement("div", "ranking-champion champion-" + (index + 1));

            row.append(
                makeElement("span", "", CHAMPION_MEDALS[index]),
                makeElement("span", "ranking-name", entry.name),
                makeElement("b", "ranking-score", String(entry.score))
            );
            return row;
        })
    );
    rankingChampions.hidden = false;

    return champions;
}

// ========================================
// RANKING
// ========================================
//
// ranking/{uid}                 = melhor pontuação de todos os tempos
// weekly/{semana}/scores/{uid}  = melhor pontuação da semana (ex.: 2026-W49)
// Cada documento: { name, score, durationMs, updatedAt }

function currentWeekKey(date = new Date()) {
    // Semana ISO em UTC (segunda a domingo).
    const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
    const weekday = day.getUTCDay() || 7;

    day.setUTCDate(day.getUTCDate() + 4 - weekday);

    const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
    const week = Math.ceil(((day - yearStart) / 86400000 + 1) / 7);

    return `${day.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function rankingName() {
    let nickname = (player.nickname || "").trim().slice(0, 20);

    // Nicknames antigos que não passam no filtro não vão para o ranking.
    if (nickname && !isNicknameAllowed(nickname)) nickname = "";

    return nickname ||`${t("Gato")} #${accountUser.uid.slice(0, 4).toUpperCase()}`;
}

function readRankCache() {
    try {
        const data = JSON.parse(readText(RANK_CACHE_KEY) || "{}");

        if (data.uid !== (accountUser && accountUser.uid)) return { uid: accountUser && accountUser.uid };

        return data;
    } catch (error) {
        return {};
    }
}

function rankingCollection(period) {
    const { dbModule } = firebaseModules;

    return period === "all"
        ? dbModule.collection(firestoreDb, "ranking")
        : dbModule.collection(firestoreDb, "weekly", currentWeekKey(), "scores");
}

async function sendRankingEntry(period, finalScore, durationMs) {
    const { dbModule } = firebaseModules;
    const ref = dbModule.doc(rankingCollection(period), accountUser.uid);

    await dbModule.setDoc(ref, {
        name: rankingName(),
        score: finalScore,
        durationMs: Math.round(durationMs),
        updatedAt: dbModule.serverTimestamp()
    });
}

// Chamado no fim de cada partida do modo clássico.
async function submitRankingScore(finalScore, durationMs) {
    if (!accountUser || !firebaseModules || finalScore < 1) return;

    const week = currentWeekKey();
    const cache = readRankCache();

    if (cache.week !== week) {
        cache.week = week;
        cache.weekBest = 0;
    }

    const jobs = [];

    if (finalScore > (cache.weekBest || 0)) jobs.push("week");
    if (finalScore > (cache.allBest || 0)) jobs.push("all");

    if (!jobs.length) return;

    for (const period of jobs) {
        try {
            await sendRankingEntry(period, finalScore, durationMs);
            if (period === "week") cache.weekBest = finalScore;
            else cache.allBest = finalScore;
        } catch (error) {
            // Provavelmente já existe uma pontuação maior lá (outro aparelho): atualiza o cache.
            try {
                const { dbModule } = firebaseModules;
                const snap = await dbModule.getDoc(dbModule.doc(rankingCollection(period), accountUser.uid));

                if (snap.exists()) {
                    const best = Number(snap.data().score) || 0;

                    if (period === "week") cache.weekBest = best;
                    else cache.allBest = best;
                }
            } catch (readError) {
                // Sem internet: tenta na próxima partida.
            }
        }
    }

    cache.uid = accountUser.uid;
    writeText(RANK_CACHE_KEY, JSON.stringify(cache));

    if (jobs.includes("week") && cache.weekBest === finalScore) {
        trackEvent("ranking/enviou");
        showToast(t("🏅 Nova melhor pontuação da semana no ranking!"));
    }
}

// Se o nickname mudar, atualiza o nome nas pontuações já enviadas.
async function updateRankingName() {
    if (!accountUser || !firebaseModules) return;

    const { dbModule } = firebaseModules;

    for (const period of ["all", "week"]) {
        try {
            await dbModule.updateDoc(dbModule.doc(rankingCollection(period), accountUser.uid), {
                name: rankingName(),
                updatedAt: dbModule.serverTimestamp()
            });
        } catch (error) {
            // Ainda não tem pontuação nesse ranking.
        }
    }
}

function openRanking() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    rankingPanel.hidden = false;
    trackEvent("ranking/abriu");
    renderRanking();
}

function closeRanking() {
    rankingPanel.hidden = true;
    menu.hidden = false;
}

function setRankingPeriod(period) {
    rankingPeriod = period;
    rankingTabWeek.classList.toggle("active", period === "week");
    rankingTabAll.classList.toggle("active", period === "all");
    rankingTabWeek.setAttribute("aria-selected", String(period === "week"));
    rankingTabAll.setAttribute("aria-selected", String(period === "all"));
    renderRanking();
}

function rankingRow(position, name, score, mine, championPlace = 0) {
    const item = makeElement("li", "ranking-row" + (mine ? " mine" : "") + (championPlace ? " champion-" + championPlace : ""));
    const medal = ["🥇", "🥈", "🥉"][position - 1];
    const nameCell = makeElement("span", "ranking-name", name);

    if (championPlace) {
        const crown = makeElement("span", "ranking-crown", "👑");

        crown.title = championTitle(championPlace);
        nameCell.append(crown);
    }

    item.append(
        makeElement("span", "ranking-pos", medal || `#${position}`),
        nameCell,
        makeElement("b", "ranking-score", String(score))
    );

    return item;
}

function rankingSignInPrompt() {
    const button = accountSignInButton.cloneNode(true);

    button.removeAttribute("id");
    button.hidden = false;
    button.disabled = false;
    button.addEventListener("click", () => signInWithGoogle("ranking"));

    rankingMe.replaceChildren(
        makeElement("p", "ranking-note", t("Entre com Google para aparecer no ranking.")),
        button
    );
}

async function renderRanking() {
    const period = rankingPeriod;

    rankingInfo.textContent = period === "week"
        ? t("Melhores do modo clássico nesta semana. Recomeça toda segunda-feira. O top 3 ganha 300, 200 e 100 moedas!")
        : t("Melhores do modo clássico de todos os tempos.");
    rankingList.replaceChildren(makeElement("li", "ranking-empty", t("Carregando...")));
    rankingMe.replaceChildren();
    rankingChampions.hidden = true;

    try {
        const { dbModule } = await loadFirebase();
        const [top, champions] = await Promise.all([
            dbModule.getDocs(dbModule.query(
                rankingCollection(period),
                dbModule.orderBy("score", "desc"),
                dbModule.limit(RANKING_SIZE)
            )),
            renderLastWeekChampions(period)
        ]);

        if (period !== rankingPeriod || rankingPanel.hidden) return;

        const uid = accountUser && accountUser.uid;
        const championPlace = id => champions.findIndex(entry => entry.uid === id) + 1;
        let myPosition = 0;
        let position = 0;
        const rows = [];

        top.forEach(entry => {
            const data = entry.data();

            position++;
            if (entry.id === uid) myPosition = position;
            rows.push(rankingRow(position, String(data.name || "?").slice(0, 20), Number(data.score) || 0, entry.id === uid, championPlace(entry.id)));
        });

        rankingList.replaceChildren(...(rows.length
            ? rows
            : [makeElement("li", "ranking-empty", t("Ninguém pontuou ainda. Seja o primeiro!"))]));

        if (!accountUser) {
            rankingSignInPrompt();
            return;
        }

        if (myPosition) {
            rankingMe.replaceChildren(makeElement("p", "ranking-note", t("Você está em #{n}! 🎉", { n: myPosition })));
            return;
        }

        // Fora do top: busca a própria pontuação e conta quantos estão na frente.
        const mineSnap = await dbModule.getDoc(dbModule.doc(rankingCollection(period), uid));

        if (period !== rankingPeriod) return;

        if (!mineSnap.exists()) {
            rankingMe.replaceChildren(makeElement("p", "ranking-note", t("Jogue o modo clássico para entrar no ranking!")));
            return;
        }

        const myScore = Number(mineSnap.data().score) || 0;
        const ahead = await dbModule.getCount(dbModule.query(rankingCollection(period), dbModule.where("score", ">", myScore)));

        if (period !== rankingPeriod) return;

        rankingMe.replaceChildren(rankingRow(ahead.data().count + 1, rankingName(), myScore, true, championPlace(uid)));
    } catch (error) {
        if (period !== rankingPeriod) return;

        rankingList.replaceChildren(makeElement("li", "ranking-empty", navigator.onLine
            ? t("Não deu para carregar o ranking. Tente de novo mais tarde.")
            : t("Sem internet. Tente de novo quando estiver conectado.")));
    }
}

// ========================================
// LIGAÇÕES
// ========================================

welcomeGoogleButton.addEventListener("click", async () => {
    if (await signInWithGoogle("boas-vindas")) closeWelcome();
});

welcomeLaterButton.addEventListener("click", () => {
    trackEvent("conta/agora-nao");
    closeWelcome();
    showToast(t("Tudo bem! Dá para entrar depois em ⚙️ Ajustes."));
});

welcomeModal.addEventListener("keydown", event => {
    if (event.key === "Escape") closeWelcome();
});

accountSignInButton.addEventListener("click", () => signInWithGoogle("ajustes"));
accountSignOutButton.addEventListener("click", signOutAccount);
accountDeleteButton.addEventListener("click", deleteAccountAndData);

// Os links da política abrem no idioma do jogo.
document.querySelectorAll(".privacy-link").forEach(link => {
    link.href = "privacidade.html?lang=" + currentLanguage;
});
rankingButton.addEventListener("click", openRanking);
closeRankingButton.addEventListener("click", closeRanking);
rankingTabWeek.addEventListener("click", () => setRankingPeriod("week"));
rankingTabAll.addEventListener("click", () => setRankingPeriod("all"));
$("prizeModalOk").addEventListener("click", closePrizeModal);
prizeModal.addEventListener("keydown", event => {
    if (event.key === "Escape") closePrizeModal();
});

// Botão "Enviar sugestão": abre o e-mail já com versão, idioma e tipo de aparelho
// (nada pessoal) para facilitar achar o problema.
(function setupFeedbackLink() {
    const email = "flippycatsuporte@gmail.com";
    const script = document.querySelector('script[src*="23-conta.js"]');
    const versionMatch = script && script.getAttribute("src").match(/[?&]v=(\d+)/);
    const agent = navigator.userAgent || "";
    const device = /android/i.test(agent) ? "Android"
        : /iphone|ipad|ipod/i.test(agent) ? "iPhone/iPad"
        : t("Computador");
    const body = [
        t("Escreva aqui sua sugestão ou o problema que encontrou:"),
        "",
        "",
        "---",
        `${t("Versão")}: v${versionMatch ? versionMatch[1] : "?"}`,
        `${t("Idioma")}: ${currentLanguage}`,
        `${t("Aparelho")}: ${device}`
    ].join("\n");

    $("feedbackLink").href = `mailto:${email}?subject=${encodeURIComponent(t("Sugestão para o Flippy Cat"))}&body=${encodeURIComponent(body)}`;
    $("feedbackLink").addEventListener("click", () => trackEvent("sugestao/abriu"));
    $("feedbackEmail").textContent = email;
})();

// Ao sair do jogo ou trocar de app, manda na hora o que faltar.
document.addEventListener("visibilitychange", () => {
    if (document.hidden && accountUser && cloudReady && readFlag(CLOUD_DIRTY_KEY)) {
        if (cloudUploadTimer !== null) {
            clearTimeout(cloudUploadTimer);
            cloudUploadTimer = null;
        }

        uploadCloudSave().catch(() => {});
    }
});

// O nickname é salvo em js/05-perfil.js; aqui só espelha no ranking.
$("confirmNickname").addEventListener("click", () => setTimeout(updateRankingName, 300));

updateAccountUi();
updateChampionBadge();

if (accountAvailable()) {
    if (readFlag(CLOUD_LOADED_KEY)) {
        writeFlag(CLOUD_LOADED_KEY, false);
        setTimeout(() => showToast(t("☁️ Progresso da conta carregado!")), 600);
    }

    // Quem já entrou antes: carrega o Firebase para reconectar sozinho (e terminar um login por redirecionamento).
    if (readFlag(ACCOUNT_KNOWN_KEY)) {
        loadFirebase()
            .then(({ authModule }) => authModule.getRedirectResult(firebaseAuth))
            .catch(() => {});
    }

    maybeShowWelcome();
}
