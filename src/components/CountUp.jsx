import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

/** A number that counts up from zero the first time it comes into view */
export function CountUp({ value }) {
  const target = parseInt(value, 10);
  const reduced = useReducedMotion();
  const ref = useRef(null);
  const [shown, setShown] = useState(reduced || Number.isNaN(target) ? value : '0');

  useEffect(() => {
    if (reduced || Number.isNaN(target)) {
      setShown(value);
      return undefined;
    }
    const el = ref.current;
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 1300);
        const eased = 1 - Math.pow(1 - p, 3);
        setShown(String(Math.round(target * eased)));
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.6 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [target, value, reduced]);

  return (
    <span ref={ref} aria-label={value}>
      <span aria-hidden="true">{shown}</span>
    </span>
  );
}
