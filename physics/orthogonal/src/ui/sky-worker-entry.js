// Рабочий поток неба: считает кадр, пока страница отвечает на ползунки.
import { renderSky } from '../core/sky.js';
const cache = {};
self.onmessage = (e) => {
  const { seq, p } = e.data;
  const r = renderSky(p, cache);
  self.postMessage({ seq, ...r }, [r.img.buffer, r.pickXY.buffer, r.pickId.buffer].concat(r.neg ? [r.neg.buffer] : []));
};
