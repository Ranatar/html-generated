// Гардероб: логика слотов, requires, hides, вариантов и готовых комплектов
// по манифесту outfits.json (см. CONTRACT.md), и видимость сеток модели.
//
import { CoverSeams } from './cover.js';

// Правила контракта:
//  - надевание гармента снимает все другие, пересекающиеся с ним по слотам;
//  - requires — без этих гарментов данный не надевается; здесь они надеваются
//    автоматически вместе с ним, а при снятии требуемого снимается и зависимый;
//  - часть тела, чей id есть в hides хотя бы одного надетого гармента, остаётся
//    видимой, но утапливается внутрь на manifest.coverInset метров (0.006 по
//    умолчанию) и теряет контур (CONTRACT.md, «Тело под одеждой»); у гармента с
//    "hideMode": "hide" его hides скрывают части целиком — запасной режим;
//  - alwaysVisible видны всегда;
//  - variants меняют текстуру материала с именем material;
//  - poses — позы, в которых вещь допустима (нет поля — во всех), poseNotes —
//    почему в остальных нет; поза недоступна, если её не допускает хоть одна
//    надетая вещь (списки считает сборка модели, source/kz_posefit.py);
//  - реквизит (CONTRACT.md, «Реквизит») — гарменты с "autoRemove": true, обычно в слотах
//    с "kind": "prop". Позы он не блокирует: при смене позы неподходящий реквизит
//    снимается (syncPose), а реквизит из poses[].props надевается. При смене
//    комплекта надетый реквизит остаётся, если его слот не занят комплектом.

/** Глубина утапливания укрытых частей тела по умолчанию, м. */
export const DEFAULT_COVER_INSET = 0.006;
/**
 * Ширина перехода от шва с открытой частью тела до полной глубины, м
 * (manifest.coverFade — необязательное поле просмотрщика; см. cover.js).
 */
export const DEFAULT_COVER_FADE = 0.02;

export class Wardrobe {
  /**
   * @param {object} manifest   разобранный outfits.json
   * @param {Object3D} root     корень загруженной модели
   * @param {MaterialManager} materials
   * @param {(path: string) => string} resolveUrl  путь из манифеста → URL
   */
  constructor(manifest, root, materials, resolveUrl) {
    this.manifest = manifest;
    this.materials = materials;
    this.resolveUrl = resolveUrl;

    this.slots = Array.isArray(manifest.slots) ? manifest.slots : [];
    this.garments = new Map();
    for (const g of manifest.garments || []) {
      this.garments.set(g.id, {
        id: g.id,
        name: g.name || g.id,
        slots: g.slots || [],
        meshes: g.meshes || [],
        hides: g.hides || [],
        requires: g.requires || [],
        variants: g.variants || [],
        poses: Array.isArray(g.poses) ? g.poses : null,
        poseNotes: g.poseNotes || {},
        autoRemove: g.autoRemove === true,
        hideMode: g.hideMode === 'hide' ? 'hide' : 'inset'
      });
    }
    /** id слота → вид ("prop" у слотов реквизита, иначе "garment"). */
    this.slotKinds = new Map(this.slots.map((s) => [s.id, s.kind === 'prop' ? 'prop' : 'garment']));
    this.coverInset = typeof manifest.coverInset === 'number' && manifest.coverInset >= 0
      ? manifest.coverInset
      : DEFAULT_COVER_INSET;
    this.coverFade = typeof manifest.coverFade === 'number' && manifest.coverFade >= 0
      ? manifest.coverFade
      : DEFAULT_COVER_FADE;
    this.outfits = manifest.outfits || [];
    this.bodyParts = new Map();
    for (const part of manifest.bodyParts || []) {
      this.bodyParts.set(part.id, part.meshes || [part.id]);
    }

    /** Надетые гарменты (в порядке надевания). */
    this.equipped = new Set();
    /** id гармента → id варианта; null или отсутствие — текстура как в модели. */
    this.variantChoice = new Map();

    this.listeners = [];
    this.warned = new Set();

    this.indexMeshes(root);
    this.validate();
    this.prepareCoverInset();
  }

  // --- Служебное -------------------------------------------------------------

  warnOnce(key, message) {
    if (this.warned.has(key)) return;
    this.warned.add(key);
    console.warn('[wardrobe] ' + message);
  }

  onChange(listener) {
    this.listeners.push(listener);
  }

  emit() {
    for (const listener of this.listeners) listener(this);
  }

