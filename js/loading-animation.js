// Start as soon as the cinema markup is available, independently of the CDNs.
(() => {
  const cinema = document.getElementById('mlsc-loading-screen');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const navigation = performance.getEntriesByType('navigation')[0];
  if (!cinema?.showModal || location.hash || reduced.matches || navigation?.type === 'back_forward') return;

  try {
    if (sessionStorage.getItem('mlsc-intro')) return;
    sessionStorage.setItem('mlsc-intro', 'seen');
  } catch {
    // Storage may be disabled. Keep direct loads usable.
    return;
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  function finish() {
    clearTimeout(timeout);
    listeners.abort();
    cinema.close();
    document.documentElement.classList.remove('in-cinema');
    window.lenis?.start();
    window.lenis?.resize();
    window.ScrollTrigger?.refresh();
  }

  const skip = () => finish();
  const timeout = setTimeout(skip, 3200);
  cinema.querySelector('.skip-cinema').addEventListener('click', skip, { signal });
  cinema.addEventListener('cancel', skip, { signal });
  cinema.addEventListener('animationstart', event => {
    if (event.target === cinema) cinema.dispatchEvent(new Event('project'));
  }, { signal });
  cinema.addEventListener('animationend', event => {
    if (event.animationName === 'through-screen') finish();
  }, { signal });
  window.addEventListener('wheel', skip, { passive: true, signal });
  window.addEventListener('touchmove', skip, { passive: true, signal });
  window.addEventListener('pagehide', skip, { signal });
  reduced.addEventListener('change', skip, { signal });
  document.documentElement.classList.add('in-cinema');
  cinema.showModal();
})();
