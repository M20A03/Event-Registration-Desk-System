/**
 * Breakpoint Detection & Responsive State Manager
 * Categorizes viewports: Mobile (<=680px), Tablet (681px-1024px),
 * Laptop (1025px-1366px), Desktop (>1366px), and detects touch/hover pointer capability.
 */
(function () {
  function getBreakpointState() {
    const width = window.innerWidth;
    const isTouch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
    const isHoverSupported = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    return {
      width,
      height: window.innerHeight,
      isMobile: width <= 680,
      isTablet: width > 680 && width <= 1024,
      isLaptop: width > 1024 && width <= 1366,
      isDesktop: width > 1366,
      isTouch,
      isHoverSupported
    };
  }

  let currentState = getBreakpointState();

  function update() {
    const nextState = getBreakpointState();
    const changed =
      nextState.isMobile !== currentState.isMobile ||
      nextState.isTablet !== currentState.isTablet ||
      nextState.isLaptop !== currentState.isLaptop ||
      nextState.isDesktop !== currentState.isDesktop;

    currentState = nextState;

    if (changed) {
      window.dispatchEvent(
        new CustomEvent("breakpointchange", { detail: currentState })
      );
    }
  }

  let resizeTimer = null;
  window.addEventListener("resize", function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(update, 100);
  });

  window.__getBreakpoint = function () {
    return currentState;
  };
})();
