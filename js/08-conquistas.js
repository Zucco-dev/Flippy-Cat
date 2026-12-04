"use strict";

// ========================================
// PAINEL DE CONQUISTAS
// ========================================

function openAchievements() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    achievementsPanel.hidden = false;
    renderAchievements();
}

function closeAchievements() {
    achievementsPanel.hidden = true;
    menu.hidden = false;
}

achievementsButton.addEventListener("click", openAchievements);
closeAchievementsButton.addEventListener("click", closeAchievements);

function renderAchievements() {
    if (!achievementList) return;

    achievementList.innerHTML = "";

    let unlockedCount = 0;

    const categories = [...new Set(ACHIEVEMENTS.map(a => a.category))];

    categories.forEach(category => {
        const heading = document.createElement("h3");
        heading.textContent = category;
        heading.style.cssText =
            "font-size:14px;margin:12px 0 2px;color:#d9baff;font-weight:900;";
        achievementList.appendChild(heading);

        ACHIEVEMENTS.filter(a => a.category === category).forEach(achievement => {
            const unlocked = player.unlockedAchievements.includes(achievement.id);

            if (unlocked) unlockedCount++;

            const hiddenSecret = achievement.secret && !unlocked;

            const item = document.createElement("div");
            item.className = "achievement-item";

            if (unlocked) item.classList.add("unlocked");

            const icon = document.createElement("div");
            icon.className = "achievement-icon";
            icon.textContent = hiddenSecret ? "❔" : unlocked ? achievement.emoji : "🔒";

            const info = document.createElement("div");
            info.className = "achievement-info";

            const name = document.createElement("h3");
            name.textContent = hiddenSecret ? "???" : achievement.name;

            const description = document.createElement("p");
            description.textContent = hiddenSecret
                ? t("Conquista secreta. Descubra como desbloquear!")
                : achievement.description;

            info.append(name, description);

            const status = document.createElement("div");
            status.className = "achievement-status";
            status.textContent = unlocked ? t("DESBLOQUEADA") : t("BLOQUEADA");

            item.append(icon, info, status);
            achievementList.appendChild(item);
        });
    });

    achievementCount.textContent = `${unlockedCount}/${ACHIEVEMENTS.length}`;

    const percentage = (unlockedCount / ACHIEVEMENTS.length) * 100;
    achievementProgressFill.style.width = `${percentage}%`;
}

function unlockAchievement(achievement) {
    if (player.unlockedAchievements.includes(achievement.id)) return;

    player.unlockedAchievements.push(achievement.id);
    savePlayer();

    showToast(t("🏆 Conquista desbloqueada: {name}!", { name: achievement.name }));
    renderAchievements();
}

function checkAllAchievements() {
    ACHIEVEMENTS.forEach(achievement => {
        if (
            !player.unlockedAchievements.includes(achievement.id) &&
            achievement.test(player)
        ) {
            unlockAchievement(achievement);
        }
    });

    renderAchievements();
}

function getLocalDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

function getTodayMissions() {
    const dateNumber = Number(getLocalDateKey().replaceAll("-", ""));
    const matchMission = DAILY_MISSION_POOL.matches[dateNumber % DAILY_MISSION_POOL.matches.length];
    const scoreMission = DAILY_MISSION_POOL.score[Math.floor(dateNumber / 2) % DAILY_MISSION_POOL.score.length];
    const bonusMission = DAILY_MISSION_POOL.bonus[Math.floor(dateNumber / 3) % DAILY_MISSION_POOL.bonus.length];
    return [matchMission, scoreMission, bonusMission];
}

function refreshDailyState() {
    const today = getLocalDateKey();
    if (player.dailyMissionDate !== today) {
        player.dailyMissionDate = today;
        player.dailyMissionProgress = {};
        player.claimedDailyMissions = [];
        savePlayer();
    }
}

