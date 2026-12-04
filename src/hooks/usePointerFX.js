import { useEffect } from 'react';

const MAGNETS = '.btn, .round-btn, .chip-btn, .lang-btn, .theme-btn';
const SPOTS = '.skill-card, .editor, .showcase__tab';
const TILTS = '.print__stack';

/**
 * Pointer effects for the whole site, from one set of listeners:
 * - buttons that lean towards the pointer, like magnets
 * - a soft light under the pointer on cards
 * - the About photo tilting in 3D towards the pointer
 * Only on devices with a mouse or trackpad, and never with reduced motion
 */
export function usePointerFX(reduced) {
  useEffect(() => {
    if (reduced) return undefined;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (!fine) return undefined;
    const cleanups = [];

    // ---------- Magnets, lights and tilts ----------
    let magnet = null;
    let tilt = null;
    const release = (el, prop) => {
      if (!el) return;
      if (prop === 'magnet') el.style.translate = '';
      else {
        el.style.removeProperty('--rx');
        el.style.removeProperty('--ry');
      }
    };

    const onMove = (e) => {
      const x = e.clientX;
      const y = e.clientY;
      const target = e.target instanceof Element ? e.target : null;

      const m = target?.closest(MAGNETS) || null;
      if (m !== magnet) {
        release(magnet, 'magnet');
        magnet = m;
      }
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const dx = x - (r.left + r.width / 2);
        const dy = y - (r.top + r.height / 2);
        magnet.style.translate = `${(dx * 0.22).toFixed(1)}px ${(dy * 0.3).toFixed(1)}px`;
      }

      const spot = target?.closest(SPOTS);
      if (spot) {
        const r = spot.getBoundingClientRect();
        spot.style.setProperty('--mx', `${Math.round(x - r.left)}px`);
        spot.style.setProperty('--my', `${Math.round(y - r.top)}px`);
      }

      const t = target?.closest(TILTS) || null;
      if (t !== tilt) {
        release(tilt, 'tilt');
        tilt = t;
      }
      if (tilt) {
        const r = tilt.getBoundingClientRect();
        const px = (x - r.left) / r.width - 0.5;
        const py = (y - r.top) / r.height - 0.5;
        tilt.style.setProperty('--ry', `${(px * 12).toFixed(2)}deg`);
        tilt.style.setProperty('--rx', `${(py * -12).toFixed(2)}deg`);
      }
    };

    const onLeave = () => {
      release(magnet, 'magnet');
      release(tilt, 'tilt');
      magnet = null;
      tilt = null;
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
    cleanups.push(() => {
      document.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      release(magnet, 'magnet');
      release(tilt, 'tilt');
    });

    return () => cleanups.forEach((fn) => fn());
  }, [reduced]);
}
