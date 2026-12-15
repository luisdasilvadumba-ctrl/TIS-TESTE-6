/**
 * Holograma arquitectónico em Three.js: superfícies escuras com rebordo luminoso, milhares de
 * arestas de pormenor, reflexo no chão, mapa da cidade com trânsito e interface de mira.
 * Todo o modelo é construído em código (sem ficheiros 3D).
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildModel } from './modelo.js?v=3';
import { buildStatue, buildMemorial } from './monumentos.js?v=1';
import { createBelt } from './esteira.js?v=3';
import { createPhases } from './fases.js?v=6';

const canvas = document.getElementById('cena');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x04101a);
const overlay = new THREE.Scene(); // a mira desenha-se por cima, sem desfoque
const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 900);

// por omissão: a esteira das cinco fases; ?monumentos e ?cidade mostram as versões anteriores
const BELT = /[?&]monumentos/.test(location.search);
const FASES = !BELT && !/[?&]cidade/.test(location.search);
const STATUE = BELT ? V(0, 0, 0) : V(-112, 0, -92);
const MEMORIAL = BELT ? V(0, 0, 0) : V(8, 0, -128);
const statue = buildStatue(STATUE);
const towerParts = buildModel();
const memorial = buildMemorial(MEMORIAL);
const parts = [...towerParts, statue, memorial];
const solids = parts.flatMap((p) => p.solids);
const edges = parts.flatMap((p) => p.edges);
const fine = parts.flatMap((p) => p.fine);
const sparks = [];
const line = (list, a, b) => list.push(a.x, a.y, a.z, b.x, b.y, b.z);
const path = (list, points) => { for (let i = 1; i < points.length; i += 1) line(list, points[i - 1], points[i]); };
for (const g of solids) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i += 23) if (rand() > 0.55) sparks.push(p.getX(i), p.getY(i), p.getZ(i));
}

/* ------------------------------------------------------------------ materiais */
const uniforms = { uTime: { value: 0 }, uReveal: { value: reducedMotion ? 60 : -2 }, uFar: { value: FASES ? new THREE.Vector2(320, 620) : new THREE.Vector2(130, 300) } };

