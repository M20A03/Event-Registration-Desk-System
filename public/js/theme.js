/**
 * Zero-FOUC Theme Management Engine
 * Executes immediately to prevent theme flash before DOM render.
 */
(function () {
  const STORAGE_KEY = "event_desk_theme";

  function getSystemTheme() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function getSavedTheme() {
    try {
      return localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function applyTheme(theme) {
    const activeTheme = theme || getSavedTheme() || getSystemTheme();
    document.documentElement.setAttribute("data-theme", activeTheme);
    document.documentElement.style.colorScheme = activeTheme;

    window.dispatchEvent(
      new CustomEvent("themechange", { detail: { theme: activeTheme } })
    );

    // Update toggle button states if present
    const toggleBtns = document.querySelectorAll("[data-theme-toggle]");
    toggleBtns.forEach((btn) => {
      btn.setAttribute("aria-label", `Switch to ${activeTheme === "dark" ? "light" : "dark"} mode`);
      btn.setAttribute("title", `Switch to ${activeTheme === "dark" ? "light" : "dark"} mode`);
      const icon = btn.querySelector(".theme-icon");
      if (icon) {
        icon.textContent = activeTheme === "dark" ? "☀️" : "🌙";
      }
    });
  }

  window.__getTheme = function () {
    return document.documentElement.getAttribute("data-theme") || "light";
  };

  window.__setTheme = function (theme) {
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {}
    applyTheme(theme);
  };

  window.__toggleTheme = function () {
    const current = window.__getTheme();
    const next = current === "dark" ? "light" : "dark";
    window.__setTheme(next);
    return next;
  };

  // Immediate execution in head
  applyTheme();

  // Watch for system preference changes if user hasn't set an explicit override
  if (window.matchMedia) {
    window
      .matchMedia("(prefers-color-scheme: dark)")
      .addEventListener("change", function (e) {
        if (!getSavedTheme()) {
          applyTheme(e.matches ? "dark" : "light");
        }
      });
  }

  // Setup DOM buttons once loaded
  document.addEventListener("DOMContentLoaded", function () {
    applyTheme();
    document.addEventListener("click", function (e) {
      const toggle = e.target.closest("[data-theme-toggle]");
      if (toggle) {
        e.preventDefault();
        window.__toggleTheme();
      }
    });
  });
})();
