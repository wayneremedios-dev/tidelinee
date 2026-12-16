import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import GUI from 'lil-gui';
import { OceanSim, defaultOceanParams } from './water/OceanSim.js';
import { OceanSurface } from './water/OceanSurface.js';
import { bakeShoreMap } from './water/shoreMap.js';
import { bakeWaterTextures } from './water/bakeTextures.js';
import { SkySystem } from './scene/sky.js';
import { createTerrain, heroRock } from './scene/terrain.js';
import { islandHeight } from './scene/islandHeight.js';
import { PlanarReflection } from './engine/PlanarReflection.js';
import { PostFX } from './engine/PostFX.js';
import { GpuTimer } from './engine/gpuTimer.js';
import { FullscreenQuad, rawPass } from './engine/fullscreen.js';
import { WaterQuery } from './water/WaterQuery.js';
import { UnderwaterPass } from './water/UnderwaterPass.js';
import { Spray } from './water/Spray.js';
import { MarineSnow } from './water/MarineSnow.js';
import { Floaters } from './scene/floaters.js';
import { FLOATER_KINDS } from './scene/floaterMeshes.js';
import { FloaterShadow } from './scene/floaterShadow.js';
import { WaveCaustics } from './water/Caustics.js';
import { buildPromenade } from './tidelinee/promenadeBuilder.js';
import { buildEnvironmentProps } from './tidelinee/environmentProps.js';
import { createBeachInteractables } from './tidelinee/beachInteractables.js';
import { createSandFootprints } from './tidelinee/sandFootprints.js';
import { createCleanupSystem } from './tidelinee/cleanupSystem.js';
import { createUnderwaterLife } from './tidelinee/underwaterLife.js';
import { ZenMode } from './tidelinee/zenMode.js';
import { AmbientAudio } from './tidelinee/ambientAudio.js';
import { MIRAMAR, miramarShoreX } from './tidelinee/miramarLayout.js';
import { PlayerController } from './tidelinee/playerController.js';
import { createUIOverlay } from './tidelinee/uiOverlay.js';
import { createFishingGame } from './tidelinee/fishingGame.js';

const REFLECT_LAYER = 1;

const renderer = new THREE.WebGLRenderer({
  antialias: false, depth: false, stencil: false, alpha: false, powerPreference: 'high-performance',
});
renderer.autoClear = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
// three caps texture units at the per-stage limit (16), but the water's vertex + fragment
// samplers together are 17 (16 in the fragment stage); units only need the combined limit
renderer.capabilities.maxTextures = renderer.getContext().getParameter(WebGL2RenderingContext.MAX_COMBINED_TEXTURE_IMAGE_UNITS);
document.body.appendChild(renderer.domElement);

// one build: phones and tablets (a finger is the main pointer) start on a lighter profile,
// measured on an Adreno 732 to hold 60 fps; ?mobile / ?desktop force either
const args = new URLSearchParams(location.search);
const mobile = args.has('mobile') || (!args.has('desktop') && matchMedia('(pointer: coarse)').matches);
const quality = mobile
  ? { resolution: 0.6, msaa: 2, reflections: true, reflectionScale: 0.35, autoResolution: true }
  : { resolution: 0.75, msaa: 2, reflections: true, reflectionScale: 0.45 };
document.body.classList.toggle('mobile', mobile);
const camera = new THREE.PerspectiveCamera(54, 1, 0.25, 80000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxDistance = 6000;
controls.enabled = false;

// --- world ------------------------------------------------------------------------
const sky = new SkySystem(renderer);
Object.assign(sky.params, {
  elevation: 12.5,
  azimuth: 122, // Western Arabian Sea (+X / -Z horizon)
  turbidity: 3.4,
  cloudCoverage: 0.28,
  sunIntensity: 9.5,
});
const shore = bakeShoreMap(islandHeight, 1800, 512);
const tex = bakeWaterTextures(renderer);
const oceanParams = defaultOceanParams();
oceanParams.windSpeed = 5.5;
oceanParams.waveScale = 0.75;
oceanParams.swellScale = 0.85;
oceanParams.swellDirection = -15;
const ocean = new OceanSim(renderer, oceanParams);
const caustics = new WaveCaustics(renderer, ocean);
const floatShadow = new FloaterShadow();
const surface = new OceanSurface(ocean, shore, sky, floatShadow.uniforms);
surface.uniforms.uFoamTex.value = tex.foam;

const scene = new THREE.Scene();
scene.environment = sky.cube;
scene.add(sky.background);
const terrain = createTerrain({
  sky, caustics: caustics.uniforms, floatShadow: floatShadow.uniforms, water: surface.uniforms,
  absorption: surface.uniforms.uAbsorption.value, reflectionLayer: REFLECT_LAYER,
});
scene.add(terrain.group);
surface.uniforms.uRock.value.set(heroRock.x, heroRock.z, 0.01, 0);

// Tidelinee Miramar Promenade & Coastal Environment
const promenade = buildPromenade({ patchProp: terrain.patchProp, reflectionLayer: REFLECT_LAYER });
scene.add(promenade.group);
const envProps = buildEnvironmentProps({ patchProp: terrain.patchProp, reflectionLayer: REFLECT_LAYER });
scene.add(envProps.group);
const beachInteractables = createBeachInteractables({ patchProp: terrain.patchProp, reflectionLayer: REFLECT_LAYER });
scene.add(beachInteractables.group);
const sandFootprints = createSandFootprints({ patchProp: terrain.patchProp });
scene.add(sandFootprints.mesh);
const cleanup = createCleanupSystem({ patchProp: terrain.patchProp });
scene.add(cleanup.group);
const underwaterLife = createUnderwaterLife({ patchProp: terrain.patchProp });
scene.add(underwaterLife.group);
const ambientAudio = new AmbientAudio();
const zenMode = new ZenMode(camera, envProps.loungerSpots, {
  onCycleComplete: () => ambientAudio.playBreathChime(),
});

const sunLight = new THREE.DirectionalLight(0xffffff, Math.PI);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
Object.assign(sunLight.shadow.camera, { left: -180, right: 180, top: 180, bottom: -180, near: 10, far: 2500 });
sunLight.shadow.bias = -0.0004;
sunLight.shadow.normalBias = 0.35;
sunLight.target.position.set(0, 0, -25);
scene.add(sunLight, sunLight.target);
surface.uniforms.uShadowMatrix.value = terrain.uniforms.uSunShadowMatrix.value = sunLight.shadow.matrix;
surface.uniforms.uShadowBias.value = 0.05 / (sunLight.shadow.camera.far - sunLight.shadow.camera.near);

// buoyancy: slot 0 of every water query is the camera (underwater test), then floaters
const query = new WaterQuery(renderer, surface, 512);
const floaters = new Floaters({ scene, heightAt: islandHeight, patchMaterial: terrain.patchProp });
const underwater = new UnderwaterPass(surface, camera, caustics.uniforms);
let camWater = 0, wasSubmerged = false, uwComp = 1;
const look = { underwater: 0.55 };   // exposure compensation under water (auto exposure lifts it to milk otherwise)

const reflection = new PlanarReflection(REFLECT_LAYER);
surface.uniforms.uReflMatrix.value = reflection.textureMatrix;
const emptyReflection = new THREE.DataTexture(new Uint8Array(4), 1, 1);
emptyReflection.needsUpdate = true;

// water pass: draw into the same MSAA buffer, sampling the resolved opaque colour and
// depth. three keeps the MSAA colour after a resolve except on the Oculus browser,
// where it invalidates it; only there is the colour copied back first (costs ~0.5 ms
// at 3.3 MP).
const waterScene = new THREE.Scene();
const restore = new FullscreenQuad(rawPass(/* glsl */`
precision highp float;
uniform sampler2D uTex;
in vec2 vUv;
out vec4 outColor;
void main() { outColor = texture(uTex, vUv); }`, { uTex: { value: null } }));
restore.mesh.renderOrder = -1;
if (/OculusBrowser/.test(navigator.userAgent)) waterScene.add(restore.mesh);
const spray = new Spray(surface, shore, terrain.shoreRocks);
const snow = new MarineSnow(surface);
waterScene.add(surface.mesh, spray.mesh, spray.splash, spray.rockSplash, snow.mesh);

const post = new PostFX(renderer);
post.params.bloomStrength = 0.05;
post.params.bloomThreshold = 1.5;
if (mobile) post.params.bloomStrength = 0;   // its 12 passes cost a phone more than this faint glow is worth

let hdrRT = null;
function makeTargets() {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  hdrRT?.dispose();
  hdrRT = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType, samples: quality.msaa, generateMipmaps: false,
    depthTexture: new THREE.DepthTexture(size.x, size.y, THREE.FloatType),
  });
  restore.material.uniforms.uTex.value = hdrRT.texture;
  surface.uniforms.uSceneColor.value = hdrRT.texture;
  surface.uniforms.uSceneDepth.value = hdrRT.depthTexture;
  surface.uniforms.uResolution.value.copy(size);
  reflection.scale = quality.reflectionScale;
  reflection.setSize(size.x, size.y);
  post.setSize(size.x, size.y);
  underwater.setSize(size.x, size.y);
}

