// Адрес страницы — сохранение опыта: #m=<режим>&<ключ>=<значение>…
// Режим отдаёт плоский объект getState() и принимает его же в setState(); числа пишутся коротко.
export function encodeState(mode, st) {
  const p = new URLSearchParams();
  p.set('m', mode);
  for (const [k0, v] of Object.entries(st || {})) {
    if (v === undefined || v === null) continue;
    const k = k0 === 'm' ? 'mm' : k0; // «m» в адресе занят режимом
    if (typeof v === 'number') p.set(k, String(Math.round(v * 1e5) / 1e5));
    else if (typeof v === 'boolean') p.set(k, v ? '1' : '0');
    else p.set(k, String(v));
  }
  return '#' + p.toString();
}
export function decodeState(hash) {
  const p = new URLSearchParams((hash || '').replace(/^#/, ''));
  const mode = p.get('m');
  const st = {};
  for (const [k, v] of p.entries()) {
    if (k === 'm') continue;
    st[k === 'mm' ? 'm' : k] = v !== '' && !isNaN(Number(v)) ? Number(v) : v;
  }
  return { mode, st };
}
// Привести значение из адреса к нужному типу по образцу.
export function merge(defaults, st) {
  const out = { ...defaults };
  for (const k of Object.keys(defaults)) {
    if (!(k in st)) continue;
    const d = defaults[k], v = st[k];
    if (typeof d === 'number' && typeof v === 'number' && isFinite(v)) out[k] = v;
    else if (typeof d === 'boolean') out[k] = v === 1 || v === '1' || v === true;
    else if (typeof d === 'string') out[k] = String(v);
  }
  return out;
}
