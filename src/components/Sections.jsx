import { usePreferences } from '../i18n/Preferences';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { links, skillGroups, skillName, skillNotes } from '../data/profile';
import { ArrowUpRight, socialIcons } from './Icons';
import { SkillIcon } from './SkillIcon';
import { CountUp } from './CountUp';
import { Scramble, Words } from './Split';

export function SectionHead({ id, kicker, title, lead, children }) {
  const { lang } = usePreferences();
  return (
    <div className="section-head">
      <div className="section-head__text">
        <p className="eyebrow" data-reveal>
          <span className="eyebrow__dot" aria-hidden="true" />
          <Scramble text={kicker} lang={lang} />
        </p>
        <h2 className="section-title" id={`${id}-title`} data-reveal style={{ '--d': 1 }}>
          <Words text={title} />
        </h2>
        {lead && (
          <p className="section-lead" data-reveal style={{ '--d': 2 }}>
            {lead}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

/**
 * About Ahmad himself: his photo as a print on a small stack, captioned with his name,
 * beside his own words and a row of numbers
 */
export function About() {
  const { t, lang } = usePreferences();
  return (
    <section className="section about" id="about" aria-labelledby="about-title">
      <div className="container about__grid">
        <figure className="print" data-reveal>
          <div className="print__stack">
            <div className="print__photo">
              <img
                src="/me/ahmad-about-720.webp"
                srcSet="/me/ahmad-about-480.webp 480w, /me/ahmad-about-720.webp 720w"
                sizes="(max-width: 900px) 80vw, 400px"
                alt={lang === 'ar' ? 'أحمد دويدار' : 'Ahmad Dewedar'}
                width="720"
                height="741"
                loading="lazy"
                decoding="async"
              />
            </div>
          </div>
          <figcaption className="print__caption">
            <span className="print__name">
              {t.hero.first} {t.hero.last}
            </span>
            <span className="print__role">{t.hero.role}</span>
          </figcaption>
        </figure>
        <div className="about__text">
          <SectionHead id="about" kicker={t.about.kicker} title={t.about.title} />
          <div className="about__body">
            {t.about.body.map((p, i) => (
              <p key={i} data-reveal style={{ '--d': i + 1 }}>
                {p}
              </p>
            ))}
          </div>
          <dl className="about__stats" data-reveal style={{ '--d': 3 }}>
            {t.about.facts.map((f) => (
              <div key={f.label} className="stat">
                <dt className="stat__label">{f.label}</dt>
                <dd className="stat__value"><CountUp value={f.value} /></dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/** A skill's note id, safe for an HTML id */
const noteId = (id) => `skill-note-${id.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`;

/**
 * The skills: a row per group. Picking a skill opens a short note on what it is used
 * for, pointing at its chip. A second press, a press anywhere else or Escape closes it
 */
export function Skills() {
  const { t, lang } = usePreferences();
  const [open, setOpen] = useState(null);
  const buttons = useRef({});
  const note = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (e.target instanceof Element && e.target.closest('.skill-tile__btn, .skill-note')) return;
      setOpen(null);
    };
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      buttons.current[open]?.focus();
      setOpen(null);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  // The note sits above its chip, kept inside the chip's row, with its arrow on the chip.
  // When the chip is too close to the top of the screen it opens below instead. It is
  // drawn outside the row, so the row's own entrance never fades it, and it follows the
  // chip every frame while open, so scrolling or a chip still settling never leaves it behind
  useLayoutEffect(() => {
    if (!open) return undefined;
    let frame = 0;
    let last = '';
    const place = () => {
      const btn = buttons.current[open];
      const el = note.current;
      const row = btn?.closest('.skill-card__body');
      if (btn && el && row) {
        const b = btn.getBoundingClientRect();
        const r = row.getBoundingClientRect();
        const w = Math.min(300, r.width);
        if (el.style.width !== `${w}px`) el.style.width = `${w}px`;
        const h = el.offsetHeight;
        const header = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 80;
        const center = b.left + b.width / 2;
        const left = Math.min(Math.max(center - w / 2, r.left), r.right - w);
        const above = b.top - h - 14 > header + 8;
        const x = Math.round(left + window.scrollX);
        const y = Math.round((above ? b.top - h - 12 : b.bottom + 12) + window.scrollY);
        const arrow = Math.round(center - left);
        const key = `${x} ${y} ${arrow} ${above}`;
        if (key !== last) {
          last = key;
          el.style.setProperty('--x', `${x}px`);
          el.style.setProperty('--y', `${y}px`);
          el.style.setProperty('--arrow', `${arrow}px`);
          el.dataset.side = above ? 'top' : 'bottom';
        }
      }
      frame = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(frame);
  }, [open, lang]);

  const shown = open ? skillGroups.flatMap((g) => g.items).find((item) => item.id === open) : null;

  return (
    <section className="section skills" id="skills" aria-labelledby="skills-title">
      <div className="container">
        <SectionHead id="skills" kicker={t.skills.kicker} title={t.skills.title} lead={t.skills.lead} />
        <div className="skills__grid">
          {skillGroups.map((group, i) => (
            <article key={group.id} className="skill-card" data-reveal style={{ '--d': i }}>
              <div className="skill-card__head">
                <span className="skill-card__index" dir="ltr">0{i + 1}</span>
                <h3 className="skill-card__title">{group.title[lang]}</h3>
                <p className="skill-card__note">{group.note[lang]}</p>
              </div>
              <div className="skill-card__body">
                <ul className="skill-card__list">
                  {group.items.map((item, j) => (
                    <li key={item.id} className="skill-tile" data-reveal="pop" style={{ '--d': j + 1 }}>
                      <button
                        type="button"
                        className="skill-tile__btn"
                        ref={(el) => (buttons.current[item.id] = el)}
                        aria-expanded={open === item.id}
                        aria-controls={open === item.id ? noteId(item.id) : undefined}
                        onClick={() => setOpen((cur) => (cur === item.id ? null : item.id))}
                      >
                        <SkillIcon name={item.id} />
                        <span className="skill-tile__name">{skillName(item, lang)}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
      {shown &&
        createPortal(
          <div ref={note} key={shown.id} id={noteId(shown.id)} className="skill-note" data-side="top" lang={lang} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
            <strong className="skill-note__name">{skillName(shown, lang)}</strong>
            <p className="skill-note__text">{skillNotes[shown.id][lang]}</p>
          </div>,
          document.body
        )}
    </section>
  );
}

export function Process() {
  const { t } = usePreferences();
  return (
    <section className="section process" id="process" aria-labelledby="process-title">
      <div className="container">
        <SectionHead id="process" kicker={t.process.kicker} title={t.process.title} lead={t.process.lead} />
        <div className="process__track">
          <span className="process__line" aria-hidden="true" data-reveal="draw" />
          <ol className="process__steps">
            {t.process.steps.map((step, i) => (
              <li key={step.title} className="step" data-reveal style={{ '--d': i }}>
                <span className="step__dot" dir="ltr">0{i + 1}</span>
                <h3 className="step__title">{step.title}</h3>
                <p className="step__body">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  const { t, lang } = usePreferences();
  return (
    <section className="section contact" id="contact" aria-labelledby="contact-title">
      <div className="container">
        <div className="contact__panel">
          <SectionHead id="contact" kicker={t.contact.kicker} title={t.contact.title} lead={t.contact.lead} />
          <ul className="contact__list">
            {links.map((link, i) => {
              const Icon = socialIcons[link.id];
              return (
                <li key={link.id} data-reveal style={{ '--d': i }}>
                  <a className={`contact-link contact-link--${link.id}`} href={link.url} target="_blank" rel="noopener noreferrer">
                    <span className="contact-link__icon">
                      <Icon />
                    </span>
                    <span className="contact-link__text">
                      <span className="contact-link__label">{lang === 'ar' ? link.labelAr : link.label}</span>
                      <span className="contact-link__note">{link.note[lang]}</span>
                    </span>
                    {/* Handles are Latin, so they show only in the English version */}
                    {lang === 'en' && <span className="contact-link__handle">{link.handle}</span>}
                    <span className="contact-link__go" aria-hidden="true">
                      <ArrowUpRight className="contact-link__arrow" />
                    </span>
                    <span className="visually-hidden">({t.contact.open})</span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
