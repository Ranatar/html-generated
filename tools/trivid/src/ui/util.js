// Мелочи страницы: DOM, уведомления, сохранение файлов, IndexedDB.
export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function toast(t) {
  const el = $('toast'); el.textContent = t; el.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600);
}

let dlP = null;
try { dlP = (window.claude && claude.use) ? claude.use('downloads').catch(() => null) : null; } catch (e) { dlP = null; }
export async function saveFile(name, data) {
  const blob = data instanceof Blob ? data : new Blob([data]);
  const dl = dlP ? await dlP : null;
  if (dl) {
    try { const r = await dl.save({ filename: name, data: blob }); if (r.status === 'saved') toast('Сохранено: ' + name); }
    catch (e) { toast(e && e.code === 'declined' ? 'Сохранение отменено' : 'Не удалось сохранить' + (e && e.code ? ' (' + e.code + ')' : '')); }
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

export function canvasFromRGBA(w, h, rgba, scale = 1) {
  const t = document.createElement('canvas'); t.width = w; t.height = h;
  t.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(rgba), w, h), 0, 0);
  if (scale === 1) return t;
  const c = document.createElement('canvas'); c.width = w * scale; c.height = h * scale;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, c.width, c.height); return c;
}
export const toBlob = c => new Promise(r => c.toBlob(r, 'image/png'));
export const pngBytes = async c => new Uint8Array(await (await toBlob(c)).arrayBuffer());
export async function imageRGBA(file) {
  const bm = await createImageBitmap(file), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height;
  const x = c.getContext('2d'); x.drawImage(bm, 0, 0); return { w: bm.width, h: bm.height, data: x.getImageData(0, 0, bm.width, bm.height).data, bitmap: bm };
}

// ---------- IndexedDB: список проектов ----------
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise((res, rej) => {
    try {
      const r = indexedDB.open('trivid', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('projects', { keyPath: 'id' });
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  return dbP;
}
const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('projects', mode), s = t.objectStore('projects'); const r = fn(s); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
export const idb = {
  async list() { try { const all = await tx('readonly', s => s.getAll()); return (all || []).map(({ id, name, updated, thumb }) => ({ id, name, updated, thumb })).sort((a, b) => b.updated - a.updated); } catch (e) { return null; } },
  async get(id) { try { return await tx('readonly', s => s.get(id)); } catch (e) { return null; } },
  async put(rec) { try { await tx('readwrite', s => s.put(rec)); return true; } catch (e) { return false; } },
  async del(id) { try { await tx('readwrite', s => s.delete(id)); return true; } catch (e) { return false; } },
};
export const ls = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* нет хранилища */ } },
};