function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2) * quality.resolution);
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  makeTargets();
}
window.addEventListener('resize', resize);

let sunDirty = true;
function applySun() {
  sky.update();
  sunLight.position.copy(sky.sunDir).multiplyScalar(800).add(sunLight.target.position);
  sunLight.color.setRGB(sky.sunColor.x, sky.sunColor.y, sky.sunColor.z).multiplyScalar(1 / Math.max(sky.sunColor.x, 1e-4));
  sunLight.intensity = Math.PI * Math.max(sky.sunColor.x, 1e-4);
  renderer.shadowMap.needsUpdate = true;
  sunDirty = false;
}

// --- camera presets -----------------------------------------------------------------
function coast(bearingDeg) {
  const a = THREE.MathUtils.degToRad(bearingDeg);
  let r = 100;
  while (r < 800 && islandHeight(Math.cos(a) * r, Math.sin(a) * r) > 0) r += 2;
  return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
}
function sunBearing() { return Math.atan2(sky.sunDir.z, sky.sunDir.x); }
function setSun(elevation, azimuth) {
  Object.assign(sky.params, { elevation, azimuth });
  fSun?.controllers.forEach((c) => c.updateDisplay());
  applySun();
}
const views = {
  'Golden hour': () => {
    setSun(3.5, 205);
    const b = sunBearing(), c = coast(THREE.MathUtils.radToDeg(b) + 18);
    camera.position.set(c.x + Math.cos(b) * 120, 5, c.y + Math.sin(b) * 120);
    controls.target.set(c.x + Math.cos(b) * 400, 0, c.y + Math.sin(b) * 400);
  },
  'Breakers': () => {
    setSun(38, 205);
    // from 10 m over the clear outer shelf, looking down across the break line to the beach
    const b = sunBearing() + 1.9, c = coast(THREE.MathUtils.radToDeg(b));
    const out = new THREE.Vector2(Math.cos(b), Math.sin(b)), side = new THREE.Vector2(-out.y, out.x);
    camera.position.set(c.x + out.x * 48 - side.x * 35, 10, c.y + out.y * 48 - side.y * 35);
    controls.target.set(c.x + out.x * 20 - side.x * 10, 0, c.y + out.y * 20 - side.y * 10);
  },
  'Lagoon': () => {
    setSun(50, 205);
    // the wide, flat shelf on the island's south-west: 1-2 m turquoise shallows, sand bars, soft swash
    const b = sunBearing() - 1.48, c = coast(THREE.MathUtils.radToDeg(b));
    const out = new THREE.Vector2(Math.cos(b), Math.sin(b)), side = new THREE.Vector2(-out.y, out.x);
    camera.position.set(c.x - out.x * 2 + side.x * 25, 16, c.y - out.y * 2 + side.y * 25);
    controls.target.set(c.x + out.x * 34 - side.x * 10, 0, c.y + out.y * 34 - side.y * 10);
  },
  'Surf rock': () => {
    setSun(40, 205);
    // the big rock in the surf, from a little above and up the beach side
    const out = new THREE.Vector2(heroRock.x, heroRock.z).normalize(), side = new THREE.Vector2(-out.y, out.x);
    camera.position.set(heroRock.x - out.x * 28 + side.x * 22, 14, heroRock.z - out.y * 28 + side.y * 22);
    controls.target.set(heroRock.x, 0, heroRock.z);
  },
  'Open ocean': () => {
    setSun(14, 205);
    const b = sunBearing() + 0.5;
    camera.position.set(Math.cos(b) * 1500, 9, Math.sin(b) * 1500);
    controls.target.set(Math.cos(b) * 2400, 0, Math.sin(b) * 2400 + 600);
  },
  'Aerial': () => {
    setSun(30, 205);
    camera.position.set(900, 420, 900);
    controls.target.set(0, 0, 0);
  },
  'Flotsam': () => {
    setSun(40, 205);
    const b = sunBearing() + 1.2, c = coast(THREE.MathUtils.radToDeg(b));
    const out = new THREE.Vector2(Math.cos(b), Math.sin(b)), side = new THREE.Vector2(-out.y, out.x);
    camera.position.set(c.x + out.x * 75 + side.x * 10, 9, c.y + out.y * 75 + side.y * 10);
    controls.target.set(c.x + out.x * 53.5 - side.x * 8, 0, c.y + out.y * 53.5 - side.y * 8);
    floaters.spawn(camera.position, controls.target.clone().sub(camera.position));
  },
  'Underwater': () => {
    setSun(48, 205);
    // on the lee of the island, looking back up the reef slope into the sun (shafts)
    const a = sunBearing() + Math.PI + 0.3;
    let r = 200;
    while (r < 1000 && islandHeight(Math.cos(a) * r, Math.sin(a) * r) > -9) r += 2;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    camera.position.set(x, -3.2, z);
    controls.target.set(x - Math.cos(a) * 25, -1.8, z - Math.sin(a) * 25);
    floaters.spawn(camera.position, controls.target.clone().sub(camera.position));
  },
};

