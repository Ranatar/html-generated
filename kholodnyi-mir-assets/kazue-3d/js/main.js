// Точка входа просмотрщика: загрузка манифеста и модели, сборка сцены,
// гардероба, поз, выражений и панели. Здесь же — связки между ними:
// блокировка поз вещами, реквизит и выражение, которые приносит поза.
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
import { ExpressionController } from './expressions.js';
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

/** «Реквизит: надет …; снят …» — для сообщений о смене позы и комплекта. */
function describeProps(wardrobe, report) {
  const added = report.added.filter((id) => wardrobe.isProp(id));
  const removed = report.removed.filter((id) => wardrobe.isProp(id));
  const parts = [];
  if (added.length) parts.push('надет ' + added.map((id) => '«' + wardrobe.nameOf(id) + '»').join(', '));
  if (removed.length) parts.push('снят ' + removed.map((id) => '«' + wardrobe.nameOf(id) + '»').join(', '));
  return parts.length ? 'Реквизит: ' + parts.join('; ') : '';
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
  const expressions = new ExpressionController(manifest, materials, resolveUrl);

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

  // Начальный комплект (с реквизитом начальной позы).
  const startPose = poses.pose(poses.currentId);
  const defaultOutfit = manifest.defaultOutfit || (wardrobe.outfits[0] && wardrobe.outfits[0].id);
  const outfitReady = defaultOutfit
    ? wardrobe.applyOutfit(defaultOutfit, startPose)
    : Promise.resolve(startPose ? wardrobe.syncPose(startPose.id, startPose.props) : wardrobe.updateVisibility());
  // Начальное выражение — defaultExpression; у начальной позы оно приоритетнее
  // её собственного expression: манифест явно задаёт, с каким лицом открываться.
  const expressionReady = expressions.defaultId ? expressions.set(expressions.defaultId) : Promise.resolve();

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

  /**
   * Переход в позу со всем, что она приносит: реквизит (неподходящий снимается,
   * её props надеваются) и выражение. Проверку блокировки делает вызывающий.
   * Возвращает отчёт гардероба о реквизите.
   */
  const enterPose = (id) => {
    if (!poses.setPose(id)) return wardrobe.newReport();
    const pose = poses.pose(id);
    const report = wardrobe.syncPose(id, pose.props);
    if (pose.expression) {
      expressions.set(pose.expression).catch((err) => {
        console.error(err);
        setStatus(err.message, 'error');
      });
    }
    return report;
  };

  const actions = {
    toggleGarment: guard((id) => {
      // Вещь (и реквизит), которая не допускает текущую позу, не надеваем — объясняем почему.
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
      // Реквизит текущей позы надевается вместе с комплектом (CONTRACT.md, «Реквизит»).
      const report = await wardrobe.applyOutfit(id, poses.pose(poses.currentId));
      let message = 'Комплект: ' + (outfit ? outfit.name : id);
      // Если комплект не допускает текущую позу — переходим в подходящую
      // (вместе с её реквизитом и выражением).
      const blockers = wardrobe.poseBlockers(poses.currentId);
      let poseReport = null;
      if (blockers.length > 0) {
        const from = poses.currentId;
        const to = fittingPose(wardrobe.equipped);
        if (to) {
          poseReport = enterPose(to);
          message += `. Поза «${poseName(from)}» к нему не подходит — ${blockersText(blockers)}; `
            + `поза сменена на «${poseName(to)}»`;
        }
      }
      const props = describeProps(wardrobe, {
        added: report.added.concat(poseReport ? poseReport.added : []),
        removed: report.removed.concat(poseReport ? poseReport.removed : [])
      });
      setStatus(message + (props ? '. ' + props : ''));
    }),
    setVariant: guard((garmentId, variantId) => wardrobe.setVariant(garmentId, variantId)),
    setPose: guard((id) => {
      const blockers = wardrobe.poseBlockers(id);
      if (blockers.length > 0) {
        setStatus(`Поза «${poseName(id)}» не подходит к надетому: ${blockersText(blockers)}.`, 'error');
        return;
      }
      const report = enterPose(id);
      const props = describeProps(wardrobe, report);
      if (props) setStatus(props);
    }),
    setExpression: guard((id) => expressions.set(id)),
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

  ui = buildPanel({ manifest, wardrobe, poses, expressions, lightPresets: LIGHT_PRESETS, actions, initial });
  wardrobe.onChange(() => ui.refresh());
  expressions.onChange(() => ui.refresh());

  stage.start();
  hideLoading();

  for (const job of [outfitReady, expressionReady]) {
    try {
      await job;
    } catch (err) {
      console.error(err);
      setStatus(err.message, 'error');
    }
  }
  ui.refresh();

  // Ручка для отладки из консоли браузера; actions — те же действия, что у панели.
  window.kazueViewer = { THREE, stage, manifest, gltf, materials, wardrobe, poses, expressions, actions, skeletonHelper, ready: true };
}

main().catch((err) => {
  console.error(err);
  showFatal('Ошибка загрузки', err.message || String(err), err.hint || (err.cause ? String(err.cause) : null));
});
