/* PROB · interacciones ligeras. Todo el contenido está en el HTML; esto solo lo enriquece. */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  function safe(fn, name) {
    try { fn(); } catch (err) { if (window.console) console.warn("[PROB] " + name + " falló:", err); }
  }

  /* Cabecera con sombra al hacer scroll */
  function initHeader() {
    var header = document.querySelector("[data-header]");
    if (!header) return;
    var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 8); };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  /* Menú móvil */
  function initMobileNav() {
    var panel = document.querySelector("[data-mobile-nav]");
    var openers = document.querySelectorAll("[data-menu-open]");
    var closers = document.querySelectorAll("[data-menu-close]");
    if (!panel) return;
    var open = function () {
      panel.classList.add("is-open");
      panel.setAttribute("aria-hidden", "false");
      openers.forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
      document.body.style.overflow = "hidden";
      var first = panel.querySelector("a, button");
      if (first) first.focus();
    };
    var close = function () {
      panel.classList.remove("is-open");
      panel.setAttribute("aria-hidden", "true");
      openers.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
      document.body.style.overflow = "";
    };
    openers.forEach(function (b) { b.addEventListener("click", open); });
    closers.forEach(function (b) { b.addEventListener("click", close); });
    panel.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", close); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  }

  /* Aparición suave al entrar en pantalla */
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!items.length) return;
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-visible"); io.unobserve(e.target); }
      });
    }, { threshold: 0.01, rootMargin: "0px 0px -4% 0px" });
    items.forEach(function (el) { io.observe(el); });
    // Red de seguridad: nada se queda oculto
    setTimeout(function () {
      document.querySelectorAll(".reveal:not(.is-visible)").forEach(function (el) {
        if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("is-visible");
      });
    }, 6000);
  }

  /* Índice lateral: resalta la sección visible */
  function initToc() {
    var links = document.querySelectorAll("[data-toc] a[href^='#']");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("href").slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting && map[e.target.id]) {
          links.forEach(function (a) { a.classList.remove("is-active"); });
          map[e.target.id].classList.add("is-active");
        }
      });
    }, { rootMargin: "-30% 0px -60% 0px", threshold: 0 });
    Object.keys(map).forEach(function (id) {
      var sec = document.getElementById(id);
      if (sec) io.observe(sec);
    });
  }

  /* Vídeos de YouTube: solo se cargan (sin cookies) al pulsar play */
  function initYouTube() {
    document.querySelectorAll("a[data-yt]").forEach(function (a) {
      if (a.dataset.ytBound) return;
      a.dataset.ytBound = "1";
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var iframe = document.createElement("iframe");
        iframe.src = "https://www.youtube-nocookie.com/embed/" + a.dataset.yt + "?autoplay=1&rel=0";
        iframe.title = a.getAttribute("aria-label") || "Vídeo de YouTube";
        iframe.allow = "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen";
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        a.replaceWith(iframe);
      });
    });
  }

  /* Mapa de Google: solo se carga al pulsar «Ver el mapa» */
  function initMapa() {
    document.querySelectorAll("button[data-mapa]").forEach(function (b) {
      b.addEventListener("click", function () {
        var card = b.closest(".map-card");
        var iframe = document.createElement("iframe");
        iframe.src = b.dataset.mapa;
        iframe.title = "Mapa: PROB Medicina Física y Rehabilitación, Carrer del Pare Cerdà 16, Palma";
        iframe.allowFullscreen = true;
        iframe.referrerPolicy = "strict-origin-when-cross-origin";
        var foto = card.querySelector("img");
        if (foto) foto.replaceWith(iframe);
        var nota = card.querySelector("small");
        if (nota) nota.remove();
        b.remove();
        card.classList.add("is-loaded");
        iframe.focus();
      });
    });
  }

  /* Año del pie */
  function initYear() {
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  function boot() {
    safe(initHeader, "header");
    safe(initMobileNav, "menú móvil");
    safe(initReveal, "reveal");
    safe(initToc, "índice");
    safe(initYouTube, "youtube");
    safe(initMapa, "mapa");
    safe(initYear, "año");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