  /**
   * Указатель «имя узла glTF → объект». GLTFLoader кладёт исходное имя узла
   * в userData.name, а в name — очищенное (без пробелов, точек и т. п.).
   * Узел с несколькими примитивами становится группой — её и скрываем.
   */
  indexMeshes(root) {
    this.objectsByName = new Map();
    root.traverse((obj) => {
      if (obj.userData && typeof obj.userData.name === 'string' && !this.objectsByName.has(obj.userData.name)) {
        this.objectsByName.set(obj.userData.name, obj);
      }
    });
    root.traverse((obj) => {
      if (obj.name && !this.objectsByName.has(obj.name)) this.objectsByName.set(obj.name, obj);
    });
  }

  /** Объект сетки по имени из манифеста; null и одно предупреждение, если его нет. */
  meshObject(name) {
    const obj = this.objectsByName.get(name);
    if (!obj) {
      this.warnOnce('mesh:' + name, `Сетка «${name}» из манифеста не найдена в модели — пропускаю`);
      return null;
    }
    return obj;
  }

  /** id части тела или имя сетки → список объектов. */
  resolveBodyRef(ref) {
    const names = this.bodyParts.has(ref) ? this.bodyParts.get(ref) : [ref];
    return names.map((n) => this.meshObject(n)).filter(Boolean);
  }

  /** Сами сетки внутри объекта (узел с несколькими примитивами — группа сеток). */
  static meshesOf(obj) {
    const list = [];
    obj.traverse((o) => { if (o.isMesh) list.push(o); });
    return list;
  }

  /**
   * Все ссылки на части тела, которыми управляет гардероб: id из bodyParts
   * и имена сеток, на которые hides ссылается напрямую.
   */
  bodyRefs() {
    const refs = new Set(this.bodyParts.keys());
    for (const g of this.garments.values()) {
      for (const ref of g.hides) refs.add(ref);
    }
    return refs;
  }

  /** Даёт собственные материалы с утапливанием всем сеткам, которые может укрыть одежда. */
  prepareCoverInset() {
    const covered = new Set();
    for (const g of this.garments.values()) {
      if (g.hideMode !== 'inset') continue;
      for (const ref of g.hides) {
        for (const obj of this.resolveBodyRef(ref)) {
          for (const mesh of Wardrobe.meshesOf(obj)) covered.add(mesh);
        }
      }
    }
    this.coverableMeshes = covered;
    this.materials.enableCoverInset([...covered]);

    // Швы ищем и с частями, которые сами не утапливаются (голова, шея из alwaysVisible).
    const others = new Set();
    for (const ref of [...this.bodyRefs(), ...(this.manifest.alwaysVisible || [])]) {
      for (const obj of this.resolveBodyRef(ref)) {
        for (const mesh of Wardrobe.meshesOf(obj)) if (!covered.has(mesh)) others.add(mesh);
      }
    }
    this.seams = new CoverSeams([...covered], [...others], this.coverFade);
  }

  validate() {
    const slotIds = new Set(this.slots.map((s) => s.id));
    for (const g of this.garments.values()) {
      for (const s of g.slots) {
        if (!slotIds.has(s)) this.warnOnce('slot:' + g.id + s, `Гармент «${g.id}» занимает неизвестный слот «${s}»`);
      }
      for (const r of g.requires) {
        if (!this.garments.has(r)) this.warnOnce('req:' + g.id + r, `Гармент «${g.id}» требует неизвестный гармент «${r}»`);
      }
      for (const name of g.meshes) this.meshObject(name);
    }
    for (const outfit of this.outfits) {
      for (const gid of outfit.garments || []) {
        if (!this.garments.has(gid)) this.warnOnce('outfit:' + outfit.id + gid, `Комплект «${outfit.id}» ссылается на неизвестный гармент «${gid}»`);
      }
    }
  }

  // --- Запросы ---------------------------------------------------------------

  garment(id) {
    return this.garments.get(id) || null;
  }

  isEquipped(id) {
    return this.equipped.has(id);
  }

  /** Реквизит: снимается сам при смене позы и позы не блокирует. */
  isProp(id) {
    const g = this.garments.get(id);
    return !!(g && g.autoRemove);
  }

  /** Слот реквизита (по "kind": "prop" в manifest.slots). */
  isPropSlot(slotId) {
    return this.slotKinds.get(slotId) === 'prop';
  }

