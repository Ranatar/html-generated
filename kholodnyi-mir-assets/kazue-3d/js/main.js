// Точка входа просмотрщика: загрузка манифеста и модели, сборка сцены,
// гардероба, поз и панели.
//
// Манифест по умолчанию — outfits.json рядом с index.html. Другой можно
// указать параметром адреса: index.html?manifest=путь/к/outfits.json
// (пути внутри манифеста считаются от его собственного расположения).

import * as THREE from '../vendor/three/build/three.module.js';
import { GLTFLoader } from '../vendor/three/examples/jsm/loaders/GLTFLoader.js';
import { createStage, LIGHT_PRESETS } from './scene.js';
import { MaterialManager, SHADING_TOON } from './materials.js';
import { Wardrobe } from './wardrobe.js';
import { PoseController } from './poses.js';
import { buildPanel, showLoading, setLoadingProgress, hideLoading, showFatal, setStatus } from './ui.js';

const DEFAULT_MANIFEST = 'outfits.json';

// Модули запустились — запасное сообщение из index.html больше не нужно.
const bootWarning = document.getElementById('boot-warning');
if (bootWarning) bootWarning.remove();

/** Подсказка, как запустить сервер; общая для file:// и сетевых ошибок. */
const SERVER_HINT = [
  'Windows: двойной щелчок по serve.bat в папке просмотрщика.',
  'Или в консоли из этой папки: python serve.py  (либо: node serve.mjs).',
  'Затем откройте http://localhost:8000/'
];

function webglAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!canvas.getContext('webgl2');
  } catch (err) {
    return false;
  }
}

/** Читает и разбирает манифест с понятными сообщениями об ошибках. */
async function loadManifest(url) {
  let response;
  try {
    response = await fetch(url, { cache: 'no-cache' });
  } catch (err) {
    throw Object.assign(new Error('Не удалось запросить манифест: ' + url), { hint: SERVER_HINT, cause: err });
  }
  if (!response.ok) {
    const hint = response.status === 404
      ? ['Файла манифеста нет на сервере. Если модель ещё не готова, outfits.json мог пока не появиться.',
        'Другой манифест можно открыть так: index.html?manifest=путь/к/outfits.json']
      : null;
    throw Object.assign(new Error(`Манифест ${url}: ответ сервера ${response.status} ${response.statusText}`), { hint });
  }
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    throw Object.assign(new Error('Манифест не разобран как JSON: ' + err.message), { hint: [url] });
  }
}

/** Загружает glTF, показывая ход загрузки. */
function loadModel(url) {
  const manager = new THREE.LoadingManager();
  manager.onProgress = (itemUrl, loaded, total) => {
    // Учитываются все файлы: .gltf, .bin, текстуры.
    setLoadingProgress(total > 0 ? loaded / total : null, `Модель: загружено файлов ${loaded} из ${total}`);
  };
  const loader = new GLTFLoader(manager);
  return new Promise((resolve, reject) => {
    loader.load(url, resolve, (event) => {
      if (event.lengthComputable) setLoadingProgress(event.loaded / event.total, 'Модель: ' + Math.round(event.loaded / 1024) + ' КБ');
      else setLoadingProgress(null);
    }, (err) => {
      const error = new Error('Модель не загрузилась: ' + url + (err && err.message ? ' — ' + err.message : ''));
      error.cause = err;
      reject(error);
    });
  });
}

/** Готовит загруженную сцену glTF к показу. */
function prepareModel(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = false;  // тени на toon-материалах дают «грязь»; тень только на полу
      // Ограничивающая сфера SkinnedMesh считается в позе привязки и в другой позе
      // может врать — без отсечения надёжнее, сеток у персонажа немного.
      if (obj.isSkinnedMesh) obj.frustumCulled = false;
    }
  });
}

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Сообщение о результате надевания/снятия для строки состояния. */
function describeReport(wardrobe, report) {
  if (!report.ok) return [report.reason || 'Не удалось', 'error'];
  const parts = [];
  if (report.added.length) parts.push('Надето: ' + report.added.map((id) => wardrobe.nameOf(id)).join(', '));
  if (report.removed.length) parts.push('Снято: ' + report.removed.map((id) => wardrobe.nameOf(id)).join(', '));
  return [parts.join('. '), 'info'];
}

