import { Fragment, useLayoutEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/useReducedMotion';

/**
 * A heading split into words, so each word can rise into place after the one before.
 * Words stay whole, so Arabic letters keep their joins
 */
export function Words({ text }) {
  const words = text.split(' ');
  return words.map((word, i) => (
    <Fragment key={i}>
      <span className="word">
        <span className="word__in" style={{ '--w': i }}>
          {word}
        </span>
      </span>
      {i < words.length - 1 && ' '}
    </Fragment>
  ));
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ</>{}=+*#';

/**
 * A short Latin label that decodes from random characters when it first comes into
 * view. Arabic labels, and visitors who prefer less motion, get the text as it is
 */
export function Scramble({ text, lang }) {
  const ref = useRef(null);
  const reduced = useReducedMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    el.textContent = text;
    if (lang !== 'en' || reduced || !('IntersectionObserver' in window)) return undefined;

    let frame = 0;
    const run = () => {
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - start) / 750);
        const settled = Math.floor(p * text.length);
        let out = '';
        for (let i = 0; i < text.length; i += 1) {
          const ch = text[i];
          out += i < settled || ch === ' ' ? ch : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        el.textContent = out;
        if (p < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          run();
          observer.disconnect();
        }
      },
      { threshold: 0.6 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = text;
    };
  }, [text, lang, reduced]);

  // The visible text is written by the effect; readers get the real text alongside
  return (
    <>
      <span className="scramble" ref={ref} aria-hidden="true" />
      <span className="visually-hidden">{text}</span>
    </>
  );
}
