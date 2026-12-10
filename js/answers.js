// Ukládání odpovědí pacientů z jednoho výjezdu. Drží je v paměti a zrcadlí do úložiště telefonu.
import { REGIONS } from './body.js';

export const KEY = 'tlumocnik-zzs.patients.v2';
export const OLD_KEY = 'tlumocnik-zzs.answers.v1'; // z doby, kdy byl jen jeden pacient

// Po tak dlouhé době bez nové odpovědi se údaje pacientů smažou samy
export const MAX_AGE = 12 * 60 * 60 * 1000;

const isRecord = (x) => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const isAnswer = (x) => isRecord(x) && Number.isFinite(x.at);

// Odpovídá uložená hodnota typu otázky? Jinak by ji nešlo zobrazit.
function fits(phrase, value) {
  if (phrase.type === 'none') return false;
  if (value === 'unknown') return true;
  const isOption = (id) => phrase.options.some((o) => o.id === id);
  const isList = (check) => Array.isArray(value) && value.length > 0 && value.every(check);
  switch (phrase.type) {
    case 'yesno': return value === 'yes' || value === 'no';
    case 'choice': return isOption(value);
    case 'multi': return isList(isOption);
    case 'body': return isList((id) => REGIONS.some((r) => r.id === id));
    case 'scale': return Number.isInteger(value) && value >= 0 && value <= 10;
    case 'time': return Number.isFinite(value?.amount) && ['min', 'h', 'd'].includes(value.unit);
    default: return false;
  }
}

// Přidá nebo odebere možnost; „výlučná“ (např. „nic“) ruší všechny ostatní a naopak
export function toggleOption(selected, id, options) {
  if (selected.includes(id)) return selected.filter((x) => x !== id);
  const isExclusive = (x) => options.some((o) => o.id === x && o.exclusive);
  if (isExclusive(id)) return [id];
  return [...selected.filter((x) => !isExclusive(x)), id];
}

export function createStore(storage, now = () => Date.now()) {
  // Každý pacient je jeden objekt s odpověďmi; „active“ je index právě vybraného
  let patients = [{}];
  let active = 0;
  let languages = []; // jazyk každého pacienta, chybějící = angličtina
  let persisted = true;

  // Poškozená nebo nedostupná data nesmí aplikaci shodit
  try {
    const saved = JSON.parse(storage.getItem(KEY) ?? 'null');
    const old = saved ? null : JSON.parse(storage.getItem(OLD_KEY) ?? 'null');
    if (Array.isArray(saved?.patients) && saved.patients.length && saved.patients.every(isRecord)) {
      patients = saved.patients;
      if (patients[saved.active]) active = saved.active;
      if (Array.isArray(saved.languages)) languages = saved.languages;
    } else if (isRecord(old) && !old.patients) {
      patients = [old];
    }
  } catch {
    patients = [{}];
  }

  const langOf = (index) => languages[index] || 'en';
  const hasAnswers = (answers) => Object.keys(answers).length > 0;

  function save() {
    try {
      storage.setItem(KEY, JSON.stringify({ patients, active, languages }));
      storage.removeItem(OLD_KEY);
      persisted = true;
    } catch {
      persisted = false;
    }
  }

  function clear() {
    patients = [{}];
    active = 0;
    languages = [];
    try {
      storage.removeItem(KEY);
      storage.removeItem(OLD_KEY);
    } catch {
      persisted = false;
    }
  }

  // Zkušební zápis, ať se o nefunkčním úložišti dozvíme hned
  save();

  return {
    get persisted() { return persisted; },
    get active() { return active; },
    get count() { return patients.length; },
    get: (id) => patients[active][id],
    get lang() { return langOf(active); },
    langOf,
    setLang(code) {
      languages[active] = code;
      save();
    },
    all: () => patients[active],
    // Prázdno = není co ztratit u žádného pacienta
    isEmpty: () => patients.length === 1 && !hasAnswers(patients[0]),
    // Čas nejstarší odpovědi, nebo null, když žádná není
    firstAt() {
      const times = patients.flatMap((p) => Object.values(p).map((a) => a.at));
      return times.length ? Math.min(...times) : null;
    },
    get canAdd() { return hasAnswers(patients[patients.length - 1]); },
    set(phrase, value) {
      const answers = patients[active];
      if (Array.isArray(value) && value.length === 0) delete answers[phrase.id];
      else answers[phrase.id] = { value, at: now() };
      // Navazující odpověď platí jen po „ano“
      if (phrase.followUp && value !== 'yes') delete answers[phrase.followUp];
      save();
    },
    select(index) {
      if (!patients[index]) return;
      active = index;
      save();
    },
    // Přidá dalšího pacienta; dokud je poslední prázdný, jen ho vybere
    add() {
      if (hasAnswers(patients[patients.length - 1])) {
        // Další pacient z téže události nejspíš mluví stejně
        languages[patients.length] = langOf(active);
        patients.push({});
      }
      active = patients.length - 1;
      save();
    },
    clear,
    // Zahodí vše, co neodpovídá aktuálním otázkám a jazykům (poškozená nebo stará data)
    repair(data) {
      const phrases = new Map(data.phrases.map((p) => [p.id, p]));
      patients = patients.map((answers) => Object.fromEntries(Object.entries(answers)
        .filter(([id, a]) => phrases.has(id) && isAnswer(a) && fits(phrases.get(id), a.value))));
      const known = new Set(data.languages.map((l) => l.code));
      languages = languages.map((code) => (known.has(code) ? code : 'en'));
      save();
    },
    // Smaže odpovědi, pokud ta nejnovější je starší než MAX_AGE; vrací true, když smazal
    expire() {
      const times = patients.flatMap((p) => Object.values(p).map((a) => a.at));
      if (!times.length || now() - Math.max(...times) <= MAX_AGE) return false;
      clear();
      return true;
    },
  };
}