const surfaceMaterial = (strength, side = THREE.FrontSide) => new THREE.ShaderMaterial({
  uniforms: { ...uniforms, uStrength: { value: strength } },
  side,
  polygonOffset: true,
  polygonOffsetFactor: 1,
  polygonOffsetUnits: 1,
  transparent: strength < 1,
  depthWrite: strength === 1,
  vertexShader: `
    varying vec3 vWorld; varying vec3 vNormalW;
    void main(){
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz; vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: `
    uniform float uTime, uReveal, uStrength;
    varying vec3 vWorld; varying vec3 vNormalW;
    void main(){
      float y = abs(vWorld.y);
      if (y > uReveal) discard;
      vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld);
      float fres = pow(1.0 - abs(dot(n, v)), 2.4);
      float key = max(dot(n, normalize(vec3(-0.4, 0.75, 0.55))), 0.0);
      vec3 col = mix(vec3(0.016,0.065,0.11), vec3(0.075,0.23,0.34), key);
      col += vec3(0.22,0.62,0.8) * fres * 0.5;
      col += vec3(0.05,0.2,0.28) * exp(-y * 0.16);                    // luz que sobe da base
      col *= 0.9 + 0.1 * step(0.45, fract(y * 5.0));                  // linhas de varrimento
      col += vec3(0.25,0.8,0.9) * exp(-pow((y - mod(uTime * 7.0, 60.0)) * 1.3, 2.0)) * 0.28;
      col += vec3(0.6,1.0,1.0) * exp(-pow((uReveal - y) * 1.6, 2.0)) * 0.9;  // frente de construção
      gl_FragColor = vec4(col * uStrength, uStrength);
    }`,
});

const lineMaterial = (color, opacity, { depthTest = true } = {}) => new THREE.ShaderMaterial({
  uniforms: { ...uniforms, uColor: { value: new THREE.Color().setHex(color, THREE.LinearSRGBColorSpace) }, uOpacity: { value: opacity } },
  transparent: true,
  depthTest,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    varying vec3 vWorld;
    void main(){ vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `
    uniform float uTime, uReveal, uOpacity; uniform vec2 uFar; uniform vec3 uColor; varying vec3 vWorld;
    void main(){
      float y = abs(vWorld.y);
      if (y > uReveal + 2.5) discard;
      float sweep = exp(-pow((y - mod(uTime * 7.0, 60.0)) * 0.9, 2.0));
      float flicker = 0.94 + 0.06 * sin(uTime * 23.0 + vWorld.x * 3.0 + vWorld.y * 5.0);
      float built = smoothstep(uReveal + 2.5, uReveal - 1.0, y);
      float far = 1.0 - smoothstep(uFar.x, uFar.y, length(vWorld - cameraPosition));
      gl_FragColor = vec4(uColor * (1.0 + sweep * 0.9), uOpacity * flicker * far * mix(0.35, 1.0, built));
    }`,
});

const lineGeometry = (list) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
const body = mergeGeometries(solids.map((g) => { g.clearGroups(); return g; }));
const edgeGeo = lineGeometry(edges);
const fineGeo = lineGeometry(fine);

const building = new THREE.Group();
building.add(
  new THREE.Mesh(body, surfaceMaterial(1)),
  new THREE.LineSegments(edgeGeo, lineMaterial(0xa6e4f4, 0.42)),
  new THREE.LineSegments(fineGeo, lineMaterial(0x5ab4d4, 0.16)),
  new THREE.LineSegments(edgeGeo, lineMaterial(0x4fd8e0, 0.045, { depthTest: false })), // raio-X
  new THREE.Points(lineGeometry(sparks), new THREE.PointsMaterial({ color: 0xcffcff, size: 0.09, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })),
);
if (!BELT && !FASES) scene.add(building);

// reflexo no chão
const mirror = new THREE.Group();
mirror.add(
  new THREE.Mesh(body, surfaceMaterial(0.4, THREE.DoubleSide)),
  new THREE.LineSegments(edgeGeo, lineMaterial(0x7fd8f0, 0.17)),
);
mirror.scale.y = -1;
mirror.renderOrder = -2;
if (!BELT && !FASES) scene.add(mirror);

/* sino (a única peça quente) */
const bellProfile = [[0.02, 2], [0.42, 1.92], [0.62, 1.6], [0.7, 0.95], [0.92, 0.42], [1.2, 0.12], [1.22, 0]].map(([r, y]) => new THREE.Vector2(r, y));
const bellGeo = new THREE.LatheGeometry(bellProfile, 32);
const bell = new THREE.Group();
bell.add(
  new THREE.Mesh(bellGeo, new THREE.MeshBasicMaterial({ color: 0xd8344a, transparent: true, opacity: 0.8, side: THREE.DoubleSide })),
  new THREE.LineSegments(new THREE.EdgesGeometry(bellGeo, 12), new THREE.LineBasicMaterial({ color: 0xff9a8a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending })),
);
bell.position.set(0, 27.5, 0);
const yoke = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 0.35), new THREE.MeshBasicMaterial({ color: 0x2a6f86 }));
yoke.position.set(0, 29.65, 0);
scene.add(bell, yoke);

/* chama da tocha, a outra peça quente */
const flame = new THREE.Group();
const flameGeo = new THREE.IcosahedronGeometry(0.62, 1);
flame.add(
  new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: 0xffa73a, transparent: true, opacity: 0.85 })),
  new THREE.LineSegments(new THREE.EdgesGeometry(flameGeo), new THREE.LineBasicMaterial({ color: 0xffe0a0, transparent: true, blending: THREE.AdditiveBlending })),
);
flame.position.copy(statue.flame);
flame.scale.set(1, 1.7, 1);
scene.add(flame);

/* céu: neblina azul-petróleo no horizonte e um clarão ao alto */
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: { uTime: uniforms.uTime },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform float uTime; varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir);
      vec3 col = mix(vec3(0.006,0.024,0.042), vec3(0.003,0.012,0.026), smoothstep(0.0, 0.7, abs(d.y)));
      col += vec3(0.016,0.062,0.095) * exp(-abs(d.y) * 7.0);
      float glow = pow(max(dot(d, normalize(vec3(0.55, 0.16, -0.8))), 0.0), 9.0);
      col += vec3(0.07,0.17,0.24) * glow * (0.92 + 0.08 * sin(uTime * 0.7));
      gl_FragColor = vec4(col, 1.0);
    }`,
}));
sky.renderOrder = -3;
sky.frustumCulled = false;
const skyGroup = new THREE.Group();
skyGroup.renderOrder = -3;
skyGroup.add(sky);
scene.add(skyGroup);

/* ------------------------------------------------------------------ chão: mapa da cidade */
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(900, 900),
  new THREE.MeshBasicMaterial({ color: 0x082436, transparent: true, opacity: 0.58 }), // escreve profundidade para o desfoque
);
ground.rotation.x = -Math.PI / 2;
ground.renderOrder = -1;
scene.add(ground);

