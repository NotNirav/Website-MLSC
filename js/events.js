// MLSC PCCOE — shared interactivity for event detail pages.
(function () {
  'use strict';

  function typewriter(el) {
    const text = el.getAttribute("data-text") || "";
    const speed = Number(el.getAttribute("data-speed") || 45);
    const delay = Number(el.getAttribute("data-delay") || 0);

    const visible = document.createElement("span");
    visible.setAttribute("aria-hidden", "true");
    const full = document.createElement("span");
    full.className = "sr-only";
    full.textContent = text;
    const caret = document.createElement("span");
    caret.className = "caret";
    caret.setAttribute("aria-hidden", "true");

    el.textContent = "";
    el.appendChild(visible);
    el.appendChild(full);
    el.appendChild(caret);

    let count = 0;
    function tick() {
      if (count >= text.length) return;
      count += 1;
      visible.textContent = text.slice(0, count);
      setTimeout(tick, speed);
    }
    setTimeout(tick, delay);
  }

  function initTypewriters() {
    document.querySelectorAll("[data-typewriter]").forEach(typewriter);
  }

  // ===== True Infinite Scroll Velocity Marquee for Event Detail Pages =====
  function initBelts() {
    document.querySelectorAll("[data-belt]").forEach((belt) => {
      const track = belt.querySelector(".belt-track, .belt-track-reverse");
      if (!track || track.getAttribute("data-doubled")) return;

      const originalHTML = track.innerHTML;
      const initialWidth = track.scrollWidth;
      const targetHalfWidth = Math.max(window.innerWidth || 1920, 1920) + 600;
      const repeatCount = initialWidth > 0 ? Math.max(3, Math.ceil(targetHalfWidth / initialWidth)) : 6;

      let halfHTML = "";
      for (let i = 0; i < repeatCount; i++) {
        halfHTML += originalHTML;
      }

      track.innerHTML = halfHTML + halfHTML;
      track.setAttribute("data-doubled", "true");

      requestAnimationFrame(() => {
        const halfWidth = track.scrollWidth / 2;
        if (halfWidth > 0) {
          const duration = Math.max(20, Math.round(halfWidth / 45));
          track.style.animationDuration = `${duration}s`;
        }
      });
    });
  }

  // ===== Staggered rise-in animation for gallery photos =====
  function initRiseDelays() {
    document.querySelectorAll("[data-rise-index]").forEach((el) => {
      const i = Number(el.getAttribute("data-rise-index"));
      el.style.animationDelay = `${i * 70}ms`;
    });
  }

  // ===== Mount shared footer on event pages =====
  function initEventFooter() {
    if (typeof window.initSharedFooter === "function") {
      window.initSharedFooter();
      return;
    }

    if (!document.querySelector('script[src*="footer.js"]')) {
      const isNested = window.location.pathname.replace(/\\/g, '/').includes('/events/');
      const script = document.createElement("script");
      script.src = isNested ? "../js/footer.js" : "js/footer.js";
      document.body.appendChild(script);
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTypewriters();
    initBelts();
    initRiseDelays();
    initEventFooter();
  });
})();
