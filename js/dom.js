// Pomocník na tvorbu prvků stránky; text se vkládá bezpečně (ne jako HTML)
export function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  // Seznamy mohou být do sebe vnořené, proto flat(Infinity); prázdné hodnoty se vynechají
  node.append(...children.flat(Infinity).filter(Boolean));
  return node;
}
