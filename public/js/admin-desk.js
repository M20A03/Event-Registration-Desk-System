/**
 * Admin Desk Stateful Controller
 * Manages live search, filter chips, URL query param synchronization,
 * attendee drawer inspection, and command palette integration.
 */
(function () {
  const searchInput = document.getElementById("tableSearch");
  const table = document.getElementById("attendeeTable");
  const filterChips = document.querySelectorAll("[data-filter-origin]");
  const countDisplay = document.getElementById("attendeeCountDisplay");
  const drawer = document.getElementById("attendeeDrawer");
  const paletteResults = document.getElementById("paletteResults");
  const paletteInput = document.querySelector("[data-palette-input]");

  if (!table) return;

  const rows = Array.from(table.querySelectorAll("tbody tr:not(.empty-row)"));
  let currentFilter = "all";
  let currentSearch = "";

  // Parse Initial URL State
  function parseUrlState() {
    const params = new URLSearchParams(window.location.search);
    currentSearch = params.get("search") || "";
    currentFilter = params.get("filter") || "all";
    const modalId = params.get("modal");

    if (searchInput) searchInput.value = currentSearch;

    filterChips.forEach((chip) => {
      if (chip.getAttribute("data-filter-origin") === currentFilter) {
        chip.classList.add("is-active");
      } else {
        chip.classList.remove("is-active");
      }
    });

    applyFilters();

    if (modalId) {
      const targetRow = rows.find((r) => r.getAttribute("data-reg-id") === modalId);
      if (targetRow) {
        openDrawerWithRow(targetRow);
      }
    }
  }

  // Update URL Query Parameters
  function syncUrlState() {
    if (!window.history || !window.history.pushState) return;

    const url = new URL(window.location.href);
    if (currentSearch) {
      url.searchParams.set("search", currentSearch);
    } else {
      url.searchParams.delete("search");
    }

    if (currentFilter && currentFilter !== "all") {
      url.searchParams.set("filter", currentFilter);
    } else {
      url.searchParams.delete("filter");
    }

    const activeDrawer = document.querySelector(".attendee-drawer.is-active");
    if (activeDrawer) {
      const activeId = activeDrawer.getAttribute("data-active-reg-id");
      if (activeId) url.searchParams.set("modal", activeId);
    } else {
      url.searchParams.delete("modal");
    }

    window.history.pushState({}, "", url.toString());
  }

  // Filter & Search Evaluation
  function applyFilters() {
    let visibleCount = 0;
    const query = currentSearch.toLowerCase().trim();

    rows.forEach((row) => {
      const origin = (row.getAttribute("data-origin") || "").toLowerCase();
      const text = row.textContent.toLowerCase();

      const matchesOrigin =
        currentFilter === "all" ||
        (currentFilter === "christ" && origin.includes("christ")) ||
        (currentFilter === "guest" && !origin.includes("christ"));

      const matchesQuery = !query || text.includes(query);

      if (matchesOrigin && matchesQuery) {
        row.style.display = "";
        visibleCount++;
      } else {
        row.style.display = "none";
      }
    });

    if (countDisplay) {
      countDisplay.textContent = `${visibleCount} attendee${visibleCount === 1 ? "" : "s"} shown`;
    }

    const emptyRow = table.querySelector(".empty-row");
    if (emptyRow) {
      emptyRow.style.display = visibleCount === 0 ? "" : "none";
    }
  }

  // Attendee Detail Drawer Open
  function openDrawerWithRow(row) {
    if (!drawer) return;

    const data = {
      id: row.getAttribute("data-reg-id") || "",
      name: row.getAttribute("data-name") || "",
      origin: row.getAttribute("data-origin") || "",
      registerNo: row.getAttribute("data-reg-no") || "",
      college: row.getAttribute("data-college") || "",
      events: row.getAttribute("data-events") || "",
      email: row.getAttribute("data-email") || "",
      phone: row.getAttribute("data-phone") || "",
      ticket: row.getAttribute("data-ticket") || "",
      registeredAt: row.getAttribute("data-created") || ""
    };

    drawer.setAttribute("data-active-reg-id", data.id);
    document.getElementById("drawerName").textContent = data.name;
    document.getElementById("drawerRegId").textContent = data.id;
    document.getElementById("drawerOrigin").textContent = data.origin || "Not provided";
    document.getElementById("drawerRegNo").textContent = data.registerNo || "N/A";
    document.getElementById("drawerCollege").textContent = data.college || "N/A";
    document.getElementById("drawerEvents").textContent = data.events || "None";
    document.getElementById("drawerEmail").textContent = data.email;
    document.getElementById("drawerPhone").textContent = data.phone || "Not provided";
    document.getElementById("drawerTicket").textContent = data.ticket;
    document.getElementById("drawerCreated").textContent = data.registeredAt;

    drawer.classList.add("is-active");
    drawer.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    syncUrlState();
  }

  // Copy to clipboard helper
  document.addEventListener("click", function (e) {
    const copyBtn = e.target.closest("[data-copy-text]");
    if (copyBtn) {
      e.preventDefault();
      const text = copyBtn.getAttribute("data-copy-text");
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          if (window.__showToast) window.__showToast(`Copied "${text}" to clipboard`, "success", 2000);
        });
      }
    }
  });

  // Table Row Click Handler
  rows.forEach((row) => {
    row.addEventListener("click", function () {
      openDrawerWithRow(row);
    });
  });

  // Search Input Listener
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      currentSearch = searchInput.value;
      applyFilters();
      syncUrlState();
    });
  }

  // Filter Chips Listener
  filterChips.forEach((chip) => {
    chip.addEventListener("click", function () {
      filterChips.forEach((c) => c.classList.remove("is-active"));
      chip.classList.add("is-active");
      currentFilter = chip.getAttribute("data-filter-origin") || "all";
      applyFilters();
      syncUrlState();
    });
  });

  // Command Palette Live Attendee Search
  if (paletteInput && paletteResults) {
    paletteInput.addEventListener("input", function () {
      const q = paletteInput.value.toLowerCase().trim();
      paletteResults.innerHTML = "";

      if (!q) {
        paletteResults.innerHTML = `
          <div style="padding: 16px; text-align: center; color: var(--text-muted); font-size: 0.875rem;">
            Type an attendee name, email, register number, or event ID...
          </div>
        `;
        return;
      }

      const matches = rows.filter((r) => {
        return r.textContent.toLowerCase().includes(q);
      }).slice(0, 8);

      if (!matches.length) {
        paletteResults.innerHTML = `
          <div style="padding: 16px; text-align: center; color: var(--text-muted); font-size: 0.875rem;">
            No attendees found matching "${q}"
          </div>
        `;
        return;
      }

      matches.forEach((row) => {
        const item = document.createElement("div");
        item.className = "palette-item";
        item.innerHTML = `
          <div>
            <strong>${row.getAttribute("data-name")}</strong>
            <span style="display: block; font-size: 0.75rem; color: var(--text-muted);">
              ${row.getAttribute("data-reg-id")} &bull; ${row.getAttribute("data-email")}
            </span>
          </div>
          <span class="badge-tag">${row.getAttribute("data-ticket")}</span>
        `;

        item.addEventListener("click", function () {
          if (window.__closeCommandPalette) window.__closeCommandPalette();
          openDrawerWithRow(row);
        });

        paletteResults.appendChild(item);
      });
    });
  }

  // Popstate Listener (Browser Back/Forward)
  window.addEventListener("popstate", parseUrlState);

  // Initialize
  parseUrlState();
})();
