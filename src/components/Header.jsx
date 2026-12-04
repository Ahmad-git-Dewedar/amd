import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { flushSync } from 'react-dom';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { usePreferences } from '../i18n/Preferences';
import { MoonIcon, SunIcon } from './Icons';
import { Dock } from './Dock';

/** The top bar: name, the icon navigation in the middle, then language and theme */
export function Header() {
  const { t, theme, toggleTheme, toggleLang, lang } = usePreferences();
  const [scrolled, setScrolled] = useState(false);
  const [tucked, setTucked] = useState(false);
  const reduced = useReducedMotion();

  // Switching theme spreads the new colours out from the button in a circle;
  // switching language crossfades the page. Both fall back to an instant change
  const animate = (kind, change) => (e) => {
    if (reduced || !document.startViewTransition) {
      change();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty('--vt-x', `${r.left + r.width / 2}px`);
    root.style.setProperty('--vt-y', `${r.top + r.height / 2}px`);
    root.dataset.transition = kind;
    const vt = document.startViewTransition(() => flushSync(change));
    vt.finished.finally(() => delete root.dataset.transition);
  };
  const headerRef = useRef(null);

  // Solid once the page moves; on phones (see CSS) it also tucks away while scrolling
  // down and comes back on any scroll up, or when something in it has focus
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 12);
      if (Math.abs(y - last) < 6) return;
      const focused = headerRef.current?.contains(document.activeElement);
      setTucked(y > last && y > 240 && !focused);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header ref={headerRef} className={`header${scrolled ? ' is-scrolled' : ''}${tucked ? ' is-tucked' : ''}`} onFocus={() => setTucked(false)}>
      <a className="skip-link" href="#main">{t.skip}</a>
      <div className="header__inner container">
        <Link to="/" className="brand" aria-label={lang === 'ar' ? 'أحمد دويدار، الرئيسية' : 'Ahmad Dewedar, home'}>
          <span className="brand__name">{lang === 'ar' ? 'أحمد دويدار' : 'Ahmad Dewedar'}</span>
        </Link>

        <Dock />

        <div className="header__tools">
          <button type="button" className="chip-btn lang-btn" onClick={animate('lang', toggleLang)} aria-label={t.lang.aria}>
            {t.lang.label}
          </button>
          <button
            type="button"
            className="icon-btn theme-btn"
            onClick={animate('theme', toggleTheme)}
            aria-label={theme === 'dark' ? t.theme.toLight : t.theme.toDark}
            title={theme === 'dark' ? t.theme.toLight : t.theme.toDark}
          >
            <span className="theme-btn__icon" key={theme}>{theme === 'dark' ? <SunIcon /> : <MoonIcon />}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
