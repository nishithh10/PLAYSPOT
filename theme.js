(function () {
  const root = document.documentElement, mq = matchMedia("(prefers-color-scheme: dark)");
  const saved = () => { try { return localStorage.getItem("ps-theme"); } catch { return null; } };
  const apply = t => {
    root.dataset.theme = t;
    const b = document.getElementById("theme-toggle");
    if (b) b.textContent = t === "dark" ? "Light mode" : "Dark mode";
  };
  apply(saved() || (mq.matches ? "dark" : "light"));
  mq.addEventListener("change", e => { if (!saved()) apply(e.matches ? "dark" : "light"); });
  addEventListener("DOMContentLoaded", () => {
    apply(root.dataset.theme);
    document.getElementById("theme-toggle")?.addEventListener("click", () => {
      const t = root.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("ps-theme", t); } catch {}
      apply(t);
    });
  });
})();

// random halftone: a grid of dots with random sizes, new on every page load
(function () {
  let dots = "";
  for (let x = 7; x < 420; x += 14)
    for (let y = 7; y < 420; y += 14)
      dots += `<circle cx="${x}" cy="${y}" r="${(Math.random() ** 2 * 3.2).toFixed(1)}"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420">${dots}</svg>`;
  document.documentElement.style.setProperty("--dots", `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
})();
