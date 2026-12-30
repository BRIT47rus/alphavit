import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createRenderDensity } from './render-density.js';

/**
 * Изометрическая сцена комнаты: ортографическая камера, тёплый свет,
 * OrbitControls с жёсткими лимитами (под пол и за стены не заглянуть).
 * Реальных теней (shadow maps) нет — только мягкие «блоб»-тени в room.js/cat.js.
 */

export const CAMERA_LIMITS = Object.freeze({
  minPolarAngle: 0.74,
  maxPolarAngle: 1.16,
  minAzimuthAngle: 0.16,
  maxAzimuthAngle: 1.26,
  minZoom: 0.8,
  maxZoom: 3.65,
});

const DEFAULT_VIEW = Object.freeze({
  target: [0.15, 1.45, 0.15],
  radius: 19,
  azimuth: 0.68,
  polar: 0.97,
  zoom: 1,
});

// Насколько большой должна быть видимая область, чтобы диорама целиком
// помещалась в свободной зоне между верхним HUD и нижней панелью.
const FIT = Object.freeze({ width: 12.7, height: 10.3 });
// Визуальный центр диорамы смещён вверх относительно target (высокие задние стены):
// сдвигаем окно ортокамеры вдоль её вертикали, чтобы комната стояла ровно в свободной зоне.
const SCENE_VERTICAL_OFFSET = 0.56;

function positionFromSpherical(target, radius, azimuth, polar, out = new THREE.Vector3()) {
  const sinPolar = Math.sin(polar);
  out.set(
    target.x + radius * sinPolar * Math.sin(azimuth),
    target.y + radius * Math.cos(polar),
    target.z + radius * sinPolar * Math.cos(azimuth),
  );
  return out;
}

