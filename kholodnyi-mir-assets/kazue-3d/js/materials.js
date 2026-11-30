// Материалы: замена исходных PBR-материалов glTF на toon (MeshToonMaterial)
// и обратно, каркас, толщина контура, смена текстур (варианты одежды,
// выражения лица) и утапливание частей тела под одеждой.
//
// Каждая сетка держит пару материалов: исходный (из glTF) и toon-двойник.
// Двойник создаётся один раз на исходный материал (общий для всех сеток,
// которые этот материал разделяют), так что смена варианта текстуры
// правится в одном месте и видна в обоих режимах.
//
// Исключение — сетки частей тела, которые одежда может укрыть (CONTRACT.md, «Тело под одеждой»).
// У каждой из них собственные копии материалов (и PBR, и toon) с «утапливанием»:
// вершины в шейдере сдвигаются внутрь вдоль скиннингованной нормали, чтобы кожа
// под тканью не проступала, но в вырезах и манжетах тело оставалось на месте.
// Глубина — uniform, общий для обеих копий сетки; меняется без перекомпиляции.

import * as THREE from '../vendor/three/build/three.module.js';

export const SHADING_TOON = 'toon';
export const SHADING_PBR = 'pbr';

/**
 * Ступенчатая карта освещённости для MeshToonMaterial.
 *
 * three берёт из неё значение по координате dot(N, L) * 0.5 + 0.5, то есть
 * левая половина карты — сторона, отвёрнутая от света. Её держим низкой (15%):
 * при нуле тень при слабом небе превращается в чёрный провал (под подбородком
 * в «Ночной столовой»), а при большем значении контровой свет «просвечивает»
 * персонажа насквозь. Правая половина — ступени.
 * Карта из 8 текселей: 4 на тень, 4 на освещённую сторону.
 *
 * steps — число видимых ступеней вместе с тенью (3 или 4).
 */
function makeGradientMap(steps) {
  const lit = steps === 3 ? [0.5, 1, 1, 1] : [0.38, 0.7, 0.7, 1];
  const shadow = 0.15;
  const levels = [shadow, shadow, shadow, shadow].concat(lit).map((v) => Math.round(v * 255));
  const data = new Uint8Array(levels);
  const texture = new THREE.DataTexture(data, levels.length, 1, THREE.RedFormat);
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

/** Создаёт toon-двойник исходного материала, перенося всё, что toon умеет. */
function makeToonTwin(source, gradientMap) {
  const toon = new THREE.MeshToonMaterial({ gradientMap });
  toon.name = source.name;

  // Цвет и текстуры. Текстуры не копируются — это те же объекты.
  if (source.color) toon.color.copy(source.color);
  toon.map = source.map || null;
  toon.alphaMap = source.alphaMap || null;
  toon.normalMap = source.normalMap || null;
  if (source.normalScale) toon.normalScale.copy(source.normalScale);
  toon.aoMap = source.aoMap || null;
  toon.aoMapIntensity = source.aoMapIntensity !== undefined ? source.aoMapIntensity : 1;
  if (source.emissive) toon.emissive.copy(source.emissive);
  toon.emissiveMap = source.emissiveMap || null;
  toon.emissiveIntensity = source.emissiveIntensity !== undefined ? source.emissiveIntensity : 1;

  // Прозрачность: glTF alphaMode BLEND → transparent, MASK → alphaTest.
  toon.transparent = source.transparent;
  toon.opacity = source.opacity;
  toon.alphaTest = source.alphaTest;
  toon.depthWrite = source.depthWrite;
  toon.side = source.side;  // doubleSided из glTF
  toon.vertexColors = source.vertexColors;
  toon.flatShading = !!source.flatShading;

  // Скиннинг и морф-цели в three r170 включаются сами по типу сетки
  // (SkinnedMesh) и атрибутам геометрии — отдельного флага нет.
  return toon;
}

/** Ключ программы для материалов с утапливанием: их шейдер отличается от обычного. */
const COVER_INSET_PROGRAM_KEY = 'kazue-cover-inset-v2';

/**
 * Встраивает утапливание в шейдер материала. uniform — объект { value: метры
 * в локальных единицах сетки }, общий для всех материалов одной сетки.
 *
 * После <skinning_vertex> в transformed — скиннингованная позиция, а в objectNormal
 * (его считает <skinnormal_vertex> раньше) — скиннингованная нормаль; обе в локальных
 * координатах сетки. У сетки без скелета include ничего не делает, сдвиг всё равно верный.
 *
 * coverWeight — вершинный множитель глубины 0…1 (cover.js): у шва с открытой
 * соседней частью тела он гасит сдвиг, чтобы по шву не открылась щель.
 */
function installCoverInset(material, uniform) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCoverInset = uniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uCoverInset;\nattribute float coverWeight;')
      .replace('#include <skinning_vertex>',
        '#include <skinning_vertex>\n\ttransformed -= normalize( objectNormal ) * ( uCoverInset * coverWeight );');
  };
  // Без своего ключа three отдал бы этому материалу уже собранную программу
  // обычного материала того же типа (и наоборот) — и onBeforeCompile не сработал бы.
  material.customProgramCacheKey = () => COVER_INSET_PROGRAM_KEY;
}

