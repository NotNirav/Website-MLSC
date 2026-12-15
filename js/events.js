// MLSC PCCOE — shared interactivity for the events roadmap and event detail pages.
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

  // ===== Interactive Events Roadmap: GSAP ScrollTrigger + SVG Path Flight =====

  function initRoadmap() {
    const container = document.querySelector("#roadmap-track-container");
    const path = document.querySelector("#roadmapActivePath");
    const mascot = document.querySelector("#guide-mascot");
    const mascotInner = mascot ? mascot.querySelector(".mascot-flight-inner") : null;
    const stations = document.querySelectorAll(".roadmap-station");

    if (!container || !path || !mascot) return;

    const totalLength = typeof path.getTotalLength === "function" ? path.getTotalLength() : 0;
    if (totalLength === 0) return;

    function updateRoadmap(progress) {
      const clampedProgress = Math.max(0, Math.min(1, progress));
      const len = clampedProgress * totalLength;
      const pt = path.getPointAtLength(len);

      // Calculate tangent angle for natural banking tilt into curves
      const aheadLen = Math.min(totalLength, len + 4);
      const behindLen = Math.max(0, len - 4);
      const ptAhead = path.getPointAtLength(aheadLen);
      const ptBehind = path.getPointAtLength(behindLen);
      const dx = ptAhead.x - ptBehind.x;
      const bank = Math.max(-14, Math.min(14, dx * 0.3));

      // Convert SVG viewBox (1000 x 1600) to percentage
      const pctX = (pt.x / 1000) * 100;
      const pctY = (pt.y / 1600) * 100;

      mascot.style.left = `${pctX.toFixed(2)}%`;
      mascot.style.top = `${pctY.toFixed(2)}%`;

      if (mascotInner) {
        mascotInner.style.transform = `rotate(${bank.toFixed(1)}deg)`;
      }

      // Activate stations as dragon arrives at them
      const stationCount = stations.length;
      stations.forEach((station, idx) => {
        if (idx === 0) {
          station.classList.add("is-active");
          return;
        }
        const stationProgress = stationCount > 1 ? idx / (stationCount - 1) : 0;
        const activateThreshold = stationProgress - 0.027;
        const deactivateThreshold = activateThreshold - 0.012;

        if (clampedProgress >= activateThreshold) {
          station.classList.add("is-active");
        } else if (clampedProgress < deactivateThreshold) {
          station.classList.remove("is-active");
        }
      });
    }

    updateRoadmap(0);

    if (typeof gsap !== "undefined" && typeof ScrollTrigger !== "undefined") {
      gsap.registerPlugin(ScrollTrigger);

      const tracker = { progress: 0 };
      gsap.to(tracker, {
        progress: 1,
        ease: "none",
        scrollTrigger: {
          trigger: container,
          start: "top 72%",
          end: "bottom 68%",
          scrub: 0.35,
          onUpdate: (self) => {
            updateRoadmap(self.progress);
          },
        },
      });

      window.addEventListener("load", () => {
        ScrollTrigger.refresh();
      });
    } else {
      const onScrollFallback = () => {
        const rect = container.getBoundingClientRect();
        const vh = window.innerHeight;
        const start = rect.top - vh * 0.72;
        const totalSpan = rect.height * 0.96;
        const p = Math.max(0, Math.min(1, -start / totalSpan));
        updateRoadmap(p);
      };
      window.addEventListener("scroll", onScrollFallback, { passive: true });
      onScrollFallback();
    }
  }

  // ===== True Infinite Scroll Velocity Marquee for all Event Pages =====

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
    initRoadmap();
    initEventFooter();
  });
})();