const roadLines = [];
const kerbs = [];
const routes = [];
function road(points, width, lanes = 2) {
  const c = new THREE.CatmullRomCurve3(points.map(([x, z]) => V(x, 0.04, z)), false, 'catmullrom', 0.3);
  const n = Math.round(c.getLength() / 1.4);
  const offset = (t, o) => {
    const p = c.getPointAt(t);
    const d = c.getTangentAt(t);
    return V(p.x - d.z * o, p.y, p.z + d.x * o);
  };
  for (const o of [-width / 2, width / 2]) path(kerbs, Array.from({ length: n + 1 }, (_, i) => offset(i / n, o)));
  for (const o of [-width / 2 - 0.5, width / 2 + 0.5]) path(roadLines, Array.from({ length: n + 1 }, (_, i) => offset(i / n, o)));
  for (let i = 0; i < n; i += 2) line(roadLines, offset(i / n, 0), offset((i + 1) / n, 0));
  for (let l = 0; l < lanes; l += 1) routes.push({ c, o: (l - (lanes - 1) / 2) * (width / (lanes + 0.4)), dir: l < lanes / 2 ? 1 : -1 });
}
// o mapa à volta da torre; na esteira das fases as vias afastam-se para lhe dar lugar
const roundabout = FASES ? { x: -92, z: -108, inner: 22, outer: 38 } : { x: -31, z: 0, inner: 11, outer: 19 };
if (FASES) {
  road([[-260, -46], [-60, -46], [60, -46], [260, -46]], 9, 4);
  road([[-260, 62], [0, 62], [260, 62]], 8, 4);
  road([[-260, -158], [0, -162], [260, -150]], 6, 3);
  road([[142, -260], [142, 0], [142, 160]], 8, 4);
  road([[-148, -260], [-148, -46], [-152, 62], [-146, 160]], 6, 3);
  road([[38, -260], [38, -100], [38, -46]], 6, 2);
  road([[-92, -108], [-60, -78], [-34, -46]], 6, 2);
  road([[-92, -108], [-148, -70]], 5, 2);
  road([[-92, -108], [-160, -170], [-230, -240]], 5, 2);
  road([[-92, -108], [-30, -162], [10, -260]], 5, 2);
} else {
  road([[-160, 17], [-40, 17], [0, 17], [60, 17], [170, 17]], 5, 4);
  road([[-160, -17], [60, -17], [170, -17]], 3.6);
  road([[56, -160], [56, 0], [56, 160]], 4.4, 3);
  road([[-26, -160], [-26, -45], [-30, -17], [-31, 17], [-27, 50], [-27, 160]], 3.4);
  road([[-31, 0], [-60, -18], [-110, -46], [-170, -60]], 3.2);
  road([[-31, 0], [-55, 30], [-90, 66], [-130, 110]], 3.2);
  road([[-160, 46], [-30, 46], [56, 52], [170, 90]], 3);
  road([[-80, -150], [-20, -70], [56, -44], [160, -40]], 3);
}
for (const r of [roundabout.inner, (roundabout.inner + roundabout.outer) / 2, roundabout.outer]) {
  path(kerbs, Array.from({ length: 97 }, (_, i) => V(roundabout.x + Math.cos((i / 96) * Math.PI * 2) * r, 0.04, roundabout.z + Math.sin((i / 96) * Math.PI * 2) * r)));
}
for (let i = 0; i < 8; i += 1) {
  const a = (i / 8) * Math.PI * 2 + 0.4;
  line(roadLines, V(roundabout.x + Math.cos(a) * roundabout.inner, 0.04, roundabout.z + Math.sin(a) * roundabout.inner),
    V(roundabout.x + Math.cos(a) * roundabout.outer, 0.04, roundabout.z + Math.sin(a) * roundabout.outer));
}
// quarteirões
for (let i = 0; i < (FASES ? 520 : 260); i += 1) {
  const x = (rand() - 0.5) * (FASES ? 460 : 300);
  const z = (rand() - 0.5) * (FASES ? 400 : 300) - (FASES ? 60 : 0);
  if (FASES ? x > -122 && x < 118 && z > -36 && z < 54 : x > -52 && x < 56 && z > -24 && z < 25) continue;
  if (Math.hypot(x - STATUE.x, z - STATUE.z) < 28 || (Math.abs(x - MEMORIAL.x) < 32 && z > MEMORIAL.z - 24 && z < MEMORIAL.z + 60)) continue;
  const w = 3 + rand() * 9;
  const d = 3 + rand() * 9;
  const rect = (y) => [V(x, y, z), V(x + w, y, z), V(x + w, y, z + d), V(x, y, z + d), V(x, y, z)];
  path(roadLines, rect(0.03));
  if (rand() > 0.72) {
    const h = 0.4 + rand() * 1.6;
    path(roadLines, rect(h));
    for (const p of rect(0).slice(0, 4)) line(roadLines, p, p.clone().setY(h));
  }
}
const [west, east, north, south] = FASES ? [-108, 112, -26, 38] : [-22, 52, -12, 12];
path(kerbs, [V(west, 0.05, north), V(east, 0.05, north), V(east, 0.05, south), V(west, 0.05, south), V(west, 0.05, north)]);
if (!BELT) scene.add(
  new THREE.LineSegments(lineGeometry(roadLines), lineMaterial(0x3590b4, 0.75)),
  new THREE.LineSegments(lineGeometry(kerbs), lineMaterial(0x6fdcee, 0.9)),
);

