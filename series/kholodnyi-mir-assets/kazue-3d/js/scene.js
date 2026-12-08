// Сцена: рендерер, камера, управление орбитой, свет и фон по пресетам,
// пол с тенью и сеткой, контур (OutlineEffect), ракурсы камеры и снимок экрана.

import * as THREE from '../vendor/three/build/three.module.js';
import { OrbitControls } from '../vendor/three/examples/jsm/controls/OrbitControls.js';
import { OutlineEffect } from '../vendor/three/examples/jsm/effects/OutlineEffect.js';
import { RoomEnvironment } from '../vendor/three/examples/jsm/environments/RoomEnvironment.js';

// Рост по контракту; используется, если габарит модели посчитать не удалось.
const FALLBACK_HEIGHT = 1.58;

// Длительность плавного перелёта камеры между ракурсами, секунды.
const CAMERA_FLIGHT_TIME = 0.6;

// ---------------------------------------------------------------------------
// Пресеты освещения. Цвета — sRGB-строки; three переводит их в линейное
// пространство сам (ColorManagement включён по умолчанию).
//
// Изображение проходит тонокоррекцию AgX (как в Blender по умолчанию): тёмные
// цвета остаются тёмными, яркие — без выжигания. Свет неба (hemisphere) держим
// слабым: в toon-режиме он один освещает теневую сторону, и при большой силе
// осветлял чёрные волосы до серо-сиреневых.
// environment — сила отражений окружения (работает только в режиме PBR).
// ---------------------------------------------------------------------------
export const LIGHT_PRESETS = [
  {
    id: 'day',
    name: 'День на площадке',
    note: 'рассеянное небо, солнце спереди-сбоку',
    background: ['#b9c6cf', '#e6dcc6'],      // сверху вниз: бледное небо → пыльный бетон
    grid: ['#7d8794', '#a3a9a8'],
    hemisphere: { sky: '#dfe8f0', ground: '#8a7a62', intensity: 0.75 },
    lights: [
      { type: 'directional', color: '#fff3e0', intensity: 3.2, position: [2.0, 4.0, 3.0], shadow: true },
      { type: 'directional', color: '#c8d6e8', intensity: 0.8, position: [-3.0, 2.0, -2.0] }
    ],
    environment: 0.55,
    exposure: 1.15
  },
  {
    id: 'canteen',
    name: 'Ночная столовая',
    note: 'тёплая лампа сверху, тёмные углы',
    background: ['#15120f', '#3a2c20'],
    grid: ['#5a4632', '#3a2e24'],
    hemisphere: { sky: '#2a3348', ground: '#1a120c', intensity: 0.25 },
    lights: [
      // Лампа под абажуром над головой.
      { type: 'spot', color: '#ffc27a', intensity: 4.5, position: [0.15, 2.55, 0.35],
        target: [0, 0.9, 0], angle: 0.75, penumbra: 0.55, decay: 2, distance: 8, shadow: true },
      // Слабый холодный отсвет окна.
      { type: 'directional', color: '#6f86b0', intensity: 0.45, position: [-3.0, 1.5, 2.0] }
    ],
    environment: 0.12,
    exposure: 1.25
  },
  {
    id: 'launch',
    name: 'Диспетчерская при пуске',
    note: 'оранжевый контровой свет, холодный пульт спереди',
    background: ['#0b1018', '#3b1f12'],
    grid: ['#6b3a1e', '#2a2f3a'],
    hemisphere: { sky: '#1c2636', ground: '#0d0a08', intensity: 0.30 },
    lights: [
      // Зарево пуска за спиной — контровой.
      { type: 'directional', color: '#ff8a2a', intensity: 4.2, position: [0.6, 2.2, -3.5], shadow: true },
      { type: 'directional', color: '#ff6a1a', intensity: 1.4, position: [-2.5, 1.0, -2.5] },
      // Свечение пульта спереди-снизу.
      { type: 'directional', color: '#7fa6c9', intensity: 1.1, position: [0.0, 0.6, 3.0] }
    ],
    environment: 0.15,
    exposure: 1.2
  }
];

/**
 * Создаёт сцену и всё, что к ней относится, внутри контейнера.
 * Возвращает объект с методами управления (см. конец функции).
 */
