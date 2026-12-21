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

  function init() {
    initDate();
    // S-4 to S-6: add theme toggle initialiser here.
  }

  init();
})();
