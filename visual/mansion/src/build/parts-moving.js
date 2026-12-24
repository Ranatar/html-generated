// Подвижные детали: створки, глобусы, стрелки часов. Геометрия стоит в исходном положении (в нём и запечён свет),
// а движок поворачивает её вокруг мировой оси axis в точке pivot. Высоты pivot — от чистого пола зоны.
export const MOVING = new Map();
export function part(M, def, fn) {
  MOVING.set(def.id, def);
  const l = M.layer;
  M.layer = 'part:' + def.id;
  fn();
  M.layer = l;
}