let fSun = null;
// --- GUI (hidden by default; press H to toggle) ---------------------------------
const gui = new GUI({ title: 'Tidelinee Debug' });
gui.hide();
if (mobile) gui.close();
const ui = { view: 'Golden hour', benchmark: () => benchButton.click(), exposure: 1, debugCamera: false };
gui.add(ui, 'debugCamera').name('debug orbit cam').onChange((v) => {
  player.setEnabled(!v);
  controls.enabled = v;
  if (v) controls.target.copy(camera.position).add(camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(25));
});
gui.add(ui, 'view', Object.keys(views)).name('camera').onChange((v) => {
  if (!ui.debugCamera) {
    ui.debugCamera = true;
    player.setEnabled(false);
    controls.enabled = true;
    gui.controllersRecursive().forEach((c) => c.updateDisplay());
  }
  views[v]();
});
gui.add(ui, 'benchmark').name('benchmark (uncapped)');

fSun = gui.addFolder('Sun & sky');
fSun.add(sky.params, 'elevation', -2, 70, 0.1).onChange(() => (sunDirty = true));
fSun.add(sky.params, 'azimuth', 0, 360, 0.5).onChange(() => (sunDirty = true));
fSun.add(sky.params, 'sunIntensity', 0, 20, 0.1).onChange(() => (sunDirty = true));
fSun.add(sky.params, 'cloudCoverage', 0, 1, 0.01).onChange(() => (sunDirty = true));
fSun.add(sky.params, 'turbidity', 1, 10, 0.1).onChange(() => (sunDirty = true));

const op = ocean.params, dirty = () => (ocean.dirty = true);
const fWave = gui.addFolder('Waves');
fWave.add(op, 'windSpeed', 1, 25, 0.1).onChange(dirty);
fWave.add(op, 'windDirection', -180, 180, 1).onChange(dirty);
fWave.add(op, 'fetchKm', 5, 1000, 1).onChange(dirty);
fWave.add(op, 'waveScale', 0, 3, 0.01).onChange(dirty);
fWave.add(op, 'spreadBlend', 0, 1, 0.01).onChange(dirty);
fWave.add(op, 'swellScale', 0, 3, 0.01).onChange(dirty);
fWave.add(op, 'swellDirection', -180, 180, 1).onChange(dirty);
fWave.add(op, 'choppiness', 0, 2, 0.01);
fWave.add(op, 'timeScale', 0, 3, 0.01);

const su = surface.uniforms;
const shoreUi = { amplitude: su.uShoreWave.value.x, wavelength: su.uShoreWave.value.y, speed: su.uShoreWave.value.z, steepness: su.uShoreWave.value.w };
const setShore = () => su.uShoreWave.value.set(shoreUi.amplitude, shoreUi.wavelength, shoreUi.speed, shoreUi.steepness);
const fShore = gui.addFolder('Shore waves');
fShore.add(shoreUi, 'amplitude', 0, 1.5, 0.01).onChange(setShore);
fShore.add(shoreUi, 'wavelength', 8, 60, 0.5).onChange(setShore);
fShore.add(shoreUi, 'speed', 0.3, 2, 0.01).onChange(setShore);
fShore.add(shoreUi, 'steepness', 0, 1.5, 0.01).onChange(setShore);
fShore.add(spray.params, 'amount', 0, 3, 0.01).name('spray');
fShore.add(spray.params, 'size', 0.2, 3, 0.01).name('spray size');

// Water colour presets (linear RGB). The look comes from the per-channel absorption
// (1/m: the channel absorbed least is the colour you see through shallow water), the
// in-scatter colour (deep water, underside, underwater fog), the tint of thin foam and
// the underwater scattering (turbidity). 'clear' is the default look.
const WATER_PRESETS = {
  clear: { absorption: [0.40, 0.062, 0.032], scatter: [0.0, 0.05, 0.08], foam: [0.62, 0.78, 0.82], turbidity: 0.03 },
  tropical: { absorption: [0.36, 0.045, 0.06], scatter: [0.0, 0.085, 0.085], foam: [0.66, 0.86, 0.84], turbidity: 0.02 },
  'toxic green': { absorption: [0.45, 0.1, 1.1], scatter: [0.05, 0.1, 0.004], foam: [0.74, 0.84, 0.42], turbidity: 0.08 },
  purple: { absorption: [0.22, 0.85, 0.1], scatter: [0.05, 0.0, 0.09], foam: [0.8, 0.66, 0.88], turbidity: 0.04 },
  'rust orange': { absorption: [0.1, 0.34, 1.2], scatter: [0.11, 0.035, 0.004], foam: [0.9, 0.72, 0.55], turbidity: 0.1 },
  'murky brown': { absorption: [0.55, 0.62, 0.9], scatter: [0.045, 0.045, 0.022], foam: [0.78, 0.74, 0.6], turbidity: 0.25 },
};

const fWater = gui.addFolder('Water');
const w = {
  preset: 'clear',
  roughness: su.uOptics.value.x, refraction: su.uOptics.value.y, reflectionDistort: su.uOptics.value.z,
  sssPeak: su.uSSS.value.x, sssView: su.uSSS.value.y,
  foamBias: su.uFoam.value.x, foamScale: su.uFoam.value.y, shoreFoamBand: su.uFoam.value.z,
  foamRecovery: op.foamRecovery, caustics: terrain.uniforms.uCausticStrength.value,
  scatter: '#' + su.uScatterColor.value.getHexString(),
  clarity: 1,
};
const absorptionBase = su.uAbsorption.value.clone();
const setWater = () => {
  su.uOptics.value.x = w.roughness; su.uOptics.value.y = w.refraction; su.uOptics.value.z = w.reflectionDistort;
  su.uSSS.value.x = w.sssPeak; su.uSSS.value.y = w.sssView;
  su.uFoam.value.x = w.foamBias; su.uFoam.value.y = w.foamScale; su.uFoam.value.z = w.shoreFoamBand;
  op.foamRecovery = w.foamRecovery;
  terrain.uniforms.uCausticStrength.value = w.caustics;
  su.uScatterColor.value.set(w.scatter);
  su.uAbsorption.value.copy(absorptionBase).multiplyScalar(1 / w.clarity);
};
const applyPreset = () => {
  const p = WATER_PRESETS[w.preset];
  absorptionBase.fromArray(p.absorption);
  w.scatter = '#' + new THREE.Color().fromArray(p.scatter).getHexString();
  su.uFoamTint.value.fromArray(p.foam);
  underwater.params.scattering = p.turbidity;
  setWater();
  gui.controllersRecursive().forEach((c) => c.updateDisplay());
};
fWater.add(w, 'preset', Object.keys(WATER_PRESETS)).name('colour preset').onChange(applyPreset);
fWater.add(w, 'clarity', 0.2, 4, 0.01).onChange(setWater);
fWater.addColor(w, 'scatter').onChange(setWater);
fWater.add(w, 'roughness', 0.005, 0.2, 0.001).onChange(setWater);
fWater.add(w, 'refraction', 0, 0.2, 0.001).onChange(setWater);
fWater.add(w, 'reflectionDistort', 0, 0.2, 0.001).onChange(setWater);
fWater.add(w, 'sssPeak', 0, 6, 0.01).onChange(setWater);
fWater.add(w, 'sssView', 0, 0.5, 0.001).onChange(setWater);
fWater.add(w, 'foamBias', -0.5, 1.5, 0.01).onChange(setWater);
fWater.add(w, 'foamScale', 0, 6, 0.01).onChange(setWater);
fWater.add(w, 'foamRecovery', 0.05, 3, 0.01).onChange(setWater);
fWater.add(w, 'shoreFoamBand', 0, 2, 0.01).onChange(setWater);
fWater.add(w, 'caustics', 0, 2, 0.01).onChange(setWater);
fWater.add(su.uGlint, 'value', 0, 1, 0.01).name('glitter');

