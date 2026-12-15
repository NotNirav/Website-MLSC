(() => {
  const scene = document.getElementById('flight');
  const guide = scene.querySelector('.flight-guide');
  const flying = guide.querySelector('.flying');
  const poses = guide.querySelectorAll('.flight-pose');
  let activePose;
  const route = scene.querySelector('#route-line');
  const stops = [...scene.querySelectorAll('.flight-stop')];
  const anchors = [...scene.querySelectorAll('.flight-point')];
  const end = scene.querySelector('.flight-end');
  const sleeper = end.querySelector('img');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const mobile = matchMedia('(max-width: 740px)');
  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = t => t * t * (3 - 2 * t);
  let points, origin, maxScroll, frame, currentY, targetY, lastTime;

  function measure() {
    const rect = scene.getBoundingClientRect();
    origin = rect.top + window.scrollY;
    maxScroll = document.documentElement.scrollHeight - innerHeight - origin;
    points = anchors.map(anchor => {
      const box = anchor.getBoundingClientRect();
      return { x: box.left - rect.left, y: box.top - rect.top };
    });

    // Bank out from the hero and finish crossing before reaching the footer text.
    const start = points[0];
    const landing = points.at(-1);
    const horizon = end.getBoundingClientRect().top - rect.top;
    points.splice(1, 0, {
      x: rect.width * (mobile.matches ? .78 : .83),
      y: start.y + (points[1].y - start.y) * .46,
    });
    points.splice(-1, 0, { x: landing.x, y: horizon });

    // Keeping the two controls at thirds makes y linear along each Bézier.
    // The corresponding x is smoothstep, so the guide follows the drawn line exactly.
    let d = `M ${start.x} ${start.y}`;
    for (let i = 1; i < points.length - 1; i++) {
      const a = points[i - 1];
      const b = points[i];
      const third = (b.y - a.y) / 3;
      d += ` C ${a.x} ${a.y + third} ${b.x} ${b.y - third} ${b.x} ${b.y}`;
    }
    route.setAttribute('d', d);
    updateTarget();
    currentY = targetY;
    draw();
    guide.style.visibility = 'visible';
  }

  function updateTarget() {
    const scroll = window.scrollY - origin;
    const start = points[0].y;
    const finish = points.at(-1).y;
    // Ease the mobile hero up toward the centre of the viewport as it scrolls away.
    const focus = innerHeight * .51;
    const y = scroll + focus + (start - focus) * (1 - clamp(scroll / start));
    // On tall displays the foot of the page may fall above the viewport centre.
    const remaining = Math.max(0, finish - maxScroll - focus);
    const adjusted = y + remaining * ease(clamp((scroll - maxScroll + innerHeight * .5) / (innerHeight * .5)));
    targetY = reduced.matches ? start : Math.max(start, Math.min(adjusted, finish));
    // Skip offscreen travel on Home/End, history restoration and long scroll jumps.
    if (Math.abs(targetY - currentY) > innerHeight * .65) {
      currentY = targetY;
      draw();
    } else if (!frame && currentY !== targetY) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }

  function draw() {
    let i = 1;
    while (i < points.length - 1 && currentY > points[i].y) i++;
    const a = points[i - 1];
    const b = points[i];
    const t = clamp((currentY - a.y) / (b.y - a.y));
    const x = a.x + (b.x - a.x) * ease(t);
    const first = points[0].y;
    const launch = ease(clamp((currentY - first) / (points[1].y - first)));
    const landing = i === points.length - 1 ? t : 0;
    const rest = ease(clamp((landing - .82) / .18));
    const scale = 1 - launch * (mobile.matches ? .49 : .33);
    const heading = Math.sign(b.x - a.x);
    const face = i <= 2 || !heading ? 1 : -heading;
    const wave = Math.sin(Math.PI * t);
    // Separate the six arrivals from the banking, rolling and gliding between them.
    const nearest = t < .5 ? i - 1 : i;
    const stopIndex = nearest - 2;
    // Brie accelerates out of Datathon and sprints all the way to Codesprint.
    const sprint = i === 6 && t >= .22;
    const nearStop = Math.min(t, 1 - t) < .22;
    const pose = sprint ? poses[4] : (nearStop && poses[stopIndex]);
    if (activePose !== pose) {
      if (activePose) activePose.hidden = true;
      if (pose) pose.hidden = false;
      flying.style.opacity = pose ? 0 : 1;
      activePose = pose;
    }

    // The roll occupies just the stretch between PRAXIS and Datathon.
    const roll = i === 5 ? 360 * ease(clamp((t - .23) / .54)) : 0;
    const bank = i <= 2 ? -12 * launch : heading * wave * 24;
    flying.style.rotate = `${bank + roll}deg`;
    flying.style.scale = `${face} 1`;
    guide.style.transform = `translate3d(${x}px, ${currentY}px, 0) translate(-50%, -50%) scale(${scale})`;
    guide.style.opacity = 1 - rest;
    sleeper.style.opacity = reduced.matches ? 1 : rest;
    stops.forEach((stop, index) => {
      stop.classList.toggle('is-current', index === stopIndex && Math.min(t, 1 - t) < .12);
      stop.classList.toggle('passed', currentY >= points[index + 2].y);
    });
  }

  function tick(time) {
    const elapsed = Math.max(0, time - lastTime);
    lastTime = time;
    currentY += (targetY - currentY) * (1 - Math.exp(-elapsed / 70));
    if (Math.abs(currentY - targetY) < .25) currentY = targetY;
    draw();
    frame = currentY === targetY ? 0 : requestAnimationFrame(tick);
  }

  measure();
  new ResizeObserver(measure).observe(scene);
  reduced.addEventListener('change', measure);
  window.addEventListener('resize', measure);
  window.addEventListener('scroll', updateTarget, { passive: true });
})();
