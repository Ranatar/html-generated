// ID не переиспользуются. Порядок — сначала длина, потом строка: b0009 < b0010 < b10000.
export const cmpId = (a, b) => a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
export const bodyId = (n) => 'b' + String(n).padStart(4, '0');
/** Событие произошло внутри вложенного мира, на каком бы уровне он ни был: «n0001:…», «d1:n0001:…». */
export const fromNested = (e) => /(^|:)n\d{4,}:/.test(e.id);