const fFloat = gui.addFolder('Floaters & underwater');
const ahead = (d) => {
  const f = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
  return camera.position.clone().addScaledVector(f, d);
};
const floatUi = {
  spawn: () => floaters.spawn(camera.position, camera.getWorldDirection(new THREE.Vector3())),
  drop: () => floaters.add(FLOATER_KINDS[Math.floor(Math.random() * FLOATER_KINDS.length)], ahead(14).setY(Math.max(camWater, 0) + 4)),
  clear: () => floaters.clear(),
};
fFloat.add(floatUi, 'spawn').name('spawn flotsam ahead');
fFloat.add(floatUi, 'drop').name('drop random prop');
fFloat.add(floatUi, 'clear');
fFloat.add(floaters.params, 'drag', 0, 6, 0.01);
fFloat.add(floaters.params, 'angularDrag', 0, 4, 0.01);
fFloat.add(floaters.params, 'buoyancy', 0, 2, 0.01);
fFloat.add(underwater.params, 'scattering', 0, 0.5, 0.001);
fFloat.add(underwater.params, 'shafts', 0, 4, 0.01);
fFloat.add(underwater.params, 'shaftRange', 5, 120, 1);
fFloat.add(underwater.params, 'meniscus', 0, 1, 0.01);
fFloat.add(look, 'underwater', 0.2, 2, 0.01).name('underwater exposure');

const fPost = gui.addFolder('Post');
fPost.add(ui, 'exposure', 0.25, 4, 0.01).name('exposure comp');
fPost.add(post.params, 'autoExposure');
fPost.add(post.params, 'keyValue', 0.05, 0.6, 0.01);
fPost.add(post.params, 'bloomStrength', 0, 0.5, 0.001);
fPost.add(post.params, 'bloomThreshold', 0, 10, 0.01);
fPost.add(post.params, 'contrast', 0.7, 1.6, 0.01);
fPost.add(post.params, 'saturation', 0, 2, 0.01);

const fQ = gui.addFolder('Quality');
const resController = fQ.add(quality, 'resolution', 0.25, 1, 0.05).onFinishChange(resize);
if (mobile) fQ.add(quality, 'autoResolution').name('auto resolution');
fQ.add(quality, 'msaa', [2, 4, 8]).onChange(makeTargets);   // water samples the resolve, so MSAA is required
fQ.add(quality, 'reflections');
fQ.add(quality, 'reflectionScale', 0.25, 1, 0.05).onFinishChange(makeTargets);
[fWave, fShore, fWater, fFloat, fPost].forEach((f) => f.close());

// --- frame ---------------------------------------------------------------------
const gl = renderer.getContext();
const timer = new GpuTimer(gl);
let elapsed = 0;

