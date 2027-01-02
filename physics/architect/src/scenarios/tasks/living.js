// Задания с жизнью, обществами и субъектами (§11.3–11.4). Каждое судит по состоянию мира, а не по тексту сообщений.
import { diag } from '../../laws/params.js';
import { timeOf } from '../../core/world.js';
import { aliveIn } from '../../systems/life.js';
import { sameAsBefore } from '../../systems/minds.js';

const say = x => String(Number(x.toPrecision(3))).replace('.', ','),
  pct = x => `${Math.round(x * 100)} %`;
const num = (...xs) => xs.every(Number.isFinite),
  pos = x => Number.isFinite(x) && x > 0;
const habitat = (w, id) => w.life?.list.find(h => h.body === id),
  group = (w, id) => w.society?.groups.find(g => g.id === id);
/** Потомки линии, возникшей здесь сама: занесённое и выданное по расписанию не считается. */
function natives(h) {
  const own = new Set([...h.past, ...h.lines].filter(l => l.origin === 'genesis').map(l => l.id));
  return h.lines.filter(l => own.has(l.root) && aliveIn(l) > 0);
}

/** args: {body, window — сколько жизнь должна продержаться, generations} */
export const genesis = {
  label: 'Зарождение жизни',
  goal: 'На безжизненной планете жизнь должна возникнуть сама, дать три поколения, окупать своё содержание и продержаться объявленный срок.',
  hints: [
    'Смотрите на четыре фактора среды: энергия, сырьё, устойчивость, жидкая вода. Ноль любого из них исключает зарождение.',
    'Темп зарождения — произведение факторов и λ₀. Удвоенная λ₀ вдвое сокращает среднее ожидание.',
    'При температуре 288 K, полном свете и λ₀ = 0,5 ожидание — около двух единиц времени после выдержки.',
  ],
  check(w, { body, window }) {
    const b = w.entities.find(x => x.id === body),
      h = habitat(w, body);
    if (!b) return [diag('task.planet', 'payload.args.body', 'Планета для задания не найдена.')];
    if (!h || w.params.life !== 'on')
      return [
        diag(
          'task.life',
          'params.life',
          'Нужны включённая жизнь и планета с климатом.',
          'Учебная лестница здесь не подходит: в ней стадии заданы.'
        ),
      ];
    if (!pos(window)) return [diag('task.window', 'payload.args.window', 'Срок — положительное число.')];
    return h.lines.length
      ? [
          diag(
            'task.lifeless',
            'payload.args.body',
            'На планете уже есть жизнь.',
            'Выберите безжизненную планету: занос не засчитывается.'
          ),
        ]
      : [];
  },
  begin: (w, { body }) => ({ from: timeOf(w), since: null, gen: 0, count: 0, balance: 0, body }),
  advance(w, t) {
    const h = habitat(w, t.args.body),
      p = t.progress,
      now = timeOf(w);
    if (!h) return { status: 'failed', reason: 'Планеты больше нет.' };
    const own = natives(h),
      need = t.args.generations ?? 3;
    if (!own.length)
      return p.since === null
        ? { progress: p }
        : {
            progress: p,
            status: 'failed',
            reason: `Жизнь возникла при t = ${say(p.since)} и вымерла через ${say(now - p.since)}.`,
          };
    const top = own.reduce((a, l) => (l.gen > a.gen ? l : a)),
      next = {
        ...p,
        since: p.since ?? Math.min(...own.map(l => l.born)),
        gen: top.gen,
        count: own.reduce((s, l) => s + aliveIn(l), 0),
        balance: top.balance,
      };
    if (now - next.since >= t.args.window - 1e-9 && next.gen >= need && next.balance > 0)
      return {
        progress: next,
        status: 'done',
        reason: `Жизнь держится ${say(now - next.since)}, сменилось поколений: ${say(next.gen)}, особей: ${next.count}.`,
      };
    return { progress: next };
  },
  involves: (t, ids) => ids.has(t.args.body),
  fraction: t =>
    t.status === 'done'
      ? 1
      : t.progress.since === null
        ? 0
        : Math.min(0.99, t.progress.gen / (t.args.generations ?? 3)),
  status: t =>
    t.progress.since === null
      ? 'Жизни пока нет.'
      : `Возникла при t = ${say(t.progress.since)}; поколений ${say(t.progress.gen)}, особей ${t.progress.count}, баланс ${t.progress.balance > 0 ? 'положительный' : 'не положительный'}.`,
  valid: p => num(p.from, p.gen, p.count, p.balance) && (p.since === null || num(p.since)),
};

