// Задания ролей (§11.1, 11.4): след вмешательства, скрытый мир, объяснение изнутри.
import { diag } from '../../laws/params.js';
import { timeOf } from '../../core/world.js';
import { detect, LEVELS } from '../../roles/detect.js';

const say = x => String(Number(Number(x).toPrecision(3))).replace('.', ',');
const groupOf = (w, id) => w.society?.groups.find(g => g.id === id);

/** «След вмешательства». args: {group, people — сколько должно выжить, epoch — до какого времени} */
export const rescue = {
  label: 'След вмешательства',
  goal: 'К назначенному сроку колония жива, а обсерватории не нашли явных следов чужой руки.',
  hints: [
    'Измерьте, пересекутся ли пути камня и планеты, — сравните копию без вмешательства.',
    'Размер своей орбиты обсерватория измеряет каждый шаг. Чью орбиту выгоднее менять — планеты или камня?',
    'Камню хватит импульса в миллионные доли: за оставшееся время он сместится на радиус планеты. Цена одна и та же — 1, а планета останется на месте.',
  ],
  steady: true, // вмешательства — содержание задания, попытку они не сбрасывают
  check(w, { group, people, epoch }) {
    if (!groupOf(w, group)) return [diag('task.groups', 'payload.args.group', 'Нужна живая колония.')];
    return Number.isFinite(people) && people > 0 && Number.isFinite(epoch) && epoch > 0
      ? []
      : [diag('task.epoch', 'payload.args', 'Нужны срок и число выживших.')];
  },
  begin: (w, { epoch, group }) => ({ until: timeOf(w) + epoch, people: groupOf(w, group).people, sigma: 0 }),
  involves: () => false,
  advance(w, t) {
    const g = groupOf(w, t.args.group),
      p = t.progress;
    if (!g) return { progress: { ...p, people: 0 }, status: 'failed', reason: 'Колония погибла.' };
    const due = timeOf(w) >= p.until - 1e-9,
      q = due || w.tick % 24 === 0 ? detect(w.society) : null,
      now = { ...p, people: g.people, ...(q ? { sigma: q.sigma } : {}) };
    if (!due) return { progress: now };
    const text = `Выжило ${g.people}; след ${LEVELS[q.level]} (${say(q.sigma)} σ).`;
    if (g.people < t.args.people)
      return { progress: now, status: 'failed', reason: `${text} Выживших меньше ${t.args.people}.` };
    return q.level === 'plain'
      ? { progress: now, status: 'failed', reason: `${text} Обитатели узнали о вмешательстве.` }
      : { progress: now, status: 'done', reason: text };
  },
  fraction: t => (t.status === 'done' ? 1 : 0),
  status: t =>
    `Ждём до t = ${say(t.progress.until)}. Колония: ${t.progress.people}. По архивам следа пока ${say(t.progress.sigma)} σ.`,
  valid: p => ['until', 'people', 'sigma'].every(k => Number.isFinite(p[k])),
};

/** «Скрытый мир». Засчитывается только модель, прошедшая отложенный опыт. */
export const modelHidden = {
  label: 'Скрытый мир',
  goal: 'Построить модель, которая предскажет путь пробы, не виденной раньше: χ² на одно число не больше 2.',
  hints: [
    'Измерьте, движется ли светило само по себе: одиночное тело летело бы прямо.',
    'Сравните путь проб с моделью из одного светила. Где расхождение растёт быстрее всего, там и ищите то, чего не видно.',
    'Добавьте в модель то, чего не хватает, — с грубой догадкой о месте и массе, — и нажмите «Подобрать». Если χ² не упал, начните с другого места.',
  ],
  steady: true,
  check: w => (w.study ? [] : [diag('task.study', 'kind', 'Это задание исследователя.')]),
  begin: w => ({ tests: w.study.tests.length, best: null }),
  involves: () => false,
  advance(w, t) {
    const list = w.study.tests.slice(t.progress.tests),
      per = list.map(q => q.chi2 / Math.max(1, q.n)),
      best = per.length ? Math.min(...per) : null,
      progress = { ...t.progress, best };
    if (list.some(q => q.right))
      return { progress, status: 'done', reason: `Отложенный опыт предсказан: χ² на число — ${say(best)}.` };
    return w.party.disclosed
      ? { progress, status: 'failed', reason: 'Мир раскрыт, а верной модели нет.' }
      : { progress };
  },
  fraction: t => (t.status === 'done' ? 1 : 0),
  status: t =>
    t.progress.best === null
      ? 'Отложенных опытов ещё не было.'
      : `Лучшее χ² на число: ${say(t.progress.best)}; нужно не больше 2.`,
  valid: p => Number.isInteger(p.tests) && (p.best === null || Number.isFinite(p.best)),
};

/** «Объяснение изнутри»: своя группа подтверждает гипотезу и успевает передать её соседям. */
export const explainSky = {
  label: 'Объяснение изнутри',
  goal: 'Найти, что происходит со своим солнцем, подтвердить это предсказаниями и передать другому сообществу, пока своё ещё живо.',
  hints: [
    'Измеряйте поток от светила: три записи дают догадку, следующие её проверяют.',
    'Догадка подтверждается, когда сбываются три предсказания подряд. Повтор измерения уменьшает погрешность.',
    'Подтвердив догадку, попросите группу «передать записи»: вместе с измерениями уйдёт и вывод.',
  ],
  steady: true,
  check: w =>
    w.party.role === 'inner' && groupOf(w, w.party.group)
      ? []
      : [diag('task.inner', 'kind', 'Это задание внутреннего наблюдателя.')],
  begin: () => ({ claim: null, sent: false }),
  involves: () => false,
  advance(w, t, events) {
    const g = groupOf(w, w.party.group);
    if (!g) return { status: 'failed', reason: 'Сообщество погибло раньше, чем передало объяснение.' };
    const own = g.hypotheses.find(q => q.status === 'confirmed'),
      claim = own?.claim ?? t.progress.claim,
      sent = !!own && events.some(e => e.kind === 'message.sent' && e.participants[0] === g.id),
      progress = { claim, sent: t.progress.sent || sent };
    return progress.sent
      ? { progress, status: 'done', reason: 'Объяснение найдено, проверено и отправлено.' }
      : { progress };
  },
  fraction: t => (t.status === 'done' ? 1 : t.progress.claim ? 0.5 : 0),
  status: t =>
    t.progress.claim ? 'Гипотеза подтверждена. Осталось её передать.' : 'Подтверждённой гипотезы пока нет.',
  valid: p => (p.claim === null || typeof p.claim === 'string') && typeof p.sent === 'boolean',
};
