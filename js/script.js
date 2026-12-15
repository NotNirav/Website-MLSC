/**
 * MLSC Website Core Script
 * Manages smooth scrolling (Lenis + GSAP ScrollTrigger), navbar & Brie mascot,
 * scroll-stack cards, journey timeline, and achievements carousel.
 */

(function () {
  'use strict';

  // Interactive Glass Card Spotlight Effect
  function attachGlassSpotlight(cards) {
    cards.forEach(card => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      });
    });
  }
  attachGlassSpotlight(document.querySelectorAll('.glass-card'));

  // =========================================================
  // Glassmorphism Navbar Visibility (2nd Viewport & Onwards)
  // =========================================================
  const hero = document.getElementById('hero');
  const glassNavbar = document.getElementById('glass-navbar');
  const navLinks = document.querySelectorAll('.glass-nav-link');
  const navBrand = document.querySelector('.glass-nav-brand');

  let cachedHeroHeight = window.innerHeight;
  function measureHero() {
    const aboutSection = document.getElementById('about');
    if (aboutSection) {
      cachedHeroHeight = aboutSection.offsetTop;
    } else if (hero) {
      cachedHeroHeight = hero.offsetHeight || window.innerHeight;
    }
  }

  function updateNavbarVisibility(scrollTop) {
    if (!hero || !glassNavbar || glassNavbar.classList.contains('navbar-fixed')) return;
    const currentY = typeof scrollTop === 'number' ? scrollTop : window.scrollY;
    // Navbar appears right when the below-fold page just appears (at the white reference line)
    const inBelowFold = currentY >= cachedHeroHeight;
    if (inBelowFold) {
      if (!glassNavbar.classList.contains('visible')) {
        glassNavbar.classList.add('visible');
      }
    } else {
      if (glassNavbar.classList.contains('visible')) {
        glassNavbar.classList.remove('visible');
      }
    }
  }

  function handleAnchorSmoothScroll(e, link) {
    const targetHref = link.getAttribute('href');
    if (targetHref && targetHref.startsWith('#')) {
      const targetElement = document.querySelector(targetHref);
      if (targetElement) {
        e.preventDefault();
        if (globalLenis) {
          globalLenis.scrollTo(targetElement, { offset: 0, duration: 1.2 });
        } else {
          targetElement.scrollIntoView({ behavior: 'smooth' });
        }
      }
    }
  }

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => handleAnchorSmoothScroll(e, link));
  });

  if (navBrand) {
    navBrand.addEventListener('click', (e) => handleAnchorSmoothScroll(e, navBrand));
  }

  document.querySelectorAll('.scroll-stack-arrow').forEach(arrow => {
    arrow.addEventListener('click', (e) => handleAnchorSmoothScroll(e, arrow));
  });

  // =========================================================
  // Global Lenis Smooth Scroll (Whole Website)
  // Calibrated for ultra-luxurious, weighted liquid inertia
  // =========================================================
  let globalLenis = null;

  function initGlobalLenis() {
    if (globalLenis) return globalLenis;
    if (typeof window !== 'undefined' && window.lenis) {
      globalLenis = window.lenis;
      return globalLenis;
    }
    if (typeof Lenis === 'undefined') return null;
    try {
      globalLenis = new Lenis({
        lerp: 0.07, // Liquid inertia damping — gives that silky, weighty Awwwards-style glide
        wheelMultiplier: 0.8, // Calibrated pace for buttery smooth scrolling
        touchMultiplier: 1.2,
        smoothWheel: true,
        infinite: false,
        orientation: 'vertical',
        gestureOrientation: 'vertical'
      });
      window.lenis = globalLenis;

      // Synchronize Lenis with GSAP Ticker if available for zero-jitter rendering
      if (typeof gsap !== 'undefined') {
        if (typeof ScrollTrigger !== 'undefined') {
          gsap.registerPlugin(ScrollTrigger);
          globalLenis.on('scroll', ScrollTrigger.update);
        }
        if (!window.__lenisTickerBound) {
          window.__lenisTickerBound = true;
          gsap.ticker.add((time) => {
            globalLenis.raf(time * 1000);
          });
          gsap.ticker.lagSmoothing(0);
        }
      } else {
        function raf(time) {
          globalLenis.raf(time);
          requestAnimationFrame(raf);
        }
        requestAnimationFrame(raf);
      }
    } catch (err) {
      console.warn('Global Lenis init error:', err);
    }
    return globalLenis;
  }

  // =========================================================
  // Cinematic ScrollTrigger Parallax & Depth Animations
  // =========================================================
  function initScrollAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    // 1. Hero Title: Cinematic Parallax & Scale-down on scroll
    const heroTitle = document.querySelector('.hero-raw-title');
    const heroSection = document.getElementById('hero');
    if (heroTitle && heroSection) {
      gsap.to(heroTitle, {
        scrollTrigger: {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 1.2,
          invalidateOnRefresh: true
        },
        y: 110,
        scale: 0.86,
        opacity: 0.08,
        ease: 'power1.out'
      });
    }

    // 2. About Us Section: Silky Elevation & Reveal
    const aboutContainer = document.querySelector('.about-container');
    const aboutSection = document.getElementById('about');
    if (aboutContainer && aboutSection) {
      gsap.fromTo(
        aboutContainer,
        { opacity: 0.7, y: 40, scale: 0.98 },
        {
          scrollTrigger: {
            trigger: aboutSection,
            start: 'top 85%',
            end: 'top 30%',
            scrub: 1.2,
            invalidateOnRefresh: true
          },
          opacity: 1,
          y: 0,
          scale: 1,
          ease: 'power2.out'
        }
      );
    }
  }

  // =========================================================
  // React Bits: ScrollStack Component Logic (Window Scroll)
  // High-performance cached layout to prevent scroll thrashing
  // =========================================================
  function initScrollStack(options = {}) {
    const cards = Array.from(document.querySelectorAll('.scroll-stack-card'));
    if (!cards.length) return null;

    const itemDistance = options.itemDistance !== undefined ? options.itemDistance : 140;
    const itemScale = options.itemScale !== undefined ? options.itemScale : 0.035;
    const itemStackDistance = options.itemStackDistance !== undefined ? options.itemStackDistance : 24;
    const stackPosition = options.stackPosition || '18%';
    const scaleEndPosition = options.scaleEndPosition || '8%';
    const baseScale = options.baseScale !== undefined ? options.baseScale : 0.84;
    const onStackComplete = options.onStackComplete;

    let stackCompleted = false;
    const lastTransforms = new Map();

    cards.forEach((card, i) => {
      if (i < cards.length - 1) {
        card.style.marginBottom = `${itemDistance}px`;
      }
      card.style.transformOrigin = 'top center';
      card.style.backfaceVisibility = 'hidden';
      card.style.transform = 'translateZ(0)';
      card.style.webkitTransform = 'translateZ(0)';
    });

    const calculateProgress = (scrollTop, start, end) => {
      if (scrollTop < start) return 0;
      if (scrollTop > end) return 1;
      return (scrollTop - start) / (end - start);
    };

    const parsePercentage = (value, containerHeight) => {
      if (typeof value === 'string' && value.includes('%')) {
        return (parseFloat(value) / 100) * containerHeight;
      }
      return parseFloat(value);
    };

    // Calculate un-transformed offset from document top
    const getElementDocumentTop = (element) => {
      let top = 0;
      let curr = element;
      while (curr) {
        top += curr.offsetTop || 0;
        curr = curr.offsetParent;
      }
      return top;
    };

    let cachedCards = [];
    let endElementTop = 0;
    let stackPositionPx = 0;
    let scaleEndPositionPx = 0;
    let containerHeight = 0;

    const measureLayout = () => {
      containerHeight = window.innerHeight;
      stackPositionPx = parsePercentage(stackPosition, containerHeight);
      scaleEndPositionPx = parsePercentage(scaleEndPosition, containerHeight);

      const endElement = document.querySelector('.scroll-stack-end');
      endElementTop = endElement ? getElementDocumentTop(endElement) : 0;

      const lastCard = cards[cards.length - 1];
      const lastCardTop = lastCard ? getElementDocumentTop(lastCard) : 0;
      const lastCardPinStart = lastCardTop - stackPositionPx - itemStackDistance * (cards.length - 1);
      const unifiedPinEnd = lastCardPinStart + 60;

      cachedCards = cards.map((card, i) => {
        const cardTop = getElementDocumentTop(card);
        const triggerStart = cardTop - stackPositionPx - itemStackDistance * i;
        const triggerEnd = cardTop - scaleEndPositionPx;
        const pinStart = cardTop - stackPositionPx - itemStackDistance * i;
        const pinEnd = Math.max(pinStart + 20, unifiedPinEnd);
        const targetScale = baseScale + i * itemScale;
        const stackOffset = stackPositionPx + itemStackDistance * i;

        return {
          card,
          index: i,
          cardTop,
          triggerStart,
          triggerEnd,
          pinStart,
          pinEnd,
          targetScale,
          stackOffset
        };
      });
    };

    measureLayout();

    const updateCardTransforms = (customScrollTop) => {
      if (!cachedCards.length) return;

      const scrollTop = typeof customScrollTop === 'number' ? customScrollTop : window.scrollY;

      for (let i = 0; i < cachedCards.length; i++) {
        const item = cachedCards[i];
        const { card, cardTop, triggerStart, triggerEnd, pinStart, pinEnd, targetScale, stackOffset } = item;

        const scaleProgress = calculateProgress(scrollTop, triggerStart, triggerEnd);
        const scale = 1 - scaleProgress * (1 - targetScale);
        const depthDim = 1 - (scaleProgress * 0.12);

        let translateY = 0;
        if (scrollTop >= pinStart && scrollTop <= pinEnd) {
          translateY = scrollTop - cardTop + stackOffset;
        } else if (scrollTop > pinEnd) {
          translateY = pinEnd - cardTop + stackOffset;
        }

        if (typeof gsap !== 'undefined') {
          gsap.set(card, {
            y: translateY,
            scale: scale,
            filter: `brightness(${depthDim})`,
            force3D: true,
            overwrite: 'auto'
          });
        } else {
          card.style.transform = `translate3d(0, ${translateY}px, 0) scale(${scale})`;
          card.style.filter = `brightness(${depthDim})`;
        }

        if (i === cachedCards.length - 1) {
          const isInView = scrollTop >= pinStart && scrollTop <= pinEnd;
          if (isInView && !stackCompleted) {
            stackCompleted = true;
            if (typeof onStackComplete === 'function') onStackComplete();
          } else if (!isInView && stackCompleted) {
            stackCompleted = false;
          }
        }
      }
    };

    return {
      update: updateCardTransforms,
      measure: measureLayout
    };
  }

  // =========================================================
  // Achievements: Scroll-Driven Journey Timeline Logic
  // =========================================================
  function initJourneyTimeline() {
    const journeySection = document.getElementById('our-journey');
    if (!journeySection) return null;

    const stickyContainer = document.getElementById('journey-sticky-container');
    const lineFill = document.getElementById('journey-line-fill');
    const milestoneItems = Array.from(journeySection.querySelectorAll('.journey-milestone-item'));

    if (!lineFill || !milestoneItems.length) return null;

    let isMobile = window.innerWidth <= 820;
    let cachedSectionTop = 0;
    let cachedScrollDistance = 0;

    const getElementDocTop = (element) => {
      let top = 0;
      let curr = element;
      while (curr) {
        top += curr.offsetTop || 0;
        curr = curr.offsetParent;
      }
      return top;
    };

    function measureLayout() {
      isMobile = window.innerWidth <= 820;
      cachedSectionTop = getElementDocTop(journeySection);
      const sectionHeight = journeySection.offsetHeight;
      const viewportHeight = window.innerHeight;
      cachedScrollDistance = Math.max(1, sectionHeight - viewportHeight);
    }

    measureLayout();

    function applyProgress(progress) {
      lineFill.style.transform = `translateY(-50%) scaleX(${progress})`;

      const count = milestoneItems.length;
      milestoneItems.forEach((item, index) => {
        const target = index === 0 ? 0 : (index / (count - 1)) * 0.96;
        if (progress >= target) {
          if (!item.classList.contains('is-active')) item.classList.add('is-active');
        } else {
          if (item.classList.contains('is-active')) item.classList.remove('is-active');
        }
      });
    }

    // GSAP ScrollTrigger Integration for Buttery Smooth Scrubbing
    let scrollTriggerInstance = null;
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined' && !isMobile) {
      gsap.registerPlugin(ScrollTrigger);
      scrollTriggerInstance = ScrollTrigger.create({
        trigger: journeySection,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          applyProgress(self.progress);
        }
      });
    }

    function updateTimeline(customScrollTop) {
      const scrollTop = typeof customScrollTop === 'number' ? customScrollTop : window.scrollY;

      if (!isMobile) {
        // Desktop: If ScrollTrigger is active, it handles progress; otherwise update directly
        if (!scrollTriggerInstance) {
          const relY = scrollTop - cachedSectionTop;
          const progress = Math.min(1, Math.max(0, relY / cachedScrollDistance));
          applyProgress(progress);
        }
      } else {
        // Mobile Vertical Timeline Progress
        if (stickyContainer) stickyContainer.style.transform = 'none';

        const rect = journeySection.getBoundingClientRect();
        const vh = window.innerHeight;
        const totalTravel = journeySection.offsetHeight;
        const currentProgress = Math.min(1, Math.max(0, (vh * 0.65 - rect.top) / (totalTravel * 0.85)));

        lineFill.style.transform = `scaleY(${currentProgress})`;

        // Reveal each milestone as it enters around 75% of viewport
        milestoneItems.forEach(item => {
          const itemRect = item.getBoundingClientRect();
          if (itemRect.top <= vh * 0.75) {
            if (!item.classList.contains('is-active')) item.classList.add('is-active');
          } else {
            if (item.classList.contains('is-active')) item.classList.remove('is-active');
          }
        });
      }
    }

    return {
      update: updateTimeline,
      measure: measureLayout
    };
  }

  // =========================================================
  // Achievements: Hackathon Winners 3D Single-Row Carousel (Parity with Teams Page)
  // =========================================================
  let hackathonCarouselInstance = null;

  function initHackathonWinnersCarousel() {
    const showcase = document.getElementById('winner-showcase');
    const stage = document.getElementById('winner-stage');
    const slidesWrap = document.getElementById('winner-slides');
    if (!showcase || !stage || !slidesWrap) return null;

    const slides = Array.from(slidesWrap.querySelectorAll('.winner-slide'));
    if (!slides.length) return null;

    const rail = document.getElementById('winner-rail');
    const prevBtn = document.getElementById('winner-prev-btn');
    const nextBtn = document.getElementById('winner-next-btn');
    const counter = document.getElementById('winner-counter');
    const lightbox = document.getElementById('winner-lightbox');
    const lightboxImg = document.getElementById('winner-lightbox-img');
    const lightboxCaption = document.getElementById('winner-lightbox-caption');
    const lightboxClose = document.getElementById('winner-lightbox-close');

    const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = slides.length;
    let currentIndex = 0;
    let autoPlayTimer = null;
    const tabs = [];

    // Apply per-slide brand accent and build synchronized editorial selector tabs
    if (rail) rail.innerHTML = '';

    slides.forEach((slide, idx) => {
      const accent = slide.getAttribute('data-accent') || '#00a4ef';
      slide.style.setProperty('--slide-accent', accent);

      const img = slide.querySelector('.winner-photo');
      const headingEl = slide.querySelector('.winner-heading');
      const compEl = slide.querySelector('.winner-competition');
      const shortLabel = slide.getAttribute('data-short') || (compEl ? compEl.textContent.trim() : '');
      const titleText = headingEl ? headingEl.textContent.trim() : `Winner ${idx + 1}`;

      if (rail) {
        const tab = document.createElement('button');
        tab.type = 'button';
        tab.className = 'winner-tab' + (idx === 0 ? ' is-active' : '');
        tab.id = `winner-tab-${idx}`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
        tab.setAttribute('aria-controls', slide.id || `winner-panel-${idx}`);
        tab.style.setProperty('--tab-accent', accent);

        if (img) {
          const thumb = document.createElement('img');
          thumb.className = 'winner-tab-thumb';
          thumb.src = img.getAttribute('src');
          thumb.alt = '';
          thumb.setAttribute('aria-hidden', 'true');
          thumb.loading = 'lazy';
          tab.appendChild(thumb);
        }

        const copy = document.createElement('span');
        copy.className = 'winner-tab-copy';
        const titleSpan = document.createElement('span');
        titleSpan.className = 'winner-tab-title';
        titleSpan.textContent = titleText;
        const subSpan = document.createElement('span');
        subSpan.className = 'winner-tab-sub';
        subSpan.textContent = shortLabel;
        copy.appendChild(titleSpan);
        copy.appendChild(subSpan);
        tab.appendChild(copy);

        tab.addEventListener('click', () => {
          goTo(idx);
          resetAutoPlay();
        });

        rail.appendChild(tab);
        tabs.push(tab);
      }

      // Wire full-resolution photo lightbox trigger
      const trigger = slide.querySelector('.winner-media-trigger');
      if (trigger && img && lightbox && lightboxImg) {
        trigger.addEventListener('click', () => {
          stopAutoPlay();
          lightboxImg.src = img.getAttribute('src');
          lightboxImg.alt = img.getAttribute('alt') || titleText;
          if (lightboxCaption) {
            const membersEl = slide.querySelector('.winner-meta-val');
            const members = membersEl ? membersEl.textContent.trim() : '';
            lightboxCaption.textContent = members ? `${titleText} (${members})` : titleText;
          }
          if (typeof lightbox.showModal === 'function') {
            lightbox.showModal();
          }
        });
      }
    });

    if (lightbox) {
      if (lightboxClose) {
        lightboxClose.addEventListener('click', () => lightbox.close());
      }
      lightbox.addEventListener('click', (e) => {
        if (e.target === lightbox) lightbox.close();
      });
      lightbox.addEventListener('close', () => {
        startAutoPlay();
      });
    }

    function updateView() {
      slides.forEach((slide, idx) => {
        const active = idx === currentIndex;
        slide.classList.toggle('is-active', active);
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });

      tabs.forEach((tab, idx) => {
        const active = idx === currentIndex;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        if (active && rail) {
          const targetLeft = tab.offsetLeft - (rail.clientWidth - tab.clientWidth) / 2;
          rail.scrollTo({ left: Math.max(0, targetLeft), behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        }
      });

      if (counter) {
        counter.textContent = `${currentIndex + 1} / ${total}`;
      }
    }

    function goTo(targetIdx) {
      if (total <= 1) return;
      currentIndex = ((targetIdx % total) + total) % total;
      updateView();
    }

    function next() {
      goTo(currentIndex + 1);
    }

    function prev() {
      goTo(currentIndex - 1);
    }

    function startAutoPlay() {
      if (prefersReducedMotion || total <= 1) return;
      stopAutoPlay();
      autoPlayTimer = setInterval(next, 6500);
    }

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
    }

    function resetAutoPlay() {
      stopAutoPlay();
      startAutoPlay();
    }

    if (prevBtn) {
      prevBtn.addEventListener('click', () => {
        prev();
        resetAutoPlay();
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        next();
        resetAutoPlay();
      });
    }

    showcase.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prev();
        resetAutoPlay();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        next();
        resetAutoPlay();
      } else if (e.key === 'Home') {
        e.preventDefault();
        goTo(0);
        resetAutoPlay();
      } else if (e.key === 'End') {
        e.preventDefault();
        goTo(total - 1);
        resetAutoPlay();
      }
    });

    // Touch swipe support on the showcase stage
    let touchStartX = 0;
    let touchStartY = 0;
    let touchDeltaX = 0;
    let isHorizontalSwipe = null;

    stage.addEventListener('touchstart', (e) => {
      if (e.touches.length > 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchDeltaX = 0;
      isHorizontalSwipe = null;
      stopAutoPlay();
    }, { passive: true });

    stage.addEventListener('touchmove', (e) => {
      if (e.touches.length > 1) return;
      touchDeltaX = e.touches[0].clientX - touchStartX;
      const deltaY = Math.abs(e.touches[0].clientY - touchStartY);
      if (isHorizontalSwipe === null && (Math.abs(touchDeltaX) > 8 || deltaY > 8)) {
        isHorizontalSwipe = Math.abs(touchDeltaX) > deltaY;
      }
    }, { passive: true });

    stage.addEventListener('touchend', () => {
      if (isHorizontalSwipe) {
        if (touchDeltaX < -45) next();
        else if (touchDeltaX > 45) prev();
      }
      startAutoPlay();
    }, { passive: true });

    showcase.addEventListener('mouseenter', stopAutoPlay);
    showcase.addEventListener('mouseleave', startAutoPlay);

    updateView();

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) startAutoPlay();
          else stopAutoPlay();
        });
      }, { threshold: 0.2 });
      observer.observe(showcase);
    } else {
      startAutoPlay();
    }

    return {
      updatePositions: updateView,
      next,
      prev,
      goTo
    };
  }

  // =========================================================
  // App Orchestration (Single Global Initialization)
  // =========================================================
  let scrollStackInstance = null;
  let journeyTimelineInstance = null;

  function onScrollHandler(e) {
    const scrollY = (e && typeof e.scroll === 'number') ? e.scroll : window.scrollY;
    if (scrollStackInstance) scrollStackInstance.update(scrollY);
    if (journeyTimelineInstance) journeyTimelineInstance.update(scrollY);
    updateNavbarVisibility(scrollY);
  }

  function onResizeHandler() {
    measureHero();
    if (globalLenis) {
      globalLenis.resize();
    }
    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.refresh();
    }
    if (scrollStackInstance) {
      scrollStackInstance.measure();
      scrollStackInstance.update(window.scrollY);
    }
    if (journeyTimelineInstance) {
      journeyTimelineInstance.measure();
      journeyTimelineInstance.update(window.scrollY);
    }
    if (hackathonCarouselInstance) {
      hackathonCarouselInstance.updatePositions();
    }
    updateNavbarVisibility(window.scrollY);
  }

  // =========================================================
  // Interactive Brie Mascot Navbar Interaction
  // =========================================================
  function initBrieNavbar() {
    const navContainer = document.querySelector('.glass-nav-container');
    const navLinksContainer = document.querySelector('.glass-nav-links');
    if (!navContainer || !navLinksContainer) return;

    let mascot = navContainer.querySelector('.brie-nav-mascot');

    if (!mascot) {
      mascot = document.createElement('div');
      mascot.className = 'brie-nav-mascot';
      mascot.setAttribute('aria-hidden', 'true');
      mascot.style.opacity = '0';
      mascot.style.transition = 'none';

      const isSubFolder = window.location.pathname.includes('/events/');
      const mascotPath = isSubFolder ? '../assets/images/mascots/brie-navbar.svg' : 'assets/images/mascots/brie-navbar.svg';

      const img = document.createElement('img');
      img.src = mascotPath;
      img.alt = 'Brie Mascot';
      mascot.appendChild(img);
      navContainer.appendChild(mascot);
    }

    const navLinks = navLinksContainer.querySelectorAll('.glass-nav-link');
    let activeLink = navLinksContainer.querySelector('.glass-nav-link.active') || navLinks[0];
    let currentTargetLink = activeLink;

    function positionMascot(targetLink, animate = true) {
      if (!targetLink || !mascot) return;
      currentTargetLink = targetLink;

      const containerRect = navContainer.getBoundingClientRect();
      const linkRect = targetLink.getBoundingClientRect();

      if (linkRect.width === 0 && linkRect.height === 0) return;

      const mascotWidth = mascot.offsetWidth || 56;
      const mascotHeight = mascot.offsetHeight || 52;

      // Center horizontally over target item's bounding box
      const targetX = (linkRect.left - containerRect.left) + (linkRect.width / 2) - (mascotWidth / 2);

      // Position vertically relative to target item's top edge so paws overlap naturally (~10px overlap)
      const PAW_OVERLAP = 10;
      const targetY = (linkRect.top - containerRect.top) - mascotHeight + PAW_OVERLAP;

      if (!animate) {
        mascot.style.transition = 'none';
      }

      mascot.style.transform = `translate3d(${Math.round(targetX * 10) / 10}px, ${Math.round(targetY * 10) / 10}px, 0)`;

      if (!animate) {
        // Force reflow so transform is applied instantly before transition is enabled
        void mascot.offsetHeight;
        requestAnimationFrame(() => {
          mascot.style.opacity = '1';
          setTimeout(() => {
            mascot.style.transition = '';
          }, 50);
        });
      } else {
        mascot.style.opacity = '1';
      }
    }

    // Immediate non-animated initial positioning above the active link
    positionMascot(activeLink, false);

    const imgElement = mascot.querySelector('img');
    if (imgElement) {
      if (imgElement.complete) {
        positionMascot(activeLink, false);
      } else {
        imgElement.addEventListener('load', () => {
          positionMascot(currentTargetLink || activeLink, false);
        });
      }
    }

    // Hover bindings
    navLinks.forEach(link => {
      link.addEventListener('mouseenter', () => {
        positionMascot(link, true);
      });
    });

    navContainer.addEventListener('mouseleave', () => {
      activeLink = navLinksContainer.querySelector('.glass-nav-link.active') || navLinks[0];
      positionMascot(activeLink, true);
    });

    window.addEventListener('resize', () => {
      activeLink = navLinksContainer.querySelector('.glass-nav-link.active') || navLinks[0];
      positionMascot(currentTargetLink || activeLink, false);
    });
  }

  // =========================================================
  // Homepage: Interactive Programs & Initiatives Live Stage
  // =========================================================
  function initProgramsShowcase() {
    const showcase = document.getElementById('programs-showcase');
    const stage = document.getElementById('programs-stage');
    if (!showcase || !stage) return;

    const rows = Array.from(showcase.querySelectorAll('.program-row'));
    const photoEl = document.getElementById('programs-stage-photo');
    const mascotEl = document.getElementById('programs-stage-mascot');
    const titleEl = document.getElementById('programs-stage-title');
    const descEl = document.getElementById('programs-stage-desc');
    const ctaEl = document.getElementById('programs-stage-cta');

    if (!rows.length) return;

    let activeIdx = 0;

    function selectProgram(idx) {
      if (idx === activeIdx && rows[idx].classList.contains('is-active')) return;
      activeIdx = idx;

      const row = rows[idx];
      const accent = row.getAttribute('data-accent') || '#00a4ef';
      const photo = row.getAttribute('data-photo') || '';
      const photoAlt = row.getAttribute('data-photo-alt') || '';
      const photoPos = row.getAttribute('data-photo-pos') || 'center 35%';
      const mascot = row.getAttribute('data-mascot') || '';
      const summary = row.getAttribute('data-summary') || '';
      const href = row.getAttribute('href') || 'events.html';
      const titleText = (row.querySelector('.program-row-title')?.textContent || '').trim();

      rows.forEach((r, i) => {
        r.classList.toggle('is-active', i === idx);
        r.style.setProperty('--row-accent', r.getAttribute('data-accent') || '#00a4ef');
      });

      stage.style.setProperty('--stage-accent', accent);
      stage.classList.add('is-switching');

      requestAnimationFrame(() => {
        if (photoEl && photo) {
          photoEl.src = photo;
          photoEl.alt = photoAlt;
          photoEl.style.objectPosition = photoPos;
        }
        if (mascotEl && mascot) {
          mascotEl.src = mascot;
        }
        if (titleEl) titleEl.textContent = titleText;
        if (descEl) descEl.textContent = summary;
        if (ctaEl) {
          ctaEl.setAttribute('href', href);
          const span = ctaEl.querySelector('span');
          if (span) span.textContent = `Explore ${titleText}`;
        }
        setTimeout(() => stage.classList.remove('is-switching'), 160);
      });
    }

    rows.forEach((row, idx) => {
      row.style.setProperty('--row-accent', row.getAttribute('data-accent') || '#00a4ef');
      row.addEventListener('mouseenter', () => selectProgram(idx));
      row.addEventListener('focus', () => selectProgram(idx));
    });
  }

  let isAppInitialized = false;
  function initApp() {
    if (isAppInitialized) return;
    isAppInitialized = true;

    measureHero();
    const lenis = initGlobalLenis();
    scrollStackInstance = initScrollStack();
    initScrollAnimations();
    journeyTimelineInstance = initJourneyTimeline();
    hackathonCarouselInstance = initHackathonWinnersCarousel();
    initProgramsShowcase();
    initBrieNavbar();

    if (lenis) {
      lenis.on('scroll', onScrollHandler);
    } else {
      window.addEventListener('scroll', onScrollHandler, { passive: true });
    }

    window.addEventListener('resize', onResizeHandler);
    window.addEventListener('load', () => {
      if (globalLenis) globalLenis.resize();
      if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
      onResizeHandler();
    });

    onScrollHandler({ scroll: window.scrollY });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
