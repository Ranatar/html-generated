// Автосохранение: запись в новый слот → перечитать → сверить → и только потом передвинуть указатель.
import { sha256 } from '../core/sha256.js';

const SLOTS = 3,
  POINTER = 'pointer',
  POINTS = 'points',
  MOST = 20;

/** @param backend {{get(key), set(key, value), del(key)}} с промисами */
export function createStorage(backend) {
  let known = null; // ревизия, которую видела эта вкладка
  let chain = Promise.resolve();
  const sane = p =>
    p &&
    typeof p === 'object' &&
    Number.isSafeInteger(p.revision) &&
    p.revision >= 0 &&
    Array.isArray(p.slots) &&
    p.slots.every(s => s && typeof s.key === 'string' && typeof s.hash === 'string');
  // испорченный указатель не должен запирать хранилище: начинаем список заново
  const pointer = async () => {
    const p = await backend.get(POINTER);
    return sane(p) ? p : { revision: 0, slots: [] };
  };
  async function write(text, meta, beside) {
    const p = await pointer();
    if (known !== null && p.revision !== known && !beside)
      return { ok: false, reason: 'conflict', message: 'Мир сохранён в другой вкладке' };
    const revision = p.revision + 1,
      key = `slot-${revision}`,
      hash = sha256(text);
    await backend.set(key, text);
    const back = await backend.get(key);
    if (typeof back !== 'string' || sha256(back) !== hash) {
      await backend.del(key);
      return { ok: false, reason: 'failed', message: 'Запись не читается обратно.' };
    }
    const slots = [{ ...meta, key, hash }, ...p.slots];
    await backend.set(POINTER, { revision, slots: slots.slice(0, SLOTS) });
    const now = await pointer();
    if (now.revision !== revision || now.slots[0]?.key !== key) {
      await backend.del(key);
      return { ok: false, reason: 'failed', message: 'Указатель на запись не сохранился.' };
    }
    known = revision;
    for (const s of slots.slice(SLOTS)) await backend.del(s.key);
    return { ok: true, revision };
  }
  return {
    async list() {
      const p = await pointer();
      known ??= p.revision;
      return p.slots;
    }, // просмотр списка не снимает вопроса о чужой записи
    /** Записи идут строго по очереди. @returns {{ok:true,revision}|{ok:false,reason:'conflict'|'failed',message}} */
    save(text, meta, { beside = false } = {}) {
      // beside — сохранить копией рядом с записью другой вкладки
      const job = chain
        .then(() => write(text, meta, beside))
        .catch(err => ({ ok: false, reason: 'failed', message: `Хранилище недоступно: ${err?.message ?? err}` }));
      chain = job;
      return job;
    },
    /** Ручные точки: живут, пока игрок сам их не удалит; автосохранение их не трогает. */
    async points() {
      const l = await backend.get(POINTS);
      return Array.isArray(l) ? l.filter(p => p && typeof p.key === 'string' && typeof p.hash === 'string') : [];
    },
    async keep(text, meta) {
      const l = await this.points();
      if (l.length >= MOST)
        return { ok: false, message: `Точек уже ${MOST}: удалите лишние на главном экране или сохраните мир в файл.` };
      const hash = sha256(text),
        key = `point-${Date.now()}-${hash.slice(0, 8)}`;
      await backend.set(key, text);
      const back = await backend.get(key);
      if (typeof back !== 'string' || sha256(back) !== hash) {
        await backend.del(key);
        return { ok: false, message: 'Запись не читается обратно.' };
      }
      await backend.set(POINTS, [{ ...meta, key, hash }, ...l]);
      return { ok: true };
    },
    async drop(key) {
      await backend.set(
        POINTS,
        (await this.points()).filter(p => p.key !== key)
      );
      await backend.del(key);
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
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
    q.onblocked = () => no(new Error('база занята'));
  });
  db.catch(() => {});
  const tx = async (mode, f) => {
    const d = await db;
    return new Promise((ok, no) => {
      const t = d.transaction('kv', mode);
      const r = f(t.objectStore('kv'));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => no(t.error ?? new Error('запись отменена'));
    });
  };
  return {
    get: k => tx('readonly', s => s.get(k)),
    set: (k, v) => tx('readwrite', s => s.put(v, k)),
    del: k => tx('readwrite', s => s.delete(k)),
  };
}
