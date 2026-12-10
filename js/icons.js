// Jednoduché čárové ikony kategorií; barvu přebírají z textu kolem
const SHAPES = {
  contact: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  complaint: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  injury: '<rect x="2" y="9" width="20" height="6" rx="3" transform="rotate(-45 12 12)"/><path d="M12 10v.01M10 12v.01M14 12v.01M12 14v.01"/>',
  history: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h3"/>',
  meds: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(45 12 12)"/><path d="M9.5 14.5l5-5"/>',
  intake: '<path d="M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 1-3 4-3 8h4M18 3v18"/>',
  stroke: '<circle cx="12" cy="12" r="9"/><path d="M9 9v.01M15 9v.01M8 16c3 0 5-.5 8-3"/>',
  procedures: '<path d="M2 17V7h11v10M13 10h5l4 4v3h-2M2 17h3M10 17h6"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/><path d="M7.5 9v4M5.5 11h4"/>',
};

export function categoryIcon(id) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${SHAPES[id] ?? ''}</svg>`;
}
