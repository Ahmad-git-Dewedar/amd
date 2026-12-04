import { useEffect } from 'react';

/** Everything that gets a ripple where it is pressed */
const TARGETS = '.btn, .round-btn, .dock__link, .chip-btn, .icon-btn, .showcase__tab, .contact-link, .pager-link, .back-link, .footer__top';

/**
 * A soft ripple that spreads from the point you click or tap. It is drawn in its own
 * layer inside the element, so the element's own layout and overflow stay as they are
 */
export function useRipple(reduced) {
  useEffect(() => {
    if (reduced) return undefined;
    const onDown = (e) => {
      if (e.button !== 0) return;
      const el = e.target.closest(TARGETS);
      if (!el || el.disabled) return;
      const r = el.getBoundingClientRect();
      const size = Math.max(r.width, r.height) * 2.2;
      const layer = document.createElement('span');
      layer.className = 'ripple-layer';
      const dot = document.createElement('span');
      dot.className = 'ripple';
      dot.style.width = dot.style.height = `${size}px`;
      dot.style.left = `${e.clientX - r.left - size / 2}px`;
      dot.style.top = `${e.clientY - r.top - size / 2}px`;
      layer.appendChild(dot);
      el.appendChild(layer);
      dot.addEventListener('animationend', () => layer.remove(), { once: true });
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [reduced]);
}
