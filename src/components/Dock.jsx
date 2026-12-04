import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { usePreferences } from '../i18n/Preferences';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { CodeIcon, GridIcon, HomeIcon, LinesIcon, MailIcon, PersonIcon } from './Icons';

/** The same order as the sections down the home page */
const ITEMS = [
  { id: 'top', Icon: HomeIcon },
  { id: 'about', Icon: PersonIcon },
  { id: 'skills', Icon: CodeIcon },
  { id: 'projects', Icon: GridIcon },
  { id: 'services', Icon: LinesIcon },
  { id: 'contact', Icon: MailIcon }
];
/** Sections tracked on the home page */
const SECTIONS = ['about', 'skills', 'projects', 'services', 'contact'];

/**
 * The navigation in the header. On the home page it follows the section in view
 * and scrolls smoothly; elsewhere its links lead back to the matching section
 */
export function Dock() {
  const { t } = usePreferences();
  const reduced = useReducedMotion();
  const { pathname } = useLocation();
  const onHome = pathname === '/';
  const [active, setActive] = useState('top');
  const listRef = useRef(null);

  useEffect(() => {
    if (!onHome) return undefined;
    const update = () => {
      // Of the sections whose top has passed a third of the way down the screen, the
      // one nearest that line
      const line = window.innerHeight / 3;
      let current = 'top';
      let nearest = -Infinity;
      for (const id of SECTIONS) {
        const top = document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
        if (top <= line && top > nearest) {
          nearest = top;
          current = id;
        }
      }
      setActive(current);
    };
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [onHome]);

  // A highlight slides under the current link: it is measured from that link, again
  // whenever the bar changes size (fonts loading, a new language, a new breakpoint)
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const place = () => {
      const link = onHome ? list.querySelector('.dock__link.is-active') : null;
      // Measured from the link's list item, whose offset is taken against the bar itself
      // (the link's own offset is against its item, and a press would skew its box)
      list.style.setProperty('--ind-x', `${link ? link.parentElement.offsetLeft : 0}px`);
      list.style.setProperty('--ind-w', `${link ? link.offsetWidth : 0}px`);
      list.classList.toggle('has-indicator', Boolean(link));
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(list);
    return () => observer.disconnect();
  }, [active, onHome, t]);

  const go = (id) => (e) => {
    if (!onHome) return;
    e.preventDefault();
    const behavior = reduced ? 'auto' : 'smooth';
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior });
      history.replaceState(null, '', '/');
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior, block: 'start' });
      history.replaceState(null, '', `#${id}`);
    }
  };

  return (
    <nav className="dock" aria-label={t.nav.label}>
      <ul className="dock__list" ref={listRef}>
        <li className="dock__indicator" aria-hidden="true" />
        {ITEMS.map(({ id, Icon }) => {
          const label = t.nav[id];
          const current = onHome && active === id;
          const to = id === 'top' ? '/' : { pathname: '/', hash: `#${id}` };
          return (
            <li key={id}>
              <Link
                to={to}
                className={`dock__link${current ? ' is-active' : ''}`}
                aria-label={label}
                aria-current={current ? 'location' : undefined}
                onClick={go(id)}
              >
                <Icon />
                {/* Names show beside the icons on wide screens, and as a tip on hover elsewhere */}
                <span className="dock__label" aria-hidden="true">
                  {label}
                </span>
                <span className="dock__tip" aria-hidden="true">
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
