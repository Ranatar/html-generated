// Положение солнца по широте, дню года и солнечному часу (без уравнения времени и рефракции).
export const PLACE = { lat: 42, facadeAzimuth: 205 }; // фасад (+Z) смотрит на юго-юго-запад
export const DAY = { dayOfYear: 262, hour: 15.2 }; // 19 сентября, после полудня
/** Направление НА солнце в осях сцены; elevation и azimuth в градусах (азимут от севера по часовой). */
export const declination = dayOfYear => 23.44 * Math.sin((2 * Math.PI * (dayOfYear - 81)) / 365.25);
export function sunDirection({ lat = PLACE.lat, facadeAzimuth = PLACE.facadeAzimuth, dayOfYear, hour }) {
  return skyDirection(declination(dayOfYear), (hour - 12) * 15, lat, facadeAzimuth);
}
/** Направление на светило по склонению и часовому углу (градусы). */
export function skyDirection(declDeg, hourAngleDeg, lat = PLACE.lat, facadeAzimuth = PLACE.facadeAzimuth) {
  const R = Math.PI / 180,
    decl = declDeg * R;
  const H = hourAngleDeg * R,
    p = lat * R;
  const sinEl = Math.sin(p) * Math.sin(decl) + Math.cos(p) * Math.cos(decl) * Math.cos(H),
    el = Math.asin(sinEl);
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(decl) * Math.cos(p)) + Math.PI;
  const rel = az - facadeAzimuth * R; // 0 — солнце прямо перед фасадом (+Z); к западу → −X
  return {
    dir: [-Math.sin(rel) * Math.cos(el), sinEl, Math.cos(rel) * Math.cos(el)],
    elevation: el / R,
    azimuth: az / R,
  };
}
