(() => {
  const hero = document.querySelector('#hero');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');

  // All local links, including the shared footer, use the same header clearance.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || !link.hash) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target || !window.lenis || motion.matches) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    const offset = -parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    window.lenis.scrollTo(target, { offset, duration: 1.05 });
  });

  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const flight = hero.querySelector('.traveller');
  const takeoff = hero.querySelector('.launch');
  const title = hero.querySelector('#home-title');
  const letters = [...title.querySelectorAll('.glyph')];
  const path = document.querySelector('.home-route path');
  const landing = document.querySelector('.landing');
  const cinema = document.querySelector('#mlsc-loading-screen');
  const media = gsap.matchMedia();

  // Shared coordinates keep the path attached to the lettering even when fonts settle.
  function entrance(fromCinema) {
    const launch = takeoff.getBoundingClientRect();
    const box = title.getBoundingClientRect();
    const x = fraction => box.left + box.width * fraction - launch.left;
    const y = fraction => box.top + box.height * fraction - launch.top;
    const intro = gsap.timeline({ defaults: { ease: 'power2.out' } });
    intro.from(letters, {
      yPercent: fromCinema ? 40 : 12, opacity: fromCinema ? 0 : 1, rotation: i => [-10, 16, -20, 9][i],
      scale: fromCinema ? .72 : .94, duration: .77, stagger: .22, ease: 'back.out(1.65)'
    }, 0);
    // At depth 3 Brie crosses behind M and S and in front of L.
    intro.set(flight, { x: x(.08), y: y(.57), rotation: -22, scaleY: .5, scaleX: -.5, zIndex: 3 }, 0)
      .from(flight, { opacity: 0, duration: .18 }, .15)
      .to(flight, { x: x(.35), y: y(.12), rotation: -6, scaleX: -.72, scaleY: .72, duration: .52 }, .12)
      .to(flight, { x: x(.62), y: y(.54), rotation: 16, ease: 'power1.inOut', duration: .41 }, .64)
      .set(flight, { zIndex: 1 }, 1.02)
      .to(flight, { x: x(.89), y: y(.5), scaleX: -.48, scaleY: .48, rotation: -8, duration: .36 }, 1.05)
      .set(flight, { zIndex: 5, scaleX: .48 }, 1.41)
      .to(flight, { x: 0, y: 0, rotation: 0, scale: 1, duration: .63, ease: 'back.out(1.3)' }, 1.41)
      .from('.sparkles, .launch .flight-trail', { opacity: 0, duration: .45 }, 1.5);
    if (fromCinema) {
      intro.from('.hero-caption, #hero .explore-flight', { y: 16, opacity: 0, stagger: .13, duration: .56 }, 1.14);
    } else {
      intro.timeScale(1.45);
    }
    return intro;
  }

  media.add('(prefers-reduced-motion: no-preference)', () => {
    let intro;
    const project = () => { intro = entrance(true); };
    const settle = () => {
      if (intro && intro.progress() < 1) intro.progress(1);
    };

    const move = gsap.quickSetter(flight, 'css');
    const fade = gsap.quickSetter(landing, 'opacity');
    let distance, bend, delta;
    function measure() {
      const home = hero.getBoundingClientRect();
      const start = takeoff.getBoundingClientRect();
      const end = landing.getBoundingClientRect();
      const x = start.left - home.left; // The traveller is centered on the launch point's left edge.
      const y = start.top - home.top;
      delta = end.left + end.width / 2 - home.left - x;
      distance = end.top + end.height / 2 - home.top - y;
      bend = Math.min(home.width * .98 - x, home.width * .17);
      path.setAttribute('d', `M${x} ${y} c${bend} ${distance / 3} ${delta - bend} ${2 * distance / 3} ${delta} ${distance}`);
    }

    function fly(t) {
      // The cubic's y control points are equally spaced, so y is linear in t.
      const u = 1 - t;
      const x = 3 * u * u * t * bend + 3 * u * t * t * (delta - bend) + t * t * t * delta;
      const arrived = gsap.utils.clamp(0, 1, (t - .95) / .05);
      move({ x, y: distance * t, rotation: 18 * Math.sin(t * Math.PI * 1.6),
        scale: 1 - .26 * Math.sin(t * Math.PI), opacity: 1 - arrived });
      fade(arrived);
    }
    measure();
    const journey = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: 'bottom top', scrub: true,
        invalidateOnRefresh: true,
        onRefresh(self) {
          measure();
          if (!intro?.isActive()) fly(self.progress);
        },
        onUpdate(self) { settle(); fly(self.progress); }
      }
    });
    journey.to('#hero .explore-flight, .launch .flight-trail', { opacity: 0, duration: .14 }, 0)
      .to('.home-route', { opacity: .62, duration: .22 }, .05)
      .to('#home-title, .sparkles, .hero-caption', {
        scale: .58, y: () => hero.offsetHeight * .22, opacity: 0, duration: .75
      }, .01)
      .to('.cloud-high, .cloud-distant', { yPercent: 75, duration: 1 }, 0)
      .to('.cloud-far, .cloud-low', { yPercent: -80, duration: .85 }, 0);
    fly(journey.scrollTrigger.progress);
    if (cinema.open) {
      cinema.addEventListener('project', project, { once: true });
    } else if (!scrollY && (!location.hash || location.hash === '#hero') &&
               performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
      intro = entrance(false);
    }

    gsap.from('.print', {
      scrollTrigger: { trigger: '.yearbook', start: 'top 93%', once: true },
      y: 38, rotation: i => i % 2 ? 6 : -6, stagger: .14, duration: .65, ease: 'power2.out'
    });
    return () => {
      cinema.removeEventListener('project', project);
      intro?.progress(1).kill();
      gsap.set([landing, flight], { clearProps: 'all' });
    };
  });

  media.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const depth = [hero.querySelector('.horizon'), ...letters].map((node, i) => ({
      x: gsap.quickTo(node, 'x', { duration: .6 }),
      y: gsap.quickTo(node, 'y', { duration: .6 }),
      weight: [-15, 8, 4, 10, 6][i]
    }));
    function parallax(event) {
      const x = event ? event.clientX / innerWidth - .5 : 0;
      const y = event ? event.clientY / innerHeight - .5 : 0;
      depth.forEach(layer => {
        layer.x(x * layer.weight);
        layer.y(y * layer.weight);
      });
    }
    const reset = () => parallax(null);
    hero.addEventListener('pointermove', parallax);
    hero.addEventListener('pointerleave', reset);
    return () => {
      hero.removeEventListener('pointermove', parallax);
      hero.removeEventListener('pointerleave', reset);
    };
  });
})();
