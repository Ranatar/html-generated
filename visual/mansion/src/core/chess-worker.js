// Поток шахматного соперника: получает позицию и уровень, возвращает ход. Страница в это время не замирает.
import { parse, think } from './chess.js';
self.onmessage = e => {
  const { id, fen, opt } = e.data;
  self.postMessage({ id, move: think(parse(fen), opt) });
};
