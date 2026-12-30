// Renders all site content from data/*.json for the current page language.

// Number of items shown before "Show more" (News, each publication category, Awards).
const MAX_VISIBLE = 5;

const DATA_DIR = '../data/';
const LANG = document.documentElement.lang.startsWith('ja') ? 'ja' : 'en';

const UI = {
  en: { present: 'Present', link: 'Link', more: 'Show more', less: 'Show less' },
  ja: { present: '現在', link: 'リンク', more: 'さらに表示', less: '閉じる' },
};

// ---------- helpers ----------

// Pick the value for the current language; plain strings are shared by both languages.
function pick(value) {
  if (value == null) return '';
  if (typeof value === 'string' || Array.isArray(value)) return value;
  return value[LANG] ?? value.en ?? value.ja ?? '';
}

// True when an {en, ja} value has a distinct Japanese original.
function hasJapaneseOriginal(value) {
  return value != null && typeof value === 'object' && value.ja && value.ja !== value.en;
}

// Titles/award names: English page shows "Translation (原題)" for Japanese originals.
function displayTitle(value) {
  if (LANG === 'en' && hasJapaneseOriginal(value)) return `${value.en} (${value.ja})`;
  return pick(value);
}

// Quote a title in the style of the current language.
function quoteTitle(value) {
  const text = displayTitle(value);
  return LANG === 'ja' && hasJapaneseOriginal(value) ? `「${text}」` : `"${text}"`;
}

// Dates are "YYYY", "YYYY-MM" or "YYYY-MM-DD"; ISO strings sort correctly as text.
function byDateDesc(key = 'date') {
  return (a, b) => String(b[key]).localeCompare(String(a[key]));
}

// Items with "showIn": ["ja"] appear only on the listed language pages (default: all).
function isVisible(item) {
  return !Array.isArray(item.showIn) || item.showIn.includes(LANG);
}

function sortedByDate(items, key = 'date') {
  return items.slice().sort(byDateDesc(key)); // Array.prototype.sort is stable
}

// "2026.10" style (News only).
function formatMonth(date) {
  const [y, m] = String(date).split('-');
  return m ? `${y}.${m}` : y;
}

