// iOS keyboards shrink the visual viewport without shrinking the layout viewport.
export function visibleViewport(layoutHeight, viewport) {
  if (!viewport || Math.abs(viewport.scale - 1) > .01) {
    return { height: layoutHeight, bottom: 0, top: 0 };
  }
  return {
    height: viewport.height,
    top: viewport.offsetTop,
    bottom: Math.max(0, layoutHeight - viewport.height - viewport.offsetTop),
  };
}

export function watchViewport() {
  const root = document.documentElement;
  let frame;
  function update() {
    frame = undefined;
    const visible = visibleViewport(root.clientHeight, window.visualViewport);
    root.style.setProperty('--visible-height', `${visible.height}px`);
    root.style.setProperty('--keyboard-inset', `${visible.bottom}px`);
    const input = document.activeElement;
    const dialog = input?.closest('dialog[open]');
    if (!dialog || !input.matches('input, textarea')) return;
    // Scroll the drawer's contents, never the page underneath it.
    const bounds = input.getBoundingClientRect();
    const bottom = visible.top + visible.height - 24;
    if (bounds.bottom > bottom) dialog.scrollTop += bounds.bottom - bottom;
    else if (bounds.top < visible.top + 24) dialog.scrollTop -= visible.top + 24 - bounds.top;
  }
  function schedule() {
    if (frame === undefined) frame = requestAnimationFrame(update);
  }
  window.visualViewport?.addEventListener('resize', schedule, { passive: true });
  window.visualViewport?.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  document.addEventListener('focusin', schedule);
  update();
}
