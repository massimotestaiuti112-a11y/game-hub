// Theme: follows the system until you pick one with the toggle.
(function () {
  var KEY = "gamehub-theme";
  var root = document.documentElement;
  var media = window.matchMedia("(prefers-color-scheme: light)");
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}

  function apply(theme) { root.setAttribute("data-theme", theme); }
  apply(saved === "light" || saved === "dark" ? saved : media.matches ? "light" : "dark");

  function paint(btn) {
    var dark = root.getAttribute("data-theme") === "dark";
    btn.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
    var label = dark ? "Switch to light theme" : "Switch to dark theme";
    btn.setAttribute("aria-label", label);
    btn.title = label;
  }

  media.addEventListener("change", function (e) {
    var s = null;
    try { s = localStorage.getItem(KEY); } catch (err) {}
    if (!s) {
      apply(e.matches ? "light" : "dark");
      var b = document.getElementById("theme-toggle");
      if (b) paint(b);
    }
  });

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    paint(btn);
    btn.addEventListener("click", function () {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      apply(next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      paint(btn);
    });
  });
})();