  /** Допускает ли вещь позу. */
  allowsPose(garmentId, poseId) {
    const g = this.garments.get(garmentId);
    if (!g || !g.poses || !poseId) return true;
    return g.poses.includes(poseId);
  }

  /** Почему вещь не допускает позу (текст из манифеста). */
  poseNote(garmentId, poseId) {
    const g = this.garments.get(garmentId);
    return (g && g.poseNotes[poseId]) || 'не подходит к этой позе';
  }

  /**
   * Вещи, которые не допускают позу: из надетых или из списка garmentIds
   * (вещи, которые сейчас наденут) — [{ id, name, note }]. Реквизит не в счёт:
   * при смене позы он снимается сам.
   */
  poseBlockers(poseId, garmentIds = null) {
    const ids = garmentIds ? [...garmentIds] : [...this.equipped];
    return ids.filter((id) => !this.isProp(id) && !this.allowsPose(id, poseId))
      .map((id) => ({ id, name: this.nameOf(id), note: this.poseNote(id, poseId) }));
  }

  /** Гарменты, которые могут занимать слот (комбинезон попадает и в «Верх», и в «Низ»). */
  garmentsForSlot(slotId) {
    return [...this.garments.values()].filter((g) => g.slots.includes(slotId));
  }

  /** Надетые гарменты, занимающие слот. */
  occupantsOf(slotId) {
    return [...this.equipped].map((id) => this.garments.get(id)).filter((g) => g.slots.includes(slotId));
  }

  /** Гарменты без слотов — их тоже нужно где-то показать. */
  slotlessGarments() {
    return [...this.garments.values()].filter((g) => g.slots.length === 0);
  }

  /** Все требуемые гарменты (с транзитивными). */
  requirementClosure(id, acc = new Set()) {
    const g = this.garments.get(id);
    if (!g) return acc;
    for (const r of g.requires) {
      if (!acc.has(r)) {
        acc.add(r);
        this.requirementClosure(r, acc);
      }
    }
    return acc;
  }

  /**
   * Комплект, совпадающий с надетым, — для подсветки кнопки. Реквизит, которого
   * нет в комплекте (карандаш позы), совпадению не мешает.
   */
  matchingOutfit() {
    const worn = [...this.equipped].filter((id) => !this.isProp(id));
    for (const outfit of this.outfits) {
      const ids = new Set(outfit.garments || []);
      if (![...ids].every((id) => this.equipped.has(id))) continue;
      if (worn.every((id) => ids.has(id))) return outfit.id;
    }
    return null;
  }

  // --- Изменения -------------------------------------------------------------

  /**
   * Надевает гармент. Возвращает отчёт { ok, added: [], removed: [], reason }
   * для строки состояния. Не вызывает emit — это делают публичные обёртки.
   */
  equipInternal(id, report, visiting = new Set()) {
    const g = this.garments.get(id);
    if (!g) {
      this.warnOnce('equip:' + id, `Неизвестный гармент «${id}»`);
      report.ok = false;
      return;
    }
    if (this.equipped.has(id)) return;
    if (visiting.has(id)) {
      this.warnOnce('cycle:' + id, `Циклическая зависимость requires у «${id}»`);
      return;
    }
    visiting.add(id);

    // Сначала требуемые.
    for (const r of g.requires) {
      if (!this.equipped.has(r)) this.equipInternal(r, report, visiting);
    }

    // Затем снимаем пересекающиеся по слотам (кроме собственных требований).
    const keep = this.requirementClosure(id);
    for (const otherId of [...this.equipped]) {
      if (otherId === id || keep.has(otherId) || !this.equipped.has(otherId)) continue;
      const other = this.garments.get(otherId);
      if (other.slots.some((s) => g.slots.includes(s))) this.unequipInternal(otherId, report);
    }

    // Требования могли сняться друг другом (противоречивый манифест) — тогда отказ.
    const missing = g.requires.filter((r) => !this.equipped.has(r));
    if (missing.length > 0) {
      report.ok = false;
      report.reason = `«${g.name}» требует: ${missing.map((r) => this.nameOf(r)).join(', ')}`;
      return;
    }

    this.equipped.add(id);
    report.added.push(id);
  }

  /** Снимает гармент и всё, что от него зависит (рекурсивно). */
  unequipInternal(id, report) {
    if (!this.equipped.has(id)) return;
    this.equipped.delete(id);
    report.removed.push(id);
    for (const otherId of [...this.equipped]) {
      const other = this.garments.get(otherId);
      if (other.requires.includes(id)) this.unequipInternal(otherId, report);
    }
  }

