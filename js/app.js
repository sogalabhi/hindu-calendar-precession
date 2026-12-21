/* © 2026 Soghal Ramprasad. All rights reserved. */
'use strict';

(function () {
  const canvas = document.getElementById('sky');
  const ctx = canvas && canvas.getContext('2d');
  const yearInput = document.getElementById('yearInput');
  const yearSlider = document.getElementById('yearSlider');
  const epochSel = document.getElementById('epoch');
  const rateSel = document.getElementById('rate');
  const animateBtn = document.getElementById('animateBtn');
  const resetBtn = document.getElementById('resetBtn');
  const infoBox = document.getElementById('infoBox');

  const DEFAULTS = { year: 490, epoch: 490, rate: 50 };
  const state = { ...DEFAULTS };
  let view = { cssW: LOGICAL, compact: false, textScale: 1 };
  let animId = null;

  const clampYear = y => Math.min(YEAR_MAX, Math.max(YEAR_MIN, Math.round(y)));

  function render() {
    drawSky(ctx, state, view);
    renderInfo(infoBox, state);
  }

  function syncYearControls() {
    yearInput.value = state.year;
    yearSlider.value = state.year;
  }

  // --- animation -------------------------------------------------------
  function stopAnimation() {
    if (animId !== null) cancelAnimationFrame(animId);
    animId = null;
    animateBtn.textContent = 'Animate Precession';
  }

  function startAnimation() {
    // Always run forward in time; from the end of the range, restart at the beginning.
    if (state.year >= YEAR_MAX) state.year = YEAR_MIN;
    let exact = state.year;
    let last = null;
    animateBtn.textContent = 'Stop Animation';
    const tick = now => {
      if (last === null) last = now;
      exact += (now - last) / 1000 * ANIM_YEARS_PER_SEC;   // frame-rate independent
      last = now;
      if (exact >= YEAR_MAX) { exact = YEAR_MAX; state.year = YEAR_MAX; syncYearControls(); render(); stopAnimation(); return; }
      state.year = Math.round(exact);
      syncYearControls();
      render();
      animId = requestAnimationFrame(tick);
    };
    animId = requestAnimationFrame(tick);
  }

  // --- user-driven changes (all of these cancel a running animation) ----
  function setYear(y) {
    stopAnimation();
    state.year = clampYear(y);
    syncYearControls();
    render();
  }

  yearInput.addEventListener('change', () => {
    const v = yearInput.value.trim();
    if (v === '' || !Number.isFinite(Number(v))) { syncYearControls(); return; }  // ignore invalid input
    setYear(Number(v));
  });
  yearSlider.addEventListener('input', () => setYear(yearSlider.value));
  epochSel.addEventListener('change', () => { state.epoch = Number(epochSel.value); render(); });
  rateSel.addEventListener('change', () => { state.rate = Number(rateSel.value); render(); });

  document.querySelectorAll('.presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.ep) { state.epoch = Number(btn.dataset.ep); epochSel.value = btn.dataset.ep; }
      setYear(btn.dataset.y);
    });
  });

  resetBtn.addEventListener('click', () => {
    stopAnimation();
    Object.assign(state, DEFAULTS);
    epochSel.value = String(DEFAULTS.epoch);
    rateSel.value = String(DEFAULTS.rate);
    syncYearControls();
    render();
  });

  animateBtn.addEventListener('click', () => (animId !== null ? stopAnimation() : startAnimation()));

  // --- init ----------------------------------------------------------
  function resize() { view = setupCanvas(canvas, ctx); render(); }

  // --- light / dark theme --------------------------------------------
  const themeBtn = document.getElementById('themeToggle');
  function syncThemeButton() {
    const light = document.documentElement.dataset.theme === 'light';
    themeBtn.textContent = light ? 'Dark mode' : 'Light mode';
    themeBtn.setAttribute('aria-pressed', String(light));
  }
  if (themeBtn) {
    syncThemeButton();
    themeBtn.addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode: not remembered */ }
      syncThemeButton();
      if (ctx) resize();   // canvas colours are read from the CSS variables
    });
  }

  try {
    if (!canvas || !ctx) throw new Error('Canvas not available');
    syncYearControls();
    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize', resize);
  } catch (err) {
    console.error(err);
    const fb = document.getElementById('fallback');
    if (fb) fb.style.display = 'block';
  }
})();