function trackDailyMissionProgress(type, amount, useMaximum = false) {
    refreshDailyState();
    let changed = false;

    getTodayMissions().forEach(mission => {
        if (mission.type !== type || player.claimedDailyMissions.includes(mission.id)) return;
        const current = validNumber(player.dailyMissionProgress[mission.id]);
        const next = Math.min(mission.target, useMaximum ? Math.max(current, amount) : current + amount);
        if (next !== current) {
            player.dailyMissionProgress[mission.id] = next;
            changed = true;
        }
    });

    if (changed) {
        savePlayer();
        renderDailyPanel();
    }
}

function openMissions() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    dailyLoginPanel.hidden = true;
    missionsPanel.hidden = false;
    renderDailyPanel();
}

function closeMissions() {
    missionsPanel.hidden = true;
    menu.hidden = false;
}

function openDailyLogin() {
    menu.hidden = true;
    skinsPanel.hidden = true;
    scenariosPanel.hidden = true;
    achievementsPanel.hidden = true;
    missionsPanel.hidden = true;
    dailyLoginPanel.hidden = false;
    renderDailyPanel();
}

function closeDailyLogin() {
    dailyLoginPanel.hidden = true;
    menu.hidden = false;
}

missionsButton.addEventListener("click", openMissions);
closeMissionsButton.addEventListener("click", closeMissions);
dailyLoginButton.addEventListener("click", openDailyLogin);
closeDailyLoginButton.addEventListener("click", closeDailyLogin);
claimDailyLoginButton.addEventListener("click", claimDailyLogin);

// Bolinha vermelha nos atalhos quando há algo para resgatar.
function setRewardBadge(button, count, label, baseLabel) {
    if (!button) return;

    let badge = button.querySelector(".reward-badge");

    if (!badge) {
        badge = document.createElement("span");
        badge.className = "reward-badge";
        badge.setAttribute("aria-hidden", "true");
        button.appendChild(badge);
    }

    badge.hidden = count === 0;
    badge.textContent = label;
    button.classList.toggle("has-reward", count > 0);
    button.setAttribute(
        "aria-label",
        count > 0 ? t("{label} - recompensa disponível!", { label: baseLabel }) : baseLabel
    );
}

function updateRewardBadges() {
    refreshDailyState();

    const giftReady = player.lastDailyLoginDate !== getLocalDateKey();

    const missionsReady = getTodayMissions().filter(mission =>
        !player.claimedDailyMissions.includes(mission.id) &&
        validNumber(player.dailyMissionProgress[mission.id]) >= mission.target
    ).length;

    setRewardBadge(missionsButton, missionsReady, String(missionsReady), t("Abrir missões diárias"));
    setRewardBadge(dailyLoginButton, giftReady ? 1 : 0, "!", t("Abrir bônus diário"));
}

