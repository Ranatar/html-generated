// Постоянные законов, которых нет среди параметров мира (§6.1). Код берёт их отсюда, и они же записываются в файл:
// по файлу видно, какими числами считалась его таблица звёзд, даже если в будущей сборке они изменятся.
const freeze = (o) => { Object.values(o).forEach((x) => x && typeof x === 'object' && Object.freeze(x)); return Object.freeze(o); };
export const COEFFICIENTS = freeze({
  stars: {
    massLeast: 0.5, massMost: 30,       // таблица описывает звёзды этих масс
    neutronFrom: 8, holeFrom: 20,       // с такой массы остаток — нейтронная звезда, с такой — чёрная дыра
    giantShare: 0.1, giantLight: 100, giantSize: 100, // срок, светимость и радиус гиганта относительно обычной звезды
    surface: 5772,                      // температура звезды массы 1, K
    dwarfBase: 0.45, dwarfSlope: 0.11, dwarfMost: 1.35, neutronMass: 1.4, brightHole: 0.4, // массы остатков
    dwarfLight: 0.03, dwarfCool: 0.02,  // светимость нового белого карлика и время его остывания в долях τ₀
    quasarLight: 1000,                  // светимость на единицу расхода газа
    windDwarf: 0.02, windNova: 1,       // скорость разлёта в долях второй космической у поверхности
    flash: 1e6, yield: 0.1,             // светимость вспышки сверхновой; прибавка тяжёлых элементов
  },
  contacts: { dwarfLimit: 1.4, neutronLimit: 2.5 }, // тяжелее — следующий вид остатка
  climate: { radiation: 3.3153e-12 },   // для потока в L☉/(4π·а. е.²): так Земля без атмосферы получает 254 K
  gas: {
    cloudFloor: 10, glowShare: 2e-4,    // холоднее фона облако не становится; срок послесвечения в долях τ₀
    sound: 4e-3, gamma: 2 / 3,          // квадрат скорости звука на градус; нагрев сжатием T ~ ρ^γ
    diskShare: 0.1, planetMetal: 0.02, yield: 0.1, // доля диска; доля тяжёлых, с которой планеты строятся в полную силу; прибавка от звёзд
  },
  life: { mixing: 0.1, copyError: 0.25, suitable: 0.2, calmTime: 2, burnTime: 1, sun: 0.0796 },
  forms: { sun: 0.0796, gain: 0.3, dead: 0.05 },
});
/** Чем отличаются записанные в файле постоянные от нынешних: ['stars.holeFrom', …]. */
export function alienCoefficients(list) {
  const out = []; if (!list || typeof list !== 'object') return out;
  for (const [g, set] of Object.entries(COEFFICIENTS)) for (const [k, v] of Object.entries(set)) if (list[g]?.[k] !== v) out.push(`${g}.${k}`);
  return out;
}
