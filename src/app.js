// Client-side behaviour. Plain ES2017, no modules. Entry point: init().
(function () {
  "use strict";

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  // Local (not UTC) calendar date as YYYY-MM-DD. Never use toISOString here.
  function localIsoDate(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function formatDate(d) {
    var locale = navigator.language || "en-US";
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: "long" }).format(d);
    } catch (e) {
      // Invalid locale tag: fall back to en-US.
      if (!(e instanceof RangeError)) throw e;
      return new Intl.DateTimeFormat("en-US", { dateStyle: "long" }).format(d);
    }
  }

  // Shows today's device-local date once at load (no live updates).
  function initDate() {
    var el = document.getElementById("today");
    if (!el) return;
    var now = new Date();
    el.setAttribute("datetime", localIsoDate(now));
    el.textContent = formatDate(now);
    el.hidden = false;
  }

  function effectiveTheme() {
    var explicit = document.documentElement.dataset.theme;
    if (explicit === "light" || explicit === "dark") return explicit;
    // No manual choice: follow the OS preference, else light (matches the CSS media block).
    try {
      if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
    } catch (e) {
      // Treat an unusable matchMedia as no preference.
    }
    return "light";
  }

  // Theme toggle (FR-6): flips an explicit data-theme and persists it best-effort.
  function initToggle() {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    function sync() {
      btn.setAttribute("aria-pressed", String(effectiveTheme() === "dark"));
    }
    btn.addEventListener("click", function () {
      var next = effectiveTheme() === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch (e) {
        // Storage blocked: the choice still applies to this view.
      }
      sync();
    });
    sync();
    btn.hidden = false;
  }

  function init() {
    initDate();
    initToggle();
  }

  init();
})();
