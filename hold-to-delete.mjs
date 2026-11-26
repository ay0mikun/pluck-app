// Completing a hold commits once; every interruption before completion cancels.
export function createHold({ commit, progress = () => {}, duration = 1200,
  now = () => performance.now(), schedule = requestAnimationFrame, cancel = cancelAnimationFrame }) {
  let frame, started, busy = false;
  function stop() {
    if (busy) return;
    if (frame !== undefined) cancel(frame);
    frame = undefined;
    started = undefined;
    progress(0, false);
  }
  function tick() {
    const amount = Math.min(1, (now() - started) / duration);
    progress(amount, true);
    if (amount < 1) { frame = schedule(tick); return; }
    busy = true;
    frame = undefined;
    started = undefined;
    Promise.resolve().then(commit).finally(() => { busy = false; stop(); });
  }
  return {
    start() {
      if (busy || started !== undefined) return;
      started = now();
      progress(0, true);
      frame = schedule(tick);
    },
    stop,
  };
}

export function bindHold(button, commit) {
  const idle = button.textContent;
  const hold = createHold({ commit: () => {
    button.textContent = 'Deleting…';
    return commit();
  }, progress(amount, holding) {
    button.style.setProperty('--hold-progress', amount);
    button.toggleAttribute('data-holding', holding);
    button.textContent = holding ? 'Release to cancel action' : idle;
  }});
  button.setAttribute('aria-label', `${idle}. Hold for 1.2 seconds; release to cancel.`);
  button.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !event.isPrimary || button.disabled) return;
    button.focus({ preventScroll: true });
    hold.start();
  });
  for (const name of ['pointerup', 'pointercancel', 'pointerleave', 'blur']) button.addEventListener(name, hold.stop);
  button.addEventListener('pointermove', (event) => {
    const bounds = button.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) hold.stop();
  });
  button.addEventListener('contextmenu', (event) => event.preventDefault());
  button.addEventListener('keydown', (event) => {
    if (![' ', 'Enter'].includes(event.key)) return;
    event.preventDefault();
    if (!event.repeat && !button.disabled) hold.start();
  });
  button.addEventListener('keyup', (event) => {
    if ([' ', 'Enter'].includes(event.key)) { event.preventDefault(); hold.stop(); }
  });
  button.addEventListener('click', (event) => event.preventDefault());
  window.addEventListener('blur', hold.stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) hold.stop(); });
  for (const name of ['close', 'cancel']) button.closest('dialog').addEventListener(name, hold.stop);
  return hold;
}
