/* Z1 consent + analytics layer (vanilla, shared by the app, legal pages and blog).
   Config comes from window.__Z1 = { ga, ads, labels } written into each page at build time
   from VITE_GA_ID / VITE_GADS_ID / VITE_GADS_LABEL_* (see .env.example). Nothing is hard-coded here.
   - Consent Mode v2: all four signals are "denied" until the visitor chooses.
   - window.z1Track(name, params): GA4 event (+ Google Ads conversion if a label is set).
   - window.z1OpenCookieSettings(): reopens the banner (footer link). */
(function () {
  "use strict";
  var KEY = "z1_consent";
  var cfg = window.__Z1 || {};
  var clean = function (v) { return typeof v === "string" && v && v.charAt(0) !== "%" ? v : ""; };
  var GA = clean(cfg.ga), ADS = clean(cfg.ads), LABELS = cfg.labels || {};
  var DEBUG = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]z1debug=1/.test(location.search);

  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  // 1) defaults: everything denied until the visitor decides
  gtag("consent", "default", { ad_storage: "denied", analytics_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", wait_for_update: 500 });
  gtag("set", "ads_data_redaction", true);
  gtag("set", "url_passthrough", true);

  function read() { try { var v = JSON.parse(localStorage.getItem(KEY)); return v && v.v === 1 ? v : null; } catch (e) { return null; } }
  function apply(all) {
    var s = all ? "granted" : "denied";
    gtag("consent", "update", { ad_storage: s, analytics_storage: s, ad_user_data: s, ad_personalization: s });
  }
  var saved = read();
  if (saved) apply(saved.all);

  // 2) load gtag.js only when an ID is configured
  var ids = [GA, ADS].filter(Boolean);
  if (ids.length) {
    var s = document.createElement("script");
    s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ids[0]);
    document.head.appendChild(s);
    gtag("js", new Date());
    if (GA) gtag("config", GA, { anonymize_ip: true });
    if (ADS) gtag("config", ADS);
  }

  // 3) events
  window.z1Track = function (name, params) {
    params = params || {};
    if (DEBUG) console.info("[z1 analytics]", name, params, ids.length ? "(sent)" : "(no GA ID: not sent)");
    if (!ids.length) return;
    gtag("event", name, params);
    var label = LABELS[name];
    if (ADS && label) gtag("event", "conversion", { send_to: ADS + "/" + label });
  };

  // 4) banner
  var T = {
    en: ["Cookies", "We use necessary storage to run the game. With your consent we also use Google Analytics and Google Ads cookies to measure visits and ads.", "Accept all", "Necessary only", "Privacy Policy", "Cookie settings"],
    ru: ["Cookie", "Мы используем необходимое хранилище для работы игры. С вашего согласия — ещё cookie Google Analytics и Google Ads для статистики и рекламы.", "Принять все", "Только необходимые", "Политика конфиденциальности", "Настройки cookie"],
    de: ["Cookies", "Wir nutzen notwendigen Speicher für den Spielbetrieb. Mit Ihrer Einwilligung nutzen wir auch Google-Analytics- und Google-Ads-Cookies zur Messung von Besuchen und Werbung.", "Alle akzeptieren", "Nur notwendige", "Datenschutzerklärung", "Cookie-Einstellungen"],
    es: ["Cookies", "Usamos almacenamiento necesario para que el juego funcione. Con tu consentimiento, también cookies de Google Analytics y Google Ads para medir visitas y anuncios.", "Aceptar todo", "Solo necesarias", "Política de privacidad", "Configuración de cookies"],
    fr: ["Cookies", "Nous utilisons le stockage nécessaire au fonctionnement du jeu. Avec votre accord, nous utilisons aussi les cookies Google Analytics et Google Ads pour mesurer les visites et la publicité.", "Tout accepter", "Uniquement nécessaires", "Politique de confidentialité", "Paramètres des cookies"],
    ar: ["ملفات تعريف الارتباط", "نستخدم التخزين الضروري لتشغيل اللعبة. وبموافقتك نستخدم أيضًا ملفات Google Analytics وGoogle Ads لقياس الزيارات والإعلانات.", "قبول الكل", "الضرورية فقط", "سياسة الخصوصية", "إعدادات ملفات تعريف الارتباط"]
  };
  function lang() { var l = (document.documentElement.lang || "en").slice(0, 2); return T[l] ? l : "en"; }
  function privacyHref() { var l = lang(); return (l === "en" ? "" : "/" + l) + "/privacy.html"; }
  var box;
  function close() { if (box) { box.remove(); box = null; } }
  function choose(all) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, all: all, ts: Date.now() })); } catch (e) {}
    apply(all); close();
  }
  function show() {
    if (box) return;
    var l = lang(), t = T[l];
    box = document.createElement("div");
    box.setAttribute("role", "dialog"); box.setAttribute("aria-label", t[0]);
    box.setAttribute("dir", l === "ar" ? "rtl" : "ltr"); box.setAttribute("data-no-i18n", "");
    box.id = "z1-consent";
    box.innerHTML =
      '<style>#z1-consent{position:fixed;z-index:60;left:12px;right:12px;bottom:12px;max-width:720px;margin:0 auto;background:#161A20;color:#F1F5F9;border:1px solid #2F353F;border-radius:8px;padding:12px 14px;font:14px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:center;box-shadow:0 4px 16px rgba(0,0,0,.4)}' +
      '#z1-consent p{margin:0;flex:1 1 260px;color:#CBD2DB}#z1-consent a{color:#7FD3A0;white-space:nowrap}' +
      '#z1-consent .b{display:flex;gap:8px;flex:0 0 auto;flex-wrap:wrap}' +
      '#z1-consent button{font:600 14px system-ui,sans-serif;min-height:40px;padding:0 14px;border-radius:6px;border:1px solid #3A414D;background:transparent;color:#F1F5F9;cursor:pointer}' +
      '#z1-consent button.p{background:#4FB477;border-color:#4FB477;color:#0D0F12}#z1-consent button:focus-visible{outline:2px solid #7FD3A0;outline-offset:2px}' +
      '@media(max-width:480px){#z1-consent .b{width:100%}#z1-consent button{flex:1}}</style>' +
      '<p>' + t[1] + ' <a href="' + privacyHref() + '">' + t[4] + '</a></p>' +
      '<div class="b"><button type="button" data-c="0">' + t[3] + '</button><button type="button" class="p" data-c="1">' + t[2] + '</button></div>';
    box.addEventListener("click", function (e) { var c = e.target && e.target.getAttribute && e.target.getAttribute("data-c"); if (c !== null && c !== undefined) choose(c === "1"); });
    document.body.appendChild(box);
  }
  window.z1OpenCookieSettings = function () { close(); show(); };
  window.z1CookieLabel = function () { return T[lang()][5]; };
  function init() { if (!read()) show(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