// "2026" style (all other sections; months are kept in data for sorting only).
function formatYear(date) {
  return String(date).split('-')[0];
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function linkEl(href, text) {
  const a = el('a', null, text);
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}

// Optional "[Link]" appended only when the item has a link.
function appendLink(parent, href) {
  if (!href) return;
  const wrap = el('span', 'item-link');
  wrap.append('[', linkEl(href, UI[LANG].link), ']');
  parent.append(' ', wrap);
}

// One "date | content" row used by News, Talks, Awards and Career.
function row(dateText, content) {
  const li = el('li', 'row');
  li.append(el('span', 'row-date', dateText));
  const body = el('div', 'row-body');
  body.append(...[].concat(content));
  li.append(body);
  return li;
}

async function loadJSON(name) {
  const res = await fetch(DATA_DIR + name);
  if (!res.ok) throw new Error(`Failed to load ${name}`);
  return res.json();
}

// Append a list; items beyond MAX_VISIBLE are hidden behind a toggle button.
function appendWithShowMore(root, list) {
  root.append(list);
  const extra = [...list.children].slice(MAX_VISIBLE);
  if (extra.length === 0) return;

  const button = el('button', 'show-more', UI[LANG].more);
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  const setOpen = (open) => {
    extra.forEach((li) => { li.hidden = !open; });
    button.textContent = open ? UI[LANG].less : UI[LANG].more;
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
  setOpen(false);
  root.append(button);
}

// ---------- sections ----------

function renderProfile(profile, root) {
  const other = LANG === 'ja' ? profile.name.en : profile.name.ja;
  root.append(
    el('h1', 'profile-name', `${pick(profile.name)} (${other})`),
    el('p', 'profile-affiliation', pick(profile.affiliation)),
    el('p', 'profile-email', profile.email),
  );
}

function renderNews(news, root) {
  const list = el('ul', 'rows');
  sortedByDate(news).forEach((item) => {
    const body = el('span', null, pick(item.text));
    const li = row(formatMonth(item.date), body);
    appendLink(li.querySelector('.row-body'), item.link);
    list.append(li);
  });
  appendWithShowMore(root, list);
}

// Normalize names for comparison (ignore spaces and case).
function normalizeName(name) {
  return name.replace(/\s+/g, '').toLowerCase();
}

// Own names (all languages) used to bold matching authors.
function selfNamesOf(profile) {
  return new Set(Object.values(profile.name).map(normalizeName));
}

function renderAuthors(authors, selfNames, parent) {
  pick(authors).forEach((name, i) => {
    if (i > 0) parent.append(', ');
    const isSelf = selfNames.has(normalizeName(name));
    parent.append(isSelf ? el('strong', null, name) : name);
  });
}

function renderPublications(pubs, profile, root) {
  const selfNames = selfNamesOf(profile);
  pubs.categories.filter(isVisible).forEach((cat) => {
    const papers = sortedByDate(pubs.papers.filter((p) => p.category === cat.id && isVisible(p)));
    if (papers.length === 0) return;
    root.append(el('h3', 'subheading', pick(cat.label)));
    const list = el('ol', 'papers');
    papers.forEach((p) => {
      const li = el('li', 'paper');
      renderAuthors(p.authors, selfNames, li);
      // English-style citations put the period inside the quotes: "Title."
      const title = quoteTitle(p.title).replace(/"$/, '."');
      // Japanese 「」 titles need no surrounding spaces.
      const gap = title.startsWith('「') ? '' : ' ';
      li.append('.' + gap, el('span', 'paper-title', title), gap);
      li.append(el('span', 'paper-venue', pick(p.venue)));
      // Skip the year when the venue name already contains it, e.g. "(IEEE S&P 2027)".
      const year = formatYear(p.date);
      li.append(pick(p.venue).includes(year) ? '.' : `, ${year}.`);
      appendLink(li, p.link);
      list.append(li);
    });
    appendWithShowMore(root, list);
  });
}

function renderTalks(talks, root) {
  const list = el('ul', 'rows');
  sortedByDate(talks).forEach((t) => {
    const body = el('span', null, `${pick(t.event)} ${pick(t.type)}, ${quoteTitle(t.title)}`);
    const li = row(formatYear(t.date), body);
    appendLink(li.querySelector('.row-body'), t.link);
    list.append(li);
  });
  root.append(list);
}

function renderAwards(awards, profile, root) {
  const list = el('ul', 'rows');
  sortedByDate(awards).forEach((a) => {
    const content = [el('span', 'award-name', displayTitle(a.name))];
    if (a.paper) {
      const paper = el('div', 'award-paper');
      if (a.authors) {
        renderAuthors(a.authors, selfNamesOf(profile), paper);
        paper.append('.');
      }
      const title = quoteTitle(a.paper);
      paper.append(title.startsWith('「') || !a.authors ? '' : ' ', title);
      content.push(paper);
    }
    const li = row(formatYear(a.date), content);
    appendLink(li.querySelector('.award-paper') || li.querySelector('.row-body'), a.link);
    list.append(li);
  });
  appendWithShowMore(root, list);
}

function renderCareer(career, root) {
  const list = el('ul', 'rows');
  sortedByDate(career, 'start').forEach((c) => {
    const end = c.end ? formatYear(c.end) : UI[LANG].present;
    list.append(row(`${formatYear(c.start)} – ${end}`, el('span', null, pick(c.text))));
  });
  root.append(list);
}

// ---------- main ----------

async function main() {
  const [profile, news, pubs, talks, awards, career] = await Promise.all([
    'profile.json', 'news.json', 'publications.json', 'talks.json', 'awards.json', 'career.json',
  ].map(loadJSON));

  const $ = (id) => document.querySelector(`#${id} .content`);
  renderProfile(profile, $('profile'));
  renderNews(news.filter(isVisible), $('news'));
  renderPublications(pubs, profile, $('publications'));
  renderTalks(talks.filter(isVisible), $('talks'));
  renderAwards(awards.filter(isVisible), profile, $('awards'));
  renderCareer(career.filter(isVisible), $('career'));
  hideEmptySections();
}

// Hide sections with no items on this page, together with their nav links.
function hideEmptySections() {
  document.querySelectorAll('main section').forEach((section) => {
    if (section.querySelector('li, h1')) return;
    section.hidden = true;
    document.querySelectorAll(`.nav a[href="#${section.id}"]`).forEach((a) => { a.hidden = true; });
  });
}

// Toggle the collapsed nav menu on small screens.
function setupMenu() {
  const button = document.querySelector('.menu-button');
  const nav = document.getElementById('nav');
  if (!button || !nav) return;
  const setOpen = (open) => {
    nav.classList.toggle('open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.topbar')) setOpen(false);
  });
}

// Keep the current section (#hash) when switching languages.
function setupLangSwitch() {
  document.querySelectorAll('.lang-switch a').forEach((a) => {
    a.addEventListener('click', () => {
      a.href = a.getAttribute('href').split('#')[0] + location.hash;
    });
  });
}

setupMenu();
setupLangSwitch();
main().catch((err) => console.error(err));