const dotTexture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#fff');
  g.addColorStop(0.35, 'rgba(255,255,255,.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const points = (positions, size, opacity, extra = {}) => new THREE.Points(
  positions instanceof THREE.BufferGeometry ? positions : lineGeometry(positions),
  new THREE.PointsMaterial({ map: dotTexture, size, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...extra }),
);

const lattice = [];
for (let x = -120; x <= 120; x += 3) for (let z = -120; z <= 120; z += 3) lattice.push(x, 0.02, z);
for (let x = -51; x <= 55.5; x += 1.5) for (let z = -13.5; z <= 13.5; z += 1.5) lattice.push(x, 0.02, z);
for (const c of [STATUE, MEMORIAL]) for (let x = -24; x <= 24; x += 2) for (let z = -24; z <= 24; z += 2) lattice.push(c.x + x, 0.02, c.z + z);
if (FASES) {
  for (let x = -261; x <= 261; x += 4.5) for (let z = -261; z <= 90; z += 4.5) if (Math.abs(x) > 120 || z < -120) lattice.push(x, 0.02, z);
  for (let x = -108; x <= 112; x += 2) for (let z = -26; z <= 38; z += 2) lattice.push(x, 0.02, z);
  const lamps = [];
  for (let i = 0; i < kerbs.length; i += 6) {
    const from = V(kerbs[i], kerbs[i + 1], kerbs[i + 2]);
    const to = V(kerbs[i + 3], kerbs[i + 4], kerbs[i + 5]);
    const n = Math.max(1, Math.round(from.distanceTo(to) / 3.2));
    for (let j = 0; j < n; j += 1) lamps.push(...from.clone().lerp(to, j / n).setY(0.12).toArray());
  }
  scene.add(points(lamps, 0.75, 0.85, { color: 0xaef0ff }));
}
scene.add(points(lattice, 0.42, 0.7, { color: 0x3f93b4 }));

/* trânsito */
const cars = [];
const tints = [0xffffff, 0xffffff, 0xffc060, 0xff4a56, 0x59ffb0, 0x8fd8ff].map((h) => new THREE.Color(h));
const carColors = [];
for (const route of routes) {
  const n = Math.round(route.c.getLength() / 5.5);
  for (let i = 0; i < n; i += 1) {
    cars.push({ ...route, t: rand(), speed: (2.5 + rand() * 4) / route.c.getLength() });
    const k = tints[Math.floor(rand() * tints.length)];
    carColors.push(k.r, k.g, k.b);
  }
}
const carGeo = new THREE.BufferGeometry()
  .setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(cars.length * 3), 3))
  .setAttribute('color', new THREE.Float32BufferAttribute(carColors, 3));
const traffic = points(carGeo, FASES ? 2.1 : 1.25, 1, { vertexColors: true });
traffic.frustumCulled = false;
if (!BELT) scene.add(traffic);
const TRAIL = 5;
const trailPositions = new THREE.BufferAttribute(new Float32Array(cars.length * TRAIL * 6), 3);
const trailColors = new Float32Array(cars.length * TRAIL * 6);
cars.forEach((car, i) => {
  for (let j = 0; j < TRAIL * 2; j += 1) {
    const fade = 1 - Math.ceil(j / 2) / TRAIL;
    for (let c = 0; c < 3; c += 1) trailColors[(i * TRAIL * 2 + j) * 3 + c] = carColors[i * 3 + c] * fade * fade;
  }
});
const trailGeo = new THREE.BufferGeometry().setAttribute('position', trailPositions)
  .setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
