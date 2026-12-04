import { useEffect, useRef, useState } from 'react';
import { allSkills, skillName, skillNotes } from '../data/profile';
import { usePreferences } from '../i18n/Preferences';
import { SkillIcon } from './SkillIcon';

const pad = (n) => String(n).padStart(2, '0');

/** One skill on the stage: its logo flips in, its name rises and fills with ink */
function Slide({ skill, lang, out }) {
  const name = skillName(skill, lang);
  return (
    <div className={`toolkit__slide${out ? ' is-out' : ''}`} style={{ '--len': name.length }} aria-hidden={out ? 'true' : undefined}>
      <span className="toolkit__logo">
        <SkillIcon name={skill.id} />
      </span>
      <span className="toolkit__word" lang={lang}>
        {name}
      </span>
    </div>
  );
}

/**
 * The band under the hero: one skill at a time, large, with a line on what it is for.
 * A blue line fills under it and the next one takes its place when the line is full.
 * The row of logos below jumps straight to any of them. It only runs while on screen
 */
export function Toolkit() {
  const { t, lang } = usePreferences();
  const [index, setIndex] = useState(0);
  const [prev, setPrev] = useState(null);
  const [live, setLive] = useState(false);
  const ref = useRef(null);
  const count = allSkills.length;

  const go = (i) => {
    if (i === index) return;
    setPrev(index);
    setIndex(i);
  };

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) {
      setLive(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setLive(entry.isIntersecting), { threshold: 0.25 });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="toolkit" ref={ref} aria-label={t.toolkit.label} data-reveal="band">
      <div className="container">
        <div className="toolkit__top">
          <span className="toolkit__label">{t.toolkit.label}</span>
          <span className="toolkit__count" dir="ltr">
            <b>{pad(index + 1)}</b> / {pad(count)}
          </span>
        </div>

        <div className="toolkit__stage">
          <div className="toolkit__show">
            {prev !== null && <Slide key={`out-${prev}-${index}`} skill={allSkills[prev]} lang={lang} out />}
            <Slide key={`in-${index}`} skill={allSkills[index]} lang={lang} />
          </div>
          <p className="toolkit__desc" key={`desc-${index}`}>
            {skillNotes[allSkills[index].id][lang]}
          </p>
        </div>

        <span className="toolkit__track" aria-hidden="true">
          <span className="toolkit__bar" key={index} data-run={live ? 'on' : 'off'} onAnimationEnd={() => go((index + 1) % count)} />
        </span>

        <ul className="toolkit__pips">
          {allSkills.map((skill, i) => (
            <li key={skill.id} style={{ '--i': i }}>
              <button
                type="button"
                className="toolkit__pip"
                aria-label={`${t.toolkit.pick} ${skillName(skill, lang)}`}
                aria-current={i === index ? 'true' : undefined}
                onClick={() => go(i)}
              >
                <SkillIcon name={skill.id} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
