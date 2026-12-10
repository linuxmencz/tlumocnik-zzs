// Části těla. Strany (pravá/levá) jsou vždy z pohledu pacienta.
export const REGIONS = [
  { id: 'head', cs: 'hlava', en: 'Head', de: 'Kopf', uk: 'Голова', ru: 'Голова', vi: 'Đầu' },
  { id: 'neck', cs: 'krk', en: 'Neck', de: 'Hals', uk: 'Шия', ru: 'Шея', vi: 'Cổ' },
  { id: 'chest', cs: 'hrudník', en: 'Chest', de: 'Brust', uk: 'Груди', ru: 'Грудь', vi: 'Ngực' },
  { id: 'upper-belly', cs: 'horní břicho', en: 'Upper stomach', de: 'Oberbauch', uk: 'Верх живота', ru: 'Верх живота', vi: 'Bụng trên' },
  { id: 'lower-belly', cs: 'podbřišek', en: 'Lower stomach', de: 'Unterbauch', uk: 'Низ живота', ru: 'Низ живота', vi: 'Bụng dưới' },
  { id: 'upper-back', cs: 'horní záda', en: 'Upper back', de: 'Oberer Rücken', uk: 'Верх спини', ru: 'Верх спины', vi: 'Lưng trên' },
  { id: 'lower-back', cs: 'dolní záda (bedra)', en: 'Lower back', de: 'Unterer Rücken', uk: 'Поперек', ru: 'Поясница', vi: 'Thắt lưng' },
  { id: 'pelvis', cs: 'pánev a boky', en: 'Hips', de: 'Hüfte', uk: 'Таз і стегна', ru: 'Таз и бёдра', vi: 'Vùng hông' },
  { id: 'right-arm', cs: 'pravá paže', en: 'Right arm', de: 'Rechter Arm', uk: 'Права рука', ru: 'Правая рука', vi: 'Cánh tay phải' },
  { id: 'left-arm', cs: 'levá paže', en: 'Left arm', de: 'Linker Arm', uk: 'Ліва рука', ru: 'Левая рука', vi: 'Cánh tay trái' },
  { id: 'right-hand', cs: 'pravá ruka', en: 'Right hand', de: 'Rechte Hand', uk: 'Права кисть', ru: 'Правая кисть', vi: 'Bàn tay phải' },
  { id: 'left-hand', cs: 'levá ruka', en: 'Left hand', de: 'Linke Hand', uk: 'Ліва кисть', ru: 'Левая кисть', vi: 'Bàn tay trái' },
  { id: 'right-leg', cs: 'pravá noha', en: 'Right leg', de: 'Rechtes Bein', uk: 'Права нога', ru: 'Правая нога', vi: 'Chân phải' },
  { id: 'left-leg', cs: 'levá noha', en: 'Left leg', de: 'Linkes Bein', uk: 'Ліва нога', ru: 'Левая нога', vi: 'Chân trái' },
  { id: 'right-foot', cs: 'pravé chodidlo', en: 'Right foot', de: 'Rechter Fuß', uk: 'Права стопа', ru: 'Правая стопа', vi: 'Bàn chân phải' },
  { id: 'left-foot', cs: 'levé chodidlo', en: 'Left foot', de: 'Linker Fuß', uk: 'Ліва стопа', ru: 'Левая стопа', vi: 'Bàn chân trái' },
];

// Obdélníky [x, y, šířka, výška] v plátně 200×400. „A“ = strana vlevo na obrazovce.
const LIMBS = {
  arm: [[38, 78, 26, 118], [136, 78, 26, 118]],
  hand: [[34, 200, 28, 34], [138, 200, 28, 34]],
  leg: [[68, 228, 31, 128], [101, 228, 31, 128]],
  foot: [[62, 360, 37, 24], [101, 360, 37, 24]],
};
const TRUNK = {
  front: [['chest', 68, 78, 64, 52], ['upper-belly', 68, 132, 64, 32], ['lower-belly', 68, 166, 64, 30]],
  back: [['upper-back', 68, 78, 64, 66], ['lower-back', 68, 146, 64, 50]],
};

export function bodySvg(view, selected, lang = 'en', sideNames = { right: 'RIGHT · P', left: 'LEFT · L' }) {
  const rect = (id, x, y, w, h, rx = 8) => {
    const cls = selected.includes(id) ? 'region selected' : 'region';
    const name = REGIONS.find((r) => r.id === id)[lang];
    return `<rect class="${cls}" data-region="${id}" data-cx="${x + w / 2 | 0}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"><title>${name}</title></rect>`;
  };
  // Zepředu je pacientova pravá strana na obrazovce vlevo, zezadu vpravo
  const sides = view === 'front' ? ['right', 'left'] : ['left', 'right'];
  const parts = [
    rect('head', 78, 6, 44, 50, 22),
    rect('neck', 88, 58, 24, 18, 4),
    ...TRUNK[view].map(([id, x, y, w, h]) => rect(id, x, y, w, h)),
    rect('pelvis', 68, 198, 64, 28),
    ...Object.entries(LIMBS).flatMap(([part, boxes]) => boxes.map((box, i) => rect(`${sides[i]}-${part}`, ...box))),
  ];
  const label = (side, x) => `<text class="side" x="${x}" y="30">${sideNames[side]}</text>`;
  return `<svg viewBox="0 0 200 390" class="body" role="group" aria-label="${view}">`
    + `${label(sides[0], 36)}${label(sides[1], 164)}${parts.join('')}</svg>`;
}
