"use strict";

// ========================================
// INICIALIZAÇÃO
// ========================================

// Traduz primeiro: os painéis abaixo já são montados no idioma escolhido.
localizeData();
translateDocument();

// Criado aqui: createTrailState() fica em 20-gato.js, que carrega depois de 04-jogador.js.
gameTrail = createTrailState();

createScenarioShop();
loadPlayer();
updateModeUi();
createStars();
resetGame();
requestAnimationFrame(animateMenuFlight);

trackEvent("app/abriu/" + currentLanguage);
