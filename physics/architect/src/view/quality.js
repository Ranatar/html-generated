// Качество картинки — один владелец. Меняет только плотность пикселей, фон, следы и частоту графиков; до мира не доходит.
// Автонастройка с запаздыванием: вниз после двух тяжёлых окон подряд, вверх — после шести лёгких. Ручной выбор её выключает.
export const LEVELS = {
  low: { label: 'Низкое', ratio: 1, sky: false, dust: 2, trail: 250, refresh: 250 },
  medium: { label: 'Среднее', ratio: 1.25, sky: true, dust: 1, trail: 700, refresh: 160 },
  high: { label: 'Высокое', ratio: 2, sky: true, dust: 1, trail: 1500, refresh: 120 },
};
const ORDER = ['low', 'medium', 'high'],
  WINDOW = 90,
  SLOW = 26,
  FAST = 9;

export function createQuality({ level = 'high', auto = true, onChange }) {
  let heavy = 0,
    easy = 0,
    sum = 0,
    n = 0;
  const q = { level, auto, log: [], cost: 0, fps: 0 };
  let frames = 0,
    since = 0;
  const set = (next, why) => {
    if (next === q.level) return;
    q.log.push({ at: new Date().toISOString(), from: q.level, to: next, why });
    if (q.log.length > 50) q.log.shift();
    q.level = next;
    heavy = easy = 0;
    onChange(q);
  };
  Object.defineProperty(q, 'now', { get: () => LEVELS[q.level] });
  return Object.assign(q, {
    choose(v) {
      q.auto = v === 'auto';
      if (!q.auto) set(v, 'выбрано вручную');
      onChange(q);
    },
    /** Стоимость одного кадра в миллисекундах. */
    frame(ms, time) {
      frames++;
      if (time - since > 1000) {
        q.fps = Math.round((frames * 1000) / (time - since));
        frames = 0;
        since = time;
      }
      sum += ms;
      n++;
      if (n < WINDOW) return;
      q.cost = sum / n;
      sum = n = 0;
      if (!q.auto) return;
      heavy = q.cost > SLOW ? heavy + 1 : 0;
      easy = q.cost < FAST ? easy + 1 : 0;
      const i = ORDER.indexOf(q.level);
      if (heavy >= 2 && i > 0) set(ORDER[i - 1], `кадр ${q.cost.toFixed(0)} мс`);
      else if (easy >= 6 && i < ORDER.length - 1) set(ORDER[i + 1], `кадр ${q.cost.toFixed(0)} мс`);
    },
  });
}