export function createStage(container) {
  // --- Рендерер ------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();

  // Окружение для отражений в режиме PBR: «комната» с источниками света,
  // заранее свёрнутая в карту PMREM. Toon-материалы его не используют.
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(30, container.clientWidth / container.clientHeight, 0.05, 100);
  camera.position.set(0, 1.0, 4.2);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.8, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.3;
  controls.maxDistance = 12;
  controls.autoRotateSpeed = 1.5;
  controls.update();

  // --- Контур ----------------------------------------------------------------
  // Толщину OutlineEffect читает из material.userData.outlineParameters каждого
  // материала — это делает materials.js; здесь только сам эффект.
  // Цвет контура OutlineEffect задаётся в линейном пространстве: прежние
  // (0.08, 0.07, 0.1) на экране давали серо-сиреневый (79, 74, 89) и закрашивали
  // волосы — у каждой пряди свой контур. Эти значения дают тёмную линию ≈ (26, 22, 30).
  const outline = new OutlineEffect(renderer, {
    defaultThickness: 0.004,
    defaultColor: [0.010, 0.008, 0.013],
    defaultAlpha: 1.0
  });
  let outlineEnabled = true;

  // --- Пол: принимающая тень плоскость и сетка --------------------------------
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(20, 20),
    new THREE.ShadowMaterial({ opacity: 0.28 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.name = '__ground';
  // Полу контур не нужен.
  ground.material.userData.outlineParameters = { visible: false };
  scene.add(ground);

  let grid = null;
  let gridVisible = true;
  // Пол (тень и сетка) скрывается в позах без опоры — например, в плавании.
  let groundVisible = true;

  function rebuildGrid(colors) {
    if (grid) {
      scene.remove(grid);
      grid.geometry.dispose();
      grid.material.dispose();
    }
    grid = new THREE.GridHelper(6, 24, colors[0], colors[1]);
    grid.material.transparent = true;
    grid.material.opacity = 0.55;
    grid.material.depthWrite = false;
    grid.position.y = 0.0005;  // чуть выше тени, чтобы не мерцало
    grid.visible = gridVisible && groundVisible;
    scene.add(grid);
  }

  // --- Свет ----------------------------------------------------------------
  const lightRig = new THREE.Group();
  lightRig.name = '__lights';
  scene.add(lightRig);
  let currentPresetId = null;
  let backgroundTexture = null;

  function makeGradientTexture(top, bottom) {
    // Фон — вертикальный градиент на маленьком холсте (создаётся в памяти).
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, top);
    gradient.addColorStop(1, bottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function disposeLightRig() {
    for (const light of lightRig.children.slice()) {
      if (light.shadow && light.shadow.map) light.shadow.map.dispose();
      if (light.target && light.target.parent) light.target.parent.remove(light.target);
      lightRig.remove(light);
      if (light.dispose) light.dispose();
    }
  }

  function setLightPreset(id) {
    const preset = LIGHT_PRESETS.find((p) => p.id === id) || LIGHT_PRESETS[0];
    disposeLightRig();

    const hemi = new THREE.HemisphereLight(preset.hemisphere.sky, preset.hemisphere.ground, preset.hemisphere.intensity);
    lightRig.add(hemi);

    for (const spec of preset.lights) {
      let light;
      if (spec.type === 'spot') {
        light = new THREE.SpotLight(spec.color, spec.intensity, spec.distance, spec.angle, spec.penumbra, spec.decay);
      } else {
        light = new THREE.DirectionalLight(spec.color, spec.intensity);
      }
      light.position.fromArray(spec.position);
      const targetPos = spec.target || [0, 0.8, 0];
      light.target.position.fromArray(targetPos);
      lightRig.add(light.target);

      if (spec.shadow) {
        light.castShadow = true;
        light.shadow.mapSize.set(2048, 2048);
        light.shadow.bias = -0.0005;
        light.shadow.normalBias = 0.02;
        if (light.isDirectionalLight) {
          const cam = light.shadow.camera;
          cam.left = -1.5; cam.right = 1.5; cam.top = 2.2; cam.bottom = -1.0;
          cam.near = 0.1; cam.far = 12;
          cam.updateProjectionMatrix();
        }
      }
      lightRig.add(light);
    }

    if (backgroundTexture) backgroundTexture.dispose();
    backgroundTexture = makeGradientTexture(preset.background[0], preset.background[1]);
    scene.background = backgroundTexture;
    renderer.toneMappingExposure = preset.exposure;
    scene.environmentIntensity = preset.environment !== undefined ? preset.environment : 0.5;
    rebuildGrid(preset.grid);
    currentPresetId = preset.id;
    return preset;
  }

  // --- Модель и ракурсы -------------------------------------------------------
  let modelRoot = null;
  // Габарит модели в позе по умолчанию: высота и центр по X/Z.
  const frame = { height: FALLBACK_HEIGHT, center: new THREE.Vector3(0, FALLBACK_HEIGHT / 2, 0) };

  function setModel(root) {
    modelRoot = root;
    scene.add(root);
    measureModel();
  }

  /** Пересчитывает габарит модели (по видимым сеткам с учётом скиннинга). */
  function measureModel() {
    if (!modelRoot) return;
    modelRoot.updateMatrixWorld(true);
    const box = new THREE.Box3();
    const meshBox = new THREE.Box3();
    modelRoot.traverseVisible((obj) => {
      if (!obj.isMesh) return;
      if (obj.isSkinnedMesh) {
        // computeBoundingBox у SkinnedMesh учитывает текущую позу костей.
        obj.computeBoundingBox();
        meshBox.copy(obj.boundingBox).applyMatrix4(obj.matrixWorld);
      } else {
        meshBox.setFromObject(obj);
      }
      box.union(meshBox);
    });
    const size = box.getSize(new THREE.Vector3());
    if (box.isEmpty() || !(size.y > 0.3 && size.y < 5)) {
      console.warn('[scene] Габарит модели не похож на человека, беру рост по контракту', size);
      frame.height = FALLBACK_HEIGHT;
      frame.center.set(0, FALLBACK_HEIGHT / 2, 0);
    } else {
      frame.height = box.max.y;  // ступни на y = 0, поэтому высота — верх габарита
      box.getCenter(frame.center);
    }
  }

  /** Положения камеры для ракурсов; всё в долях роста. */
  function viewFor(id) {
    const h = frame.height;
    const cx = frame.center.x;
    const cz = frame.center.z;
    const halfFov = THREE.MathUtils.degToRad(camera.fov / 2);
    // Дистанция, при которой весь рост с запасом помещается по вертикали.
    const fullDist = (h * 0.62) / Math.tan(halfFov);
    const midY = h * 0.52;
    switch (id) {
      case 'portrait': {
        const faceY = h * 0.925;
        const dist = (h * 0.19) / Math.tan(halfFov);
        return { target: [cx, faceY, cz], position: [cx + dist * 0.18, faceY + 0.02, cz + dist] };
      }
      case 'side':
        return { target: [cx, midY, cz], position: [cx + fullDist, midY + 0.05, cz] };
      case 'back':
        return { target: [cx, midY, cz], position: [cx, midY + 0.1, cz - fullDist] };
      case 'full':
      default:
        return { target: [cx, midY, cz], position: [cx + fullDist * 0.12, midY + 0.12, cz + fullDist] };
    }
  }

  // Состояние перелёта камеры.
  let flight = null;

  function setView(id, instant) {
    const view = viewFor(id);
    const toTarget = new THREE.Vector3().fromArray(view.target);
    const toPos = new THREE.Vector3().fromArray(view.position);
    if (instant) {
      controls.target.copy(toTarget);
      camera.position.copy(toPos);
      controls.update();
      flight = null;
      return;
    }
    flight = {
      t: 0,
      fromTarget: controls.target.clone(),
      fromPos: camera.position.clone(),
      toTarget,
      toPos
    };
  }

  function updateFlight(dt) {
    if (!flight) return;
    flight.t = Math.min(1, flight.t + dt / CAMERA_FLIGHT_TIME);
    // Плавный разгон и торможение.
    const k = flight.t * flight.t * (3 - 2 * flight.t);
    controls.target.lerpVectors(flight.fromTarget, flight.toTarget, k);
    camera.position.lerpVectors(flight.fromPos, flight.toPos, k);
    if (flight.t >= 1) flight = null;
  }

  // Пользователь взялся за мышь — перелёт прерываем, чтобы не спорить с ним.
  controls.addEventListener('start', () => { flight = null; });

  // --- Отрисовка ---------------------------------------------------------------
  function render() {
    if (outlineEnabled) outline.render(scene, camera);
    else renderer.render(scene, camera);
  }

  const clock = new THREE.Clock();
  const frameCallbacks = [];

  function onFrame(callback) {
    frameCallbacks.push(callback);
  }

  function loop() {
    const dt = Math.min(clock.getDelta(), 0.1);
    for (const callback of frameCallbacks) callback(dt);
    updateFlight(dt);
    controls.update(dt);
    render();
  }

  function start() {
    renderer.setAnimationLoop(loop);
  }

  function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w === 0 || h === 0) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  window.addEventListener('resize', resize);
  // Область холста меняется и при сворачивании панели — следим за самим контейнером.
  if (typeof ResizeObserver === 'function') new ResizeObserver(resize).observe(container);

  /**
   * Снимок экрана. Буфер кадра не сохраняется между кадрами (preserveDrawingBuffer
   * выключен ради скорости), поэтому рисуем кадр и сразу же читаем холст —
   * в пределах одной задачи браузер его ещё не очистил.
   */
  function screenshot() {
    render();
    return new Promise((resolve, reject) => {
      renderer.domElement.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Браузер не отдал изображение холста'));
      }, 'image/png');
    });
  }

  return {
    THREE,
    renderer,
    scene,
    camera,
    controls,
    setModel,
    measureModel,
    setView,
    setLightPreset,
    getLightPreset: () => currentPresetId,
    setOutlineEnabled(on) { outlineEnabled = !!on; },
    isOutlineEnabled: () => outlineEnabled,
    setGridVisible(on) {
      gridVisible = !!on;
      if (grid) grid.visible = gridVisible && groundVisible;
    },
    setGroundVisible(on) {
      groundVisible = !!on;
      ground.visible = groundVisible;
      if (grid) grid.visible = gridVisible && groundVisible;
    },
    setAutoRotate(on) { controls.autoRotate = !!on; },
    onFrame,
    start,
    resize,
    screenshot
  };
}