export class MaterialManager {
  constructor(root) {
    this.root = root;
    this.mode = SHADING_TOON;
    this.wireframe = false;
    this.outlineThickness = 0.004;
    this.gradientSteps = 4;
    this.gradientMap = makeGradientMap(this.gradientSteps);

    /** uuid исходного материала → { original, toon } */
    this.pairs = new Map();
    /** Сетка → исходный материал (или массив) в порядке групп. */
    this.meshOriginals = new Map();
    /** Исходная текстура map для каждого исходного материала (для «как в модели»). */
    this.originalMaps = new Map();

    this.textureLoader = new THREE.TextureLoader();
    /** url → Promise<Texture>; текстуры вариантов грузятся один раз. */
    this.textureCache = new Map();
    /** Имя материала → метка последнего запроса смены текстуры. */
    this.pendingTexture = new Map();
    /** Сетка части тела → { uniform, scale, materials } — утапливание под одеждой. */
    this.coverStates = new Map();

    this.collect();
    this.apply();
  }

  collect() {
    this.root.traverse((obj) => {
      if (!obj.isMesh) return;
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const material of list) {
        if (!this.pairs.has(material.uuid)) {
          const toon = makeToonTwin(material, this.gradientMap);
          this.pairs.set(material.uuid, { original: material, toon });
          this.originalMaps.set(material.uuid, material.map || null);
        }
      }
      this.meshOriginals.set(obj, obj.material);
    });
  }

  /**
   * Готовит сетки к утапливанию: каждой — свои копии материалов (PBR и toon)
   * со встроенным сдвигом. Повторный вызов для той же сетки ничего не делает.
   * Копии регистрируются как обычные пары, поэтому режимы, каркас, толщина контура
   * и варианты текстур (поиск по имени материала) работают с ними как с прочими.
   */
  enableCoverInset(meshes) {
    let changed = false;
    for (const mesh of meshes) {
      if (!mesh.isMesh || this.coverStates.has(mesh)) continue;
      const source = this.meshOriginals.get(mesh);
      if (!source) continue;

      // Глубина задаётся в метрах мира, а сдвигается в локальных единицах сетки.
      mesh.updateWorldMatrix(true, false);
      const scale = mesh.matrixWorld.getMaxScaleOnAxis() || 1;
      const uniform = { value: 0 };
      const own = [];

      const copy = (material) => {
        const original = material.clone();
        original.name = material.name;
        installCoverInset(original, uniform);
        const toon = makeToonTwin(original, this.gradientMap);
        installCoverInset(toon, uniform);
        this.pairs.set(original.uuid, { original, toon });
        // «Как в модели» — текстура исходного материала из glTF, а не текущая.
        const modelMap = this.originalMaps.has(material.uuid) ? this.originalMaps.get(material.uuid) : material.map;
        this.originalMaps.set(original.uuid, modelMap || null);
        own.push(original, toon);
        return original;
      };

      this.meshOriginals.set(mesh, Array.isArray(source) ? source.map(copy) : copy(source));
      this.coverStates.set(mesh, { uniform, scale, materials: own });
      changed = true;
    }
    if (changed) this.apply();
  }

  /**
   * Глубина утапливания сетки в метрах (0 — не утоплена). У утопленной сетки
   * контур выключен: OutlineEffect строит обводку по неутопленной форме,
   * и она проступила бы сквозь ткань.
   */
  setCoverInset(mesh, depth) {
    const state = this.coverStates.get(mesh);
    if (!state) return false;
    const inset = depth > 0 ? depth : 0;
    state.uniform.value = inset / state.scale;
    for (const material of state.materials) {
      material.userData.outlineParameters = Object.assign(material.userData.outlineParameters || {}, {
        visible: inset === 0
      });
    }
    return true;
  }

  /** Текущая глубина утапливания сетки в метрах (для отладки и проверок). */
  coverInsetOf(mesh) {
    const state = this.coverStates.get(mesh);
    return state ? state.uniform.value * state.scale : 0;
  }

  /** Все материалы обоих наборов — для массовых правок. */
  *allMaterials() {
    for (const pair of this.pairs.values()) {
      yield pair.original;
      yield pair.toon;
    }
  }

  /** Расставляет на сетках материалы текущего режима и общие настройки. */
  apply() {
    const pick = (material) => {
      const pair = this.pairs.get(material.uuid);
      return this.mode === SHADING_TOON ? pair.toon : pair.original;
    };
    for (const [mesh, original] of this.meshOriginals) {
      mesh.material = Array.isArray(original) ? original.map(pick) : pick(original);
      // Тень модели на саму себя — только в PBR: в toon-режиме она дробит
      // чистые ступени света на «грязные» пятна.
      mesh.receiveShadow = this.mode === SHADING_PBR;
    }
    for (const material of this.allMaterials()) {
      material.wireframe = this.wireframe;
      // OutlineEffect читает эти параметры у исходного (для эффекта) материала сетки.
      material.userData.outlineParameters = Object.assign(material.userData.outlineParameters || {}, {
        thickness: this.outlineThickness
      });
      material.needsUpdate = true;
    }
  }

  setMode(mode) {
    this.mode = mode === SHADING_PBR ? SHADING_PBR : SHADING_TOON;
    this.apply();
  }

  setWireframe(on) {
    this.wireframe = !!on;
    this.apply();
  }

  setOutlineThickness(value) {
    this.outlineThickness = value;
    for (const material of this.allMaterials()) {
      material.userData.outlineParameters = Object.assign(material.userData.outlineParameters || {}, {
        thickness: value
      });
    }
  }

  setGradientSteps(steps) {
    this.gradientSteps = steps === 3 ? 3 : 4;
    const old = this.gradientMap;
    this.gradientMap = makeGradientMap(this.gradientSteps);
    for (const pair of this.pairs.values()) {
      pair.toon.gradientMap = this.gradientMap;
      pair.toon.needsUpdate = true;
    }
    old.dispose();
  }

  /** Исходные материалы с данным именем (имя материала в glTF). */
  findByName(name) {
    const found = [];
    for (const pair of this.pairs.values()) {
      if (pair.original.name === name) found.push(pair);
    }
    return found;
  }

  hasMaterial(name) {
    return this.findByName(name).length > 0;
  }

  loadTexture(url) {
    if (!this.textureCache.has(url)) {
      const promise = this.textureLoader.loadAsync(url).then((texture) => {
        // Так же, как текстуры внутри glTF: без переворота, цвет в sRGB.
        texture.flipY = false;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        texture.anisotropy = 4;
        texture.needsUpdate = true;
        return texture;
      });
      // Неудачную загрузку из кэша убираем, чтобы можно было попробовать снова.
      promise.catch(() => this.textureCache.delete(url));
      this.textureCache.set(url, promise);
    }
    return this.textureCache.get(url);
  }

  /**
   * Ставит текстуру url на материал(ы) с именем materialName.
   * url === null — вернуть текстуру, бывшую в модели.
   * Возвращает Promise<boolean>: true, если хоть один материал найден.
   */
  async setMaterialTexture(materialName, url) {
    const pairs = this.findByName(materialName);
    if (pairs.length === 0) {
      console.warn(`[materials] Материал «${materialName}» не найден в модели — текстура не применена`);
      return false;
    }
    // Если пользователь быстро щёлкает варианты, побеждает последний запрос,
    // а не тот, чья текстура загрузилась позже.
    const token = {};
    this.pendingTexture.set(materialName, token);
    const texture = url === null ? null : await this.loadTexture(url);
    if (this.pendingTexture.get(materialName) !== token) return true;
    for (const pair of pairs) {
      const map = url === null ? this.originalMaps.get(pair.original.uuid) : texture;
      pair.original.map = map;
      pair.toon.map = map;
      pair.original.needsUpdate = true;
      pair.toon.needsUpdate = true;
    }
    return true;
  }
}