async function main() {
  if (location.protocol === 'file:') {
    showFatal('Нужен локальный сервер',
      'Страница открыта прямо с диска (file://). Так браузер не загружает модули и файлы модели.',
      SERVER_HINT);
    return;
  }
  if (!webglAvailable()) {
    showFatal('WebGL 2 недоступен',
      'Браузер или видеодрайвер не дают WebGL 2. Проверьте, что аппаратное ускорение включено в настройках браузера.',
      ['Firefox: about:support → раздел «Графика».', 'Chrome: chrome://gpu']);
    return;
  }

  const params = new URLSearchParams(location.search);
  const manifestUrl = new URL(params.get('manifest') || DEFAULT_MANIFEST, location.href).href;
  // Пути из манифеста — относительно самого манифеста.
  const resolveUrl = (path) => new URL(path, manifestUrl).href;

  showLoading('Чтение манифеста…');
  setLoadingProgress(null);
  const manifest = await loadManifest(manifestUrl);
  if (!manifest.model) throw new Error('В манифесте нет поля "model" (путь к .gltf)');

  showLoading('Загрузка модели…');
  const gltf = await loadModel(resolveUrl(manifest.model));
  const root = gltf.scene;
  prepareModel(root);

  // --- Сцена -----------------------------------------------------------------
  const stage = createStage(document.getElementById('viewport'));
  const initial = {
    shading: SHADING_TOON,
    steps: 4,
    outline: true,
    outlineThickness: 0.004,
    grid: true,
    light: LIGHT_PRESETS[0].id
  };
  stage.setLightPreset(initial.light);

  const materials = new MaterialManager(root);
  materials.setOutlineThickness(initial.outlineThickness);

  const wardrobe = new Wardrobe(manifest, root, materials, resolveUrl);
  const poses = new PoseController(root, gltf.animations || [], manifest.poses);

  // Показ скелета: SkeletonHelper сам собирает все кости внутри корня.
  let skinned = null;
  root.traverse((obj) => { if (!skinned && obj.isSkinnedMesh) skinned = obj; });
  const skeletonHelper = new THREE.SkeletonHelper(root);
  skeletonHelper.visible = false;
  stage.scene.add(skeletonHelper);
  if (!skinned) console.warn('[main] В модели нет SkinnedMesh — позы и скелет работать не будут');

  stage.setModel(root);

  // Начальная поза — сразу, без перехода; от неё считается габарит для камеры.
  // Позы без опоры (плавание) — без пола.
  poses.onChange((pose) => stage.setGroundVisible(!pose || pose.floor));
  const defaultPose = manifest.defaultPose || (poses.poses.find((p) => p.available) || {}).id;
  if (defaultPose) poses.setPose(defaultPose, true);

  // Начальный комплект.
  const defaultOutfit = manifest.defaultOutfit || (wardrobe.outfits[0] && wardrobe.outfits[0].id);
  const outfitReady = defaultOutfit
    ? wardrobe.applyOutfit(defaultOutfit)
    : Promise.resolve(wardrobe.updateVisibility());

  stage.measureModel();
  stage.setView('full', true);
  stage.onFrame((dt) => poses.update(dt));

  // --- Панель -----------------------------------------------------------------
  let ui = null;
  const guard = (fn) => async (...args) => {
    try {
      await fn(...args);
    } catch (err) {
      console.error(err);
      setStatus(err.message || String(err), 'error');
    } finally {
      if (ui) ui.refresh();
    }
  };

  const poseName = (id) => {
    const p = poses.poses.find((x) => x.id === id);
    return p ? p.name : id;
  };
  const blockersText = (blockers) => blockers.map((b) => `«${b.name}» (${b.note})`).join(', ');

  /** Первая доступная поза для набора вещей: предпочтительно поза по умолчанию. */
  const fittingPose = (ids) => {
    const order = [manifest.defaultPose].concat(poses.poses.map((p) => p.id));
    return order.find((pid) => pid && poses.actions.has(pid) && wardrobe.poseBlockers(pid, ids).length === 0) || null;
  };

  const actions = {
    toggleGarment: guard((id) => {
      // Вещь, которая не допускает текущую позу, не надеваем — объясняем почему.
      if (!wardrobe.isEquipped(id) && !wardrobe.allowsPose(id, poses.currentId)) {
        setStatus(`«${wardrobe.nameOf(id)}» не надевается в позе «${poseName(poses.currentId)}»: `
          + wardrobe.poseNote(id, poses.currentId) + '. Смените позу.', 'error');
        return;
      }
      setStatus(...describeReport(wardrobe, wardrobe.toggle(id)));
    }),
    clearSlot: guard((slotId) => setStatus(...describeReport(wardrobe, wardrobe.clearSlot(slotId)))),
    applyOutfit: guard(async (id) => {
      const outfit = wardrobe.outfits.find((o) => o.id === id);
      await wardrobe.applyOutfit(id);
      let message = 'Комплект: ' + (outfit ? outfit.name : id);
      // Если комплект не допускает текущую позу — переходим в подходящую.
      const blockers = wardrobe.poseBlockers(poses.currentId);
      if (blockers.length > 0) {
        const from = poses.currentId;
        const to = fittingPose(wardrobe.equipped);
        if (to) {
          poses.setPose(to);
          message += `. Поза «${poseName(from)}» к нему не подходит — ${blockersText(blockers)}; `
            + `поза сменена на «${poseName(to)}»`;
        }
      }
      setStatus(message);
    }),
    setVariant: guard((garmentId, variantId) => wardrobe.setVariant(garmentId, variantId)),
    setPose: guard((id) => {
      const blockers = wardrobe.poseBlockers(id);
      if (blockers.length > 0) {
        setStatus(`Поза «${poseName(id)}» не подходит к надетому: ${blockersText(blockers)}.`, 'error');
        return;
      }
      poses.setPose(id);
    }),
    setShading: guard((mode) => materials.setMode(mode)),
    setSteps: guard((n) => materials.setGradientSteps(n)),
    setOutline: guard((on) => stage.setOutlineEnabled(on)),
    setOutlineThickness: (value) => materials.setOutlineThickness(value),
    setWireframe: guard((on) => materials.setWireframe(on)),
    setSkeleton: (on) => { skeletonHelper.visible = on; },
    setAutoRotate: (on) => stage.setAutoRotate(on),
    setGrid: (on) => stage.setGridVisible(on),
    setLight: guard((id) => stage.setLightPreset(id)),
    setView: (id) => stage.setView(id),
    screenshot: guard(async () => {
      const blob = await stage.screenshot();
      downloadBlob(blob, `kazue_${timestamp()}.png`);
      setStatus('Снимок сохранён');
    })
  };

  ui = buildPanel({ manifest, wardrobe, poses, lightPresets: LIGHT_PRESETS, actions, initial });
  wardrobe.onChange(() => ui.refresh());

  stage.start();
  hideLoading();

  try {
    await outfitReady;
  } catch (err) {
    console.error(err);
    setStatus(err.message, 'error');
  }
  ui.refresh();

  // Ручка для отладки из консоли браузера.
  window.kazueViewer = { THREE, stage, manifest, gltf, materials, wardrobe, poses, skeletonHelper, ready: true };
}

main().catch((err) => {
  console.error(err);
  showFatal('Ошибка загрузки', err.message || String(err), err.hint || (err.cause ? String(err.cause) : null));
});
