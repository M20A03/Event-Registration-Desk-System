/**
 * 4D Hyper-Scene Canvas Animation
 * Optimized for performance: Clamped DPR, pauses on hidden tabs / battery saving,
 * respects prefers-reduced-motion, and theme-adaptive coloring.
 */
(function () {
  const canvas = document.querySelector("[data-hyper-scene]");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!canvas || prefersReducedMotion) {
    return;
  }

  const ctx = canvas.getContext("2d");
  const points = [];
  const edges = [];
  const particleCount = 36;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let frameId = 0;
  let time = 0;
  let isVisible = true;

  // Build 4D Hypercube vertices
  for (let x = -1; x <= 1; x += 2) {
    for (let y = -1; y <= 1; y += 2) {
      for (let z = -1; z <= 1; z += 2) {
        for (let w = -1; w <= 1; w += 2) {
          points.push([x, y, z, w]);
        }
      }
    }
  }

  // Build 4D Hypercube edges
  for (let i = 0; i < points.length; i += 1) {
    for (let j = i + 1; j < points.length; j += 1) {
      const diff = points[i].reduce(
        (total, value, index) => total + (value !== points[j][index] ? 1 : 0),
        0
      );
      if (diff === 1) {
        edges.push([i, j]);
      }
    }
  }

  const particles = Array.from({ length: particleCount }, (_, index) => ({
    x: Math.random(),
    y: Math.random(),
    radius: 1.2 + Math.random() * 2.2,
    speed: 0.1 + Math.random() * 0.3,
    phase: index * 0.4
  }));

  function rotate(a, b, angle) {
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    return [a * cos - b * sin, a * sin + b * cos];
  }

  function project(point) {
    let [x, y, z, w] = point;
    [x, w] = rotate(x, w, time * 0.45);
    [y, z] = rotate(y, z, time * 0.35);
    [x, z] = rotate(x, z, time * 0.22);
    [y, w] = rotate(y, w, time * 0.25);

    const wDepth = 2.8 / (3.8 - w);
    x *= wDepth;
    y *= wDepth;
    z *= wDepth;

    const zDepth = 360 / (420 - z * 120);
    const scale = Math.min(width, height) * 0.15;

    return {
      x: width * 0.78 + x * scale * zDepth,
      y: height * 0.42 + y * scale * zDepth,
      alpha: 0.2 + zDepth * 0.5
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5); // Cap at 1.5 to save GPU on mobile/Retina
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function draw() {
    if (!isVisible) return;

    time += 0.012;
    ctx.clearRect(0, 0, width, height);

    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    const primaryRgb = isDark ? "20, 184, 166" : "15, 118, 110";

    // Draw Particles
    particles.forEach((particle) => {
      const x = particle.x * width + Math.sin(time + particle.phase) * 20;
      const y = ((particle.y + time * particle.speed * 0.02) % 1) * height;
      const glow = 0.15 + Math.sin(time * 1.5 + particle.phase) * 0.1;

      ctx.beginPath();
      ctx.fillStyle = `rgba(${primaryRgb}, ${glow})`;
      ctx.arc(x, y, particle.radius, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw 4D Tesseract
    const projected = points.map(project);

    edges.forEach(([from, to]) => {
      const start = projected[from];
      const end = projected[to];
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = `rgba(${primaryRgb}, ${Math.min(start.alpha, end.alpha) * (isDark ? 0.6 : 0.8)})`;
      ctx.stroke();
    });

    projected.forEach((point) => {
      ctx.beginPath();
      ctx.fillStyle = `rgba(${primaryRgb}, ${point.alpha})`;
      ctx.arc(point.x, point.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });

    frameId = window.requestAnimationFrame(draw);
  }

  // Lifecycle & Performance Listeners
  let resizeTimer = null;
  window.addEventListener("resize", function () {
    if (resizeTimer) clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resize, 100);
  });

  document.addEventListener("visibilitychange", function () {
    isVisible = document.visibilityState === "visible";
    if (isVisible) {
      frameId = window.requestAnimationFrame(draw);
    } else {
      window.cancelAnimationFrame(frameId);
    }
  });

  window.addEventListener("pagehide", function () {
    window.cancelAnimationFrame(frameId);
  });

  resize();
  draw();
})();
