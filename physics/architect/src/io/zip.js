// Архив ZIP без сторонних библиотек (§14.1, 14.4). Сжатие — встроенным CompressionStream, где он есть; иначе без сжатия.
// Чтение сначала проверяет пределы и имена и только потом распаковывает.
export const ZIP_LIMITS = { entries: 4096, total: 256 * 1024 * 1024, file: 32 * 1024 * 1024, ratio: 1000, name: 200 };
export class ZipError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
export function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = TABLE[(c ^ bytes[i]) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
const canPack = () => {
  try {
    return !!new CompressionStream('deflate-raw');
  } catch {
    return false;
  }
};
async function pipe(bytes, stream, limit = Infinity) {
  const writer = stream.writable.getWriter(),
    done = writer
      .write(bytes)
      .then(() => writer.close())
      .catch(() => {}),
    reader = stream.readable.getReader(),
    parts = [];
  let n = 0;
  for (;;) {
    const { done: end, value } = await reader.read();
    if (end) break;
    n += value.length;
    if (n > limit) {
      await reader.cancel();
      throw new ZipError('zip.bomb', 'Распакованный файл больше, чем заявлено в архиве.');
    }
    parts.push(value);
  }
  await done;
  const out = new Uint8Array(n);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
/** Имя внутри архива: относительное, без выхода за каталог. */
export const safeName = name =>
  typeof name === 'string' &&
  name.length > 0 &&
  name.length <= ZIP_LIMITS.name &&
  !/^[/\\]|^[A-Za-z]:|\\/.test(name) &&
  ![...name].some(c => c.charCodeAt(0) < 32) &&
  !name.split('/').some(p => p === '..' || p === '.' || p === '');

/** @param files [{name, data: строка или байты}] @returns Promise<Uint8Array> */
export async function zip(files, when = new Date(), squeeze = true) {
  if (files.length > ZIP_LIMITS.entries)
    throw new ZipError('zip.entries', `В архиве не больше ${ZIP_LIMITS.entries} файлов.`);
  const enc = new TextEncoder(),
    pack = squeeze && canPack(),
    heads = [],
    body = [];
  let at = 0,
    total = 0;
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1),
    date = (Math.max(0, when.getFullYear() - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  for (const f of files) {
    if (!safeName(f.name)) throw new ZipError('zip.name', `Недопустимое имя «${f.name}».`);
    const raw = typeof f.data === 'string' ? enc.encode(f.data) : f.data;
    total += raw.length;
    if (raw.length > ZIP_LIMITS.file || total > ZIP_LIMITS.total)
      throw new ZipError('zip.size', 'Опыт слишком велик для одного архива. Сохраните ветви отдельными файлами.');
    const small = pack && raw.length > 64 ? await pipe(raw, new CompressionStream('deflate-raw')) : raw,
      use = small.length < raw.length ? small : raw,
      method = use === raw ? 0 : 8,
      name = enc.encode(f.name),
      crc = crc32(raw);
    const local = new DataView(new ArrayBuffer(30)),
      central = new DataView(new ArrayBuffer(46));
    local.setUint32(0, 0x04034b50, true);
    [[4, 20], [6, 0x800], [8, method], [10, time], [12, date]].forEach(([o, v]) => local.setUint16(o, v, true));
    [[14, crc], [18, use.length], [22, raw.length]].forEach(([o, v]) => local.setUint32(o, v, true));
    local.setUint16(26, name.length, true);
    central.setUint32(0, 0x02014b50, true);
    [
      [4, 20], [6, 20], [8, 0x800], [10, method], [12, time], [14, date], [28, name.length],
    ].forEach(([o, v]) => central.setUint16(o, v, true));
    [[16, crc], [20, use.length], [24, raw.length], [42, at]].forEach(([o, v]) => central.setUint32(o, v, true));
    body.push(new Uint8Array(local.buffer), name, use);
    heads.push(new Uint8Array(central.buffer), name);
    at += 30 + name.length + use.length;
  }
  const size = heads.reduce((s, x) => s + x.length, 0),
    end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, size, true);
  end.setUint32(16, at, true);
  const all = [...body, ...heads, new Uint8Array(end.buffer)],
    out = new Uint8Array(all.reduce((s, x) => s + x.length, 0));
  let k = 0;
  for (const x of all) {
    out.set(x, k);
    k += x.length;
  }
  return out;
}

/** Оглавление архива: имена, размеры, способ сжатия. Ничего не распаковывает. */
export function listZip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    bad = m => {
      throw new ZipError('zip.broken', m);
    };
  let e = bytes.length - 22;
  while (e >= 0 && e > bytes.length - 65600 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) bad('Это не архив ZIP или он обрезан.');
  const count = v.getUint16(e + 10, true);
  let at = v.getUint32(e + 16, true),
    total = 0;
  if (count > ZIP_LIMITS.entries) throw new ZipError('zip.entries', `В архиве больше ${ZIP_LIMITS.entries} файлов.`);
  const out = [],
    dec = new TextDecoder('utf-8', { fatal: true });
  for (let i = 0; i < count; i++) {
    if (at + 46 > bytes.length || v.getUint32(at, true) !== 0x02014b50) bad('Оглавление архива повреждено.');
    const method = v.getUint16(at + 10, true),
      crc = v.getUint32(at + 16, true),
      packed = v.getUint32(at + 20, true),
      size = v.getUint32(at + 24, true),
      n = v.getUint16(at + 28, true),
      skip = v.getUint16(at + 30, true) + v.getUint16(at + 32, true),
      from = v.getUint32(at + 42, true),
      flags = v.getUint16(at + 8, true);
    let name;
    try {
      name = dec.decode(bytes.subarray(at + 46, at + 46 + n));
    } catch {
      bad('Имя файла в архиве не читается.');
    }
    if (flags & 1) throw new ZipError('zip.locked', 'Архив зашифрован.');
    if (!name.endsWith('/')) {
      if (!safeName(name)) throw new ZipError('zip.name', `Недопустимое имя в архиве: «${name.slice(0, 80)}».`);
      if (out.some(x => x.name === name)) bad(`Файл «${name}» повторяется.`);
      if (![0, 8].includes(method)) throw new ZipError('zip.method', 'Неизвестный способ сжатия.');
      total += size;
      if (size > ZIP_LIMITS.file || total > ZIP_LIMITS.total)
        throw new ZipError('zip.size', 'Распакованный архив больше допустимого.');
      if (size > 1e6 && size > packed * ZIP_LIMITS.ratio)
        throw new ZipError('zip.bomb', 'Подозрительная степень сжатия.');
      out.push({ name, method, crc, packed, size, from });
    }
    at += 46 + n + skip;
  }
  return out;
}
/** @returns Promise<Map(имя → байты)> */
export async function unzip(bytes) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength),
    out = new Map();
  for (const f of listZip(bytes)) {
    if (f.from + 30 > bytes.length || v.getUint32(f.from, true) !== 0x04034b50)
      throw new ZipError('zip.broken', `Файл «${f.name}» в архиве повреждён.`);
    const start = f.from + 30 + v.getUint16(f.from + 26, true) + v.getUint16(f.from + 28, true),
      raw = bytes.subarray(start, start + f.packed);
    let data;
    try {
      data = f.method ? await pipe(raw, new DecompressionStream('deflate-raw'), f.size) : raw.slice();
    } catch (err) {
      if (err instanceof ZipError) throw err;
      throw new ZipError('zip.broken', `Файл «${f.name}» не распаковывается.`);
    }
    if (data.length !== f.size || crc32(data) !== f.crc)
      throw new ZipError('zip.sum', `Контрольная сумма файла «${f.name}» не сходится.`);
    out.set(f.name, data);
  }
  return out;
}
