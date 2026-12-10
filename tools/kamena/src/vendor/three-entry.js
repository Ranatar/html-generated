// Вход сборки библиотеки Three.js r128 (MIT, © 2010–2021 three.js authors; см. three-LICENSE).
// Отдельный минифицированный файл: в kamena.html он встраивается вторым <script>, в site/ лежит как three.js.
// Берутся только нужные Витрине классы — остальное отсекает сборщик.
export {
  WebGLRenderer, Scene, PerspectiveCamera, Group, Mesh, Object3D, Color, Vector3, Vector4, Matrix4, Quaternion, Euler,
  BoxGeometry, SphereGeometry, CylinderGeometry, TorusGeometry, LatheGeometry, PlaneGeometry, CircleGeometry, ExtrudeGeometry, Shape, Vector2,
  MeshStandardMaterial, MeshBasicMaterial, ShaderMaterial, DirectionalLight, AmbientLight, PMREMGenerator, CanvasTexture,
  BackSide, DoubleSide, FrontSide, PCFSoftShadowMap, ACESFilmicToneMapping, sRGBEncoding, RepeatWrapping, REVISION,
} from 'three';
export { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