const trails = new THREE.LineSegments(trailGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
trails.frustumCulled = false;
if (!BELT) scene.add(trails);
const point = new THREE.Vector3();
const tangent = new THREE.Vector3();
function place(car, t, buffer, index) {
  const u = (t + 1) % 1;
  car.c.getPointAt(u, point);
  car.c.getTangentAt(u, tangent);
  buffer.setXYZ(index, point.x - tangent.z * car.o, 0.18, point.z + tangent.x * car.o);
}
function drive(dt) {
  const p = carGeo.attributes.position;
  cars.forEach((car, i) => {
    car.t = (car.t + car.speed * car.dir * dt + 1) % 1;
    place(car, car.t, p, i);
    const step = (0.7 / car.c.getLength()) * car.dir;
    for (let j = 0; j < TRAIL; j += 1) {
      place(car, car.t - step * j, trailPositions, (i * TRAIL + j) * 2);
      place(car, car.t - step * (j + 1), trailPositions, (i * TRAIL + j) * 2 + 1);
    }
  });
  p.needsUpdate = true;
  trailPositions.needsUpdate = true;
}

/* poeira e bokeh: o movimento faz-se na GPU; perto da câmara os pontos desfocam */
const COUNT = 1100;
const dustPos = new Float32Array(COUNT * 3);
const dustSeed = new Float32Array(COUNT * 2);
for (let i = 0; i < COUNT; i += 1) {
  dustPos.set([(rand() - 0.5) * 170, rand() * 60, (rand() - 0.5) * 170], i * 3);
  dustSeed.set([rand(), rand()], i * 2);
}
const dustGeo = new THREE.BufferGeometry()
  .setAttribute('position', new THREE.BufferAttribute(dustPos, 3))
  .setAttribute('seed', new THREE.BufferAttribute(dustSeed, 2));
const dustMaterial = new THREE.ShaderMaterial({
  uniforms: { uTime: uniforms.uTime, uFocus: { value: 90 }, uScale: { value: 1 } },
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: `
    attribute vec2 seed; uniform float uTime, uFocus, uScale; varying float vSoft; varying float vAlpha; varying vec3 vTint;
    void main(){
      vec3 p = position;
      p.y = mod(p.y + uTime * (0.25 + seed.x * 0.6), 60.0);
      p.x += sin(uTime * 0.13 + seed.y * 6.28) * 2.5;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      float dist = -mv.z;
      vSoft = clamp(abs(dist - uFocus) / (uFocus * 0.65), 0.0, 1.0);
      float size = (0.16 + seed.x * 0.22 + vSoft * vSoft * 0.9 * step(0.72, seed.y));
      gl_PointSize = min(size * uScale / max(dist, 4.0), 46.0 * uScale / 900.0);
      vAlpha = mix(0.75, 0.2, vSoft) * (0.6 + 0.4 * sin(uTime * 1.7 + seed.x * 40.0));
      vTint = seed.y > 0.93 ? vec3(1.0, 0.62, 0.3) : vec3(0.45, 0.82, 1.0);
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    varying float vSoft; varying float vAlpha; varying vec3 vTint;
    void main(){
      float r = length(gl_PointCoord - 0.5) * 2.0;
      if (r > 1.0) discard;
      float disc = smoothstep(1.0, mix(0.15, 0.8, vSoft), r) * (1.0 + vSoft * 0.5 * smoothstep(0.5, 0.9, r));
      gl_FragColor = vec4(vTint, disc * vAlpha);
    }`,
});
const motes = new THREE.Points(dustGeo, dustMaterial);
motes.frustumCulled = false;
scene.add(motes);

/* mira à volta do campanário */
const reticle = new THREE.Group();
const arcs = (radius, spans, color, opacity) => {
  const list = [];
  for (const [from, to] of spans) {
    path(list, Array.from({ length: 25 }, (_, i) => {
      const a = from + ((to - from) * i) / 24;
      return V(Math.cos(a) * radius, Math.sin(a) * radius, 0);
    }));
  }
  const mesh = new THREE.LineSegments(lineGeometry(list), new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthTest: false, blending: THREE.AdditiveBlending }));
  mesh.renderOrder = 3;
  reticle.add(mesh);
  return mesh;
};
const ticks = [];
for (let i = 0; i < 72; i += 1) {
  const a = (i / 72) * Math.PI * 2;
  const r = i % 6 === 0 ? 5.85 : 5.55;
  if (Math.abs(Math.sin(a)) < 0.8) line(ticks, V(Math.cos(a) * 5.35, Math.sin(a) * 5.35, 0), V(Math.cos(a) * r, Math.sin(a) * r, 0));
}
for (const side of [-1, 1]) {
  for (const x of [6.3, 6.9]) path(ticks, [V(side * (x + 0.45), 0.5, 0), V(side * x, 0, 0), V(side * (x + 0.45), -0.5, 0)]);
  path(ticks, [V(side * 7.9, 0, 0), V(side * 10.5, 0, 0), V(side * 11.4, 0.9, 0), V(side * 13, 0.9, 0)]);
}
reticle.add(new THREE.LineSegments(lineGeometry(ticks), new THREE.LineBasicMaterial({ color: 0x52ffc0, transparent: true, opacity: 0.55, depthTest: false, blending: THREE.AdditiveBlending })));
const inner = arcs(4.6, [[0.35, 1.1], [2.05, 2.8], [3.5, 4.25], [5.2, 5.95]], 0x52ffc0, 0.85);
const middle = arcs(4.95, [[0.5, 0.95], [2.2, 2.65], [3.65, 4.1], [5.35, 5.8]], 0x52ffc0, 0.4);
arcs(10, [[0, Math.PI * 2]], 0x4fa8b8, 0.2);
reticle.position.set(0, 28.8, 0);
overlay.add(reticle);