  nameOf(id) {
    const g = this.garments.get(id);
    return g ? g.name : id;
  }

  newReport() {
    return { ok: true, added: [], removed: [], reason: '' };
  }

  equip(id) {
    const report = this.newReport();
    this.equipInternal(id, report);
    this.updateVisibility();
    this.emit();
    return report;
  }

  unequip(id) {
    const report = this.newReport();
    this.unequipInternal(id, report);
    this.updateVisibility();
    this.emit();
    return report;
  }

  toggle(id) {
    return this.isEquipped(id) ? this.unequip(id) : this.equip(id);
  }

  /** «Нет» в слоте: снять всё, что этот слот занимает. */
  clearSlot(slotId) {
    const report = this.newReport();
    for (const g of this.occupantsOf(slotId)) this.unequipInternal(g.id, report);
    this.updateVisibility();
    this.emit();
    return report;
  }

  /**
   * Приводит реквизит к позе: снимает надетый реквизит, который её не допускает,
   * и надевает реквизит позы (propIds — её props). Реквизит позы, который сам
   * позу не допускает (противоречие в манифесте), не надевается — с предупреждением.
   */
  syncPoseInternal(poseId, propIds, report) {
    for (const id of [...this.equipped]) {
      if (this.isProp(id) && this.equipped.has(id) && !this.allowsPose(id, poseId)) this.unequipInternal(id, report);
    }
    for (const id of propIds || []) {
      if (!this.garments.has(id)) {
        this.warnOnce('poseprop:' + poseId + id, `Поза «${poseId}» ссылается на неизвестный реквизит «${id}»`);
        continue;
      }
      if (!this.allowsPose(id, poseId)) {
        this.warnOnce('posepropfit:' + poseId + id, `Реквизит «${id}» из props позы «${poseId}» не допускает эту позу — пропускаю`);
        continue;
      }
      this.equipInternal(id, report);
    }
  }

  /** Публичная обёртка syncPoseInternal: вызывается при каждой смене позы. */
  syncPose(poseId, propIds) {
    const report = this.newReport();
    this.syncPoseInternal(poseId, propIds, report);
    this.updateVisibility();
    this.emit();
    return report;
  }

  /**
   * Надевает готовый комплект целиком; варианты — из комплекта, остальные как в модели.
   * pose — { id, props } текущей позы: надетый реквизит, чей слот комплект не занял,
   * остаётся, а реквизит позы надевается снова (см. syncPoseInternal).
   */
  async applyOutfit(outfitId, pose = null) {
    const outfit = this.outfits.find((o) => o.id === outfitId);
    if (!outfit) {
      this.warnOnce('outfit:' + outfitId, `Комплект «${outfitId}» не найден в манифесте`);
      return this.newReport();
    }
    const report = this.newReport();
    const keptProps = [...this.equipped].filter((id) => this.isProp(id));
    for (const id of [...this.equipped]) this.unequipInternal(id, report);
    report.removed = [];
    for (const id of outfit.garments || []) this.equipInternal(id, report);
    // Реквизит возвращаем, только если не отберёт слот у вещи комплекта.
    for (const id of keptProps) {
      const g = this.garments.get(id);
      if (g.slots.some((s) => this.occupantsOf(s).length > 0)) continue;
      this.equipInternal(id, report);
    }
    if (pose && pose.id) this.syncPoseInternal(pose.id, pose.props, report);
    // В отчёт комплекта не пишем возвращённый реквизит — он и был надет.
    report.added = report.added.filter((id) => !keptProps.includes(id));
    this.updateVisibility();

    const chosen = outfit.variants || {};
    const jobs = [];
    for (const g of this.garments.values()) {
      if (g.variants.length === 0) continue;
      const variantId = Object.prototype.hasOwnProperty.call(chosen, g.id) ? chosen[g.id] : null;
      jobs.push(this.setVariantInternal(g.id, variantId));
    }
    this.emit();
    await Promise.all(jobs);
    this.emit();
    return report;
  }

  /** Текущий вариант гармента (id) или null — «как в модели». */
  variantOf(garmentId) {
    return this.variantChoice.has(garmentId) ? this.variantChoice.get(garmentId) : null;
  }

