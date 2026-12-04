/**
 * End-to-end checks in headless Chrome or Edge
 *
 *   npm run build && npm run preview   (in one terminal)
 *   npm run verify                      (in another)
 *
 * Options: --base http://localhost:4173  --shots <folder>
 */
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { projects } from '../src/data/projects.js';
import { allSkills, links } from '../src/data/profile.js';

const arg = (name, fallback) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : fallback;
};
const BASE = arg('base', 'http://localhost:4173');
const SHOTS = arg('shots', null);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const BROWSERS = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome'
];

let passed = 0;
const failures = [];
const check = (ok, label) => {
  if (ok) passed++;
  else failures.push(label);
  console.log(`${ok ? '  ✓' : '  ✗'} ${label}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Polls until the condition holds or about 5 seconds pass (smooth scrolling can lag under software WebGL) */
const until = async (fn, tries = 25) => {
  for (let i = 0; i < tries; i++) {
    if (await fn()) return true;
    await wait(200);
  }
  return false;
};
const shot = async (page, name) => SHOTS && page.screenshot({ path: join(SHOTS, `${name}.png`) });

const browser = await chromium.launch({ executablePath: BROWSERS.find((p) => existsSync(p)), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

async function fresh(width = 1440, height = 900, opts = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...opts });
  // Fonts come from Google, so allow a slow network a little longer than the default
  context.setDefaultNavigationTimeout(60000);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return { context, page, errors };
}

const headingsWithPeriod = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('h1, h2, h3, title, .eyebrow, .btn, .showcase__type, .block-title')]
      .map((el) => el.textContent.trim())
      .filter((t) => /[.。]$/.test(t))
  );

const overflow = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

// ---------- Home, English, dark ----------
console.log('Home');
{
  const { context, page, errors } = await fresh(1440, 900, { colorScheme: 'dark' });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await wait(1800);
  check((await page.getAttribute('html', 'data-theme')) === 'dark', 'follows a dark device by default');
  check((await page.locator('.header .dock__link').count()) > 0 && (await page.locator('main section').count()) > 3, 'the page renders its header and sections');
  check((await page.locator('h1').count()) === 1, 'one h1');
  check(await page.evaluate(() => {
    const img = document.querySelector('.portrait img');
    return !!img && img.complete && img.naturalWidth > 0 && img.alt.length > 0;
  }), 'hero shows the portrait, with alt text');
  check((await page.locator('.orbit__item .skill-icon svg').count()) === 5, 'five icons around the photo');
  // The ring spins into place once as the page opens; after that the icons only float
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.orbit')).animationIterationCount !== 'infinite'), 'icons float rather than rotate around the photo');
  check((await page.locator('.brand__mark, .hero__scroll, .hero__eyebrow, .hero__tags, .hero__ribbon').count()) === 0, 'no AD badge, scroll cue, hero eyebrow, labels or ribbon');
  await page.mouse.move(700, 400);
  await page.mouse.move(720, 420);
  check((await page.locator('.cursor-ring, .cursor-dot').count()) === 0, 'no cursor trail follows the mouse');
  check(await page.evaluate(() => getComputedStyle(document.documentElement).webkitTapHighlightColor === 'rgba(0, 0, 0, 0)'), 'phones show no blue box on a held press');
  check(
    await page.evaluate(() => ['.step', '.svc-tab'].every((sel) => getComputedStyle(document.querySelector(sel), '::after').content === 'none')),
    'service rows and process steps have no rectangle light'
  );
  // The process line runs from the first circle to the last, whole once the steps are in the lower part of the screen
  await page.evaluate(() => {
    const l = document.querySelector('.process__line');
    window.scrollBy({ top: l.getBoundingClientRect().top - innerHeight * 0.63, behavior: 'instant' });
  });
  check(
    await until(() =>
      page.evaluate(() => {
        const l = document.querySelector('.process__line').getBoundingClientRect();
        const c = [...document.querySelectorAll('.step__dot')].map((d) => d.getBoundingClientRect().left + d.getBoundingClientRect().width / 2);
        return Math.abs(l.left - Math.min(c[0], c[3])) < 2 && Math.abs(l.right - Math.max(c[0], c[3])) < 2;
      })
    , 60),
    'the process line joins the first circle to the last'
  );
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  check(
    await page.evaluate(() => {
      const panel = document.querySelector('.contact__panel').getBoundingClientRect();
      const glow = getComputedStyle(document.querySelector('.contact__panel'), '::before');
      return parseFloat(glow.top) < 0 && parseFloat(glow.left) < 0 && panel.width > 0;
    }),
    'the contact glow is larger than its panel, so no edge shows'
  );
  {
    const tab = page.locator('.svc-tab').nth(1);
    await tab.scrollIntoViewIfNeeded();
    await tab.click();
    check((await tab.locator('.ripple-layer').count()) === 0, 'service rows press without a rectangle ripple');
    check(
      await until(() => page.evaluate(() => getComputedStyle(document.querySelector('.svc-tab[aria-selected="true"]'), '::before').transform !== 'matrix(1, 0, 0, 0, 0, 0)')),
      'the chosen service shows its blue bar'
    );
    await page.locator('.svc-tab').nth(0).click();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  }
  check(
    await page.evaluate(() =>
      // The icons keep only their placement on the ring (and their float, on the icon inside)
      ['.portrait', '.portrait img', '.orbit', '.orbit__item', '.hero__glow', '.portrait-wrap'].every((sel) => {
        const el = document.querySelector(sel);
        const cs = getComputedStyle(el);
        return cs.animationName === 'none' && (sel === '.orbit__item' || cs.transform === 'none');
      })
    ),
    'the hero photo has no opening animation or tilt'
  );
  check(
    await page.evaluate(() => [...document.querySelectorAll('.section-title, .section-title .word__in')].every((el) => {
      const cs = getComputedStyle(el);
      return cs.fontStyle === 'normal' && (cs.rotate === 'none' || cs.rotate === '0deg');
    })),
    'section headings stand upright'
  );
  check(await page.evaluate(() => [...document.querySelectorAll('.hero__actions .btn')].every((b) => b.offsetHeight >= 60)), 'hero buttons are the larger size');
  check((await page.locator('#services .svc-tab').count()) === 4 && (await page.locator('#process .step').count()) === 4, 'services (as the code editor) and process sections');
  check((await page.locator('.service, .services__list').count()) === 0, 'only one version of services');

  // Toolkit band: one skill at a time, a line that fills, then the next; the logos jump
  check((await page.locator('.marquee').count()) === 0, 'the crossing ribbons are gone');
  check((await page.locator('.toolkit__pip').count()) === allSkills.length, 'the toolkit band has a logo for every skill');
  await page.evaluate(() => document.querySelector('.toolkit').scrollIntoView({ block: 'center', behavior: 'instant' }));
  const firstName = await page.locator('.toolkit__slide:not(.is-out) .toolkit__word').textContent();
  check(
    await until(async () => (await page.locator('.toolkit__slide:not(.is-out) .toolkit__word').textContent()) !== firstName, 40),
    'the toolkit band moves on to the next skill by itself'
  );
  await page.locator('.toolkit__pip').nth(6).click();
  check(
    await until(async () => (await page.locator('.toolkit__slide:not(.is-out) .toolkit__word').textContent()) === 'Vite' && (await page.locator('.toolkit__pip').nth(6).getAttribute('aria-current')) === 'true'),
    'picking a logo shows that skill'
  );
  check(await until(async () => (await page.locator('.toolkit__desc').textContent()).includes('build tool')), 'the band says what the skill is for');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.toolkit__bar')).animationName === 'toolkit-fill'), 'a line fills while each skill shows');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  check(await until(() => page.evaluate(() => document.querySelector('.toolkit__bar').dataset.run === 'off')), 'the band rests while it is off screen');

  // Skills: picking a chip opens a short note on what it is for, solid and pointing at it
  const chip = page.locator('.skill-tile__btn').nth(4);
  await chip.scrollIntoViewIfNeeded();
  await chip.click();
  check(await until(async () => (await chip.getAttribute('aria-expanded')) === 'true' && (await page.locator('.skill-note').count()) === 1), 'picking a skill opens its note');
  check((await page.locator('.skill-note__text').textContent()).includes('reusable components'), 'the note explains what the skill is for');
  check(
    await until(() =>
      page.evaluate(() => {
        const n = document.querySelector('.skill-note');
        const c = document.querySelector('.skill-tile__btn[aria-expanded="true"]').getBoundingClientRect();
        const r = n.getBoundingClientRect();
        const arrow = r.left + parseFloat(n.style.getPropertyValue('--arrow'));
        let el = n;
        let solid = true;
        while (el) {
          if (getComputedStyle(el).opacity !== '1') solid = false;
          el = el.parentElement;
        }
        const near = n.dataset.side === 'top' ? Math.abs(r.bottom + 12 - c.top) < 3 : Math.abs(c.bottom + 12 - r.top) < 3;
        return solid && near && Math.abs(arrow - (c.left + c.width / 2)) < 3;
      })
    ),
    'the note sits on its chip, solid, with its arrow on it'
  );
  await page.locator('.skill-tile__btn').nth(5).click();
  check(await until(async () => (await page.locator('.skill-note').count()) === 1 && (await page.locator('.skill-note__name').textContent()) === 'Tailwind'), 'picking another skill moves the note');
  await page.keyboard.press('Escape');
  check(await until(async () => (await page.locator('.skill-note').count()) === 0), 'Escape closes the note');
  await page.locator('.skill-tile__btn').nth(0).click();
  await page.mouse.click(5, 300);
  check(await until(async () => (await page.locator('.skill-note').count()) === 0), 'a click elsewhere closes the note');

  // Skills: a glossy icon for every skill, and no motion on the cards
  check(await page.evaluate((n) => [...document.querySelectorAll('.skill-tile')].length === n && [...document.querySelectorAll('.skill-tile')].every((t) => t.querySelector('.skill-icon svg')), allSkills.length), `all ${allSkills.length} skills have their icon`);
  // Skill rows only slide in once as they scroll into view; nothing on them keeps moving
  check(
    await page.evaluate(() =>
      [...document.querySelectorAll('.skill-card, .skill-tile')].every((c) => getComputedStyle(c).animationIterationCount !== 'infinite' && getComputedStyle(c, '::after').animationIterationCount !== 'infinite')
    ),
    'skill cards have no endless animation'
  );

  check(
    await page.evaluate(() => getComputedStyle(document.getElementById('contact')).backgroundColor === 'rgb(0, 0, 0)'),
    'contact is black in dark mode'
  );

  // Every project's logo loads, in the switcher and on the stage
  const logosOk = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('.showcase img')];
    await Promise.all(imgs.map((i) => (i.loading = 'eager', i.decode().catch(() => null))));
    return imgs.length > 0 && imgs.every((i) => i.naturalWidth > 0);
  });
  check(logosOk, 'project logos and screenshots load');
  check(
    await page.evaluate((list) => list.every((p, i) => document.querySelectorAll('.showcase__tab img')[i]?.getAttribute('src') === (p.small || p.src)), projects.map((p) => p.logo)),
    'each project shows its own logo'
  );
  check((await headingsWithPeriod(page)).length === 0, 'no heading or label ends with a full stop');
  const arabicInEnglish = await page.evaluate(() => (document.body.innerText.match(/[\u0600-\u06FF]+/g) || []).join(' '));
  check(arabicInEnglish === '', `no Arabic text in the English version (${arabicInEnglish})`);
  check((await page.locator('.gallery, .showcase__screen, .lightbox').count()) === 0, 'no project previews section');
  await shot(page, 'home-dark-en');

  // Hero CTA reaches projects
  await page.click('.hero__actions .btn--primary');
  // Smooth scroll can start late under software WebGL, so wait for it to settle
  let projTop = Infinity;
  for (let i = 0; i < 25 && Math.abs(projTop) >= 140; i++) {
    await wait(200);
    projTop = await page.evaluate(() => document.getElementById('projects').getBoundingClientRect().top);
  }
  check(Math.abs(projTop) < 140, 'hero call to action scrolls to projects');

  // Showcase: one project on stage, switched by arrows, tabs and keys
  const tabs = page.locator('.showcase__tab');
  check((await tabs.count()) === projects.length, `${projects.length} projects in the switcher`);
  const stageTitle = () => page.locator('.showcase__stage h3').textContent();
  check((await stageTitle()).includes(projects[0].name.en), 'first project on stage');
  await shot(page, 'projects-en');
  await page.locator('.showcase__nav .round-btn').nth(1).click();
  check(await until(async () => (await stageTitle()).includes(projects[1].name.en)), 'next arrow shows the next project');
  await page.locator('.showcase__nav .round-btn').nth(0).click();
  await page.locator('.showcase__nav .round-btn').nth(0).click();
  check(await until(async () => (await stageTitle()).includes(projects[projects.length - 1].name.en)), 'previous arrow wraps to the last project');
  await tabs.nth(4).click();
  check(await until(async () => (await tabs.nth(4).getAttribute('aria-selected')) === 'true'), 'clicking a tab selects it');
  await page.keyboard.press('ArrowRight');
  check(await until(async () => (await tabs.nth(5).getAttribute('aria-selected')) === 'true'), 'arrow keys move between projects');
  await shot(page, 'projects-en-mizan');

  // The floating bar: six links, and it takes you to the section
  check((await page.locator('.header .dock__link').count()) === 6, 'navigation bar has six links, in the header');
  check(
    await page.evaluate(() => {
      const order = [...document.querySelectorAll('.dock__link')].map((a) => a.getAttribute('href').replace('/#', '').replace('/', '') || 'top');
      const onPage = ['top', ...[...document.querySelectorAll('main section[id]')].map((s) => s.id).filter((id) => order.includes(id))];
      const menu = order.filter((id) => onPage.includes(id));
      return menu.join() === onPage.join();
    }),
    'menu follows the order of the sections'
  );
  check((await page.locator('.skill-tile', { hasText: /^Java$/ }).count()) === 0, 'Java is not in the skills');
  check(await page.evaluate(() => document.querySelector('.dock__list').getBoundingClientRect().top < 100), 'navigation bar sits at the top');
  await page.locator('.dock__link[href="/#skills"]').click();
  check(await until(() => page.evaluate(() => Math.abs(document.getElementById('skills').getBoundingClientRect().top) < 140)), 'navigation bar scrolls to a section');
  check(await until(async () => (await page.locator('.dock__link[href="/#skills"]').getAttribute('aria-current')) === 'location'), 'navigation bar marks the current section');
  check(
    await until(() =>
      page.evaluate(() => {
        const ind = document.querySelector('.dock__indicator').getBoundingClientRect();
        const link = document.querySelector('.dock__link[href="/#skills"]').getBoundingClientRect();
        return Math.abs(ind.left - link.left) < 2 && Math.abs(ind.width - link.width) < 2;
      })
    ),
    'the menu highlight sits under the current link'
  );
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.dock__label')).display !== 'none'), 'wide screens show the menu names');

  // About: his whole photo as a print on a turned stack, numbers in a plain row
  check((await page.locator('#about .print .print__photo img').count()) === 1, 'About shows his photo as a print');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.print__stack'), '::before').rotate !== 'none'), 'the print sits on a turned stack');
  check((await page.locator('#about .about__stats .stat').count()) === 3, 'About has its three numbers in a row');
  check((await page.locator('.name-ring, .badge, .portrait-card').count()) === 0, 'About has no name ring or photo badges');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('.contact__panel')).borderTopLeftRadius === '24px' && getComputedStyle(document.querySelector('.contact-link')).borderTopLeftRadius === '16px'), 'contact corners: 24px panel, 16px links');

  // Contact links
  for (const link of links) {
    const a = page.locator(`.contact__list a[href="${link.url}"]`);
    check((await a.count()) === 1 && (await a.getAttribute('target')) === '_blank', `contact link ${link.label}`);
  }
  check((await page.locator(`.footer__social a`).count()) === links.length, `footer has the ${links.length} links`);
  check((await page.locator('a[href*="fiverr"]').count()) === 0, 'no Fiverr link');

  // Theme toggle persists
  await page.click('.theme-btn');
  // The switch runs inside a view transition, which waits for the next frame
  check(await until(async () => (await page.getAttribute('html', 'data-theme')) === 'light'), 'theme toggle switches to light');
  await page.reload({ waitUntil: 'networkidle' });
  check((await page.getAttribute('html', 'data-theme')) === 'light', 'chosen theme survives reload');
  check(
    await page.evaluate(() => getComputedStyle(document.getElementById('contact')).backgroundColor === 'rgb(255, 255, 255)'),
    'contact is white in light mode'
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await wait(1500);
  await shot(page, 'home-light-en');

  // Arabic
  await page.click('.lang-btn');
  await wait(600);
  check((await page.getAttribute('html', 'dir')) === 'rtl' && (await page.getAttribute('html', 'lang')) === 'ar', 'Arabic switches to RTL');
  check((await headingsWithPeriod(page)).length === 0, 'no Arabic heading ends with a full stop');
  check((await page.locator('.print__caption').textContent()).includes('أحمد دويدار'), 'the photo caption is in Arabic');
  check((await page.locator('#contact-title').textContent()).trim() === 'لنعمل معًا', 'the Arabic contact heading has its tanween: لنعمل معًا');
  check(
    await until(() =>
      page.evaluate(() => {
        const ind = document.querySelector('.dock__indicator').getBoundingClientRect();
        const link = document.querySelector('.dock__link.is-active');
        if (!link) return false;
        const r = link.getBoundingClientRect();
        return Math.abs(ind.left - r.left) < 2 && Math.abs(ind.width - r.width) < 2;
      })
    ),
    'the menu highlight follows the current link in Arabic'
  );
  // The toolkit band and the skill notes speak Arabic
  check(await until(async () => /[؀-ۿ]/.test(await page.locator('.toolkit__label').textContent())), 'the toolkit band label is in Arabic');
  const arChip = page.locator('.skill-tile__btn').nth(17);
  await arChip.scrollIntoViewIfNeeded();
  await arChip.click();
  check(
    await until(() =>
      page.evaluate(() => {
        const n = document.querySelector('.skill-note');
        return !!n && n.dir === 'rtl' && /[؀-ۿ]/.test(n.textContent) && !/[A-Za-z]/.test(n.textContent);
      })
    ),
    'the skill note is in Arabic, right to left'
  );
  check(
    await page.evaluate(() => {
      const r = document.querySelector('.skill-note').getBoundingClientRect();
      return r.left >= 0 && r.right <= document.documentElement.clientWidth;
    }),
    'the Arabic note stays on screen'
  );
  await page.keyboard.press('Escape');
  const latinNames = await page.evaluate(() =>
    [...document.querySelectorAll('.showcase__tab-name, .project-title, .service__project, .skill-card__title, .section-title, .contact-link__label, .eyebrow')]
      .map((el) => el.textContent.trim())
      .filter((t) => /[A-Za-z]/.test(t))
  );
  check(latinNames.length === 0, `no English names in the Arabic version (${latinNames.join(' | ')})`);
  check((await overflow(page)) <= 0, 'no horizontal overflow in Arabic');
  await wait(800);
  await shot(page, 'home-light-ar');
  await page.locator('#projects').scrollIntoViewIfNeeded();
  await wait(900);
  const tabsAr = page.locator('.showcase__tab');
  await tabsAr.nth(0).click();
  await page.keyboard.press('ArrowLeft');
  check(await until(async () => (await tabsAr.nth(1).getAttribute('aria-selected')) === 'true'), 'in Arabic the left arrow key moves forward');
  await shot(page, 'projects-ar');
  check(errors.length === 0, `no console errors on home (${errors.join(' | ')})`);
  await context.close();
}

// ---------- Project pages ----------
console.log('Project pages');
for (const project of projects) {
  const { context, page, errors } = await fresh(1440, 900, { colorScheme: 'light' });
  await page.goto(`${BASE}/projects/${project.slug}`, { waitUntil: 'networkidle' });
  if (project === projects[0]) {
    check((await page.getAttribute('html', 'data-theme')) === 'dark', 'the site opens dark, even on a device set to light');
  }
  await wait(700);
  const title = await page.locator('h1').textContent();
  check(title.includes(project.name.ar) || (project.name.en && title.includes(project.name.en)), `${project.slug}: title`);
  check((await page.locator('.feature-list li').count()) === project.features.en.length, `${project.slug}: features`);
  check((await page.locator('.tech-list li').count()) === project.tech.length, `${project.slug}: technologies`);
  if (project.live) {
    const live = page.locator(`a[href="${project.live}"]`);
    check((await live.count()) >= 1 && (await live.first().getAttribute('target')) === '_blank', `${project.slug}: live site button`);
  }
  const broken = await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll('img')];
    await Promise.all(imgs.map((i) => (i.loading = 'eager', i.decode().catch(() => null))));
    return imgs.filter((i) => !i.naturalWidth).map((i) => i.src);
  });
  check(broken.length === 0, `${project.slug}: all images load ${broken.join(' ')}`);
  check((await page.locator('.gallery, .lightbox, .project-hero__screen, .project-hero__phone').count()) === 0, `${project.slug}: no previews section`);
  check((await headingsWithPeriod(page)).length === 0, `${project.slug}: no heading ends with a full stop`);
  if (project.slug === 'fatih' || project.slug === 'yaqeen') {
    await page.evaluate(() => window.scrollTo(0, 0));
    await shot(page, `project-${project.slug}`);
  }
  check(errors.length === 0, `${project.slug}: no console errors (${errors.join(' | ')})`);
  await context.close();
}

// Card click opens the detail page and back link returns
{
  const { context, page } = await fresh(1440, 900);
  await page.goto(`${BASE}/#projects`, { waitUntil: 'networkidle' });
  await wait(800);
  await page.locator('.showcase__tab').nth(1).click();
  await wait(400);
  await page.locator('.showcase__actions .btn--primary').click();
  await page.waitForURL(/projects\/malik/);
  check(true, 'view project opens its page');
  await page.click('.back-link');
  await page.waitForURL((u) => u.pathname === '/');
  // The view transition swaps the page in after the URL changes
  const landed = await until(() =>
    page.evaluate(() => {
      const el = document.getElementById('projects');
      return !!el && Math.abs(el.getBoundingClientRect().top) < 140;
    })
  );
  check(landed, 'back link returns to the projects section');
  // Services: the menu scrolls to the editor on the home page
  await page.locator('.dock__link[href="/#services"]').click();
  await page.waitForURL((u) => u.pathname === '/' && u.hash === '#services');
  check(await until(() => page.evaluate(() => Math.abs(document.getElementById('services').getBoundingClientRect().top) < 160)), 'menu scrolls to the services section');
  await page.locator('.svc-tab').nth(2).click();
  check(await until(async () => (await page.locator('.editor__path').textContent()).includes('stores.jsx')), 'picking a service opens its file');
  await page.keyboard.press('ArrowDown');
  check(await until(async () => (await page.locator('.svc-tab').nth(3).getAttribute('aria-selected')) === 'true'), 'the down arrow moves to the next service');
  check(await until(() => page.evaluate(() => getComputedStyle(document.querySelector('.svc-tab[aria-selected="true"] .svc-tab__body > span')).opacity === '1')), 'the chosen service shows its description');
  // Picking services one after another never hides a row
  for (const i of [0, 1, 3, 2]) await page.locator('.svc-tab').nth(i).click();
  check(
    await until(() => page.evaluate(() => [...document.querySelectorAll('.svc-tab')].every((el) => el.classList.contains('is-visible') && getComputedStyle(el).opacity === '1'))),
    'every service row stays visible after clicking through them'
  );
  check((await page.locator('.editor__dots, .editor__tab, .editor__side').count()) === 0, 'the editor has no window dots, tabs or file list');
  check(await until(async () => (await page.locator('.dock__link[href="/#services"]').getAttribute('aria-current')) === 'location'), 'menu marks the services section');
  await page.locator('.code .tok-link').first().click();
  await page.waitForURL(/projects\//);
  check(true, 'service links open their project');
  await page.goto(`${BASE}/services`, { waitUntil: 'networkidle' });
  check(await until(() => page.evaluate(() => location.pathname === '/' && location.hash === '#services')), 'the old services address leads to the section');
  await page.goto(`${BASE}/projects/nothing`, { waitUntil: 'networkidle' });
  check((await page.locator('.not-found').count()) === 1, 'unknown project shows 404');
  await context.close();
}

// ---------- Responsive ----------
console.log('Responsive');
const SIZES = [
  [320, 568],
  [360, 740],
  [375, 667],
  [390, 844],
  [568, 320],
  [667, 375],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1280, 800],
  [1920, 1080],
  [2560, 1440]
];
for (const [w, h] of SIZES) {
  for (const lang of ['en', 'ar']) {
    const phone = w < 768 || h < 500;
    const { context, page } = await fresh(w, h, { colorScheme: 'dark', isMobile: phone, hasTouch: phone, deviceScaleFactor: phone ? 2 : 1 });
    await context.addInitScript((l) => localStorage.setItem('ad-lang', l), lang);
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await wait(600);
    check((await overflow(page)) <= 0, `${w}×${h} ${lang}: home has no horizontal overflow`);
    // The whole hero, photo and buttons included, sits inside the first screen
    check(
      await until(() =>
        page.evaluate(() => {
          const actions = document.querySelector('.hero__actions').getBoundingClientRect();
          const photo = document.querySelector('.portrait-wrap').getBoundingClientRect();
          const header = document.querySelector('.header').getBoundingClientRect();
          return actions.bottom <= innerHeight && photo.bottom <= innerHeight && photo.top >= header.bottom - 4;
        })
      ),
      `${w}×${h} ${lang}: the whole hero fits in the first screen`
    );
    check(await page.evaluate(() => {
      const r = document.querySelector('.dock__list').getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth && r.top < 140;
    }), `${w}×${h} ${lang}: navigation bar fits the screen`);
    check(await page.evaluate(() => {
      const r = document.querySelector('.portrait-wrap').getBoundingClientRect();
      // On the smallest screens the photo gives way so the whole hero fits; it never collapses
      return r.width > 88 && r.left >= -40 && r.right <= innerWidth + 40;
    }), `${w}×${h} ${lang}: portrait fits`);
    if (w === 390) {
      await wait(1200);
      await shot(page, `phone-${lang}`);
      await page.locator('#projects').scrollIntoViewIfNeeded();
      await wait(800);
      await shot(page, `phone-projects-${lang}`);
    }
    await page.goto(`${BASE}/projects/osman`, { waitUntil: 'networkidle' });
    await wait(400);
    check((await overflow(page)) <= 0, `${w}×${h} ${lang}: project page has no horizontal overflow`);
    // The longest name, صلاح الدين الأيوبي, must stay inside the screen
    await page.goto(`${BASE}/projects/saladin`, { waitUntil: 'networkidle' });
    const fits = await page.evaluate(() => {
      const r = document.querySelector('h1').getBoundingClientRect();
      return r.left >= 0 && r.right <= innerWidth;
    });
    check(fits, `${w}×${h} ${lang}: longest project name fits`);
    if (w === 390) await shot(page, `phone-project-${lang}`);
    await context.close();
  }
}

// ---------- Every section title reveals when scrolled to, in both languages ----------
for (const lang of ['en', 'ar']) {
  const { context, page } = await fresh(1440, 900, { colorScheme: 'dark' });
  await context.addInitScript((l) => localStorage.setItem('ad-lang', l), lang);
  await page.goto(BASE, { waitUntil: 'networkidle' });
  // Software rendering draws only a few frames a second, so each title gets time to arrive
  const stuck = [];
  for (const id of ['about', 'skills', 'projects', 'services', 'process', 'contact']) {
    await page.locator(`#${id}`).scrollIntoViewIfNeeded();
    // The heading is in view and every word in it has risen into place
    const shown = await until(() =>
      page.evaluate((i) => {
        const title = document.getElementById(`${i}-title`);
        const words = [...title.querySelectorAll('.word__in')];
        return (
          getComputedStyle(title).opacity === '1' &&
          words.length > 0 &&
          words.every((w) => {
            const t = getComputedStyle(w).translate;
            const r = getComputedStyle(w).rotate;
            return (t === 'none' || t === '0px' || t === '0px 0px') && (r === 'none' || r === '0deg');
          })
        );
      }, id),
      // Software rendering is slowest on the first title of a fresh page
      60
    );
    if (!shown) stuck.push(id);
  }
  check(stuck.length === 0, `${lang}: every section title is shown after scrolling (${stuck.join(', ')})`);
  await context.close();
}

// ---------- Reduced motion ----------
{
  const { context, page, errors } = await fresh(1280, 800, { reducedMotion: 'reduce' });
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await wait(800);
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-reveal]')].filter((el) => getComputedStyle(el).opacity === '0').length);
  check(hidden === 0, 'reduced motion shows everything without reveals');
  check(
    await page.locator('.portrait img').isVisible(),
    'reduced motion shows the portrait'
  );
  check(errors.length === 0, `reduced motion has no errors (${errors.join(' | ')})`);
  await context.close();
}

await browser.close();
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  failures.forEach((f) => console.log(`  ✗ ${f}`));
  process.exitCode = 1;
}
