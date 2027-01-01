// Автосохранение: запись в новый слот → перечитать → сверить → и только потом передвинуть указатель.
import { sha256 } from '../core/sha256.js';

const SLOTS = 3, POINTER = 'pointer';

/** @param backend {{get(key), set(key, value), del(key)}} с промисами */
export function createStorage(backend) {
  let known = null; // ревизия, которую видела эта вкладка
  const pointer = async () => (await backend.get(POINTER)) ?? { revision: 0, slots: [] };
  return {
    async list() { const p = await pointer(); known = p.revision; return p.slots; },
    /** @returns {{ok:true,revision}|{ok:false,reason:'conflict'|'failed',message}} */
    async save(text, meta) {
      try {
        const p = await pointer();
        if (known !== null && p.revision !== known) return { ok: false, reason: 'conflict', message: 'Мир сохранён в другой вкладке. Сохраните этот мир в файл.' };
        const key = `slot-${p.revision + 1}`, hash = sha256(text);
        await backend.set(key, text);
        const back = await backend.get(key);
        if (typeof back !== 'string' || sha256(back) !== hash) { await backend.del(key); return { ok: false, reason: 'failed', message: 'Запись не читается обратно.' }; }
        const slots = [{ key, hash, ...meta }, ...p.slots];
        await backend.set(POINTER, { revision: p.revision + 1, slots: slots.slice(0, SLOTS) });
        known = p.revision + 1;
        for (const s of slots.slice(SLOTS)) await backend.del(s.key);
        return { ok: true, revision: known };
      } catch (err) {
        return { ok: false, reason: 'failed', message: `Хранилище недоступно: ${err?.message ?? err}` };
      }
    },
    async load(slot) {
      const text = await backend.get(slot.key);
      return typeof text === 'string' && sha256(text) === slot.hash ? text : null;
    },
  };
}

export function indexedBackend(name = 'architect-of-universe') {
  const db = new Promise((ok, no) => {
    const q = indexedDB.open(name, 1);
    q.onupgradeneeded = () => q.result.createObjectStore('kv');
    q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('база занята'));
  });
  db.catch(() => {});
  const tx = async (mode, f) => { const d = await db; return new Promise((ok, no) => { const t = d.transaction('kv', mode); const r = f(t.objectStore('kv')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error ?? new Error('запись отменена')); }); };
  return { get: (k) => tx('readonly', (s) => s.get(k)), set: (k, v) => tx('readwrite', (s) => s.put(v, k)), del: (k) => tx('readwrite', (s) => s.delete(k)) };
}
