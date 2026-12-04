"use strict";

// ========================================
// IDIOMAS (PT, EN, ES)
// ========================================
//
// O texto original em português é a chave. O dicionário fica em
// 00-idiomas-textos.js: cada chave aponta para [inglês, espanhol].
// Textos com partes que mudam usam {nome}: t("Faltam {n} moedas", { n: 5 }).
// Trocar de idioma salva a escolha e recarrega a página.

const LANGUAGES = [
    { id: "pt", label: "Português" },
    { id: "en", label: "English" },
    { id: "es", label: "Español" }
];

const LANGUAGE_KEY = "flippyCatLanguage";

let currentLanguage = "pt";

try {
    const savedLanguage = localStorage.getItem(LANGUAGE_KEY);

    if (LANGUAGES.some(language => language.id === savedLanguage)) {
        currentLanguage = savedLanguage;
    }
} catch (error) {
    // Sem acesso ao armazenamento: fica em português.
}

document.documentElement.lang = currentLanguage === "pt" ? "pt-BR" : currentLanguage;

// Preenchido por 00-idiomas-textos.js.
const TRANSLATIONS = {};

function t(text, values) {
    let result = text;

    if (currentLanguage !== "pt") {
        const entry = TRANSLATIONS[text];
        const index = currentLanguage === "en" ? 0 : 1;

        if (entry && entry[index]) result = entry[index];
    }

    if (values) {
        result = result.replace(/\{(\w+)\}/g, (match, name) =>
            Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match
        );
    }

    return result;
}

function setLanguage(language) {
    if (language === currentLanguage || !LANGUAGES.some(item => item.id === language)) return;

    try {
        localStorage.setItem(LANGUAGE_KEY, language);
    } catch (error) {
        return;
    }

    if (typeof trackEvent === "function") trackEvent("idioma/trocou/" + language);
    if (typeof savePlayer === "function") savePlayer();

    // Pequena pausa para o evento de estatística sair antes de recarregar.
    setTimeout(() => location.reload(), 150);
}

// Traduz os textos fixos do index.html (texto visível e atributos de acessibilidade).
const TRANSLATED_ATTRIBUTES = ["aria-label", "title", "placeholder", "alt"];

function translateText(value) {
    const trimmed = value.trim();

    if (!trimmed) return value;

    const translated = t(trimmed.replace(/\s+/g, " "));

    return translated === trimmed ? value : value.replace(trimmed, translated);
}

function translateDocument(root = document.body) {
    if (currentLanguage === "pt" || !root) return;

    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];

    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach(node => {
        if (node.parentElement && node.parentElement.closest("script, style")) return;

        const next = translateText(node.nodeValue);

        if (next !== node.nodeValue) node.nodeValue = next;
    });

    root.querySelectorAll("*").forEach(element => {
        TRANSLATED_ATTRIBUTES.forEach(name => {
            const value = element.getAttribute(name);

            if (value) {
                const next = translateText(value);

                if (next !== value) element.setAttribute(name, next);
            }
        });
    });

    const description = document.querySelector('meta[name="description"]');

    if (description) description.content = t(description.content);
}

// Traduz nomes e descrições das listas do jogo (skins, cenários, conquistas...).
function localizeData() {
    if (currentLanguage === "pt") return;

    const fields = ["name", "description", "category", "title"];
    const lists = [
        SKINS, DAILY_CHALLENGES, TRAILS, ACCESSORIES, COSMETIC_CATALOG, SCENARIOS, ACHIEVEMENTS,
        ...Object.values(DAILY_MISSION_POOL)
    ];

    lists.forEach(list => list.forEach(item => {
        fields.forEach(field => {
            if (typeof item[field] === "string") item[field] = t(item[field]);
        });
    }));
}
