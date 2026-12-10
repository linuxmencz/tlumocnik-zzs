// Obrazovky aplikace. Logika odpovědí, shrnutí a zvuku je v ostatních modulech.
import { createStore, toggleOption } from './answers.js';
import { el } from './dom.js';
import { buildSummary, listedPhrases, formatAnswer, clockTime } from './summary.js';
import { createPlayer } from './audio.js';
import { bodySvg, REGIONS } from './body.js';
import { loadTheme, saveTheme, otherTheme } from './theme.js';
import { categoryIcon } from './icons.js';

const app = document.getElementById('app');
const dialog = document.getElementById('dialog');
const player = createPlayer(Audio);

// V anonymním okně může už samotné čtení localStorage vyhodit chybu
let storage = null;
try { storage = window.localStorage; } catch { /* odpovědi zůstanou jen v paměti */ }
const store = createStore(storage);

let theme = loadTheme(storage, window.matchMedia('(prefers-color-scheme: dark)').matches);

function applyTheme() {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#000000' : '#ffffff';
}
applyTheme();

let data;
let screen = { name: 'home' };
let bodyView = 'front';
let audioFailed = false;
let offlineStatus = '';
let expiredNotice = false; // staré odpovědi se právě samy smazaly

// Rychlé volby času
const TIME_CHOICES = [
  { unit: 'min', heading: 'minutesAgo', amounts: [5, 15, 30, 45] },
  { unit: 'h', heading: 'hoursAgo', amounts: [1, 2, 3, 6, 12] },
  { unit: 'd', heading: 'daysAgo', amounts: [1, 2, 3, 7] },
];

const button = (className, onclick, ...children) => el('button', { type: 'button', className, onclick }, ...children);
// Text v jazyce pacienta (aby ho telefon správně vysázel a přečetl i čtečkou)
const foreign = (tag, className, text) => el(tag, { className, lang: store.lang }, text);
const say = (texts) => texts[store.lang] ?? texts.en;
const ui = (key) => data.ui[store.lang][key];

const phraseById = (id) => data.phrases.find((p) => p.id === id);

function show(next) {
  // Upozornění na smazání zmizí, jakmile záchranář pokračuje
  if (next.name !== 'home') expiredNotice = false;
  screen = next;
  render();
  window.scrollTo(0, 0);
}

async function speak(id, slow = false) {
  const ok = await player.play(id, { slow, lang: store.lang });
  if (audioFailed === ok) {
    audioFailed = !ok;
    render();
  }
}

// Otevře otázku; zvuk se spouští přímo z ťuknutí, jinak ho iPhone zablokuje
function openPhrase(id, from, { play = true } = {}) {
  audioFailed = false;
  bodyView = 'front';
  show({ name: 'question', id, from });
  if (play) speak(id);
}

function answer(phrase, value) {
  store.set(phrase, value);
  if (phrase.followUp && value === 'yes') openPhrase(phrase.followUp, screen.from);
  else render();
}

// ---------- Dialogy ----------

function ask(title, keepText, deleteText) {
  const close = (remove) => {
    dialog.close();
    if (remove) {
      store.clear();
      show({ name: 'home' });
    }
  };
  dialog.replaceChildren(
    el('h2', {}, title),
    button('big primary', () => close(false), keepText),
    button('big danger', () => close(true), deleteText),
  );
  dialog.showModal();
}

const endCall = () => ask('Smazat odpovědi všech pacientů?', 'Zpět', 'Smazat vše');

// ---------- Pacienti ----------

const patientName = (index) => `Pacient ${index + 1}`;
const patientColor = (index) => `color${index % 4}`;

function switchPatient(change) {
  player.stop();
  change();
  render();
}

// Přepínač pacientů a tlačítko na přidání dalšího
function patientTabs() {
  const tabs = Array.from({ length: store.count }, (_, i) => {
    const tab = button(`patient ${patientColor(i)}${i === store.active ? ' selected' : ''}`,
      () => switchPatient(() => store.select(i)), patientName(i),
      el('small', {}, store.langOf(i).toUpperCase()));
    tab.setAttribute('aria-pressed', String(i === store.active));
    return tab;
  });
  const add = button('patient add', () => switchPatient(() => store.add()), '＋');
  add.setAttribute('aria-label', 'Přidat dalšího pacienta');
  add.disabled = !store.canAdd;
  return el('div', { className: 'patients' }, tabs, add);
}

// Jazyk vybraného pacienta; mezinárodní zkratky se vejdou do jedné řady
function languageBar() {
  return el('div', { className: 'languages' }, data.languages.map((l) => {
    const node = button(`language${store.lang === l.code ? ' selected' : ''}`,
      () => switchPatient(() => store.setLang(l.code)), l.code.toUpperCase());
    // Celý název pro čtečku obrazovky
    node.setAttribute('aria-label', l.name);
    node.setAttribute('aria-pressed', String(store.lang === l.code));
    return node;
  }));
}

// Výrazný štítek, ať se odpověď nezapíše k jinému pacientovi
const patientLabel = () => store.count > 1
  && el('p', { className: `who ${patientColor(store.active)}` }, patientName(store.active));

