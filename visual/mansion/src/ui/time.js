// Ход времени, дата и лампы. Время по умолчанию — часы посетителя; лампы в режиме «сам» горят там, где он есть.
import { HOURS, clockText, dayOfYear, sunAt, moonPhase, bakeHours } from '../core/light.js';
import { LINKS, indoor } from '../core/house.js';
import { GROUPS } from '../rooms/index.js';
import { LIGHTS } from '../rooms/actions.js';
import { setVolume, setMusic } from './sound.js';
import { stopAll as stopMusic, RANK } from './music.js';
import { weatherAt, fixedWeather, wetness, snowCover, foliage, frost, KIND_TITLE } from '../core/weather.js';

const OUTSIDE = new Set(['portico', 'garden', 'terrace', 'side']),
  CANDLE = 'terrace-candle';
const MONTHS = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
const localHour = d => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
const iso = d =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Восход и закат даты: солнце на высоте 0°. */
function sunEdge(day, rising) {
  let lo = rising ? 0 : 12,
    hi = rising ? 12 : 24;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2,
      up = sunAt(m, day).elevation > 0;
    if (up === rising) hi = m;
    else lo = m;
  }
  return (lo + hi) / 2;
}
export function moonWords(p) {
  return p < 0.03 || p > 0.97
    ? 'новолуние'
    : p < 0.22
      ? 'молодая Луна'
      : p < 0.28
        ? 'первая четверть'
        : p < 0.47
          ? 'растущая Луна'
          : p < 0.53
            ? 'полнолуние'
            : p < 0.72
              ? 'убывающая Луна'
              : p < 0.78
                ? 'последняя четверть'
                : 'старая Луна';
}
export function seasonOf(day) {
  return day < 80 || day >= 355 ? 'зима' : day < 172 ? 'весна' : day < 266 ? 'лето' : 'осень';
}

