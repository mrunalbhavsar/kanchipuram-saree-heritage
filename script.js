/* =====================================================================
   3D Cartoon Rajasthani Welcome — Exact 4-Step Orchestration
   STEP 1: Welcome (closed door, both characters OUTSIDE in front)
   STEP 2: Namaste (bow & greet, hold pose briefly)
   STEP 3: Opening the door (turn toward door & swing both panels OUT)
   STEP 4: Final welcome (return to Namaste, open door behind, fade in site)
   ===================================================================== */

(function () {
  'use strict';

  const loader = document.getElementById('welcome-loader');
  const mainSite = document.getElementById('main-site');
  const progressBar = document.getElementById('progress-bar');
  const progressFill = document.getElementById('progress-fill');
  const loaderStatus = document.getElementById('loader-status');
  const loaderPercent = document.getElementById('loader-percent');
  const captionLine = document.getElementById('caption-line');
  const skipBtn = document.getElementById('skip-btn');
  const replayBtn = document.getElementById('replay-btn');
  const heroReplayBtn = document.getElementById('hero-replay-btn');
  const dustCanvas = document.getElementById('dust-canvas');

  const ASSET_URLS = [
    'assets/haveli-door.jpg',
    'assets/door-left.jpg',
    'assets/door-right.jpg',
    'assets/man-cartoon.png',
    'assets/woman-cartoon.png'
  ];

  let sequenceTimers = [];
  let progressRaf = null;
  let hasEntered = false;

  /* -------------------------------------------------------------------
     Subtle Warm Golden Dust Motes
     ------------------------------------------------------------------- */
  function initDustMotes() {
    if (!dustCanvas) return;
    const ctx = dustCanvas.getContext('2d');
    if (!ctx) return;

    const motes = [];
    const count = window.innerWidth < 720 ? 16 : 30;

    function resize() {
      dustCanvas.width = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
      dustCanvas.height = window.innerHeight * Math.min(window.devicePixelRatio || 1, 2);
    }

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < count; i++) {
      motes.push({
        x: Math.random() * dustCanvas.width,
        y: Math.random() * dustCanvas.height,
        r: (Math.random() * 1.8 + 0.6) * (dustCanvas.width / 1280 + 0.6),
        vx: (Math.random() - 0.5) * 0.2,
        vy: -(Math.random() * 0.3 + 0.08),
        alpha: Math.random() * 0.42 + 0.14,
        phase: Math.random() * Math.PI * 2
      });
    }

    function tick(time) {
      ctx.clearRect(0, 0, dustCanvas.width, dustCanvas.height);

      for (const m of motes) {
        m.x += m.vx + Math.sin(time * 0.0005 + m.phase) * 0.1;
        m.y += m.vy;

        if (m.y < -10) {
          m.y = dustCanvas.height + 10;
          m.x = Math.random() * dustCanvas.width;
        }
        if (m.x < -10) m.x = dustCanvas.width + 10;
        if (m.x > dustCanvas.width + 10) m.x = -10;

        const twinkle = m.alpha * (0.65 + 0.35 * Math.sin(time * 0.0018 + m.phase));
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(214, 174, 92, ${twinkle.toFixed(3)})`;
        ctx.fill();
      }

      requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  /* -------------------------------------------------------------------
     Preload & Decode Assets
     ------------------------------------------------------------------- */
  function preloadAssets(urls) {
    return Promise.all(
      urls.map(
        (url) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = () => {
              if (img.decode) {
                img.decode().then(resolve).catch(resolve);
              } else {
                resolve();
              }
            };
            img.onerror = resolve;
            img.src = url;
          })
      )
    );
  }

  /* -------------------------------------------------------------------
     Caption & Progress Helpers
     ------------------------------------------------------------------- */
  function setCaption(text) {
    if (!captionLine) return;
    captionLine.classList.remove('is-visible');
    setTimeout(() => {
      captionLine.textContent = text;
      captionLine.classList.add('is-visible');
    }, 160);
  }

  function setProgress(pct, statusText) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    progressFill.style.width = `${clamped}%`;
    loaderPercent.textContent = `${clamped}%`;
    progressBar.setAttribute('aria-valuenow', String(clamped));
    if (statusText) loaderStatus.textContent = statusText;
  }

  function animateProgress(from, to, durationMs, statusText) {
    if (progressRaf) cancelAnimationFrame(progressRaf);
    if (statusText) loaderStatus.textContent = statusText;
    const start = performance.now();

    function step(now) {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 2.2);
      setProgress(from + (to - from) * eased);
      if (t < 1 && !hasEntered) {
        progressRaf = requestAnimationFrame(step);
      }
    }

    progressRaf = requestAnimationFrame(step);
  }

  function clearTimers() {
    for (const id of sequenceTimers) clearTimeout(id);
    sequenceTimers = [];
    if (progressRaf) {
      cancelAnimationFrame(progressRaf);
      progressRaf = null;
    }
  }

  function schedule(fn, delayMs) {
    sequenceTimers.push(setTimeout(fn, delayMs));
  }

  function setStage(stageClass) {
    loader.classList.remove('stage-welcome', 'stage-namaste', 'stage-opening', 'stage-final-welcome');
    if (stageClass) loader.classList.add(stageClass);
  }

  function finishAndEnterSite() {
    if (hasEntered) return;
    hasEntered = true;
    clearTimers();

    setProgress(100, 'Welcome inside');
    loader.classList.add('is-complete');
    document.body.classList.remove('is-locked');
    mainSite.classList.add('is-visible');
    mainSite.setAttribute('aria-hidden', 'false');
    loader.setAttribute('aria-hidden', 'true');

    if (typeof window.startSilkScene === 'function') {
      window.startSilkScene();
    }
  }

  /* -------------------------------------------------------------------
     Exact 4-Step Royal Rajasthani Welcome Sequence
     ------------------------------------------------------------------- */
  function resetAndRunSequence() {
    clearTimers();
    hasEntered = false;
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.body.classList.add('is-locked');

    if (typeof window.stopSilkScene === 'function') {
      window.stopSilkScene();
    }

    mainSite.classList.remove('is-visible');
    mainSite.setAttribute('aria-hidden', 'true');
    loader.setAttribute('aria-hidden', 'false');
    loader.classList.remove('is-complete', 'stage-welcome', 'stage-namaste', 'stage-opening', 'stage-final-welcome');
    captionLine.classList.remove('is-visible');
    setProgress(0, 'Arriving at the royal haveli');

    // Force reflow so replay always restarts every CSS transition cleanly
    void loader.offsetWidth;

    // STEP 1 — Welcome: Closed grand doorway behind, cartoon couple appears OUTSIDE
    schedule(() => {
      setStage('stage-welcome');
      setCaption('Welcome to Kanchipuram Heritage');
      animateProgress(0, 22, 1050, 'At the royal entrance');
    }, 120);

    // STEP 2 — Namaste: Graceful bow & respectful Namaste greeting hold
    schedule(() => {
      setStage('stage-namaste');
      setCaption('Namaste');
      animateProgress(22, 48, 1700, 'Greeting our honored guest');
    }, 1300);

    // STEP 3 — Opening the door: Both turn slightly & open left/right doors outwards
    schedule(() => {
      setStage('stage-opening');
      setCaption('Please come inside');
      animateProgress(48, 84, 2400, 'Opening the grand wooden doors');
    }, 3250);

    // STEP 4 — Final Welcome: Return to Namaste with wide-open doorway behind them
    schedule(() => {
      setStage('stage-final-welcome');
      setCaption('Namaste & Welcome');
      animateProgress(84, 100, 1700, 'Stepping into royal silk heritage');
    }, 5750);

    // Smooth transition into the main website scene
    schedule(() => {
      finishAndEnterSite();
    }, 7950);
  }

  initDustMotes();

  if (skipBtn) skipBtn.addEventListener('click', finishAndEnterSite);
  if (replayBtn) replayBtn.addEventListener('click', resetAndRunSequence);
  if (heroReplayBtn) heroReplayBtn.addEventListener('click', resetAndRunSequence);

  // If URL jumps directly to a section (#lifecycle-scroll-section or ?skip=1),
  // reveal the site immediately so the user lands right on the animation.
  const directHash =
    window.location.hash === '#lifecycle-scroll-section' ||
    window.location.hash === '#reeling-section' ||
    window.location.hash === '#dyeing-section' ||
    window.location.hash === '#drying-section' ||
    window.location.hash === '#weaving-section' ||
    window.location.hash === '#collection-section' ||
    window.location.hash === '#legacy-section' ||
    window.location.hash === '#finale-section' ||
    window.location.hash === '#closing-section';
  const directSkip = new URLSearchParams(window.location.search).get('skip') === '1';

  preloadAssets(ASSET_URLS).then(() => {
    if (directHash || directSkip) {
      finishAndEnterSite();
      if (directHash) {
        const target = document.querySelector(window.location.hash);
        if (target) {
          setTimeout(() => target.scrollIntoView({ behavior: 'instant' }), 60);
        }
      }
    } else {
      resetAndRunSequence();
    }
  });

  // Scroll-reveal observer for Scene 9: The Legacy of Kanchipuram
  const legacySection = document.getElementById('legacy-section');
  if (legacySection) {
    new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) legacySection.classList.add('is-revealed');
        });
      },
      { threshold: 0.22 }
    ).observe(legacySection);
  }
})();
