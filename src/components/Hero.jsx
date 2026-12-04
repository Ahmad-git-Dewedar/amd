import { useEffect, useLayoutEffect, useRef } from 'react';
import { usePreferences } from '../i18n/Preferences';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { ArrowIcon } from './Icons';
import { SkillIcon } from './SkillIcon';

/** The languages and library placed around the photo */
const LANGUAGES = ['HTML', 'CSS', 'JavaScript', 'Python', 'React'];

export function Hero() {
  const { t, lang } = usePreferences();
  const reduced = useReducedMotion();
  const sectionRef = useRef(null);

  // Scroll progress drives the copy fade
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const h = sectionRef.current?.offsetHeight || window.innerHeight;
        const p = Math.min(1, Math.max(0, window.scrollY / h));
        sectionRef.current?.style.setProperty('--hero-progress', p.toFixed(3));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  // Fit the whole hero inside the first screen. The text keeps its designed size when
  // there is room; when there is not, it shrinks a little at a time (never below a
  // readable size), and the photo takes the height that is left
  useLayoutEffect(() => {
    const hero = sectionRef.current;
    if (!hero) return undefined;
    // The smallest screen height (100svh), the same measure the styles use
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;height:100svh;width:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);

    const fit = () => {
      const copy = hero.querySelector('.hero__copy');
      const grid = hero.querySelector('.hero__grid');
      if (!copy || !grid) return;
      hero.style.removeProperty('--fit');
      hero.style.removeProperty('--visual-h');
      const style = getComputedStyle(hero);
      const room = probe.offsetHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const stacked = getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length === 1;
      const gap = stacked ? parseFloat(getComputedStyle(grid).rowGap) || 0 : 0;
      const minPhoto = stacked ? Math.min(220, Math.max(96, room * 0.24)) : 0;
      let scale = 1;
      while (scale > 0.5 && copy.offsetHeight + (stacked ? gap + minPhoto : 0) > room) {
        scale = Math.round((scale - 0.04) * 100) / 100;
        hero.style.setProperty('--fit', String(scale));
      }
      if (stacked) {
        const photo = Math.max(minPhoto, Math.min(460, room - copy.offsetHeight - gap));
        hero.style.setProperty('--visual-h', `${Math.floor(photo)}px`);
      } else {
        hero.style.setProperty('--visual-h', `${Math.floor(Math.min(780, Math.max(240, room)))}px`);
      }
    };

    fit();
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };
    window.addEventListener('resize', later);
    window.addEventListener('orientationchange', later);
    document.fonts?.ready.then(later);
    return () => {
      window.removeEventListener('resize', later);
      window.removeEventListener('orientationchange', later);
      cancelAnimationFrame(frame);
      probe.remove();
    };
  }, [lang]);

  const scrollTo = (id) => (e) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    history.replaceState(null, '', `#${id}`);
  };

  return (
    <section className="hero" ref={sectionRef} aria-labelledby="hero-title">
      <div className="hero__glow" aria-hidden="true" />
      <div className="hero__grid container">
        <div className="hero__copy">
          <h1 className="hero__title" id="hero-title">
            <span className="hero__line"><span>{t.hero.first}</span></span>
            <span className="hero__line hero__line--outline"><span data-text={t.hero.last}>{t.hero.last}</span></span>
          </h1>
          <p className="hero__role">
            <span className="hero__role-rule" aria-hidden="true" />
            {t.hero.role}
          </p>
          <p className="hero__intro">{t.hero.intro}</p>
          <div className="hero__actions">
            <a href="#projects" className="btn btn--primary" onClick={scrollTo('projects')}>
              <span>{t.hero.cta}</span>
              <ArrowIcon />
            </a>
            <a href="#contact" className="btn btn--ghost" onClick={scrollTo('contact')}>
              <span>{t.hero.secondary}</span>
            </a>
          </div>
        </div>

        <div className="hero__visual">
          <div className="portrait-wrap">
            <figure className="portrait">
              <img
                src="/me/ahmad-960.webp"
                srcSet="/me/ahmad-560.webp 560w, /me/ahmad-960.webp 960w"
                sizes="(max-width: 960px) 70vw, 520px"
                alt={lang === 'ar' ? 'أحمد دويدار' : 'Ahmad Dewedar'}
                width="960"
                height="960"
                fetchPriority="high"
                decoding="async"
              />
            </figure>
            <ul className="orbit" aria-label={t.hero.languages}>
              {LANGUAGES.map((name, i) => (
                <li key={name} className="orbit__item" style={{ '--i': i, '--n': LANGUAGES.length }} title={name}>
                  <SkillIcon name={name} />
                  <span className="visually-hidden">{name}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