export function mountTime({ S, engine, $, store, rig, now, setHour }) {
  const E = () => engine();
  let seasonDoors = null,
    mode = store.get('time') || 'clock',
    lamps = store.get('lamps') || 'auto',
    sky = store.get('weather') || 'auto',
    wxAt = null,
    date = new Date(),
    userDate = false,
    next = 0,
    drift = 0,
    stamp = 0;
  const seen = {},
    override = new Map();
  const press = (box, v) => {
    for (const b of $(box).children) b.setAttribute('aria-pressed', b.dataset.v === v);
  };
  function setMode(v) {
    mode = v;
    store.set('time', v);
    press('time-mode', v);
    if (v === 'clock') {
      if (!userDate) setDate(new Date());
      setHour(localHour(new Date()), true);
    }
  }
  function setLamps(v) {
    lamps = v;
    store.set('lamps', v);
    press('lamp-mode', v);
    override.clear();
    tickLamps(true);
  }
  /** Поставить дату (объект Date): солнце, запечённый отскок и Луна. */
  function setDate(d, user = false) {
    date = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    userDate = user;
    const e = E(),
      day = dayOfYear(date);
    e.year = S.year = date.getFullYear();
    e.phase = moonPhase(
      new Date(date.getFullYear(), date.getMonth(), date.getDate(), Math.floor(S.hour), (S.hour % 1) * 60)
    );
    e.setDate(day);
    S.day = day;
    $('date').value = iso(date);
    weather(true);
    if (seasonDoors !== (day >= 90 && day < 300)) {
      seasonDoors = day >= 90 && day < 300;
      S.front = seasonDoors;
      e.doorGoal = S.front ? 1 : 0;
      // в холодную половину года стеклянные двери в сад и на оба балкона закрыты, в тёплую — открыты
      for (const t of ['door-terrace', 'door-balcony-front', 'door-balcony-garden'])
        if (e.parts && [...e.parts.values()].some(p => p.def.door === t)) e.setDoor(t, !seasonDoors);
    }
    $('date-text').textContent =
      `${date.getDate()} ${MONTHS[date.getMonth()]}: ${seasonOf(day)}, ${moonWords(e.phase)}. Восход в ${clockText(sunEdge(day, true))}, закат в ${clockText(sunEdge(day, false))}.`;
    rig.dirty = true;
  }
  /** Погода на дату и час: сама по себе или выбранная; плюс мокрая земля, снег, иней и листва по времени года. */
  function weather(force = false) {
    const key = `${date.getFullYear()}|${S.day}|${Math.round(S.hour * 20)}|${sky}`;
    if (!force && key === wxAt) return;
    wxAt = key;
    const y = date.getFullYear(),
      d = S.day,
      h = S.hour,
      fixed = sky === 'auto' ? null : sky;
    const w = fixed ? fixedWeather(fixed) : weatherAt(y, d, h),
      f = foliage(d);
    const o = {
      ...w,
      wet: wetness(y, d, h, fixed),
      cover: snowCover(y, d, h, fixed),
      frost: frost(d, h),
      leaf: f.leaf,
      autumn: f.autumn,
      spring: f.spring,
      bloom: f.bloom,
      ice: d >= 345 || d < 50 ? 1 : 0,
    };
    E().setWeather(o);
    S.weather = o;
    const words = { clear: 'ясно', cloudy: 'облачно', rain: 'дождь', storm: 'гроза', fog: 'туман', snow: 'снегопад' };
    $('weather-text').textContent =
      `${sky === 'auto' ? 'Сейчас ' : ''}${words[w.kind]}${o.cover > 0.5 ? ', лежит снег' : ''}${o.wet > 0.3 && !w.rain ? ', после дождя мокро' : ''}${o.frost > 0.3 ? ', на стёклах иней' : ''}. ${sky === 'auto' ? 'Погода меняется сама, раз в несколько часов.' : 'Погода выбрана: ' + KIND_TITLE[sky].toLowerCase() + '.'}`;
    rig.dirty = true;
  }
  function setSky(v) {
    sky = v;
    store.set('weather', v);
    press('weather-mode', v);
    weather(true);
  }
  /** Час-закладка: «dawn» и «dusk» зависят от даты. */
  const preset = v => (v === 'dawn' ? sunEdge(S.day, true) + 0.25 : v === 'dusk' ? sunEdge(S.day, false) - 0.2 : +v);
  /** Решить, какие лампы горят: в режиме «сам» — там, где посетитель, у открытых соседей и где он был недавно. */
  let lastCur = null,
    arrived = 0;
  function tickLamps(instant = false) {
    const e = E(),
      t = now(),
      cur = S.mode === 'visit' ? S.zone : null,
      // темно — когда солнце у горизонта или за ним; плотные тучи сдвигают это на час раньше (до 6°), а не на полдня
      dark = e.air.elevation < 2 + 4 * (S.weather ? S.weather.cloud * S.weather.cloud : 0);
    if (cur) seen[cur] = t;
    if (cur !== lastCur) {
      lastCur = cur;
      arrived = t;
    }
    const near = new Set(
      cur
        ? LINKS.filter(l => (l.a === cur || l.b === cur) && !e.shut.has(l.id)).map(l => (l.a === cur ? l.b : l.a))
        : []
    );
    for (const [g, o] of override) if (o.zone !== cur && !near.has(o.zone)) override.delete(g);
    GROUPS.forEach((g, i) => {
      if (g === CANDLE) return;
      if (lamps === 'manual') return;
      let on;
      if (S.finaleLamp && S.finaleLamp !== cur && cur) S.finaleLamp = null; // финальный свет держится, пока посетитель в кабинете; выключатель сильнее
      if (lamps === 'all') on = true;
      else if (override.has(g)) on = override.get(g).on;
      else if (S.finaleLamp === g || (S.keepOn && S.keepOn.has(g) && dark)) on = true;
      else if (OUTSIDE.has(g)) on = dark;
      else
        on =
          // темно снаружи — или в самой комнате мало дневного света (чердак, библиотека в пасмурный день)
          (dark || (indoor(g) && e.dayLevel(g) < 0.0125)) &&
          (g === cur || near.has(g) || t - (seen[g] || -1e9) < (cur ? 20000 : 60000) || (!cur && g === 'foyer'));
      if (on && g === cur && lamps === 'auto' && S.dusty && S.dusty.has(g) && t - arrived < 2600 && !override.has(g))
        on = false; // в давно не повторённой комнате свет вспоминает, что надо гореть, не сразу
      if (e.lampState(i) !== on) e.setLamp(i, on, instant);
    });
    const lit = GROUPS.filter((g, i) => e.lampState(i) && g !== CANDLE && indoor(g)).length;
    const on = new Set(GROUPS.filter((g, i) => e.lampState(i)));
    for (const r of document.querySelectorAll('.plan .p-zone'))
      r.classList.toggle('lit', on.has(r.dataset.zone) && e.air.elevation < 8);
    $('lamp-text').textContent =
      lamps === 'auto'
        ? `Свет зажигается, когда темно — в сумерках или в комнате, куда мало попадает дня, — там, где вы, и в соседних комнатах за открытой дверью. Сейчас горит в комнатах: ${lit}.`
        : lamps === 'manual'
          ? `Выключатели у дверей и шнурок на чердаке. Сейчас горит в комнатах: ${lit}.`
          : 'Горит весь дом — так виллу видно из сада.';
  }
  /** Выключатель: в режиме «сам» действует, пока посетитель рядом. */
  function toggle(a) {
    const name = typeof a.group === 'number' ? GROUPS[a.group] : a.group;
    if (S.finaleFlicker && name === 'study') {
      clearTimeout(S.finaleFlicker);
      S.finaleFlicker = null;
    }
    if (S.finaleLamp === name) S.finaleLamp = null;
    /* выключатель сильнее финального мигания */ const e = E(),
      on = !e.lampState(a.group);
    e.setLamp(a.group, on);
    if (lamps === 'auto' && a.group !== CANDLE) override.set(a.group, { on, zone: a.zone });
    rig.dirty = true;
    tickLamps();
  }
  /** Шаг: часы посетителя, быстрое время, автоматика ламп. */
  function tick(t, dt) {
    if (mode === 'clock' && t > next) {
      next = t + 1000;
      const d = new Date();
      if (!userDate && (d.getDate() !== date.getDate() || d.getMonth() !== date.getMonth())) setDate(d);
      const h = localHour(d);
      if (Math.abs(h - S.hour) > 0.4 / 60) setHour(h, false, true);
    }
    if (mode === 'fast' && dt > 0) {
      drift += dt / 60;
      if (t - stamp > 100) {
        stamp = t;
        let h = S.hour + drift;
        drift = 0;
        if (h >= 24) {
          h -= 24;
          setDate(new Date(date.getTime() + 86400000), userDate);
        }
        setHour(h, false, true);
      }
    }
    if (t > (tickLamps.at || 0)) {
      tickLamps.at = t + 400;
      tickLamps();
      weather();
    }
  }
  function mount() {
    for (const b of $('time-mode').children) b.onclick = () => setMode(b.dataset.v);
    for (const b of $('lamp-mode').children) b.onclick = () => setLamps(b.dataset.v);
    for (const b of $('weather-mode').children) b.onclick = () => setSky(b.dataset.v);
    document.querySelectorAll('[data-hour]').forEach(b => {
      b.onclick = () => {
        if (mode === 'clock') setMode('stand');
        setHour(preset(b.dataset.hour), true);
      };
    });
    $('hour').addEventListener('input', () => {
      if (mode === 'clock') setMode('stand');
    });
    $('date').onchange = e => {
      const [y, m, d] = e.target.value.split('-').map(Number);
      if (y) setDate(new Date(y, m - 1, d), true);
    };
    $('today').onclick = () => setDate(new Date(), false);
    const v = $('volume'),
      m = $('mute'),
      apply = x => {
        store.set('volume', x);
        setVolume(x);
        v.value = x;
        m.setAttribute('aria-pressed', x === 0);
      };
    v.value = +(store.get('volume') ?? 1);
    m.setAttribute('aria-pressed', +v.value === 0);
    v.oninput = () => apply(+v.value);
    m.onclick = () => apply(+v.value > 0 ? 0 : 1);
    const mv = $('music-volume'),
      mo = $('music-off'),
      music = () => {
        const lv = +(store.get('musicVolume') ?? 0.8),
          on = store.get('musicOff') !== '1';
        mv.value = lv;
        mo.setAttribute('aria-pressed', !on);
        setMusic(lv, on);
        if (!on) stopMusic(RANK.dream);
      };
    mv.oninput = () => {
      store.set('musicVolume', +mv.value);
      if (+mv.value > 0) store.set('musicOff', '0');
      music();
    };
    mo.onclick = () => {
      store.set('musicOff', store.get('musicOff') === '1' ? '0' : '1');
      music();
    };
    music();
    press('time-mode', mode);
    press('lamp-mode', lamps);
    press('weather-mode', sky);
  }
  /** Начальное состояние: час из адреса ставит время «стоит», иначе — по выбору посетителя. */
  function start(fixedHour) {
    mount();
    setDate(new Date());
    if (fixedHour !== null) {
      mode = 'stand';
      press('time-mode', 'stand');
      setHour(fixedHour, true);
    } else if (mode === 'clock') setHour(localHour(new Date()), true);
    else setHour(+(store.get('hour') || HOURS.day), true);
    tickLamps(true);
  }
  const lampAct = LIGHTS.map(a => a.id);
  return {
    nextDay: () => setDate(new Date(date.getTime() + 86400000), true),
    tick,
    start,
    toggle,
    setDate,
    setMode,
    setLamps,
    setSky,
    weather,
    tickLamps,
    get mode() {
      return mode;
    },
    get lamps() {
      return lamps;
    },
    lampAct,
    preset,
    bakeHours,
  };
}