export function createScene(canvas) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    const wrapped = new Error('WebGL недоступен в этом браузере');
    wrapped.cause = error;
    throw wrapped;
  }

  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  // Корень мира неподвижен. У скрытых локаций много дочерних объектов.
  // Обновляем их матрицы при первом же видимом кадре, в том числе для фото.
  scene.matrixWorldAutoUpdate = false;
  scene.onBeforeRender = () => {
    for (const layer of scene.children) {
      if (layer.visible) layer.updateMatrixWorld();
    }
  };
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.5, 60);
  camera.position.copy(
    positionFromSpherical(new THREE.Vector3(...DEFAULT_VIEW.target), DEFAULT_VIEW.radius, DEFAULT_VIEW.azimuth, DEFAULT_VIEW.polar),
  );

  const controls = new OrbitControls(camera, canvas);
  controls.target.set(...DEFAULT_VIEW.target);
  controls.enableDamping = true;
  controls.dampingFactor = 0.09;
  controls.enablePan = false;
  controls.rotateSpeed = 0.55;
  controls.zoomSpeed = 0.7;
  controls.minZoom = CAMERA_LIMITS.minZoom;
  controls.maxZoom = CAMERA_LIMITS.maxZoom;
  controls.minPolarAngle = CAMERA_LIMITS.minPolarAngle;
  controls.maxPolarAngle = CAMERA_LIMITS.maxPolarAngle;
  controls.minAzimuthAngle = CAMERA_LIMITS.minAzimuthAngle;
  controls.maxAzimuthAngle = CAMERA_LIMITS.maxAzimuthAngle;
  controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_ROTATE };
  controls.update();
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  // Тёплый трёхточечный свет без теней: небо/земля + ключевой + мягкая заливка + холодный контровой.
  const hemi = new THREE.HemisphereLight(0xfff5e4, 0xcf9a7d, 1.55);
  const key = new THREE.DirectionalLight(0xfff0d2, 2.05);
  key.position.set(6.5, 11, 8);
  const fill = new THREE.DirectionalLight(0xffc8b0, 0.7);
  fill.position.set(-7, 5, 5);
  const rim = new THREE.DirectionalLight(0xc2e3ff, 0.42);
  rim.position.set(4, 5, -8);
  scene.add(hemi, key, fill, rim);

  // Экранные отступы под HUD (в пикселях): main.js обновляет их при resize.
  const insets = { top: 0, bottom: 0, normal:true };

  const defaultTarget = new THREE.Vector3(...DEFAULT_VIEW.target);
  const defaultPosition = positionFromSpherical(defaultTarget, DEFAULT_VIEW.radius, DEFAULT_VIEW.azimuth, DEFAULT_VIEW.polar);
  let resetTween = null;
  let trickView = null;
  let framedZoom;

  controls.addEventListener('start', () => {
    resetTween = null;
    trickView = null;
  });

  function applyFrustum() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const freeHeight = Math.max(180, height - insets.top - insets.bottom);
    const freeCenterY = insets.top + freeHeight / 2;
    const shiftY = freeCenterY - height / 2;
    // pxPerUnit — масштаб мира в пикселях; комната вписывается и по ширине, и в свободную высоту.
    const portrait=height>width&&width<=760;
    const sidebar=width>760||height<=560&&!portrait;
    const margin=insets.normal&&sidebar?(width>760?194:149):0;
    const playWidth=Math.max(width*.64,width-margin);
    const topDown=portrait?9.94:11.86;
    const pxPerUnit = Math.max(8,Math.min(freeHeight/(insets.normal?9.12:FIT.height),playWidth/(insets.normal?topDown:FIT.width)));
    const halfHeight = height / (2 * pxPerUnit);
    const halfWidth = (width * halfHeight) / height;
    // HUD offsets are screen distances. An orthographic zoom would multiply
    // them too, putting the kitten behind the bottom dock on narrow phones.
    framedZoom=camera.zoom;
    const hudScale = insets.normal ? framedZoom : 1;
    const verticalShift = (shiftY / pxPerUnit + (insets.normal?.32:SCENE_VERTICAL_OFFSET)) / hudScale;
    const shiftX=margin?(margin>150?42:25)/(pxPerUnit*hudScale):0;

    camera.left = -halfWidth-shiftX;
    camera.right = halfWidth-shiftX;
    camera.top = halfHeight + verticalShift;
    camera.bottom = -halfHeight + verticalShift;
    camera.updateProjectionMatrix();
  }

  let frameCallback = null;
  let firstRender = null;
  let rafId = null;
  let lastTime = 0;
  let running = false;
  let paused = false;
  const density = createRenderDensity();
  const size = new THREE.Vector2();
  let maxRatio = 1.5, adaptive = false;

  function requestDraw() {
    if (running && !document.hidden && rafId === null) rafId = requestAnimationFrame(frame);
  }

  function resize() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    maxRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    adaptive = maxRatio > 1 && window.matchMedia('(pointer: coarse)').matches;
    density.reset();
    const ratio = adaptive ? Math.min(maxRatio, density.cap) : maxRatio;
    if (size.x !== width || size.y !== height || ratio !== renderer.getPixelRatio()) {
      renderer.setDrawingBufferSize(width, height, ratio);
      size.set(width, height);
    }
    applyFrustum();
    requestDraw();
  }

  function setInsets(next = {}) {
    insets.normal=!!next.normal;
    insets.top = Math.max(0, Number(next.top) || 0);
    insets.bottom = Math.max(0, Number(next.bottom) || 0);
    applyFrustum();
    requestDraw();
  }

  /** Плавно возвращает камеру в стартовый ракурс. */
  const offset=new THREE.Vector3(),desired=new THREE.Vector3();
  function trackKitten(p,dt){
    if(resetTween||trickView||!insets.normal||!controls.enabled)return;
    const close=THREE.MathUtils.smoothstep(camera.zoom,1.015,1.96);
    desired.copy(defaultTarget);
    if(close>0){
      const blend=close*.92;
      desired.x+=(p.x-desired.x)*blend;
      desired.z+=(p.z-desired.z)*blend;
      desired.y-=.53*blend;
    }
    offset.subVectors(desired,controls.target);
    if(offset.lengthSq()<1e-8)return;
    offset.multiplyScalar(1-Math.exp(-dt*5.25));controls.target.add(offset);camera.position.add(offset);
    camera.updateMatrixWorld()
  }
  function zoomBy(factor){
    trickView=null;
    resetTween=null;
    camera.zoom=THREE.MathUtils.clamp(camera.zoom*factor,controls.minZoom,2.38);
    camera.updateProjectionMatrix();controls.update()
  }
  // Only an explicitly selected trick gets a close-up. The child can still
  // rotate or zoom, in which case that new framing takes precedence.
  function focusTrick(at,clip){
    trickView={toTarget:controls.target.clone(),toPosition:camera.position.clone(),toZoom:camera.zoom};
    const target=at.clone();
    const portrait=window.innerWidth<=760&&window.innerHeight>window.innerWidth;
    target.y+=portrait?.68:.99;
    // Three-quarter view keeps the ball to the side of the muzzle.
    const angle=clip==='Catch'?.18:.68;
    resetTween={elapsed:0,duration:.72,fromPosition:camera.position.clone(),
      fromTarget:controls.target.clone(),fromZoom:camera.zoom,toTarget:target,
      toPosition:positionFromSpherical(target,DEFAULT_VIEW.radius,angle,1.15),toZoom:2.68};
  }
  function endTrick(immediate=false){
    if(immediate&&resetTween?.returnView)trickView=resetTween.returnView;
    if(!trickView)return;
    if(immediate){
      resetTween=null;
      camera.position.copy(trickView.toPosition);
      controls.target.copy(trickView.toTarget);
      camera.zoom=trickView.toZoom;
      camera.updateProjectionMatrix();controls.update();
    }else{
      resetTween={elapsed:0,duration:.64,returnView:trickView,fromPosition:camera.position.clone(),
        fromTarget:controls.target.clone(),fromZoom:camera.zoom,...trickView};
    }
    trickView=null;
  }
  function focusTrip(){
    trickView=null;
    resetTween=null;
    const target=new THREE.Vector3(0,.42,0);
    controls.target.copy(target);
    camera.position.copy(positionFromSpherical(target,DEFAULT_VIEW.radius,.09,1.24));
    camera.zoom=1.48;
    camera.updateProjectionMatrix();controls.update();
  }
  function focusMail(at,instant){
    trickView=null;
    const target=new THREE.Vector3(at.x-.76,.58,at.z+.61);
    const position=positionFromSpherical(target,DEFAULT_VIEW.radius,.68,1.14);
    const zoom=window.innerWidth<650?2.54:2.27;
    if(instant){
      resetTween=null;camera.position.copy(position);controls.target.copy(target);
      camera.zoom=zoom;camera.updateProjectionMatrix();controls.update();return;
    }
    resetTween={elapsed:0,duration:1.04,fromPosition:camera.position.clone(),
      fromTarget:controls.target.clone(),fromZoom:camera.zoom,toPosition:position,toTarget:target,toZoom:zoom};
  }
  function focusBed(bed){
    trickView=null;
    const target=new THREE.Vector3(bed.x,.45,bed.z);
    resetTween={elapsed:0,duration:1.55,fromPosition:camera.position.clone(),
      fromTarget:controls.target.clone(),fromZoom:camera.zoom,
      toPosition:positionFromSpherical(target,DEFAULT_VIEW.radius,.87,.79),
      toTarget:target,toZoom:window.innerWidth<650?3.5:2.86};
  }
  function resetCamera(immediate = false) {
    trickView=null;
    if (immediate) {
      resetTween = null;
      camera.position.copy(defaultPosition);
      controls.target.copy(defaultTarget);
      camera.zoom = DEFAULT_VIEW.zoom;
      camera.updateProjectionMatrix();
      controls.update();
      return;
    }
    resetTween = {
      elapsed: 0,
      duration: 0.55,
      fromPosition: camera.position.clone(),
      fromTarget: controls.target.clone(),
      fromZoom: camera.zoom,
    };
  }

  resize();
  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', resize);

  function handleVisibility() {
    lastTime = 0;
    if (document.hidden) {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = null;
    } else requestDraw();
  }
  document.addEventListener('visibilitychange', handleVisibility);

  function setPaused(value) {
    if (paused === value) return;
    paused = value;
    lastTime = 0;
    requestDraw();
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function frame(now) {
    rafId = null;
    if (!running || document.hidden) return;
    // В шкафу сохраняем последний кадр. Повороту телефона достаточно
    // одного нового кадра с актуальной камерой, без шага симуляции.
    if (!paused) {
      requestDraw();
      advance(now);
    }
    if(framedZoom!==camera.zoom)applyFrustum();
    renderer.render(scene, camera);
    if (firstRender) {
      const done = firstRender;
      firstRender = null;
      done();
    }
  }

  function advance(now) {
    const time = now / 1000;
    const elapsedMs = lastTime ? now - lastTime : 0;
    if (adaptive) {
      const ratio = Math.min(maxRatio, density.sample(elapsedMs));
      if (ratio !== renderer.getPixelRatio()) renderer.setDrawingBufferSize(size.x, size.y, ratio);
    }
    const dt = lastTime ? Math.min(0.05, Math.max(0.001, elapsedMs / 1000)) : 0.016;
    lastTime = now;

    controls.update();

    if (resetTween) {
      resetTween.elapsed += dt;
      const t = Math.min(1, resetTween.elapsed / resetTween.duration);
      const k = easeInOutCubic(t);
      camera.position.lerpVectors(resetTween.fromPosition, resetTween.toPosition||defaultPosition, k);
      controls.target.lerpVectors(resetTween.fromTarget, resetTween.toTarget||defaultTarget, k);
      camera.zoom = THREE.MathUtils.lerp(resetTween.fromZoom, resetTween.toZoom||DEFAULT_VIEW.zoom, k);
      camera.updateProjectionMatrix();
      if (t >= 1) resetTween = null;
    }

    frameCallback?.(dt, time);
  }

  function start(onFrame, onFirstRender) {
    frameCallback = onFrame;
    if (running) return;
    running = true;
    lastTime = 0;
    firstRender = onFirstRender;
    requestDraw();
  }

  function stop() {
    running = false;
    if (rafId !== null) cancelAnimationFrame(rafId);
    rafId = null;
  }

  function dispose() {
    stop();
    window.removeEventListener('resize', resize);
    window.visualViewport?.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', handleVisibility);
    controls.dispose();
    renderer.dispose();
  }

  return {
    scene,
    lights:{hemi,key,fill,rim},
    camera,
    renderer,
    controls,
    canvas,
    resize,
    setInsets,
    zoomBy,trackKitten,resetCamera,focusBed,focusMail,focusTrip,focusTrick,endTrick,
    start,
    stop,
    setPaused,
    dispose,
  };
}
