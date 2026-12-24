// Балконы второго этажа: над входом, между колоннами портика, и садовый, над дверью террасы.
import terrace from './terrace.js';
const b = terrace.build;
export const balconyFront = {
  zone: 'balcony-front',
  text: 'Плита на консолях под сенью портика. Отсюда видны фонтан, аллея и ворота, а колонны стоят на расстоянии вытянутой руки.',
  items: [
    ...[-1, 1].map(s => ({
      id: 'balcony-front-ball-' + (s < 0 ? 'w' : 'e'),
      title: 'Самшит в кадке',
      type: 'ball',
      x: s * 1.88,
      z: 10.44,
      w: 0.52,
      d: 0.52,
      h: 1.12,
    })),
    {
      id: 'balcony-front-chair',
      title: 'Кованый стул',
      type: 'chair',
      x: 1.2,
      z: 10.2,
      ry: 0.15,
      w: 0.44,
      d: 0.48,
      h: 0.88,
    },
  ],
  build: { ball: b.ball, chair: b.chair },
  lamps: [],
  views: [
    { id: 'balcony-front', title: 'Балкон над входом', at: [-0.5, 10.15], look: [0.6, 1.6, 27], sees: 'fountain' },
  ],
  loci: [{ id: 'balcony-front-1', title: 'Перила над двором', at: [0.35, 4.75, 10.8], view: 'balcony-front' }],
};
export const balconyGarden = {
  zone: 'balcony-garden',
  text: 'Садовый балкон стоит на оси партера: внизу терраса, дальше солнечные часы и обелиск.',
  items: [
    ...[-1, 1].map(s => ({
      id: 'balcony-garden-ball-' + (s < 0 ? 'w' : 'e'),
      title: 'Самшит в кадке',
      type: 'ball',
      x: s * 1.88,
      z: -10.44,
      w: 0.52,
      d: 0.52,
      h: 1.12,
    })),
    {
      id: 'balcony-garden-chair',
      title: 'Кованый стул',
      type: 'chair',
      x: -1.2,
      z: -10.2,
      ry: Math.PI,
      w: 0.44,
      d: 0.48,
      h: 0.88,
    },
  ],
  build: { ball: b.ball, chair: b.chair },
  lamps: [],
  views: [{ id: 'balcony-garden', title: 'Садовый балкон', at: [0.5, -10.15], look: [0, 1.0, -26], sees: 'sundial' }],
  loci: [{ id: 'balcony-garden-1', title: 'Перила над террасой', at: [0.3, 4.75, -10.8], view: 'balcony-garden' }],
};