function renderFrame(dt) {
  elapsed += dt;
  if (sunDirty) applySun();
  timer.beginFrame();

  // latest water heights (1-3 frames old) drive the camera test and the floaters
  if (query.resultCount > 0) camWater = query.result[0];
  if ((fishingGame?.isActive() || fishingGame?.isTransitioning()) && query.resultCount >= 6) {
    fishingGame.setWaveHeights(
      query.result[4],
      query.result[8],
      query.result[12],
      query.result[16],
      query.result[20],
    );
  }
  floaters.ingest(query, 1);
  floaters.step(dt);
  timer.begin('floatShadow');
  floatShadow.update(renderer, floaters.scene, floaters.bodies, sky.sunDir);
  // water entries -> ripple rings + splash (ages on the floaters' clock)
  for (let i = 0; i < 8; i++) {
    const e = floaters.impacts[i], age = e ? floaters.time - e.t : 1e9;
    su.uImpact.value[i].set(e?.x ?? 0, e?.z ?? 0, age, age < 30 ? e.amp : 0);
    su.uImpactSize.value[i] = e?.size ?? 1;
  }

  envProps.update(elapsed, player.pos, dt);
  beachInteractables.update(dt, player.pos, player.moveVel, elapsed, camWater);
  sandFootprints.update(player.pos, player.moveVel, elapsed);
  fishingGame?.update(dt, elapsed);

  if (fishingGame?.isActive()) {
    if (mobile && player.lookMode === 'arrows' && (player.arrowLook.x !== 0 || player.arrowLook.y !== 0)) {
      fishingGame.lookDelta(-player.arrowLook.x * 1.2 * dt, player.arrowLook.y * 0.85 * dt);
    }
    if (!mobile && !player.locked && !uiOverlay?.isMenuOpen()) {
      const panLeft = player.keys.has('KeyA') || player.keys.has('ArrowLeft') ? 1 : 0;
      const panRight = player.keys.has('KeyD') || player.keys.has('ArrowRight') ? 1 : 0;
      if (panLeft || panRight) fishingGame.lookDelta((panLeft - panRight) * 1.15 * dt, 0);
    }
  }

  if (viewfinderActive) {
    const vf = MIRAMAR.viewfinder;
    camera.position.lerp(new THREE.Vector3(vf.x + 0.12, vf.y + 1.48, vf.z), Math.min(1, dt * 8));
    camera.quaternion.setFromEuler(new THREE.Euler(vfPitch, vfYaw, 0, 'YXZ'));
    if (Math.abs(camera.fov - 15) > 0.05) {
      camera.fov += (15 - camera.fov) * Math.min(1, dt * 7);
      camera.updateProjectionMatrix();
    }
  } else {
    if (!zenMode.active && Math.abs(camera.fov - player.baseFov) > 0.05 && player.sprintBlend < 0.01) {
      camera.fov += (player.baseFov - camera.fov) * Math.min(1, dt * 7);
      camera.updateProjectionMatrix();
    }
  }

  const hoveredLitter = (!zenMode.active && !viewfinderActive && !ui.debugCamera) ? cleanup.update(camera, camWater, elapsed, dt) : null;
  const glassState = (!zenMode.active && !viewfinderActive && !ui.debugCamera && !hoveredLitter)
    ? underwaterLife.update(camera, elapsed)
    : { hoveredGlass: null, nearestDist: Infinity };
  const hoveredGlass = glassState.hoveredGlass;

  // Gentle spatial proximity ping every ~2.5s when swimming within 20m of uncollected sea glass
  if (player.isSwimming && glassState.nearestDist <= 20 && elapsed - lastGlassPing > 2.5) {
    lastGlassPing = elapsed;
    ambientAudio.playSeaGlassPing(1 - glassState.nearestDist / 20);
  }

  activeInteractable = null;
  if (!zenMode.active && !viewfinderActive && !fishingGame?.isActive() && !fishingGame?.isTransitioning() && !ui.debugCamera && !uiOverlay?.isMenuOpen() && !uiOverlay?.isGuideOpen()) {
    const nearSignboard = (!hoveredLitter && !hoveredGlass)
      && Math.hypot(player.pos.x - MIRAMAR.signboard.x, player.pos.z - MIRAMAR.signboard.z) < 4.5;

    let nearViewfinder = false;
    if (!hoveredLitter && !hoveredGlass) {
      const vdx = MIRAMAR.viewfinder.x - player.pos.x;
      const vdz = MIRAMAR.viewfinder.z - player.pos.z;
      const vDist = Math.hypot(vdx, vdz);
      if (vDist < 3.8) {
        camera.getWorldDirection(_vfCamDir);
        const fLen = Math.hypot(_vfCamDir.x, _vfCamDir.z) || 1;
        const dot = ((_vfCamDir.x / fLen) * vdx + (_vfCamDir.z / fLen) * vdz) / (vDist || 1);
        nearViewfinder = vDist < 1.1 || dot > 0.45;
      }
    }

    const nearCanoe = (!hoveredLitter && !hoveredGlass && !nearSignboard && !nearViewfinder)
      && Math.hypot(player.pos.x - MIRAMAR.canoe.x, player.pos.z - MIRAMAR.canoe.z) < 4.2;
    const nearPebbles = (!hoveredLitter && !hoveredGlass && !nearSignboard && !nearViewfinder && !nearCanoe)
      && beachInteractables.isLookingAtPebbles(camera);
    const nearbySeat = (!hoveredLitter && !hoveredGlass && !nearSignboard && !nearViewfinder && !nearCanoe && !nearPebbles)
      ? zenMode.findNearbySeat(player.pos) : null;

    if (hoveredLitter) {
      activeInteractable = { type: 'litter', prompt: 'Press E or Click to collect', mobileLabel: 'Collect' };
    } else if (hoveredGlass) {
      activeInteractable = { type: 'glass', prompt: 'Press E or Click to collect sea glass', mobileLabel: 'Collect Sea Glass' };
    } else if (nearViewfinder) {
      activeInteractable = { type: 'viewfinder', prompt: 'Press E or Click to look through viewfinder', mobileLabel: 'Viewfinder' };
    } else if (nearSignboard) {
      activeInteractable = { type: 'signboard', prompt: 'Press E or Click to read beach guide', mobileLabel: 'Read Sign' };
    } else if (nearCanoe) {
      activeInteractable = { type: 'fishing_boat', prompt: 'Press E or Click to go fishing', mobileLabel: 'Go Fishing' };
    } else if (nearPebbles) {
      activeInteractable = { type: 'pebbles', prompt: 'Press F or Click to skip a stone', mobileLabel: 'Skip Stone' };
    } else if (nearbySeat) {
      activeInteractable = { type: 'seat', seat: nearbySeat, prompt: 'Press E or Click to sit & breathe', mobileLabel: 'Sit & Breathe' };
    }
  }

  let primaryMob = null;
  if (zenMode.active) {
    if (mobile && player.lookMode === 'arrows' && (player.arrowLook.x !== 0 || player.arrowLook.y !== 0)) {
      zenMode.lookDelta(-player.arrowLook.x * 1.2 * dt, player.arrowLook.y * 0.85 * dt);
    }
    uiOverlay?.updateZenUI(zenMode.update(dt));
    uiOverlay?.setMobileContext({ exitLabel: 'Stand Up' });
  } else {
    uiOverlay?.updateZenUI(null);
    if (fishingGame?.isActive() || fishingGame?.isTransitioning()) {
      uiOverlay?.setPrompt(null);
      uiOverlay?.setMobileContext({ isFishing: true });
    } else if (viewfinderActive) {
      uiOverlay?.setPrompt(null);
      uiOverlay?.setMobileContext({ primaryLabel: null, canSkip: false, isSwimming: false, exitLabel: 'Exit Viewfinder' });
    } else if (activeInteractable) {
      uiOverlay?.setPrompt(activeInteractable.prompt);
      primaryMob = activeInteractable.mobileLabel;
    } else {
      uiOverlay?.setPrompt(null);
    }
    if (!viewfinderActive && !fishingGame?.isActive() && !fishingGame?.isTransitioning()) {
      const s = player.currentSurface;
      const onBeach = s === 'dry_sand' || s === 'wet_sand' || s === 'shallow_water';
      const facingSea = -Math.sin(player.yaw) > -0.2;
      const canSkip = !player.isSwimming && !uiOverlay?.isMenuOpen() && onBeach && facingSea;
      uiOverlay?.setMobileContext({
        primaryLabel: primaryMob,
        canSkip,
        surface: s,
        isSwimming: player.isSwimming && !uiOverlay?.isMenuOpen(),
        exitLabel: null,
      });
    }
  }
  const distToShore = Math.abs(player.pos.x - miramarShoreX(player.pos.z));
  ocean.update(dt, timer);
  timer.begin('caustics');
  caustics.update(sky.sunDir);
  surface.update(camera, elapsed % 3600);
  spray.update();
  timer.begin('query');
  const extraQueryPts = (fishingGame?.isActive() || fishingGame?.isTransitioning())
    ? fishingGame.getWaterQueryPoints()
    : [];
  const pts = floaters.collectPoints([camera.position, ...extraQueryPts]);
  query.submit(pts, floaters.count, floaters.layout, elapsed);

  const camY = camera.position.y;
  const submerged = camY < camWater - 0.08, nearSurface = camY < camWater + 1.2;
  // Optimization: skip UnderwaterPass & MarineSnow when camera is well above the water surface
  const runUnderwater = nearSurface && (camY <= 0.6 || camY < camWater + 0.5);
  su.uCamSide.value = camY > camWater + 0.5 ? -1 : camY < camWater - 0.5 ? 1 : 0;
  snow.update(camera, hdrRT.height, runUnderwater);
  uwComp += ((submerged ? look.underwater : 1) - uwComp) * Math.min(1, dt * 3);
  post.params.exposure = ui.exposure * uwComp;
  // Trigger Ultra-Water's built-in lens water droplets upon emerging, decaying over ~4s
  post.params.droplets = wasSubmerged && !submerged ? 1 : submerged ? 0 : Math.max(0, post.params.droplets - dt / 4);
  wasSubmerged = submerged;
  ambientAudio.update(distToShore, submerged);

  timer.begin('reflection');
  if (quality.reflections && !submerged) {
    reflection.render(renderer, scene, camera);
    su.uReflection.value = reflection.target.texture;
  } else su.uReflection.value = emptyReflection;

  timer.begin('opaque');
  renderer.setRenderTarget(hdrRT);
  renderer.setClearColor(0x000000, 1);
  renderer.clear(true, true, false);
  renderer.render(scene, camera);

  timer.begin('water');
  su.uShadowMap.value = sunLight.shadow.map.depthTexture;
  hdrRT.resolveDepthBuffer = runUnderwater;   // only the underwater pass needs depth with water
  renderer.render(waterScene, camera);
  hdrRT.resolveDepthBuffer = true;

  let frame = hdrRT.texture;
  if (runUnderwater) {
    timer.begin('underwater');
    frame = underwater.render(renderer, hdrRT, camY < camWater - 0.8);
  }

  timer.begin('post');
  post.render(frame, dt);
  timer.endFrame();
}

function clampCamera() {
  // free to dive; just stay out of the ground
  const floor = islandHeight(camera.position.x, camera.position.z) + 0.8;
  if (camera.position.y < floor) camera.position.y = floor;
}

// Chrome/ANGLE's readPixels and finish don't wait for the GPU, so sync on a fence.
async function gpuFence() {
  const s = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  gl.flush();
  while (gl.clientWaitSync(s, 0, 0) === gl.TIMEOUT_EXPIRED) await new Promise((r) => setTimeout(r, 1));
  gl.deleteSync(s);
}

