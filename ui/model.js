// Draaibaar 3D-model (glb). Wordt pas geladen als je er een opent.
import { WebGLRenderer, Scene, PerspectiveCamera, Box3, Vector3, PMREMGenerator, AnimationMixer, Clock, DirectionalLight, ACESFilmicToneMapping, GLTFLoader, OrbitControls, RoomEnvironment } from './three.js';
/** Tekent het model in `el`. Geeft een functie terug die alles weer opruimt. */
export async function showModel(el, url, still) {
  const data = await (await fetch(url)).arrayBuffer(), gltf = await new GLTFLoader().parseAsync(data, '');
  const r = new WebGLRenderer({ antialias: true, alpha: true }), scene = new Scene(), cam = new PerspectiveCamera(40, 1, .01, 1000), room = new RoomEnvironment(), pm = new PMREMGenerator(r);
  r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.toneMapping = ACESFilmicToneMapping; const env = pm.fromScene(room, .04); scene.environment = env.texture; room.dispose(); pm.dispose();
  const box = new Box3().setFromObject(gltf.scene), size = box.getSize(new Vector3()), mid = box.getCenter(new Vector3()), rad = size.length() / 2 || 1, sun = new DirectionalLight(0xffffff, 1.6); sun.position.set(1, 2, 1.5);
  gltf.scene.position.sub(mid); scene.add(gltf.scene, sun); cam.near = rad / 200; cam.far = rad * 40;
  const home = () => { const f = Math.min(1, cam.aspect), d = (rad / Math.sin((cam.fov * Math.PI) / 360) / f) * .82; cam.position.set(.75, .5, 1).normalize().multiplyScalar(d); };
  const ctl = new OrbitControls(cam, r.domElement); ctl.enableDamping = true; ctl.minDistance = rad * .05; ctl.maxDistance = rad * 12; ctl.autoRotate = !still; ctl.autoRotateSpeed = 1.1; ctl.addEventListener('start', () => (ctl.autoRotate = false)); setTimeout(() => (ctl.autoRotate = false), 20000);
  const mix = gltf.animations.length ? new AnimationMixer(gltf.scene) : null, clock = new Clock(); if (mix) for (const a of gltf.animations) mix.clipAction(a).play();
  let first = true, dirty = true; ctl.addEventListener('change', () => (dirty = true)); const fit = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true; if (first) { home(); first = false; } };
  const ro = new ResizeObserver(fit); el.replaceChildren(r.domElement); r.domElement.setAttribute('aria-label', '3D-model, sleep om te draaien'); ro.observe(el); fit();
  r.setAnimationLoop(() => { if (!el.isConnected) return stop(); mix?.update(clock.getDelta()); ctl.update(); if (dirty || mix) { dirty = false; r.render(scene, cam); } });
  let gone = false; function stop() { if (gone) return; gone = true; r.setAnimationLoop(null); ro.disconnect(); ctl.dispose(); env.dispose(); scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } }); r.dispose(); r.forceContextLoss(); }
  return stop;
}