function renderDailyPanel() {
    if (!dailyMissionList) return;
    refreshDailyState();
    updateRewardBadges();

    const today = getLocalDateKey();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const continuesStreak = player.lastDailyLoginDate === getLocalDateKey(yesterday);
    const alreadyClaimedLogin = player.lastDailyLoginDate === today;
    const nextStreak = alreadyClaimedLogin
        ? player.dailyLoginStreak
        : continuesStreak ? player.dailyLoginStreak + 1 : 1;
    const loginReward = 5 + Math.min(nextStreak - 1, 6);

    dailyLoginDescription.textContent = alreadyClaimedLogin
        ? t("Recompensa de hoje já resgatada. Volte amanhã!")
        : t("Resgate {n} moedas hoje!", { n: loginReward });
    dailyLoginStreak.textContent = t("🔥 Sequência: {n} dia(s)", { n: nextStreak });
    claimDailyLoginButton.textContent = alreadyClaimedLogin ? t("RESGATADO ✓") : t("RESGATAR 🪙 {n}", { n: loginReward });
    claimDailyLoginButton.disabled = alreadyClaimedLogin;

    dailyRewardTrack.innerHTML = "";
    const firstRewardDay = Math.max(1, nextStreak - 6);
    for (let index = 0; index < 7; index++) {
        const dayNumber = firstRewardDay + index;
        const claimed = alreadyClaimedLogin
            ? dayNumber <= nextStreak
            : dayNumber < nextStreak;
        const isToday = dayNumber === nextStreak;
        const dayCard = document.createElement("div");
        dayCard.className = `daily-reward-day${claimed ? " claimed" : ""}${isToday ? " today" : ""}`;
        if (isToday) dayCard.setAttribute("aria-current", "date");

        const dayLabel = document.createElement("span");
        dayLabel.className = "daily-reward-day-label";
        dayLabel.textContent = t("DIA {n}", { n: dayNumber });
        const coinIcon = document.createElement("span");
        coinIcon.className = "daily-reward-coin";
        coinIcon.textContent = "🪙";
        const amount = document.createElement("span");
        amount.className = "daily-reward-amount";
        amount.textContent = `+${5 + Math.min(dayNumber - 1, 6)}`;
        dayCard.append(dayLabel, coinIcon, amount);

        if (claimed) {
            const check = document.createElement("span");
            check.className = "daily-reward-check";
            check.textContent = "✓";
            dayCard.appendChild(check);
        }

        dailyRewardTrack.appendChild(dayCard);
    }

    dailyMissionList.innerHTML = "";
    getTodayMissions().forEach(mission => {
        const progress = Math.min(mission.target, validNumber(player.dailyMissionProgress[mission.id]));
        const completed = progress >= mission.target;
        const claimed = player.claimedDailyMissions.includes(mission.id);
        const card = document.createElement("article");
        card.className = `daily-mission-card${completed ? " completed" : ""}`;

        const top = document.createElement("div");
        top.className = "daily-mission-top";
        const copy = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = `${mission.emoji} ${mission.title}`;
        const description = document.createElement("p");
        description.textContent = mission.description;
        copy.append(title, description);
        const reward = document.createElement("span");
        reward.className = "daily-mission-reward";
        reward.textContent = `🪙 ${mission.reward}`;
        top.append(copy, reward);

        const progressText = document.createElement("div");
        progressText.className = "daily-mission-progress-text";
        const status = document.createElement("span");
        status.textContent = claimed ? t("Recompensa resgatada") : completed ? t("Missão concluída!") : t("Progresso");
        const count = document.createElement("span");
        count.textContent = `${progress}/${mission.target}`;
        progressText.append(status, count);

        const bar = document.createElement("div");
        bar.className = "daily-mission-progress";
        const fill = document.createElement("div");
        fill.className = "daily-mission-progress-fill";
        fill.style.width = `${(progress / mission.target) * 100}%`;
        bar.appendChild(fill);

        const claimButton = document.createElement("button");
        claimButton.type = "button";
        claimButton.className = "reward-button";
        claimButton.disabled = !completed || claimed;
        claimButton.textContent = claimed ? t("RESGATADA ✓") : completed ? t("RESGATAR 🪙 {n}", { n: mission.reward }) : t("CONCLUA A MISSÃO");
        claimButton.addEventListener("click", () => claimDailyMission(mission));

        card.append(top, progressText, bar, claimButton);
        dailyMissionList.appendChild(card);
    });
}

function claimDailyLogin() {
    refreshDailyState();
    const today = getLocalDateKey();
    if (player.lastDailyLoginDate === today) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const nextStreak = player.lastDailyLoginDate === getLocalDateKey(yesterday)
        ? player.dailyLoginStreak + 1
        : 1;
    const reward = 5 + Math.min(nextStreak - 1, 6);
    player.lastDailyLoginDate = today;
    player.dailyLoginStreak = nextStreak;
    player.coins += reward;
    savePlayer();
    updateCoinsDisplay();
    renderDailyPanel();
    showToast(t("Login diário! +{n} moedas 🪙", { n: reward }));
    trackEvent("diario/bonus");
}

function claimDailyMission(mission) {
    refreshDailyState();
    if (
        !mission || player.claimedDailyMissions.includes(mission.id) ||
        validNumber(player.dailyMissionProgress[mission.id]) < mission.target
    ) return;

    player.claimedDailyMissions.push(mission.id);
    player.coins += mission.reward;
    savePlayer();
    updateCoinsDisplay();
    renderDailyPanel();
    showToast(t("Missão concluída! +{n} moedas 🪙", { n: mission.reward }));
    trackEvent("diario/missao/" + mission.id);
}

