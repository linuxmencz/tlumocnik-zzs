// Ukládání odpovědí jednoho pacienta. Drží je v paměti a zrcadlí do úložiště telefonu.
export const KEY = 'tlumocnik-zzs.answers.v1';

// Přidá nebo odebere možnost; „výlučná“ (např. „nic“) ruší všechny ostatní a naopak
export function toggleOption(selected, id, options) {
  if (selected.includes(id)) return selected.filter((x) => x !== id);
  const isExclusive = (x) => options.some((o) => o.id === x && o.exclusive);
  if (isExclusive(id)) return [id];
  return [...selected.filter((x) => !isExclusive(x)), id];
}

export function createStore(storage, now = () => Date.now()) {
  let answers = {};
  let persisted = true;

  // Poškozená nebo nedostupná data nesmí aplikaci shodit
  try {
    const saved = JSON.parse(storage.getItem(KEY) ?? '{}');
    if (saved && typeof saved === 'object' && !Array.isArray(saved)) answers = saved;
  } catch {
    answers = {};
  }

  function save() {
    try {
      storage.setItem(KEY, JSON.stringify(answers));
      persisted = true;
    } catch {
      persisted = false;
    }
  }

  // Zkušební zápis, ať se o nefunkčním úložišti dozvíme hned
  save();

  return {
    get persisted() { return persisted; },
    get: (id) => answers[id],
    all: () => answers,
    isEmpty: () => Object.keys(answers).length === 0,
    firstAt: () => Math.min(...Object.values(answers).map((a) => a.at)),
    set(phrase, value) {
      if (Array.isArray(value) && value.length === 0) delete answers[phrase.id];
      else answers[phrase.id] = { value, at: now() };
      // Navazující odpověď platí jen po „ano“
      if (phrase.followUp && value !== 'yes') delete answers[phrase.followUp];
      save();
    },
    clear() {
      answers = {};
      try {
        storage.removeItem(KEY);
      } catch {
        persisted = false;
      }
    },
  };
}
