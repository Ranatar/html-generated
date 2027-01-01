// Расширения трёх классов (§15.3). Представление получает готовую проекцию и ничего не меняет; прибор объявляет,
// что слышит, погрешность и задержку; закон ставится только до старта мира. Внешнего кода нет: всё в сборке.
import { INSTRUMENTS } from '../observation/signals.js';
import { RULES } from '../core/world.js';

const CLASSES = ['view', 'instrument', 'law'];

export function createExtensions() {
  const list = new Map(), handlers = new Map(), seen = new Set(), errors = [];
  let world = null;
  const api = {
    /** @param ext {{id, class, label, reads?, on?: {kind: (event, projection) => void}}} @returns функция снятия */
    register(ext) {
      if (!ext || typeof ext.id !== 'string' || !CLASSES.includes(ext.class)) throw new Error('расширение: нужны id и класс view, instrument или law');
      if (list.has(ext.id)) throw new Error(`расширение «${ext.id}» уже есть`);
      if (ext.class === 'law' && world) throw new Error('закон ставится до создания мира');
      list.set(ext.id, { ...ext, enabled: true });
      const off = Object.entries(ext.on ?? {}).map(([kind, f]) => api.subscribe(kind, f, ext.id));
      return () => { off.forEach((g) => g()); list.delete(ext.id); };
    },
    subscribe(kind, f, owner = null) {
      const item = { f, owner };
      if (!handlers.has(kind)) handlers.set(kind, new Set());
      handlers.get(kind).add(item);
      return () => handlers.get(kind)?.delete(item);
    },
    /** Новый мир: прежние события забыты, подписки остаются и видят уже его. */
    attach(key) { if (key !== world) seen.clear(); world = key; },
    /** Каждое событие доставляется один раз — по ID; повтор истории наград и эффектов не повторяет. */
    publish(key, events, projection) {
      if (key !== world) return 0;
      let n = 0;
      for (const e of events) {
        const id = `${projection?.branch ?? ''}:${e.id}:${e.tick}`;
        if (seen.has(id)) continue;
        seen.add(id);
        for (const h of handlers.get(e.kind) ?? []) { if (h.owner && !list.get(h.owner)?.enabled) continue; try { h.f(structuredClone(e), projection); n++; } catch (err) { errors.push({ id: h.owner, event: e.id, message: String(err?.message ?? err) }); if (errors.length > 50) errors.shift(); } }
      }
      return n;
    },
    enable(id, on) { const x = list.get(id); if (x) x.enabled = !!on; },
    enabled: (id) => !!list.get(id)?.enabled,
    list: () => [...list.values()].map(({ id, class: c, label, enabled }) => ({ id, class: c, label, enabled })),
    /** Сбои обработчиков: один не мешает остальным. */
    errors: () => [...errors],
    count: () => [...handlers.values()].reduce((s, h) => s + h.size, 0),
  };
  return api;
}
/** Встроенные приборы и законы — для справки: что поставлено в этой сборке. */
export const BUILT_IN = { instruments: Object.keys(INSTRUMENTS), laws: Object.keys(RULES) };
