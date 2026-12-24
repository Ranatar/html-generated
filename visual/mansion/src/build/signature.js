// Подпись сетки: если геометрия изменилась после запекания, страница и тесты это заметят.
export function signature(house) {
  let h = 2166136261;
  const mix = n => {
    h = Math.imul(h ^ (n | 0), 16777619) >>> 0;
  };
  for (const b of house.batches) {
    for (let i = 0; i < b.key.length; i++) mix(b.key.charCodeAt(i));
    mix(b.pos.length);
    mix(b.idx.length);
    for (let i = 0; i < b.pos.length; i += 303) mix(Math.round(b.pos[i] * 100));
  }
  return h.toString(16);
}