// ---------- Obrazovky ----------

function warnings() {
  return [
    !store.persisted && el('p', { className: 'banner alert' }, 'Odpovědi se neukládají – nezavírejte aplikaci'),
  ];
}

// Tlačítko ukazuje, kam se přepne: ☀️ na slunce, 🌙 do tmy
function themeButton() {
  const node = button('theme', () => {
    theme = otherTheme(theme);
    saveTheme(storage, theme);
    applyTheme();
    render();
  }, theme === 'dark' ? '☀️' : '🌙');
  node.setAttribute('aria-label', theme === 'dark' ? 'Přepnout na denní vzhled' : 'Přepnout na noční vzhled');
  return node;
}

function icon(categoryId) {
  const holder = el('span', {});
  // SVG je z vlastních konstant, proto je innerHTML bezpečné
  holder.innerHTML = categoryIcon(categoryId);
  return holder.firstChild;
}

function topBar(title, back, categoryId) {
  const heading = el('h1', { className: 'heading' }, categoryId && icon(categoryId), title);
  if (categoryId) heading.dataset.category = categoryId;
  return el('header', {}, button('back', back, '‹ Zpět'), heading, themeButton());
}

function withCategory(node, categoryId) {
  node.dataset.category = categoryId;
  return node;
}

function homeScreen() {
  const count = (category) => data.phrases.filter((p) => p.category === category && store.get(p.id)).length;
  return [
    el('header', {},
      el('span', { className: 'badge' }, store.lang.toUpperCase()),
      el('h1', {}, 'Tlumočník ZZS'),
      themeButton(),
      button('back', () => show({ name: 'summary' }), 'Shrnutí'),
    ),
    ...warnings(),
    expiredNotice && el('p', { className: 'banner' }, 'Odpovědi starší než 12 hodin byly smazány'),
    patientTabs(),
    languageBar(),
    el('nav', { className: 'grid' }, data.categories.map((c) => withCategory(button(
      'tile', () => show({ name: 'category', id: c.id }),
      icon(c.id),
      el('span', {}, c.cs),
      count(c.id) > 0 && el('small', {}, `✓ ${count(c.id)}`),
    ), c.id))),
    !store.isEmpty() && button('big danger-outline', endCall, 'Ukončit výjezd'),
    el('p', { className: 'status', id: 'offline' }, offlineStatus),
  ];
}

function categoryScreen(id) {
  const category = data.categories.find((c) => c.id === id);
  return [
    topBar(category.cs, () => show({ name: 'home' }), id),
    ...warnings(),
    patientLabel(),
    el('div', { className: 'list' }, listedPhrases(data, id).map((p) => {
      const saved = store.get(p.id);
      return withCategory(button(
        saved ? 'row done' : 'row', () => openPhrase(p.id, { name: 'category', id }),
        el('span', {}, p.cs),
        saved && el('strong', {}, `✓ ${formatAnswer(p, saved.value)}`),
      ), id);
    })),
  ];
}

// Tlačítko odpovědi: velký text pro pacienta, malá čeština pro záchranáře
const option = (selected, onclick, text, cs, extra = '') => {
  const node = button(`option ${extra}${selected ? ' selected' : ''}`, onclick,
    foreign('span', '', text), el('small', {}, cs));
  node.setAttribute('aria-pressed', String(selected));
  return node;
};

function answerArea(phrase) {
  if (phrase.type === 'none') return null;
  const value = store.get(phrase.id)?.value;
  const unknown = option(value === 'unknown', () => answer(phrase, 'unknown'), ui('unknown'), 'nevím', 'wide');

  switch (phrase.type) {
    case 'yesno':
      return el('div', { className: 'options two' },
        option(value === 'yes', () => answer(phrase, 'yes'), ui('yes'), 'ano', 'huge yes'),
        option(value === 'no', () => answer(phrase, 'no'), ui('no'), 'ne', 'huge no'),
        unknown);

    case 'choice':
      return el('div', { className: 'options' },
        phrase.options.map((o) => option(value === o.id, () => answer(phrase, o.id), say(o.text), o.cs)),
        unknown);

    case 'multi': {
      const picked = Array.isArray(value) ? value : [];
      return el('div', { className: 'options' },
        phrase.options.map((o) => option(picked.includes(o.id),
          () => answer(phrase, toggleOption(picked, o.id, phrase.options)), say(o.text), o.cs)),
        unknown);
    }

    case 'scale':
      return el('div', {},
        foreign('p', 'hint', ui('painHint')),
        el('div', { className: 'options numbers' },
          Array.from({ length: 11 }, (_, n) => button(
            value === n ? 'option selected' : 'option', () => answer(phrase, n), String(n))),
          unknown));

    case 'time':
      return el('div', {},
        TIME_CHOICES.map((group) => [
          foreign('p', 'hint', ui(group.heading)),
          el('div', { className: 'options numbers' }, group.amounts.map((amount) => {
            const selected = value?.unit === group.unit && value?.amount === amount;
            return button(selected ? 'option selected' : 'option',
              () => answer(phrase, { amount, unit: group.unit }), `${amount} ${ui(group.unit)}`);
          })),
        ]),
        el('div', { className: 'options' }, unknown));

    case 'body': {
      const picked = Array.isArray(value) ? value : [];
      const figure = el('div', { className: 'figure' });
      // SVG skládáme jen z vlastních konstant, proto je innerHTML bezpečné
      figure.innerHTML = bodySvg(bodyView, picked, store.lang, { right: ui('right'), left: ui('left') });
      figure.onclick = (event) => {
        const region = event.target.closest('[data-region]')?.dataset.region;
        if (region) answer(phrase, toggleOption(picked, region, []));
      };
      const viewButton = (view, label) => button(
        bodyView === view ? 'option selected' : 'option', () => { bodyView = view; render(); }, label);
      return el('div', {},
        el('div', { className: 'options two' }, viewButton('front', `${ui('front')} · zepředu`), viewButton('back', `${ui('back')} · zezadu`)),
        figure,
        foreign('p', 'hint', picked.map((id) => REGIONS.find((r) => r.id === id)[store.lang]).join(', ')),
        el('div', { className: 'options two' },
          unknown,
          button('option ok', () => show(screen.from), 'OK')));
    }

    default:
      return null;
  }
}