// frames back-to-back (render loop paused), timed to GPU completion; also returns the
// per-pass GPU times measured at full clocks
let benchmarking = false;
async function runBenchmark(frames = 300) {
  if (benchmarking) return null;
  benchmarking = true;
  timer.drain();
  for (let i = 0; i < 20; i++) renderFrame(1 / 200);
  await gpuFence();
  timer.drain();
  timer.keep = true;
  const t0 = performance.now();
  for (let i = 0; i < frames; i++) renderFrame(1 / 200);
  await gpuFence();
  const ms = (performance.now() - t0) / frames;
  const passes = timer.drain();
  timer.keep = false;
  benchmarking = false;
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const gpu = Object.values(passes).reduce((a, b) => a + b, 0);
  bench = `benchmark ${ms.toFixed(2)} ms/frame = ${(1000 / ms).toFixed(0)} fps${timer.available ? ` (GPU ${gpu.toFixed(2)} ms)` : ''}`
    + Object.entries(passes).map(([k, v]) => `
  ${k.padEnd(12)} ${v.toFixed(3)} ms`).join('');
  console.log(`${size.x}×${size.y} ${bench}`);
  return { ms, gpu, passes };
}
window.runBenchmark = runBenchmark;
window.app = {
  camera, controls, sky, post, surface, ocean, terrain, timer, views, quality, renderer, floaters, query, underwater, spray, snow, caustics, floatShadow,
  camWater: () => camWater, markSun: () => (sunDirty = true),
};

// --- HUD + loop ------------------------------------------------------------------
const $ = (id) => document.getElementById(id);
const hud = $('hud'), graph = $('pGraph').getContext('2d'), uncapButton = $('pUncap'), fpsHistory = [];
let bench = '', frames = 0, lastHud = performance.now(), last = performance.now(), uncapped = false;
$('pGpu').textContent = (() => {
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const raw = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown GPU';
  return raw.split(', ')[1]?.replace(/ \(0x.*$/, '') || raw;   // "ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 (0x2504) ...)"
})();
uncapButton.onclick = () => {
  uncapped = !uncapped;
  uncapButton.textContent = uncapped ? 'Cap to display' : 'Uncap FPS';
  uncapButton.classList.toggle('on', uncapped);
  fpsHistory.length = 0;
};
// on request only: it freezes the screen for its 320 frames, which read as a hitch on load
const benchButton = $('pBench');
benchButton.onclick = async () => {
  if (benchButton.disabled) return;
  benchButton.disabled = true;
  benchButton.textContent = 'Benchmarking…';
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));   // let the label paint first
  await runBenchmark();
  benchButton.disabled = false;
  benchButton.textContent = 'Run benchmark';
};

function updateHud(now) {
  const fps = (frames * 1000) / (now - lastHud);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  $('pSpec').textContent = `${size.x}×${size.y} · ${quality.msaa}× MSAA · ${mobile ? 'mobile' : 'desktop'} profile`;
  $('pFps').textContent = fps.toFixed(0);
  $('pMode').textContent = uncapped ? 'UNCAPPED' : 'VSYNC';
  $('pMs').textContent = `${(1000 / fps).toFixed(2)} ms/frame`;
  fpsHistory.push(fps);
  if (fpsHistory.length > 40) fpsHistory.shift();
  const { width: w, height: h } = graph.canvas, lo = Math.min(...fpsHistory) * 0.9, hi = Math.max(...fpsHistory) * 1.05;
  graph.clearRect(0, 0, w, h);
  graph.beginPath();
  fpsHistory.forEach((v, i) => graph.lineTo((w * i) / Math.max(1, fpsHistory.length - 1), h - (h * (v - lo)) / (hi - lo || 1)));
  graph.strokeStyle = '#2cc9ff';
  graph.lineWidth = 3;
  graph.stroke();
  let text = '';
  if (timer.available && timer.total > 0) {
    // at vsync the GPU downclocks, so these read high; uncapped or the benchmark measure at full clocks
    text += `GPU timers ${timer.total.toFixed(2)} ms${uncapped ? '' : ' (vsync-idle clocks)'}`;
    for (const [k, v] of Object.entries(timer.ms)) text += `\n  ${k.padEnd(10)} ${v.toFixed(3)} ms`;
  }
  if (bench) text += `${text ? '\n' : ''}${bench}`;
  hud.textContent = text;
  frames = 0;
  lastHud = now;
}

// mobile: hold 60 fps by stepping resolution down from the profile's, judged over 2 s
// windows (a frame over 20 ms is a missed vsync), and back up once frames are clean again.
// Still missing at the floor, render every other vsync for a steady 30.
const auto = { n: -240, missed: 0, clean: 0, top: quality.resolution, cap30: false, odd: false };   // skip startup
function autoResolution(ms) {
  if (ms > 250) return;   // tab switch or benchmark, not load
  if (++auto.n <= 0) return;
  if (ms > (auto.cap30 ? 40 : 20)) auto.missed++;
  if (auto.n < 120 || auto.cap30) return;
  const r = quality.resolution, miss = auto.missed / auto.n;
  auto.n = auto.missed = 0;
  if (miss > 0.04) {
    auto.clean = 0;
    if (r > 0.5) setResolution(r - 0.05);
    else if (miss > 0.25) auto.cap30 = true;
  } else if (miss <= 0.01 && ++auto.clean >= 3 && r < auto.top) {
    auto.clean = 0;
    setResolution(r + 0.05);
  }
}
function setResolution(r) {
  quality.resolution = Math.round(r * 20) / 20;
  resController.updateDisplay();
  resize();
  auto.n = -60;   // the resize hitches; let it settle
}

function tick(now) {
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (ui.debugCamera) {
    controls.update();
    clampCamera();
  } else if (!zenMode.active && !viewfinderActive && !fishingGame?.isActive() && !fishingGame?.isTransitioning()) {
    player.update(dt, camWater);
  }
  renderFrame(dt);
  frames++;
  if (now - lastHud > 500) updateHud(now);
}

function loop(now) {
  if (uncapped) { spin(); return; }
  if (auto.cap30 && (auto.odd = !auto.odd)) { requestAnimationFrame(loop); return; }
  if (benchmarking) last = now;
  else {
    if (quality.autoResolution) autoResolution(now - last);
    tick(now);
  }
  requestAnimationFrame(loop);
}

// uncapped: frames back-to-back off the display's clock (it still shows the latest one at
// each refresh), at most three in flight so the counter reads frames the GPU finished
const fences = [], chan = new MessageChannel();
chan.port1.onmessage = spin;
function spin() {
  if (!uncapped || document.hidden) {   // hidden: back to rAF, which pauses until visible
    fences.splice(0).forEach((s) => gl.deleteSync(s));
    requestAnimationFrame(loop);
    return;
  }
  while (fences.length && gl.clientWaitSync(fences[0], 0, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(fences.shift());
  if (fences.length < 3 && !benchmarking) {
    tick(performance.now());
    fences.push(gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0));
    gl.flush();
  }
  chan.port2.postMessage(0);
}

// --- Tidelinee Player & Minimal UI ----------------------------------------------
let debugVisible = false;
const perfEl = document.getElementById('perf');
function setDebugVisible(v) {
  debugVisible = v;
  perfEl?.classList.toggle('is-visible', v);
  if (v) gui.show();
  else gui.hide();
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyH' && !e.repeat) {
    if (fishingGame?.isActive()) {
      uiOverlay?.toggleFishingTip();
    } else {
      setDebugVisible(!debugVisible);
    }
  }
});