const dark = (w, id) => {
  const b = w.entities.find(x => x.id === id);
  return !b || b.kind !== 'star';
};
const everyone = w =>
  (w.society?.groups ?? []).reduce((s, g) => s + g.people, 0) +
  (w.society?.probes ?? []).reduce((s, q) => s + (q.cargo.people ?? 0), 0);
const library = w => new Set((w.society?.groups ?? []).flatMap(g => g.archive.map(r => r.id)));
/** args: {star, after — через сколько после угасания считать, people, records — нужные доли} */
export const lastLight = {
  label: 'Последний свет',
  goal: 'Звезда скоро погаснет. Вывезите людей и архивы туда, где свет останется.',
  hints: [
    'Узнайте, когда кончится топливо: остаток жизни звезды виден в её карточке, а группа с «Физикой звёзд» оценит его сама.',
    'Полёт долог, а корабль берёт людей лишь одной группы. Сравните расстояние со скоростью зондов и с оставшимся сроком.',
    'Группа с «Полётами» вывозит и соседей с той же планеты: прикажите ей переселить Деревню, пока хватает запаса.',
  ],
  check(w, { star, after }) {
    if (dark(w, star))
      return [diag('task.star', 'payload.args.star', 'Звезда для задания не найдена или уже погасла.')];
    if (w.params.society !== 'on' || !w.society?.groups.length)
      return [diag('task.society', 'params.society', 'Спасать некого: групп нет.')];
    return pos(after) ? [] : [diag('task.window', 'payload.args.after', 'Срок — положительное число.')];
  },
  begin: w => ({ start: everyone(w), dark: null, ids: [], people: everyone(w), kept: 1 }),
  advance(w, t) {
    const p = t.progress,
      now = timeOf(w),
      a = { people: 0.5, records: 0.5, ...t.args },
      people = everyone(w);
    let next = { ...p, people };
    if (!people) return { progress: next, status: 'failed', reason: 'Не осталось никого.' };
    if (p.dark === null)
      return { progress: dark(w, t.args.star) ? { ...next, dark: now, ids: [...library(w)].slice(-2000) } : next };
    if (now < p.dark + t.args.after - 1e-9) return { progress: next };
    const have = library(w),
      kept = p.ids.length ? p.ids.filter(id => have.has(id)).length / p.ids.length : 0;
    next = { ...next, kept };
    const share = people / p.start,
      good = share >= a.people && kept >= a.records;
    return {
      progress: next,
      status: good ? 'done' : 'failed',
      reason: `Выжило ${people} из ${p.start} (${pct(share)}), архивов сохранилось ${pct(kept)}.`,
    };
  },
  involves: (t, ids) => ids.has(t.args.star) || [...ids].some(id => /^g/.test(id)),
  fraction: t => (t.status === 'done' ? 1 : t.progress.dark === null ? 0 : 0.5),
  status: t =>
    `${t.progress.dark === null ? 'Звезда ещё светит.' : `Звезда погасла при t = ${say(t.progress.dark)}.`} Людей ${t.progress.people} из ${t.progress.start}.`,
  valid: p =>
    num(p.start, p.people, p.kept) &&
    (p.dark === null || num(p.dark)) &&
    Array.isArray(p.ids) &&
    p.ids.length <= 2000 &&
    p.ids.every(x => typeof x === 'string'),
};