function questionScreen({ id, from }) {
  const phrase = phraseById(id);
  const saved = store.get(id);
  return [
    topBar(data.categories.find((c) => c.id === phrase.category).cs,
      () => { player.stop(); show(from); }, phrase.category),
    patientLabel(),
    foreign('p', 'question', say(phrase.text)),
    el('p', { className: 'czech' }, phrase.cs),
    audioFailed && el('p', { className: 'banner alert' }, 'Zvuk se nepřehrál – ukažte text'),
    el('div', { className: 'options two' },
      button('option', () => speak(id), '▶ Znovu'),
      button('option', () => speak(id, true), '🐢 Pomalu')),
    answerArea(phrase),
    saved && el('p', { className: 'recorded' }, `Zaznamenáno: ${formatAnswer(phrase, saved.value)}`),
    !store.persisted && el('p', { className: 'banner alert' }, 'Odpovědi se neukládají – nezavírejte aplikaci'),
  ];
}

function summaryScreen() {
  const sections = buildSummary(data, store.all());
  return [
    topBar('Shrnutí', () => show({ name: 'home' })),
    ...warnings(),
    patientTabs(),
    sections.length === 0 && el('p', { className: 'hint' }, 'Zatím žádné odpovědi'),
    sections.map((section) => [
      withCategory(el('h2', {}, section.category), section.id),
      el('div', { className: 'list' }, section.items.map((item) => withCategory(button(
        'row', () => openPhrase(item.id, { name: 'summary' }, { play: false }),
        el('span', {}, item.question),
        el('strong', {}, item.answer),
        el('small', {}, item.time),
      ), section.id))),
    ]),
    !store.isEmpty() && button('big danger-outline', endCall, 'Ukončit výjezd'),
  ];
}

function render() {
  const screens = {
    home: homeScreen,
    category: () => categoryScreen(screen.id),
    question: () => questionScreen(screen),
    summary: summaryScreen,
  };
  app.replaceChildren(...screens[screen.name]().flat(Infinity).filter(Boolean));
}

// ---------- Provoz bez internetu ----------

function setOfflineStatus(text) {
  offlineStatus = text;
  const node = document.getElementById('offline');
  if (node) node.textContent = text;
}

async function checkOffline() {
  if (!('serviceWorker' in navigator)) {
    setOfflineStatus('Tento prohlížeč neumí provoz bez internetu');
    return;
  }
  try {
    await navigator.serviceWorker.register('sw.js');
    const registration = await navigator.serviceWorker.ready;
    const channel = new MessageChannel();
    channel.port1.onmessage = ({ data: status }) => setOfflineStatus(status.ready
      ? 'Připraveno bez internetu ✓'
      : 'Ještě není staženo – připojte se');
    registration.active.postMessage('status', [channel.port2]);
  } catch {
    setOfflineStatus('Ještě není staženo – připojte se');
  }
}

// ---------- Staré odpovědi ----------

function dropOldAnswers() {
  if (!store.expire()) return false;
  expiredNotice = true;
  player.stop();
  dialog.close();
  show({ name: 'home' });
  return true;
}

// ---------- Spuštění ----------

async function start() {
  try {
    data = await (await fetch('data/phrases.json')).json();
  } catch {
    app.textContent = 'Nepodařilo se načíst věty. Připojte se k internetu a otevřete aplikaci znovu.';
    return;
  }
  store.repair(data);
  if (!dropOldAnswers()) render();
  // iPhone nechává aplikaci v paměti, proto se stáří kontroluje i po návratu do ní
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') dropOldAnswers();
  });
  const at = store.firstAt();
  if (at !== null) {
    ask(`Odpovědi z ${new Date(at).toLocaleDateString('cs-CZ')} ${clockTime(at)}`, 'Pokračovat', 'Smazat vše');
  }
  setOfflineStatus('Kontroluji stažení…');
  checkOffline();
  window.addEventListener('online', checkOffline);
}

start();
