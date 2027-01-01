/* =====================================================================
   Lenis Smooth Scroll Integration
   Ultra-smooth inertial scrolling across all 8 Kanchipuram scenes
   ===================================================================== */

import Lenis from './node_modules/lenis/dist/lenis.mjs';

const lenis = new Lenis({
  duration: 1.25,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  orientation: 'vertical',
  gestureOrientation: 'vertical',
  smoothWheel: true,
  wheelMultiplier: 0.95,
  touchMultiplier: 1.5,
  infinite: false
});

function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}

requestAnimationFrame(raf);

// Smooth anchor navigation (e.g. "Scroll to discover ↓")
document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
  anchor.addEventListener('click', (e) => {
    const id = anchor.getAttribute('href');
    if (!id || id === '#') return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    lenis.scrollTo(target, { duration: 1.35 });
  });
});

// Keep Lenis paused during locked modal/loader states
const syncLock = () => {
  if (document.body.classList.contains('is-locked') || document.body.style.overflow === 'hidden') {
    lenis.stop();
  } else {
    lenis.start();
  }
};

new MutationObserver(syncLock).observe(document.body, {
  attributes: true,
  attributeFilter: ['class', 'style']
});

syncLock();

window.lenis = lenis;