function applyQualityPreset(name) {
  if (name === 'Auto') {
    Object.assign(quality, { resolution: 0.6, msaa: 2, reflections: true, reflectionScale: 0.35, autoResolution: true });
  } else if (name === 'Smooth') {
    Object.assign(quality, { resolution: 0.65, msaa: 2, reflections: true, reflectionScale: 0.35, autoResolution: false });
  } else if (name === 'Balanced') {
    Object.assign(quality, { resolution: 0.75, msaa: 2, reflections: true, reflectionScale: 0.45, autoResolution: false });
  } else if (name === 'High') {
    Object.assign(quality, { resolution: 1.0, msaa: 4, reflections: true, reflectionScale: 0.5, autoResolution: false });
  }
  auto.top = quality.resolution;
  auto.cap30 = false;
  resController.updateDisplay();
  gui.controllersRecursive().forEach((c) => c.updateDisplay());
  resize();
}

let lastGlassPing = -10;
let fishingGame = null;
let viewfinderActive = false;
let lockCastGuardUntil = 0;
function isDeliberateModalOpen() {
  return Boolean(uiOverlay?.isMenuOpen() || uiOverlay?.isGuideOpen() || fishingGame?.isTransitioning());
}
let vfYaw = MIRAMAR.viewfinder.yaw;
let vfPitch = 0.02;
let activeInteractable = null;
let viewfinderCooldownUntil = 0;
const _vfCamDir = new THREE.Vector3();

function enterViewfinder() {
  const now = performance.now();
  if (viewfinderActive || now < viewfinderCooldownUntil) return false;
  viewfinderActive = true;
  viewfinderCooldownUntil = now + 250;
  vfYaw = MIRAMAR.viewfinder.yaw;
  vfPitch = 0.02;
  player.setEnabled(false);
  uiOverlay?.setViewfinderActive(true);
  if (!mobile && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock?.();
  }
  return true;
}

function exitViewfinder() {
  const now = performance.now();
  if (!viewfinderActive || now < viewfinderCooldownUntil) return;
  viewfinderActive = false;
  viewfinderCooldownUntil = now + 250;
  uiOverlay?.setViewfinderActive(false);
  player.setEnabled(true);
  if (!mobile && !uiOverlay?.isMenuOpen()) {
    player.engage();
  }
}

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== renderer.domElement) return;
  if (fishingGame?.isActive()) {
    fishingGame.lookDelta(-e.movementX * 0.0021, -e.movementY * 0.0021);
    return;
  }
  if (zenMode.active) {
    zenMode.lookDelta(-e.movementX * 0.0021, -e.movementY * 0.0021);
    return;
  }
  if (!viewfinderActive) return;
  vfYaw = THREE.MathUtils.clamp(vfYaw - e.movementX * 0.00075, -Math.PI * 0.92, -Math.PI * 0.08);
  vfPitch = THREE.MathUtils.clamp(vfPitch - e.movementY * 0.00075, -0.25, 0.35);
});

// Standard intuitive touch-drag panning inside Viewfinder, Zen Mode & Fishing
let vfTouchId = null;
let vfTouchLast = { x: 0, y: 0 };
if (mobile) {
  renderer.domElement.addEventListener('touchstart', (e) => {
    const touchLookOk = viewfinderActive || ((zenMode.active || fishingGame?.isActive()) && player.lookMode === 'touch');
    if (!touchLookOk || vfTouchId !== null) return;
    const t = e.changedTouches[0];
    vfTouchId = t.identifier;
    vfTouchLast.x = t.clientX;
    vfTouchLast.y = t.clientY;
  }, { passive: true });
  renderer.domElement.addEventListener('touchmove', (e) => {
    const touchLookOk = viewfinderActive || ((zenMode.active || fishingGame?.isActive()) && player.lookMode === 'touch');
    if (!touchLookOk || vfTouchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === vfTouchId) {
        const dx = t.clientX - vfTouchLast.x;
        const dy = t.clientY - vfTouchLast.y;
        vfTouchLast.x = t.clientX;
        vfTouchLast.y = t.clientY;
        if (fishingGame?.isActive()) {
          fishingGame.lookDelta(-dx * 0.0038, -dy * 0.0022);
        } else if (zenMode.active) {
          zenMode.lookDelta(-dx * 0.0038, -dy * 0.0022);
        } else {
          vfYaw = THREE.MathUtils.clamp(vfYaw - dx * 0.0014, -Math.PI * 0.92, -Math.PI * 0.08);
          vfPitch = THREE.MathUtils.clamp(vfPitch - dy * 0.0014, -0.25, 0.35);
        }
      }
    }
  }, { passive: true });
  const endVfTouch = (e) => {
    for (const t of e.changedTouches) {
      if (t.identifier === vfTouchId) vfTouchId = null;
    }
  };
  renderer.domElement.addEventListener('touchend', endVfTouch, { passive: true });
  renderer.domElement.addEventListener('touchcancel', endVfTouch, { passive: true });
}

let uiOverlay = null;
const player = new PlayerController(camera, renderer.domElement, {
  mobile,
  onStep: (surface) => ambientAudio.playFootstep(surface),
  onFirstWalk: () => uiOverlay?.startHintFadeTimer(),
  onOuterSwimBoundary: () => {
    uiOverlay?.showSkipToast(
      mobile
        ? 'Deep open sea ahead — open Menu to respawn at the promenade'
        : 'Deep open sea ahead — press R anytime to return to the promenade',
      5000,
    );
  },
  onPauseRequest: () => {
    if (viewfinderActive) exitViewfinder();
    if (zenMode.active) zenMode.exit(player);
    player.release();
    player.setMobileHudVisible(false);
    uiOverlay?.showLanding(true);
  },
  onLockChange: (locked) => {
    if (locked) {
      lockCastGuardUntil = performance.now() + 200;
    }
    if (!ui.debugCamera && !mobile && !zenMode.active) {
      if (viewfinderActive && !locked) {
        exitViewfinder();
      }
      if (locked) {
        uiOverlay?.hideLanding();
      } else if (!isDeliberateModalOpen() && !fishingGame?.isActive()) {
        uiOverlay?.showLanding(true);
      }
    }
  },
});

function triggerStoneSkip() {
  if (zenMode.active || viewfinderActive || uiOverlay.isMenuOpen() || player.isSwimming) return;
  beachInteractables.skipStone(
    camera,
    (skipNum) => ambientAudio.playSplash(skipNum),
    (totalSkips) => uiOverlay?.showSkipToast(`${totalSkips} skip${totalSkips > 1 ? 's' : ''} across the tide`),
  );
}

