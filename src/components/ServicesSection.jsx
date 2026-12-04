import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { services } from '../data/profile';
import { findProject, nameOf } from '../data/projects';
import { usePreferences } from '../i18n/Preferences';
import { ArrowIcon } from './Icons';
import { hasSkillIcon } from './SkillIcon';
import { SectionHead } from './Sections';

/** Brand tools used by the projects behind a service, at most five */
function stackOf(service) {
  const seen = new Set();
  for (const slug of service.projects) {
    for (const tech of findProject(slug).tech) {
      if (hasSkillIcon(tech)) seen.add(tech);
    }
  }
  return [...seen].slice(0, 5);
}

/** One line of code, built from coloured tokens. Lines arrive one after another */
const Line = ({ n, children }) => (
  <div className="code__line" style={{ '--n': n }}>
    <span className="code__num" aria-hidden="true">{n}</span>
    <span className="code__text">{children}</span>
  </div>
);
const K = ({ children }) => <span className="tok-key">{children}</span>;
const P = ({ children }) => <span className="tok-prop">{children}</span>;
const S = ({ children, lang }) => (
  <span className="tok-str" lang={lang} dir="auto">
    &quot;{children}&quot;
  </span>
);

/**
 * The services section: a numbered list of services beside a code editor that writes
 * the chosen one out as a small object
 */
export function Services() {
  const { t, lang } = usePreferences();
  const [active, setActive] = useState(0);
  const tabsRef = useRef([]);
  const service = services[active];
  const ident = service.id === 'products' ? 'stores' : service.id;

  const select = (i, focus) => {
    const next = (i + services.length) % services.length;
    setActive(next);
    if (focus) tabsRef.current[next]?.focus();
  };

  // The list runs top to bottom, so the up and down arrows move through it
  const onKey = (e) => {
    if (e.key === 'ArrowDown') select(active + 1, true);
    else if (e.key === 'ArrowUp') select(active - 1, true);
    else if (e.key === 'Home') select(0, true);
    else if (e.key === 'End') select(services.length - 1, true);
    else return;
    e.preventDefault();
  };

  const stack = stackOf(service);
  const delivers = service.delivers[lang];
  const projects = service.projects.map((slug) => findProject(slug));
  let n = 0;
  const line = () => ++n;
  // The caret sits at the end of the closing line
  const caretLine = 7 + delivers.length;

  return (
    <section className="section services" id="services" aria-labelledby="services-title">
      <div className="container">
        <SectionHead id="services" kicker={t.servicesPage.kicker} title={t.servicesPage.title} lead={t.servicesPage.lead} />

        <div className="services__layout">
          <div className="svc-index" role="tablist" aria-orientation="vertical" aria-label={t.servicesPage.files}>
            {services.map((s, i) => (
              <button
                key={s.id}
                ref={(el) => (tabsRef.current[i] = el)}
                type="button"
                role="tab"
                id={`svc-tab-${s.id}`}
                aria-selected={i === active}
                aria-controls="editor-code"
                tabIndex={i === active ? 0 : -1}
                className="svc-tab"
                onClick={() => select(i)}
                onKeyDown={onKey}
                data-reveal
                style={{ '--d': i }}
              >
                <span className="svc-tab__num" dir="ltr">0{i + 1}</span>
                <span className="svc-tab__text">
                  <span className="svc-tab__title">{s.title[lang]}</span>
                  <span className="svc-tab__body">
                    <span>{s.body[lang]}</span>
                  </span>
                </span>
              </button>
            ))}
          </div>

          <div className="editor" data-reveal style={{ '--d': 1 }}>
            <div className="editor__bar" dir="ltr">
              <span className="editor__path">
                <span className="editor__crumb">src</span>
                <span className="editor__sep" aria-hidden="true">/</span>
                <span className="editor__crumb">services</span>
                <span className="editor__sep" aria-hidden="true">/</span>
                <span className="editor__file">{service.file}</span>
              </span>
              <span className="editor__count">
                0{active + 1} / 0{services.length}
              </span>
            </div>

            <div className="code" id="editor-code" role="tabpanel" aria-labelledby={`svc-tab-${service.id}`} key={service.id} dir="ltr">
              <Line n={line()}>
                <K>export const</K> <span className="tok-name">{ident}</span> = {'{'}
              </Line>
              <Line n={line()}>
                {'  '}<P>name</P>: <S lang={lang}>{service.title[lang]}</S>,
              </Line>
              <Line n={line()}>
                {'  '}<P>stack</P>: [
                {stack.map((tool, i) => (
                  <span key={tool}>
                    <S>{tool}</S>
                    {i < stack.length - 1 && ', '}
                  </span>
                ))}
                ],
              </Line>
              <Line n={line()}>
                {'  '}<P>delivers</P>: [
              </Line>
              {delivers.map((d) => (
                <Line key={d} n={line()}>
                  {'    '}<S lang={lang}>{d}</S>,
                </Line>
              ))}
              <Line n={line()}>{'  '}],</Line>
              <Line n={line()}>
                {'  '}<P>projects</P>: [
                {projects.map((p, i) => (
                  <span key={p.slug}>
                    <Link to={`/projects/${p.slug}`} className="tok-str tok-link" lang={lang} dir="auto" viewTransition>
                      &quot;{nameOf(p, lang)}&quot;
                    </Link>
                    {i < projects.length - 1 && ', '}
                  </span>
                ))}
                ],
              </Line>
              <Line n={line()}>
                {'};'}
                <span className="code__caret" aria-hidden="true" />
              </Line>
            </div>

            <div className="editor__status" dir="ltr" aria-hidden="true">
              <span className="editor__status-item">
                <span className="editor__status-dot" />
                ahmad
              </span>
              <span className="editor__status-end">
                <span>Ln {caretLine}, Col 3</span>
                <span>UTF-8</span>
                <span>JSX</span>
              </span>
            </div>
          </div>
        </div>

        <div className="services-page__cta" data-reveal>
          <Link to={{ pathname: '/', hash: '#contact' }} className="btn btn--primary">
            <span>{t.servicesPage.cta}</span>
            <ArrowIcon />
          </Link>
        </div>
      </div>
    </section>
  );
}