/** args: {near, far} — ID групп. Дальняя должна укрыться потому, что её предупредили. */
export const warning = {
  label: 'Предупреждение',
  goal: 'Дальняя колония должна укрыться до прихода вещества — потому что ближняя обсерватория успела её предупредить.',
  hints: [
    'Вспышку видно раньше, чем придёт вещество. Сравните скорость света и скорость разлёта облака.',
    'Дальняя колония видит вспышку сама, но не умеет понять, что за ней летит. Знание есть у ближней; дойдёт ли оно — решает канал.',
    'Соедините группы каналом до вспышки: сообщению нужно d/c, а укрытие строится половину единицы времени.',
  ],
  check: (w, { near, far }) =>
    near !== far && group(w, near) && group(w, far)
      ? []
      : [diag('task.groups', 'payload.args', 'Нужны две разные группы.')],
  begin: (w, { near, far }) => ({
    flash: null,
    warned: null,
    hit: null,
    had: group(w, far).archive.filter(r => r.topic === 'flash' && r.by === near).length,
  }),
  advance(w, t, events) {
    const p = { ...t.progress },
      g = group(w, t.args.far),
      flash = events.find(e => e.kind === 'star.supernova' && e.facts.flash);
    if (flash) p.flash ??= flash.time;
    const hit = events.find(e => e.kind === 'front.hit' && e.participants[0] === t.args.far),
      word = g?.archive.filter(r => r.topic === 'flash' && r.by === t.args.near) ?? [];
    if (p.warned === null && word.length > p.had) p.warned = word[word.length - 1].received;
    if (hit) {
      p.hit = hit.time;
      const say2 = `Вещество дошло при t = ${say(hit.time)}, погибло ${hit.facts.lost} из ${hit.facts.lost + hit.facts.left}`;
      return {
        progress: p,
        ...(hit.facts.sheltered && p.warned !== null
          ? { status: 'done', reason: `${say2}: предупреждение пришло за ${say(hit.time - p.warned)} до удара.` }
          : {
              status: 'failed',
              reason: `${say2}. ${p.warned === null ? 'Предупреждения не было.' : 'Укрытие не успели достроить.'}`,
            }),
      };
    }
    return g ? { progress: p } : { progress: p, status: 'failed', reason: 'Дальней колонии больше нет.' };
  },
  involves: (t, ids) => ids.has(t.args.near) || ids.has(t.args.far),
  fraction: t => (t.status === 'done' ? 1 : (t.progress.flash !== null) * 0.3 + (t.progress.warned !== null) * 0.4),
  status: t =>
    t.progress.flash === null
      ? 'Ждём вспышку.'
      : t.progress.warned === null
        ? `Вспышка была при t = ${say(t.progress.flash)}. Предупреждение не дошло.`
        : `Предупреждение получено при t = ${say(t.progress.warned)}.`,
  valid: p => ['flash', 'warned', 'hit'].every(k => p[k] === null || num(p[k])) && num(p.had),
};

/** args: {group} — группа должна отказаться от своей ошибочной гипотезы и подтвердить другую. Вопрос может остаться открытым. */
export const question = {
  label: 'Проверка гипотезы',
  open: true,
  goal: 'Группа должна опровергнуть собственную гипотезу о своей звезде и подтвердить новую.',
  hints: [
    'Смотрите архив группы: каждая гипотеза предсказывает следующие измерения.',
    'Гипотезу меняют только измерения, сделанные после неё. Чем точнее прибор, тем раньше видна ошибка.',
    'Дождитесь, пока звезда сойдёт с главной последовательности: светимость начнёт расти, и «свет не меняется» перестанет сходиться.',
  ],
  check: (w, { group: id }) => (group(w, id) ? [] : [diag('task.groups', 'payload.args.group', 'Такой группы нет.')]),
  begin: () => ({ refuted: 0, first: null, last: null }),
  advance(w, t, events) {
    let p = t.progress;
    if (!group(w, t.args.group)) return { status: 'failed', reason: 'Группы больше нет.' };
    for (const e of events)
      if (e.participants[0] === t.args.group) {
        if (e.kind === 'claim.refuted') p = { ...p, refuted: p.refuted + 1, first: p.first ?? e.facts.claim };
        if (e.kind === 'claim.confirmed' && p.refuted > 0 && e.facts.claim !== p.first)
          return {
            progress: { ...p, last: e.facts.claim },
            status: 'done',
            reason: `Прежняя гипотеза отброшена, новая подтверждена ${e.facts.tests} измерениями.`,
          };
      }
    return { progress: p };
  },
  involves: (t, ids) => ids.has(t.args.group),
  fraction: t => (t.status === 'done' ? 1 : t.progress.refuted ? 0.6 : 0),
  status: t =>
    t.progress.refuted
      ? 'Прежняя гипотеза опровергнута; новая ещё не подтверждена.'
      : 'Группа пока держится своей гипотезы.',
  valid: p => num(p.refuted) && [p.first, p.last].every(x => x === null || typeof x === 'string'),
};