/* ------------------------------------------------------------------ pós-processamento */
const sceneTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(1, 1) });
const composer = new EffectComposer(renderer, sceneTarget);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.5, 0.42);
composer.addPass(bloom);
const finish = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null }, tDepth: { value: null }, uTime: uniforms.uTime, uTexel: { value: new THREE.Vector2() },
    uFocus: { value: 90 }, uNear: { value: camera.near }, uFar: { value: camera.far }, uBlur: { value: 7 },
  },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth; uniform float uTime, uFocus, uNear, uFar, uBlur; uniform vec2 uTexel; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
    float dist(vec2 uv){ return (uNear * uFar) / (uFar - texture2D(tDepth, uv).x * (uFar - uNear)); }
    void main(){
      vec2 d = vUv - 0.5;
      // o ponto mais próximo à volta: as arestas finas ficam nítidas com o seu volume
      float z = dist(vUv);
      for (int i = 0; i < 4; i++) {
        float a = float(i) * 1.5708 + 0.785;
        z = min(z, dist(vUv + vec2(cos(a), sin(a)) * 3.0 * uTexel));
      }
      float off = (z - uFocus) / uFocus;
      float coc = off > 0.0 ? smoothstep(0.3, 1.25, off) : smoothstep(0.2, 0.6, -off);
      coc = max(coc, smoothstep(0.4, 0.62, abs(d.x)) * 0.45);
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float total = 1.0;
      for (int i = 0; i < 28; i++) {
        float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 28.0);
        vec3 s = texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * coc * uBlur * uTexel).rgb;
        float w = 1.0 + dot(s, s) * 3.0 * coc; // as luzes abrem em bokeh
        col += s * w; total += w;
      }
      col /= total;
      vec2 ca = d * dot(d, d) * 0.012;
      col.r = mix(col.r, texture2D(tDiffuse, vUv + ca).r, 0.35 * (1.0 - coc));
      col.b = mix(col.b, texture2D(tDiffuse, vUv - ca).b, 0.35 * (1.0 - coc));
      col += vec3(0.012,0.05,0.075) * smoothstep(0.75, 0.0, length(d - vec2(0.2, 0.28)));   // neblina
      col += vec3(0.004,0.014,0.022);                                                       // pretos azulados
      col *= 1.0 - dot(d, d) * 0.75;
      col += (h(vUv * 900.0 + fract(uTime)) - 0.5) * 0.03;
      gl_FragColor = vec4(col, 1.0);
    }`,
});
// a profundidade é a do alvo que o RenderPass acabou de desenhar
const drawFinish = finish.render.bind(finish);
finish.render = (r, write, read, ...rest) => {
  finish.uniforms.tDepth.value = read.depthTexture;
  drawFinish(r, write, read, ...rest);
};
composer.addPass(finish);

/* ------------------------------------------------------------------ câmara */
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minDistance = 16;
controls.maxDistance = FASES ? 460 : 190;

const tower = { name: '(TORRE DA IDEIA)', top: V(0, 42.5, 0), mark: V(0, 28.8, 0), size: 1 };
const views = [
  { ...tower, target: V(9, 14, 0), radius: 98, azimuth: -0.62, polar: 1.04, sway: 0.16 }, // geral
  { ...tower, target: V(0, 30, 0), radius: 33, azimuth: 0.35, polar: 1.3, sway: 0.5 }, // campanário
  { ...tower, target: V(17, 10, 0), radius: 66, azimuth: 0.0, polar: 1.36, sway: 0.12 }, // fachada
  { // estátua
    name: '(ESTÁTUA DA LIBERDADE)', top: statue.flame.clone().setY(38.5), mark: V(STATUE.x, 29.4, STATUE.z), size: 1.05,
    target: V(STATUE.x, 20, STATUE.z), radius: 74, azimuth: 0.42, polar: 1.33, sway: 0.45,
  },
  { // colunata
    name: '(MEMORIAL DA COLUNATA)', top: V(MEMORIAL.x, 21, MEMORIAL.z), mark: V(MEMORIAL.x, 7.5, MEMORIAL.z + 9.5), size: 1.5,
    target: V(MEMORIAL.x, 7, MEMORIAL.z + 6), radius: 86, azimuth: 0.1, polar: 1.3, sway: 0.28,
  },
];
const spherical = new THREE.Spherical();
const wanted = new THREE.Vector3();
const current = { target: views[0].target.clone(), radius: 150, azimuth: -1.2, polar: 0.8 };
let view = 0;
let held = 0;
let auto = !reducedMotion;
let flying = true;
const autoButton = document.getElementById('auto');
const setAuto = (on) => { auto = on; autoButton.setAttribute('aria-pressed', String(on)); };
setAuto(auto);
autoButton.addEventListener('click', () => { setAuto(!auto); if (auto) takeOver(); });
let belt = null;
if (BELT) {
  belt = createBelt({
    scene, surfaceMaterial, lineMaterial, reducedMotion,
    items: [
      { parts: towerParts, centre: 15.5, scale: 0.52, extras: [bell, yoke] },
      { parts: [statue], centre: 0, scale: 0.85, extras: [flame] },
      { parts: [memorial], centre: 0, scale: 0.82, extras: [] },
    ],
  });
  const station = (name, height, mark, size, radius, x = 0) => ({
    name, top: V(x, belt.deck + height + 2, 0), mark: V(x, belt.deck + mark, 0), size,
    target: V(0, belt.deck + height * 0.42, 0), radius, azimuth: -0.42, polar: 1.2, sway: 0.2,
  });
  views.splice(0, views.length,
    station('(TORRE DA IDEIA)', 22, 15, 0.62, 64, -8),
    station('(ESTÁTUA DA LIBERDADE)', 31.5, 25, 0.8, 74),
    station('(MEMORIAL DA COLUNATA)', 18, 7, 1.05, 66));
  current.target.copy(views[0].target);

  // botões e legendas próprios da esteira
  const buttons = [...document.querySelectorAll('[data-vista]')];
  buttons.forEach((button, i) => { if (i < 3) button.textContent = ['Torre', 'Estátua', 'Colunata'][i]; else button.remove(); });
  autoButton.textContent = 'Esteira automática';
  document.querySelector('.esq b').textContent = 'MOTOR ON';
  document.querySelector('.dir b').textContent = '415 V';
}

let phases = null;
if (FASES) {
  scene.remove(bell, yoke, flame);
  document.body.classList.add('fases');
  phases = createPhases({ scene, surfaceMaterial, lineMaterial, reducedMotion });
  views.splice(0, views.length, ...phases.views);
  current.target.copy(views[0].target);
  Object.assign(current, { radius: 260, azimuth: 0, polar: views[0].polar });

  const nav = document.querySelector('.controlos');
  document.querySelectorAll('[data-vista]').forEach((button) => button.remove());
  ['Vista geral', 'Descoberta', 'Incubação', 'Validação', 'Aceleração', 'Escala'].forEach((text, i) => {
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text });
    button.dataset.vista = i;
    button.addEventListener('click', () => { phases.close(); takeOver(); view = i; setAuto(false); });
    nav.insertBefore(button, autoButton);
  });
  phases.onOpen = (i) => { takeOver(); view = i; setAuto(false); };
  phases.onToggle = (open) => window.holograma?.onVisit?.(open);
  autoButton.textContent = 'Percurso automático';
  document.querySelector('.esq b').textContent = 'MOTOR ON';
  document.querySelector('.dir b').textContent = '415 V';
}

function takeOver() {
  tourGoal = null;
  spherical.setFromVector3(wanted.copy(camera.position).sub(controls.target));
  Object.assign(current, { radius: spherical.radius, azimuth: spherical.theta, polar: spherical.phi });
  current.target.copy(controls.target);
  flying = true;
  held = 0;
}
document.querySelectorAll('[data-vista]').forEach((button) => button.addEventListener('click', () => {
  takeOver();
  view = Number(button.dataset.vista);
  setAuto(false);
}));
controls.addEventListener('start', () => { setAuto(false); });
// dentro do site: a roda desloca a página e o toque também
const EMBED = /[?&]embed/.test(location.search);
if (EMBED) {
  document.body.classList.add('embed');
  controls.enableZoom = false;
  if (matchMedia('(pointer: coarse)').matches) { controls.enabled = false; canvas.style.touchAction = 'pan-y'; }
}
let tourGoal = null;
// só arrastar ou a roda interrompem um voo; um simples clique não
let press = null;
canvas.addEventListener('pointerdown', (event) => { press = [event.clientX, event.clientY]; });
canvas.addEventListener('pointermove', (event) => {
  if (event.buttons && press && controls.enabled && Math.hypot(event.clientX - press[0], event.clientY - press[1]) > 8) { flying = false; tourGoal = null; }
});
canvas.addEventListener('wheel', () => { flying = false; }, { passive: true });

function moveCamera(dt, time) {
  if (!auto && !flying && !tourGoal) return controls.update();
  if (auto) {
    held += dt;
    if (held > 9) { held = 0; view = (view + 1) % views.length; }
  }
  let goal = tourGoal ?? views[view];
  // em ecrãs ao alto a esteira roda para a vertical e cabe inteira
  const upright = FASES && !tourGoal && view === 0 && camera.aspect < 0.9;
  if (upright) goal = { ...goal, radius: 176, azimuth: -1.28, polar: 0.72, sway: 0.02 };
  const k = reducedMotion ? 1 : 1 - Math.exp(-dt * (tourGoal ? 4 : 1.5));
  // em ecrãs altos afasta-se para o edifício caber
  const fit = Math.max(1, 1.45 / camera.aspect) ** (upright ? 0.6 : 0.85);
  current.target.lerp(goal.target, k);
  // quando o destino está longe, sobe e afasta-se, como um voo
  const lift = Math.min(60, current.target.distanceTo(goal.target) * 0.55);
  current.radius += (goal.radius * fit + lift - current.radius) * k;
  current.polar += (goal.polar - current.polar) * k;
  const azimuth = goal.azimuth + (reducedMotion ? 0 : Math.sin(time * 0.16) * goal.sway);
  current.azimuth += (azimuth - current.azimuth) * k;
  camera.position.setFromSphericalCoords(current.radius, current.polar, current.azimuth).add(current.target);
  controls.target.copy(current.target);
  camera.lookAt(current.target);
  const arrived = current.target.distanceTo(goal.target) < 0.4 && Math.abs(goal.radius * fit - current.radius) < 0.4;
  if (!auto && arrived && !tourGoal) flying = false;
}

/* ------------------------------------------------------------------ ciclo */
function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(w, h);
  finish.uniforms.uTexel.value.set(1 / w, 1 / h);
  finish.uniforms.uBlur.value = Math.max(4, h * 0.011);
  dustMaterial.uniforms.uScale.value = h * renderer.getPixelRatio() * 1.6;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

const target = document.getElementById('alvo');
const readouts = [document.getElementById('dist'), document.getElementById('vel'), document.getElementById('alt')];
const label = document.getElementById('nome');
const projected = new THREE.Vector3();
let last = performance.now();
let frame;
let tick = 0;
renderer.setAnimationLoop(frame = (now) => {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const time = uniforms.uTime.value + (reducedMotion ? 0 : dt);
  uniforms.uTime.value = time;
  uniforms.uReveal.value = Math.min(60, uniforms.uReveal.value + dt * 13);
  moveCamera(dt, time);
  if (!reducedMotion) {
    drive(dt);
    bell.rotation.z = Math.sin(time * 1.6) * 0.12;
    inner.rotation.z = Math.sin(time * 0.7) * 0.18;
    middle.rotation.z = -time * 0.25;
  } else drive(0);
  belt?.show(view);
  belt?.update(dt, time);
  phases?.update(dt, time, camera, canvas.clientWidth, canvas.clientHeight);
  const here = views[view];
  const built = uniforms.uReveal.value;
  bell.visible = yoke.visible = built > 29;
  flame.visible = built > 36;
  flame.rotation.y = time * 0.9;
  // a mira só aparece depois de a câmara chegar
  reticle.visible = built > 29 && (belt ? !belt.moving : !flying && !auto || controls.target.distanceTo(here.target) < 6);
  if (phases) reticle.visible = false;
  reticle.position.copy(here.mark);
  reticle.scale.setScalar(here.size);
  reticle.quaternion.copy(camera.quaternion);
  if (label.textContent !== here.name) label.textContent = here.name;

  // a legenda do alvo segue o topo da torre, sem sair do ecrã
  projected.copy(here.top).project(camera);
  const x = (projected.x * 0.5 + 0.5) * canvas.clientWidth;
  const y = (-projected.y * 0.5 + 0.5) * canvas.clientHeight;
  target.style.left = `${Math.max(60, Math.min(canvas.clientWidth - 60, x))}px`;
  target.style.top = `${Math.max(78, y)}px`;
  tick += dt;
  if (tick > 0.2) {
    tick = 0;
    const distance = camera.position.distanceTo(controls.target);
    readouts[0].textContent = `${Math.round(distance)} m`;
    readouts[1].textContent = belt ? `${(1.2 + belt.speed * 0.12).toFixed(1)} m/s` : `${Math.round(240 + Math.sin(time) * 9)} mph`;
    readouts[2].textContent = `${Math.round(camera.position.y)} m`;
  }
  const focus = camera.position.distanceTo(controls.target);
  finish.uniforms.uFocus.value = focus;
  dustMaterial.uniforms.uFocus.value = focus;
  composer.render();
  renderer.autoClear = false;
  renderer.render(overlay, camera);
  renderer.autoClear = true;
});

const STAGE_IDS = ['descoberta', 'incubacao', 'validacao', 'aceleracao', 'escala'];
window.holograma = {
  setView: (n) => { takeOver(); view = n; setAuto(false); },
  onVisit: null,
  enter(stage) { document.querySelectorAll('.mais')[STAGE_IDS.indexOf(stage)]?.click(); },
  setActive(on) { renderer.setAnimationLoop(on ? frame : null); },
  /** percurso guiado pelo scroll: 0 é a vista geral, depois cada fase com uma pausa */
  tour(t) {
    if (!phases || document.querySelector('.painel:not([hidden])')) return null;
    const n = STAGE_IDS.length;
    const x = THREE.MathUtils.clamp(t, 0, 1) * n;
    const segment = Math.min(n - 1, Math.floor(x));
    const frac = x - segment;
    const travel = THREE.MathUtils.smootherstep(frac, 0.2, 0.8);
    const from = views[segment];
    const to = views[segment + 1];
    const mix = (key) => THREE.MathUtils.lerp(from[key], to[key], travel);
    setAuto(false);
    flying = true;
    view = travel > 0.5 ? segment + 1 : segment;
    tourGoal = t > 0 ? {
      target: from.target.clone().lerp(to.target, travel),
      radius: mix('radius'), polar: mix('polar'), azimuth: mix('azimuth'), sway: mix('sway') * 0.4,
    } : null;
    if (travel >= 1) return STAGE_IDS[segment];
    if (travel <= 0) return segment > 0 ? STAGE_IDS[segment - 1] : null;
    return null;
  },
};
