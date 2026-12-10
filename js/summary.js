// Převod odpovědí na české texty pro záchranáře
import { REGIONS } from './body.js';

function formatTime({ amount, unit }) {
  if (unit === 'd') return `před ${amount} ${amount === 1 ? 'dnem' : 'dny'}`;
  return `před ${amount} ${unit}`;
}

export function formatAnswer(phrase, value) {
  if (value === 'unknown') return 'NEVÍ';
  const optionName = (id) => phrase.options.find((o) => o.id === id)?.cs ?? id;
  switch (phrase.type) {
    case 'yesno': return value === 'yes' ? 'ANO' : 'NE';
    case 'choice': return optionName(value);
    case 'multi': return value.map(optionName).join(', ');
    case 'body': return value.map((id) => REGIONS.find((r) => r.id === id)?.cs ?? id).join(', ');
    case 'scale': return `${value}/10`;
    case 'time': return formatTime(value);
    default: return '';
  }
}

// Čas zadání jako HH:MM
export function clockTime(at) {
  const d = new Date(at);
  const two = (n) => String(n).padStart(2, '0');
  return `${two(d.getHours())}:${two(d.getMinutes())}`;
}

// Navazující otázky („Ukažte kam.“) se v seznamu nenabízejí, otevírají se jen po „ano“
export function listedPhrases(data, categoryId) {
  const followUps = new Set(data.phrases.map((p) => p.followUp));
  return data.phrases.filter((p) => p.category === categoryId && !followUps.has(p.id));
}

export function buildSummary(data, answers) {
  return data.categories
    .map((category) => ({
      id: category.id,
      category: category.cs,
      items: data.phrases
        .filter((p) => p.category === category.id && answers[p.id])
        .map((p) => ({
          id: p.id,
          question: p.summary ?? p.cs,
          answer: formatAnswer(p, answers[p.id].value),
          time: clockTime(answers[p.id].at),
        })),
    }))
    .filter((section) => section.items.length > 0);
}
