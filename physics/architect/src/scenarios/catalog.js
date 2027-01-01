// Начальные состояния. Каждый сценарий — чистая функция, дающая конфигурацию мира.
import { barycentric, circularSpeed } from '../systems/orbit.js';

/** Манифест опыта R1 (§14.2) → конфигурация мира. */
export function pairConfig({ seed = 'orbit-0001', G = 1, epsilon = 0, masses = [1, 0.001], radii = [0.008, 0.004], names = ['Звезда', 'Планета'], kinds = ['star', 'planet'], distance = 1, speedFactor = 1, noiseSigma = 0, scenario = null } = {}) {
  const vc = circularSpeed(G, masses[0] + masses[1], distance, epsilon);
  const st = barycentric(masses[0], masses[1], [distance, 0, 0], [0, vc * speedFactor, 0]);
  return {
    profile: 'orbital.dimensionless.v1', seed, scenario, params: { G, epsilon, noiseSigma },
    bodies: st.map((s, i) => ({ kind: kinds[i], name: names[i], m: masses[i], r: radii[i], ...s })),
  };
}

export const SCENARIOS = {
  orbit: {
    title: 'Круговая орбита', text: 'Звезда и планета. Подберите скорость, при которой планета дважды обойдёт звезду по кругу, а потом измените одно условие в копии.',
    config: () => pairConfig({ scenario: 'orbit' }), task: { kind: 'orbit.circular', args: { primary: 'b0001', secondary: 'b0002' } },
  },
  binary: {
    title: 'Двойная звезда', text: 'Две близкие по массе звезды вокруг общего центра масс. Можно добавить планету и посмотреть, удержится ли она.',
    config: () => pairConfig({ scenario: 'binary', seed: 'binary-0001', masses: [1, 0.8], radii: [0.03, 0.026], names: ['Звезда A', 'Звезда B'], kinds: ['star', 'star'] }), task: null,
  },
  sandbox: {
    title: 'Пустая песочница', text: 'Одна звезда и никаких заданий. Добавляйте тела и задавайте им скорость.',
    config: () => ({ profile: 'orbital.dimensionless.v1', seed: 'sandbox-0001', scenario: 'sandbox', bodies: [{ kind: 'star', name: 'Звезда', m: 1, r: 0.02, x: [0, 0, 0], v: [0, 0, 0] }] }), task: null,
  },
};