  async setVariantInternal(garmentId, variantId) {
    const g = this.garments.get(garmentId);
    if (!g) return false;

    if (variantId === null) {
      // Вернуть исходные текстуры всем материалам, которые трогали варианты этого гармента.
      const previous = this.variantOf(garmentId);
      this.variantChoice.set(garmentId, null);
      if (previous === null) return true;
      const names = new Set(g.variants.map((v) => v.material).filter(Boolean));
      await Promise.all([...names].map((name) => this.materials.setMaterialTexture(name, null)));
      return true;
    }

    const variant = g.variants.find((v) => v.id === variantId);
    if (!variant) {
      this.warnOnce('variant:' + garmentId + variantId, `У «${garmentId}» нет варианта «${variantId}»`);
      return false;
    }
    if (!variant.material || !variant.texture) {
      this.warnOnce('variantdef:' + garmentId + variantId, `Вариант «${garmentId}/${variantId}» без material или texture`);
      return false;
    }
    // Выбор запоминаем сразу (кнопка подсвечивается), а при неудачной загрузке
    // возвращаем прежний — на модели ведь осталась прежняя текстура.
    const previous = this.variantOf(garmentId);
    this.variantChoice.set(garmentId, variantId);
    try {
      return await this.materials.setMaterialTexture(variant.material, this.resolveUrl(variant.texture));
    } catch (err) {
      if (this.variantChoice.get(garmentId) === variantId) this.variantChoice.set(garmentId, previous);
      console.warn(`[wardrobe] Не удалось загрузить текстуру ${variant.texture}`, err);
      throw new Error(`Текстура варианта «${variant.name || variant.id}» не загрузилась: ${variant.texture}`);
    }
  }

  async setVariant(garmentId, variantId) {
    const promise = this.setVariantInternal(garmentId, variantId);
    this.emit();
    try {
      return await promise;
    } finally {
      this.emit();
    }
  }

  // --- Видимость ---------------------------------------------------------------

  updateVisibility() {
    // 1. Сетки гарментов: видна, если надет хотя бы один гармент, которому она принадлежит.
    const garmentMeshVisible = new Map();
    for (const g of this.garments.values()) {
      const on = this.equipped.has(g.id);
      for (const name of g.meshes) {
        garmentMeshVisible.set(name, garmentMeshVisible.get(name) || on);
      }
    }
    for (const [name, on] of garmentMeshVisible) {
      const obj = this.meshObject(name);
      if (obj) obj.visible = on;
    }

    // 2. Части тела. Укрытая (в hides надетого гармента) остаётся видимой,
    //    но утапливается; скрывается целиком только у гармента с hideMode "hide".
    //    hides может ссылаться и прямо на имя сетки, а не на id части тела.
    const hidden = new Set();
    const covered = new Set();
    for (const id of this.equipped) {
      const g = this.garments.get(id);
      for (const ref of g.hides) (g.hideMode === 'hide' ? hidden : covered).add(ref);
    }
    const state = new Map();  // объект → { hidden, covered }
    for (const ref of this.bodyRefs()) {
      for (const obj of this.resolveBodyRef(ref)) {
        const s = state.get(obj) || { hidden: false, covered: false };
        s.hidden = s.hidden || hidden.has(ref);
        s.covered = s.covered || covered.has(ref);
        state.set(obj, s);
      }
    }

    // 3. alwaysVisible — поверх всего (утапливание при этом сохраняется).
    for (const ref of this.manifest.alwaysVisible || []) {
      for (const obj of this.resolveBodyRef(ref)) {
        const s = state.get(obj) || { hidden: false, covered: false };
        s.hidden = false;
        state.set(obj, s);
      }
    }

    const exposed = new Set();
    for (const [obj, s] of state) {
      obj.visible = !s.hidden;
      const depth = s.covered && !s.hidden ? this.coverInset : 0;
      for (const mesh of Wardrobe.meshesOf(obj)) {
        this.materials.setCoverInset(mesh, depth);
        if (!s.hidden && depth === 0) exposed.add(mesh);
      }
    }
    // Швы с открытыми частями — без утапливания (см. cover.js).
    this.seams.update((mesh) => exposed.has(mesh));
  }

  /** Утоплена ли сейчас часть тела (id или имя сетки) — для отладки и проверок. */
  isCovered(ref) {
    return this.resolveBodyRef(ref).some((obj) =>
      Wardrobe.meshesOf(obj).some((mesh) => this.materials.coverInsetOf(mesh) > 0));
  }
}
