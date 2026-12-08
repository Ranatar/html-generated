// Выражения лица (CONTRACT.md, «Выражения лица»): набор текстур для декалей лица.
//
// Выражение в манифесте:
//   { "id", "name", "source"?, "textures": { имя материала: путь к png } }
// Ключи textures — имена материалов (они же имена сеток декалей: Face_Eyes,
// Face_Brows, Face_Mouth). Смена выражения — замена map у этих материалов через
// MaterialManager.setMaterialTexture: те же TextureLoader, flipY = false, sRGB
// и кэш, что у вариантов одежды, и правка сразу в обоих режимах (toon и PBR).

export class ExpressionController {
  /**
   * @param {object} manifest   разобранный outfits.json
   * @param {MaterialManager} materials
   * @param {(path: string) => string} resolveUrl  путь из манифеста → URL
   */
  constructor(manifest, materials, resolveUrl) {
    this.materials = materials;
    this.resolveUrl = resolveUrl;
    this.expressions = [];
    this.currentId = null;
    this.listeners = [];

    for (const spec of Array.isArray(manifest.expressions) ? manifest.expressions : []) {
      if (!spec || !spec.id) continue;
      // Материалы, которых нет в модели, отбрасываем сразу (одно предупреждение),
      // чтобы не жаловаться при каждом переключении.
      const textures = {};
      for (const [material, path] of Object.entries(spec.textures || {})) {
        if (!materials.hasMaterial(material)) {
          console.warn(`[expressions] Выражение «${spec.id}»: материала «${material}» нет в модели — пропускаю`);
          continue;
        }
        textures[material] = path;
      }
      this.expressions.push({
        id: spec.id,
        name: spec.name || spec.id,
        source: spec.source || '',
        textures
      });
    }

    const wanted = manifest.defaultExpression;
    if (wanted && !this.expression(wanted)) {
      console.warn(`[expressions] defaultExpression «${wanted}» нет в списке выражений`);
    }
    /** Выражение по умолчанию: из манифеста, иначе первое. */
    this.defaultId = this.expression(wanted) ? wanted : (this.expressions[0] ? this.expressions[0].id : null);
  }

  expression(id) {
    return this.expressions.find((e) => e.id === id) || null;
  }

  nameOf(id) {
    const e = this.expression(id);
    return e ? e.name : id;
  }

  onChange(listener) {
    this.listeners.push(listener);
  }

  emit() {
    for (const listener of this.listeners) listener(this.currentId);
  }

  /**
   * Ставит выражение. Кнопка подсвечивается сразу, текстуры догружаются;
   * при быстрых щелчках побеждает последний (это обеспечивает setMaterialTexture).
   * Возвращает Promise<boolean>: false — такого выражения нет.
   */
  async set(id) {
    const e = this.expression(id);
    if (!e) {
      console.warn(`[expressions] Выражения «${id}» нет в манифесте`);
      return false;
    }
    this.currentId = id;
    this.emit();
    const jobs = Object.entries(e.textures).map(([material, path]) =>
      this.materials.setMaterialTexture(material, this.resolveUrl(path)).catch((err) => {
        console.warn(`[expressions] Не удалось загрузить текстуру ${path}`, err);
        throw new Error(`Текстура выражения «${e.name}» не загрузилась: ${path}`);
      }));
    await Promise.all(jobs);
    return true;
  }
}
