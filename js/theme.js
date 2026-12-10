// Denní a noční vzhled. Bez uložené volby se řídí nastavením telefonu.
const KEY = 'tlumocnik-zzs.theme';

export const otherTheme = (theme) => (theme === 'dark' ? 'light' : 'dark');

export function loadTheme(storage, prefersDark) {
  try {
    const saved = storage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch { /* úložiště není, rozhodne telefon */ }
  return prefersDark ? 'dark' : 'light';
}

export function saveTheme(storage, theme) {
  try { storage.setItem(KEY, theme); } catch { /* volba vydrží jen do zavření */ }
}
