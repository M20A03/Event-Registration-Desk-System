/**
 * Resilient API Fetcher with Exponential Backoff, Timeout, and Toast System
 */
(function () {
  const DEFAULT_TIMEOUT = 10000; // 10 seconds
  const MAX_RETRIES = 3;

  function showToast(message, type = "info", duration = 4000) {
    let container = document.getElementById("toast-container");
    if (!container) {
      container = document.createElement("div");
      container.id = "toast-container";
      container.className = "toast-container";
      container.setAttribute("aria-live", "polite");
      document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
      <div class="toast-content">
        <span class="toast-icon">${type === "success" ? "✓" : type === "error" ? "⚠" : "ℹ"}</span>
        <span class="toast-message">${escapeHtml(message)}</span>
      </div>
      <button class="toast-close" type="button" aria-label="Dismiss notification">&times;</button>
    `;

    container.appendChild(toast);

    const closeBtn = toast.querySelector(".toast-close");
    let timer = null;

    function dismiss() {
      if (timer) clearTimeout(timer);
      toast.classList.add("toast-exiting");
      setTimeout(() => {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 250);
    }

    closeBtn.addEventListener("click", dismiss);
    timer = setTimeout(dismiss, duration);
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  async function resilientFetch(url, options = {}) {
    const {
      timeout = DEFAULT_TIMEOUT,
      retries = MAX_RETRIES,
      retryDelay = 500,
      showErrorToast = true,
      cacheKey = null,
      cacheTTL = 300000, // 5 min
      ...fetchOptions
    } = options;

    // Check localStorage cache for GET requests
    if (cacheKey && (!fetchOptions.method || fetchOptions.method.toUpperCase() === "GET")) {
      try {
        const cached = localStorage.getItem(`cache_${cacheKey}`);
        if (cached) {
          const { timestamp, data } = JSON.parse(cached);
          if (Date.now() - timestamp < cacheTTL) {
            return data;
          }
        }
      } catch (e) {}
    }

    let attempt = 0;

    while (attempt < retries) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      try {
        const response = await fetch(url, {
          ...fetchOptions,
          signal: controller.signal,
          headers: {
            "Accept": "application/json",
            "X-Requested-With": "XMLHttpRequest",
            ...(fetchOptions.headers || {})
          }
        });

        clearTimeout(timeoutId);

        // Auto-logout handling for 401
        if (response.status === 401) {
          if (window.location.pathname.startsWith("/admin") && !window.location.pathname.includes("/login")) {
            showToast("Session expired. Redirecting to login...", "error");
            setTimeout(() => {
              window.location.href = `/admin/login?returnTo=${encodeURIComponent(window.location.pathname)}`;
            }, 1000);
          }
          throw new Error("Unauthorized");
        }

        if (response.status === 403) {
          if (showErrorToast) showToast("Access forbidden (403)", "error");
          throw new Error("Forbidden");
        }

        if (!response.ok) {
          if (response.status >= 500 && attempt < retries - 1) {
            // Server error - retry with backoff
            attempt++;
            const backoff = retryDelay * Math.pow(2, attempt) + Math.random() * 200;
            await new Promise((r) => setTimeout(r, backoff));
            continue;
          }

          let errorMsg = `Request failed (${response.status})`;
          try {
            const errorBody = await response.json();
            if (errorBody.message) errorMsg = errorBody.message;
          } catch (e) {}

          if (showErrorToast) showToast(errorMsg, "error");
          throw new Error(errorMsg);
        }

        const data = await response.json();

        // Save to cache if specified
        if (cacheKey) {
          try {
            localStorage.setItem(
              `cache_${cacheKey}`,
              JSON.stringify({ timestamp: Date.now(), data })
            );
          } catch (e) {}
        }

        return data;
      } catch (error) {
        clearTimeout(timeoutId);

        if (error.name === "AbortError") {
          if (attempt < retries - 1) {
            attempt++;
            await new Promise((r) => setTimeout(r, retryDelay * Math.pow(2, attempt)));
            continue;
          }
          if (showErrorToast) showToast("Network request timed out. Please try again.", "error");
          throw new Error("Request timeout");
        }

        if (attempt >= retries - 1) {
          if (showErrorToast && error.message !== "Unauthorized" && error.message !== "Forbidden") {
            showToast(error.message || "Network connection failed.", "error");
          }
          throw error;
        }

        attempt++;
        await new Promise((r) => setTimeout(r, retryDelay * Math.pow(2, attempt)));
      }
    }
  }

  window.__apiFetcher = resilientFetch;
  window.__showToast = showToast;
})();
