import { useState, useEffect } from "react";

export interface BreakpointState {
  width: number;
  height: number;
  isMobile: boolean;
  isTablet: boolean;
  isLaptop: boolean;
  isDesktop: boolean;
  isTouch: boolean;
  isHoverSupported: boolean;
}

export function useBreakpoint(): BreakpointState {
  const [state, setState] = useState<BreakpointState>(() => {
    if (typeof window === "undefined") {
      return {
        width: 1200,
        height: 800,
        isMobile: false,
        isTablet: false,
        isLaptop: true,
        isDesktop: false,
        isTouch: false,
        isHoverSupported: true
      };
    }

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
  });

  useEffect(() => {
    function handleResize() {
      const width = window.innerWidth;
      const isTouch = window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
      const isHoverSupported = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

      setState({
        width,
        height: window.innerHeight,
        isMobile: width <= 680,
        isTablet: width > 680 && width <= 1024,
        isLaptop: width > 1024 && width <= 1366,
        isDesktop: width > 1366,
        isTouch,
        isHoverSupported
      });
    }

    let timer: NodeJS.Timeout | null = null;
    const debouncedResize = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(handleResize, 100);
    };

    window.addEventListener("resize", debouncedResize);
    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("resize", debouncedResize);
    };
  }, []);

  return state;
}
