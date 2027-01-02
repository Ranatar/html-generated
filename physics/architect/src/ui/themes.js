// Темы (§8.2): палитры прототипа как оформление. На законы мира и на парадигму тема не влияет.
export const THEMES = {
  lab: { label: 'Лаборатория', accent: '#e0ad4f', bg: '#0b1220', panel: '#111a2b', raised: '#18243a', line: '#2a3852', sky: '#121d33' },
  materialism: { label: 'Материализм', accent: '#80a0ff', bg: '#080d20', panel: '#0f1630', raised: '#172144', line: '#2b3867', sky: '#0e1638' },
  idealism: { label: 'Идеализм', accent: '#ff90ff', bg: '#170a19', panel: '#221226', raised: '#301b36', line: '#503058', sky: '#2a1230' },
  panpsychism: { label: 'Панпсихизм', accent: '#90ff90', bg: '#08150b', panel: '#102014', raised: '#182e1e', line: '#2b4c34', sky: '#0f2817' },
  holography: { label: 'Голографический принцип', accent: '#40e8f0', bg: '#041518', panel: '#0b2125', raised: '#123037', line: '#215059', sky: '#08292e' },
  emergentism: { label: 'Эмерджентизм', accent: '#f2ea70', bg: '#141306', panel: '#1f1e0e', raised: '#2c2b17', line: '#4b4929', sky: '#26240b' },
  dualism: { label: 'Дуализм', accent: '#ff70ff', bg: '#150818', panel: '#200f25', raised: '#2e1836', line: '#4f2b5b', sky: '#290e31' },
  process: { label: 'Процессуальная философия', accent: '#ffa060', bg: '#170d07', panel: '#23150d', raised: '#322015', line: '#553825', sky: '#2c180b' },
  information: { label: 'Информационная онтология', accent: '#60ff60', bg: '#05140a', panel: '#0c1f12', raised: '#142d1b', line: '#244b2f', sky: '#0a2612' },
};
export function applyTheme(key) { const t = THEMES[key] ?? THEMES.lab, root = document.documentElement.style; for (const [k, v] of [['--brass', t.accent], ['--bg', t.bg], ['--panel', t.panel], ['--raised', t.raised], ['--line', t.line], ['--sky', t.sky], ['--field', key === 'lab' || !THEMES[key] ? '#0a111d' : 'rgba(0,0,0,.35)'], ['--press', key === 'lab' || !THEMES[key] ? '#24365a' : 'rgba(255,255,255,.16)']]) root.setProperty(k, v); }