const holder = (w, c) => w.minds?.subjects.find(s => s.members.includes(c));
/** args: {a, b} — носители из двух половин: сначала они должны стать одним субъектом, затем снова разными. */
export const split = {
  label: 'Разделённый разум',
  goal: 'Соедините две половины в один субъект, дайте ему пережить что-нибудь вместе, а потом разделите. Посмотрите, кому достанется память.',
  hints: [
    'Сила моста между половинами — единственное, что нужно менять.',
    'Связь должна держаться не слабее порога объединения всю выдержку. Ослабление короче выдержки распада ничего не меняет.',
    'Поставьте силу 1, подождите 0,5 T, сделайте запись у любого носителя, поставьте 0 и подождите ещё 0,5 T.',
  ],
  check: (w, { a, b }) =>
    a !== b && holder(w, a) && holder(w, b) ? [] : [diag('task.minds', 'payload.args', 'Нужны два разных носителя.')],
  begin: (w, { a, b }) => ({
    joined: holder(w, a) === holder(w, b) ? timeOf(w) : null,
    parted: null,
    shared: 0,
    mine: 0,
    theirs: 0,
    had: w.minds.counters.record,
  }),
  advance(w, t) {
    const p = t.progress,
      A = holder(w, t.args.a),
      B = holder(w, t.args.b),
      now = timeOf(w);
    if (!A || !B) return { status: 'failed', reason: 'Одного из носителей больше нет.' };
    if (p.joined === null) return { progress: A === B ? { ...p, joined: now, had: w.minds.counters.record } : p };
    const fresh = s => s.memory.filter(r => Number(r.id.slice(1)) > p.had).length;
    if (A === B) return { progress: { ...p, shared: fresh(A) } };
    if (!p.shared) return { progress: { ...p, joined: null } }; // вместе ничего не пережито — делить нечего
    return {
      progress: { ...p, parted: now, mine: fresh(A), theirs: fresh(B) },
      status: 'done',
      reason: `Вместе ${say(now - p.joined)}. Общих записей ${p.shared}: одной половине досталось ${fresh(A)}, другой ${fresh(B)}.`,
    };
  },
  involves: (t, ids) => ids.has(t.args.a) || ids.has(t.args.b),
  fraction: t => (t.status === 'done' ? 1 : t.progress.joined === null ? 0 : t.progress.shared ? 0.7 : 0.4),
  status: t =>
    t.progress.joined === null
      ? 'Половины — разные субъекты.'
      : t.progress.shared
        ? `Один субъект с t = ${say(t.progress.joined)}; общих записей ${t.progress.shared}. Теперь разделите.`
        : `Один субъект с t = ${say(t.progress.joined)}. Запишите общий опыт.`,
  valid: p => [p.joined, p.parted].every(x => x === null || num(x)) && num(p.shared, p.mine, p.theirs, p.had),
};

/** args: {subject} — заменить все носители по одному, не прерывая процесс. */
export const ship = {
  label: 'Корабль Тесея',
  goal: 'Замените все носители субъекта, не прерывая его. Потом сравните, что скажут о нём три критерия тождества.',
  hints: [
    'Каждый критерий отвечает сам за себя: носители, процесс, память.',
    'Копия уносит память, но её процесс начинается заново. Остановка прерывает процесс, хотя всё остальное на месте.',
    'Пять раз выполните «Заменить» — по одному носителю за раз.',
  ],
  check: (w, { subject }) =>
    w.minds?.subjects.some(s => s.id === subject)
      ? []
      : [diag('task.minds', 'payload.args.subject', 'Такого субъекта нет.')],
  begin: (w, { subject }) => {
    const s = w.minds.subjects.find(x => x.id === subject);
    return { kept: s.core.filter(c => s.members.includes(c)).length, of: s.core.length };
  },
  advance(w, t) {
    const s = w.minds?.subjects.find(x => x.id === t.args.subject);
    if (!s) return { status: 'failed', reason: 'Субъект прекратился.' };
    const kept = s.core.filter(c => s.members.includes(c)).length,
      p = { kept, of: s.core.length },
      q = sameAsBefore(s, w.minds.past);
    if (!q.cause) return { progress: p, status: 'failed', reason: 'Процесс прерывался: это уже другой опыт.' };
    return kept || s.members.length < s.core.length
      ? { progress: p }
      : {
          progress: p,
          status: 'done',
          reason: `Заменены все ${p.of}. Носители: ${q.body ? 'тот же' : 'другой'}; процесс: ${q.cause ? 'тот же' : 'другой'}; память: ${q.memory ? 'та же' : 'другая'}.`,
        };
  },
  involves: () => false,
  fraction: t => (t.status === 'done' ? 1 : 1 - t.progress.kept / Math.max(1, t.progress.of)),
  status: t => `Прежних носителей ${t.progress.kept} из ${t.progress.of}.`,
  valid: p => num(p.kept, p.of),
};
