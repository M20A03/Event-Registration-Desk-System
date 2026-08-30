/**
 * Global Keyboard Shortcut & Command Palette Engine
 * Handles Cmd/Ctrl+K palette opening, Escape key modal/drawer dismissals,
 * and WCAG-compliant Focus Trapping.
 */
(function () {
  let previousActiveElement = null;

  function isModalOpen(element) {
    if (!element) return false;
    return element.classList.contains("is-active") || element.hasAttribute("open");
  }

  function getFocusableElements(container) {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll(
        'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function trapFocus(e, container) {
    if (e.key !== "Tab" || !container) return;

    const focusables = getFocusableElements(container);
    if (!focusables.length) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  function openCommandPalette() {
    const palette = document.getElementById("command-palette");
    if (!palette) return;

    previousActiveElement = document.activeElement;
    palette.classList.add("is-active");
    palette.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    const searchInput = palette.querySelector('[data-palette-input]');
    if (searchInput) {
      setTimeout(() => {
        searchInput.focus();
        searchInput.select();
      }, 50);
    }
  }

  function closeCommandPalette() {
    const palette = document.getElementById("command-palette");
    if (!palette || !palette.classList.contains("is-active")) return;

    palette.classList.remove("is-active");
    palette.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");

    if (previousActiveElement && typeof previousActiveElement.focus === "function") {
      previousActiveElement.focus();
    }
  }

  function closeAllModalsAndDrawers() {
    // 1. Close command palette
    closeCommandPalette();

    // 2. Close attendee detail drawer / modal
    const drawer = document.querySelector(".attendee-drawer.is-active, [data-modal].is-active");
    if (drawer) {
      drawer.classList.remove("is-active");
      drawer.setAttribute("aria-hidden", "true");
      document.body.classList.remove("modal-open");
      
      // Update URL query params if modal was synced
      if (window.history && window.history.pushState) {
        const url = new URL(window.location.href);
        url.searchParams.delete("modal");
        window.history.pushState({}, "", url.toString());
      }
    }
  }

  // Global keydown listeners
  window.addEventListener("keydown", function (e) {
    // Cmd+K or Ctrl+K
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      const palette = document.getElementById("command-palette");
      if (palette && palette.classList.contains("is-active")) {
        closeCommandPalette();
      } else {
        openCommandPalette();
      }
      return;
    }

    // Escape key
    if (e.key === "Escape") {
      closeAllModalsAndDrawers();
      return;
    }

    // Focus trap handling
    const activeModal = document.querySelector(
      "#command-palette.is-active, .attendee-drawer.is-active, [data-modal].is-active"
    );
    if (activeModal) {
      trapFocus(e, activeModal);
    }
  });

  // Setup click-to-dismiss on overlays
  document.addEventListener("DOMContentLoaded", function () {
    document.addEventListener("click", function (e) {
      if (e.target.matches("[data-palette-backdrop], [data-palette-close]")) {
        closeCommandPalette();
      }
      if (e.target.matches("[data-drawer-backdrop], [data-drawer-close]")) {
        closeAllModalsAndDrawers();
      }
    });

    // Command palette trigger buttons (e.g. search bars / hotkey hints)
    const triggerBtns = document.querySelectorAll("[data-open-palette]");
    triggerBtns.forEach((btn) => {
      btn.addEventListener("click", function (e) {
        e.preventDefault();
        openCommandPalette();
      });
    });
  });

  window.__openCommandPalette = openCommandPalette;
  window.__closeCommandPalette = closeCommandPalette;
  window.__closeAllModals = closeAllModalsAndDrawers;
})();
