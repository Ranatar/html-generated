// Поток сетчатки: запасной путь без видеокарты и эталон для сверки.
import { computeRetina } from '../core/retina.js';
self.onmessage = (e) => {
  const { scene, cam, N, tag } = e.data;
  const r = computeRetina(scene, cam, N);
  self.postMessage({ tag, N, rgba: r.rgba, id: r.id }, [r.rgba.buffer, r.id.buffer]);
};