function handleInteract() {
  if (uiOverlay.isGuideOpen()) {
    uiOverlay.closeBeachGuide();
    return true;
  }
  if (zenMode.active || ui.debugCamera || uiOverlay.isMenuOpen()) return false;
  if (viewfinderActive) {
    exitViewfinder();
    return true;
  }
  if (!activeInteractable) return false;

  switch (activeInteractable.type) {
    case 'litter': {
      const res = cleanup.collectHovered();
      if (res) {
        uiOverlay.updateCleanupCount(res.collected, res.total);
        if (res.completed) {
          ambientAudio.playFinaleChord();
          sky.params.turbidity = 3.8;
          sunDirty = true;
        } else {
          ambientAudio.playChime();
          uiOverlay.showConservationNote(res.note.title, res.note.text);
        }
        return true;
      }
      return false;
    }
    case 'glass': {
      const glassRes = underwaterLife.collectHoveredGlass();
      if (glassRes) {
        ambientAudio.playSeaGlassSparkle();
        uiOverlay.updateSeaGlassCount(glassRes.found);
        if (glassRes.found >= glassRes.total) {
          ambientAudio.enableSeaGlassChimes(true);
          uiOverlay.unlockSunsetDusk();
          uiOverlay.showGlassReward();
        }
        return true;
      }
      return false;
    }
    case 'signboard':
      uiOverlay.openBeachGuide();
      return true;
    case 'fishing_boat':
      uiOverlay.openFishingConfirm();
      return true;
    case 'viewfinder':
      return enterViewfinder();
    case 'pebbles':
      triggerStoneSkip();
      return true;
    case 'seat':
      zenMode.enter(player, activeInteractable.seat);
      return true;
    default:
      return false;
  }
}

window.addEventListener('keydown', (e) => {
  if (e.repeat || ui.debugCamera) return;
  if (e.code === 'KeyE') {
    handleInteract();
  } else if (e.code === 'Escape' && uiOverlay?.isGuideOpen()) {
    uiOverlay.closeBeachGuide();
  } else if (e.code === 'KeyF') {
    triggerStoneSkip();
  } else if (e.code === 'KeyX') {
    uiOverlay?.dismissNote();
  } else if (e.code === 'KeyR' && !zenMode.active && !viewfinderActive && !fishingGame?.isActive()) {
    player.resetToSpawn();
  } else if (e.code === 'KeyJ' && fishingGame?.isActive()) {
    uiOverlay?.toggleFishingJournal(fishingGame.getCaughtIds(), fishingGame.getBestWeights());
  } else if (e.code === 'KeyQ' && fishingGame?.isActive()) {
    fishingGame.startExit();
  } else if (e.code === 'KeyK') {
    const playing = ambientAudio.toggleMusic();
    uiOverlay?.setMusicState(playing);
  } else if (e.code === 'KeyN') {
    const track = ambientAudio.nextTrack();
    uiOverlay?.setMusicState(true, track);
  } else if (e.code === 'KeyB' && !viewfinderActive) {
    if (fishingGame?.isActive() || fishingGame?.isTransitioning()) {
      uiOverlay?.showSkipToast('End fishing to meditate on shore', 2500);
      return;
    }
    if (zenMode.active) {
      zenMode.exit(player);
      player.engage();
    } else if (!uiOverlay.isMenuOpen()) {
      zenMode.enter(player, zenMode.findNearbySeat(player.pos));
    }
  } else if ((zenMode.active || viewfinderActive) && (e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' || e.code === 'ArrowUp')) {
    if (viewfinderActive) exitViewfinder();
    if (zenMode.active) {
      zenMode.exit(player);
      player.engage();
    }
  }
});

uiOverlay = createUIOverlay({
  mobile,
  defaultQuality: mobile ? 'Auto' : 'Balanced',
  initialTrack: ambientAudio.getCurrentTrack(),
  onStart: () => {
    ambientAudio.unlock();
    if (ui.debugCamera) {
      ui.debugCamera = false;
      controls.enabled = false;
      player.setEnabled(true);
    }
    if (fishingGame?.isActive()) player.lockPointer();
    else player.engage();
  },
  onQualityChange: (preset) => applyQualityPreset(preset),
  onLookModeChange: (mode) => player.setLookMode(mode),
  onArrowLook: (x, y) => player.setArrowLook(x, y),
  onSkyToggle: (isDusk) => {
    if (isDusk) {
      Object.assign(sky.params, { elevation: 3.2, azimuth: 124, turbidity: 4.8, cloudCoverage: 0.42, sunIntensity: 10.5 });
    } else {
      Object.assign(sky.params, { elevation: 12.5, azimuth: 122, turbidity: 3.4, cloudCoverage: 0.28, sunIntensity: 9.5 });
    }
    sunDirty = true;
  },
  onReturnSpawn: () => {
    if (zenMode.active) zenMode.exit(player);
    player.resetToSpawn();
  },
  onResetTide: () => {
    cleanup.reset();
    underwaterLife.reset();
    uiOverlay.updateSeaGlassCount(0);
    sky.params.turbidity = 3.4;
    sunDirty = true;
  },
  onMusicToggle: () => ambientAudio.toggleMusic(),
  onMusicNext: () => ambientAudio.nextTrack(),
  onMusicVolume: (v) => ambientAudio.setMusicVolume(v),
  onOceanVolume: (v) => ambientAudio.setOceanVolume(v),
  onMobileInteract: () => handleInteract(),
  onMobileSkip: () => triggerStoneSkip(),
  onMobileSwimInput: (dive, surface) => player.setTouchSwim(dive, surface),
  onExitMode: () => {
    if (viewfinderActive) exitViewfinder();
    if (zenMode.active) {
      zenMode.exit(player);
      player.engage();
    }
  },
  onPauseToggle: () => {
    if (zenMode.active) zenMode.exit(player);
    player.release();
    player.setMobileHudVisible(false);
    uiOverlay.showLanding(true);
  },
  onFishingStart: () => fishingGame?.startEnter(),
  onFishingEnd: () => fishingGame?.startExit(),
  onFishingActionDown: () => fishingGame?.handlePointerDown(),
  onFishingActionUp: () => fishingGame?.handlePointerUp(),
  onFishingRelease: () => fishingGame?.releaseCatch(),
});

fishingGame = createFishingGame({
  scene,
  camera,
  patchProp: terrain.patchProp,
  ambientAudio,
  uiOverlay,
  player,
  cleanup,
  mobile,
  onShoreExitReady: () => {
    player.setMobileHudVisible(mobile);
  },
});

renderer.domElement.addEventListener('mousedown', (e) => {
  if (e.button !== 0 || mobile || ui.debugCamera || uiOverlay.isMenuOpen()) return;
  if (fishingGame?.isActive()) {
    ambientAudio.unlock();
    if (!player.locked) player.lockPointer();
    if (performance.now() >= lockCastGuardUntil) {
      fishingGame.handlePointerDown();
    }
  }
});
window.addEventListener('mouseup', (e) => {
  if (e.button !== 0 || mobile) return;
  if (fishingGame?.isActive()) {
    fishingGame.handlePointerUp();
  }
});

renderer.domElement.addEventListener('click', () => {
  ambientAudio.unlock();
  if (fishingGame?.isActive() || fishingGame?.isTransitioning()) return;
  if (!ui.debugCamera && !mobile && !debugVisible && !uiOverlay.isMenuOpen()) {
    if (handleInteract()) return;
    if (!player.locked && !zenMode.active) player.engage();
  }
});

resize();
applySun();
player.syncCamera();
requestAnimationFrame(loop);
