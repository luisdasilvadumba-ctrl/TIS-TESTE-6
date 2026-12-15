/**
 * Aspeto holográfico da esteira: veste de luz as peças originais, põe-na sobre a cidade à noite
 * e trata do brilho e do desfoque. Só muda o desenho — a interação é a da esteira original.
 * Tem a mesma interface que createHologram: update, render, resize e dispose.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BELT } from './config.js?v=30';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createNight(scene, renderer, camera, { paths, materials, msaa = 4, bloom = true, pale = false }) {
  // sobre branco a luz não soma: usam-se azuis cheios, sem brilho nem desfoque
  const ink2 = (dark, onWhite) => (pale ? onWhite : dark);
  const blending = pale ? THREE.NormalBlending : THREE.AdditiveBlending;
  const uniforms = { uTime: { value: 0 }, uPixel: { value: 1 } };
  const owned = [];
  const own = (thing) => { owned.push(thing); return thing; };
  const shader = (vertexShader, fragmentShader, extra = {}) => own(new THREE.ShaderMaterial({
    uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, ...extra,
  }));

  /* ---------------- materiais ---------------- */

  const vertex = `
    varying vec3 vWorld; varying vec3 vNormalW;
    void main(){
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz; vNormalW = normalize(mat3(modelMatrix) * normal);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`;
  const surface = shader(vertex, pale ? `
    uniform float uTime; varying vec3 vWorld; varying vec3 vNormalW;
    void main(){
      vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld);
      float rim = pow(1.0 - abs(dot(n, v)), 1.6);
      float line = step(0.55, fract(gl_FragCoord.y / 5.0 - uTime * 1.4));
      float sweep = exp(-pow((vWorld.x - (mod(uTime * 4.0, 34.0) - 17.0)) * 1.3, 2.0));
      float rise = exp(-pow((vWorld.y - mod(uTime * 0.9, 3.5)) * 6.0, 2.0));
      float flicker = 0.94 + 0.06 * sin(uTime * 23.0) * sin(uTime * 7.3);
      vec3 col = mix(vec3(0.1,0.52,0.96), vec3(0.0,0.74,0.93), clamp(vWorld.y * 0.7 + sweep, 0.0, 1.0));
      float alpha = (0.05 + rim * 0.34 + line * 0.07 + sweep * 0.3 + rise * 0.16) * flicker;
      gl_FragColor = vec4(col, alpha);
    }` : `
    uniform float uTime; varying vec3 vWorld; varying vec3 vNormalW;
    void main(){
      vec3 n = normalize(vNormalW), v = normalize(cameraPosition - vWorld);
      float rim = pow(1.0 - abs(dot(n, v)), 2.4);
      float key = max(dot(n, normalize(vec3(-0.4, 0.75, 0.55))), 0.0);
      vec3 col = mix(vec3(0.016,0.065,0.11), vec3(0.075,0.23,0.34), key);
      col += vec3(0.22,0.62,0.8) * rim * 0.5 + vec3(0.05,0.2,0.28) * exp(-abs(vWorld.y));
      col *= 0.9 + 0.1 * step(0.45, fract(vWorld.y * 30.0));
      col += vec3(0.25,0.8,0.9) * exp(-pow((vWorld.y - mod(uTime * 1.2, 9.0)) * 8.0, 2.0)) * 0.25;
      gl_FragColor = vec4(col, 1.0);
    }`, pale
    // sem escrever profundidade, as linhas de trás ficam à vista, como num holograma
    ? { transparent: true, depthWrite: false, side: THREE.DoubleSide }
    : { transparent: false, depthWrite: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const line = (color, opacity) => own(new THREE.LineBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, blending,
  }));
  const edge = line(ink2(0x8fd0e6, 0x0a6ee6), ink2(0.45, 0.85));
  const soft = line(ink2(0x3f96bc, 0x5b92da), ink2(0.35, 0.55));
  const hidden = own(new THREE.MeshBasicMaterial({ visible: false }));
  const flat = (color, opacity, extra) => own(new THREE.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, blending, ...extra,
  }));
  const glass = flat(ink2(0x2a86b8, 0x35a6f2), ink2(0.09, 0.08));
  const cargo = flat(ink2(0x39c6ee, 0x00b4f0), ink2(0.6, 0.4));
  const cargoEdge = line(ink2(0xe4fcff, 0x0557c9), 0.9);

  /* ---------------- vestir as peças ---------------- */

  const cores = [];
  /** o texto impresso nas tampas passa a luz */
  const ink = (map) => own(new THREE.ShaderMaterial({
    uniforms: { map: { value: map } },
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main(){ gl_FragColor = vec4(${ink2('0.88, 0.99, 1.0', '0.03, 0.14, 0.36')}, texture2D(map, vUv).a); }`,
  }));

  function outline(mesh, material) {
    const lines = new THREE.LineSegments(own(new THREE.EdgesGeometry(mesh.geometry, 28)), material);
    lines.userData.night = true;
    lines.raycast = () => {};
    mesh.add(lines);
  }

  function dress(object, cargoParent = false) {
    if (object.userData.night) return;
    object.userData.night = true;
    const inCargo = cargoParent || object.name.startsWith('Flow:');
    for (const child of object.children) dress(child, inCargo);
    if (object.isPoints || (object.isMesh && object.geometry.isInstancedBufferGeometry)) {
      if (object.material.isShaderMaterial) object.material.blending = blending;
      return;
    }
    // o aro de seleção (LineLoop) e o anel do chão continuam a responder ao rato
    if (object.isLineSegments) { object.material = soft; return; }
    if (!object.isMesh) return;
    const m = object.material;
    if (m.isShaderMaterial || m.visible === false) {
      if (object.name !== 'StationBand') return;
    }
    if (object.name === 'StationBand') {
      const glow = flat(ink2(0x1fb8f0, 0x14a6f0), ink2(0.2, 0.1));
      cores.push({ glow, level: m.userData.glow });
      object.material = glow;
      outline(object, edge);
    } else if (m.map && m.map === materials.textures.glow) {
      // anel de seleção: mantém-se
    } else if (m.isShadowMaterial || m === materials.plate) {
      object.material = hidden;
      if (m === materials.plate) outline(object, soft);
    } else if (m.map) {
      if (object.geometry.type === 'PlaneGeometry' && m.isMeshLambertMaterial) object.material = ink(m.map);
      else if (inCargo && !m.depthTest) return;
      else if (m.map === materials.textures.shadow) object.material = hidden;
    } else if (m.transparent) {
      object.material = object.geometry.type === 'BoxGeometry' ? glass : hidden;
    } else if (inCargo) {
      object.material = cargo;
      outline(object, cargoEdge);
    } else {
      object.material = surface;
      outline(object, edge);
    }
  }

  /* ---------------- cidade à noite ---------------- */

  const city = new THREE.Group();
  city.name = 'NightCity';
  city.userData.night = true;
  scene.add(city);
  const buffer = (list, size = 3) => own(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, size)));
  const addLines = (list, material) => { const l = new THREE.LineSegments(buffer(list), material); l.userData.night = true; city.add(l); };
  const segment = (list, a, b) => list.push(a.x, a.y, a.z, b.x, b.y, b.z);
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const roadLines = [];
  const kerbs = [];
  const lamps = [];
  const routes = [];
  function road(points, width, lanes = 3) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => V(x, 0.004, z)), false, 'catmullrom', 0.3);
    const n = Math.round(curve.getLength() / 0.3);
    const offset = (t, o) => {
      const p = curve.getPointAt(t);
      const d = curve.getTangentAt(t);
      return V(p.x - d.z * o, p.y, p.z + d.x * o);
    };
    for (let i = 0; i < n; i += 1) {
      for (const side of [-width / 2, width / 2]) segment(kerbs, offset(i / n, side), offset((i + 1) / n, side));
      for (const side of [-width / 2 - 0.09, width / 2 + 0.09]) segment(roadLines, offset(i / n, side), offset((i + 1) / n, side));
      if (i % 2 === 0) segment(roadLines, offset(i / n, 0), offset((i + 1) / n, 0));
      if (i % 2 === 0) for (const side of [-width / 2, width / 2]) lamps.push(...offset(i / n, side).setY(0.02).toArray());
    }
    for (let l = 0; l < lanes; l += 1) routes.push({ curve, o: (l - (lanes - 1) / 2) * (width / (lanes + 0.4)), dir: l < lanes / 2 ? 1 : -1 });
  }
  road([[-60, -7.7], [0, -7.7], [60, -7.7]], 1.5, 4);
  road([[-60, 10.5], [0, 10.5], [60, 10.5]], 1.35, 4);
  road([[-60, -27], [0, -27.5], [60, -25]], 1, 2);
  road([[22, -45], [22, 0], [22, 30]], 1.35, 3);
  road([[-23, -45], [-23, -7.7], [-24, 10.5], [-23, 30]], 1, 2);
  road([[6, -45], [6, -18], [6, -7.7]], 1, 2);
  road([[-15, -18], [-10, -13], [-6, -7.7]], 1, 2);
  road([[-15, -18], [-24, -12]], 0.8, 2);
  road([[-15, -18], [-27, -29], [-39, -40]], 0.8, 2);
  road([[-15, -18], [-5, -27], [2, -44]], 0.8, 2);
  const [rx, rz] = [-15, -18];
  for (const r of [3.7, 5, 6.3]) {
    for (let i = 0; i < 96; i += 1) {
      const at = (k) => V(rx + Math.cos((k / 96) * Math.PI * 2) * r, 0.004, rz + Math.sin((k / 96) * Math.PI * 2) * r);
      segment(kerbs, at(i), at(i + 1));
    }
  }
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    segment(roadLines, V(rx + Math.cos(a) * 3.7, 0.004, rz + Math.sin(a) * 3.7), V(rx + Math.cos(a) * 6.3, 0.004, rz + Math.sin(a) * 6.3));
  }
  // quarteirões
  for (let i = 0; i < 420; i += 1) {
    const x = (rand() - 0.5) * 76;
    const z = (rand() - 0.5) * 66 - 10;
    if (x > -20 && x < 19 && z > -6.5 && z < 9) continue;
    const w = 0.5 + rand() * 1.5;
    const d = 0.5 + rand() * 1.5;
    const h = rand() > 0.72 ? 0.07 + rand() * 0.28 : 0;
    const rect = (y) => [V(x, y, z), V(x + w, y, z), V(x + w, y, z + d), V(x, y, z + d)];
    for (const y of h ? [0.004, h] : [0.004]) rect(y).forEach((p, k, all) => segment(roadLines, p, all[(k + 1) % 4]));
    if (h) for (const p of rect(0)) segment(roadLines, p, p.clone().setY(h));
  }
  addLines(roadLines, line(ink2(0x2c7796, 0x9dbbe6), ink2(0.55, 0.6)));
  addLines(kerbs, line(ink2(0x66c8dc, 0x6d97d6), 0.6));

  // pontos com tamanho em pixéis: a lente muito longa tornava-os invisíveis em unidades de mundo
  const dots = (list, colors, size) => {
    const geometry = buffer(list);
    geometry.setAttribute('tint', new THREE.Float32BufferAttribute(colors, 3));
    const points = new THREE.Points(geometry, shader(`
      uniform float uPixel; attribute vec3 tint; varying vec3 vTint;
      void main(){ vTint = tint; gl_PointSize = ${size.toFixed(1)} * uPixel; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`, `
      varying vec3 vTint;
      void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; gl_FragColor = vec4(vTint, smoothstep(1.0, 0.2, r)); }`,
    { blending }));
    points.userData.night = true;
    points.frustumCulled = false;
    city.add(points);
    return points;
  };
  const same = (count, color) => Array.from({ length: count }, () => color).flat();
  const lattice = [];
  for (let x = -45; x <= 45; x += 0.75) for (let z = -45; z <= 25; z += 0.75) if (Math.abs(x) < 20 && Math.abs(z) < 8 ? true : (x * 4 + z * 4) % 6 === 0) lattice.push(x, 0.002, z);
  dots(lattice, same(lattice.length / 3, ink2([0.1, 0.27, 0.36], [0.62, 0.74, 0.9])), 1.6);
  dots(lamps, same(lamps.length / 3, ink2([0.55, 0.85, 0.95], [0.2, 0.45, 0.85])), 2.0);

  const palette = pale
    ? [[0.08, 0.3, 0.7], [0.08, 0.3, 0.7], [0.93, 0.55, 0.12], [0.86, 0.2, 0.25], [0.05, 0.62, 0.45], [0.2, 0.55, 0.95]]
    : [[1, 1, 1], [1, 1, 1], [1, 0.75, 0.38], [1, 0.3, 0.34], [0.35, 1, 0.69], [0.56, 0.85, 1]];
  const cars = [];
  const tints = [];
  for (const route of routes) {
    const length = route.curve.getLength();
    for (let i = 0; i < Math.round(length / 1.2); i += 1) {
      cars.push({ ...route, t: rand(), speed: (0.4 + rand() * 0.7) / length });
      tints.push(...palette[Math.floor(rand() * palette.length)]);
    }
  }
  const traffic = dots(new Array(cars.length * 3).fill(0), tints, 3.4);
  const point = V(0, 0, 0);
  const tangent = V(0, 0, 0);
  function drive(time) {
    const p = traffic.geometry.attributes.position;
    cars.forEach((car, i) => {
      const u = (((car.t + car.speed * car.dir * time) % 1) + 1) % 1;
      car.curve.getPointAt(u, point);
      car.curve.getTangentAt(u, tangent);
      p.setXYZ(i, point.x - tangent.z * car.o, 0.03, point.z + tangent.x * car.o);
    });
    p.needsUpdate = true;
  }
  drive(0);

  /* corrente a correr nas abas da esteira, U incluído */
  const current = [];
  const along = [];
  const at = {};
  for (const path of Object.values(paths)) {
    for (const side of [-0.64, 0.64]) {
      for (let s = 0; s < path.length - 0.1; s += 0.1) {
        for (const u of [s, s + 0.1]) {
          path.sample(u, at);
          current.push(at.x - at.tz * side, BELT.height + 0.12, at.z + at.tx * side);
          along.push(u);
        }
      }
    }
  }
  const currentGeometry = buffer(current);
  currentGeometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  const power = new THREE.LineSegments(currentGeometry, shader(
    'attribute float along; varying float vS; void main(){ vS = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    `uniform float uTime; varying float vS;
     void main(){
       float pulse = pow(fract(vS * 0.55 - uTime * 1.2), 6.0);
       gl_FragColor = ${ink2('vec4(vec3(0.35,0.9,1.0) * (0.5 + pulse * 2.0), 0.35 + pulse * 0.55)', 'vec4(mix(vec3(0.16,0.5,0.93), vec3(0.02,0.24,0.66), pulse), 0.45 + pulse * 0.55)')};
     }`, { blending },
  ));
  power.userData.night = true;
  city.add(power);

  /* ---------------- projeção holográfica (só no fundo branco) ---------------- */

  if (pale) {
    const curtain = [];
    const heights = [];
    const motes = [];
    const phases = [];
    const here = {};
    const there = {};
    for (const path of Object.values(paths)) {
      for (const side of [-0.66, 0.66]) {
        for (let u = 0; u < path.length - 0.3; u += 0.3) {
          path.sample(u, here);
          path.sample(u + 0.3, there);
          const a = [here.x - here.tz * side, here.z + here.tx * side];
          const b = [there.x - there.tz * side, there.z + there.tx * side];
          for (const [p, h] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) {
            curtain.push(p[0], BELT.height + 0.1 + h * 1.1, p[1]);
            heights.push(h);
          }
        }
      }
      for (let i = 0; i < path.length * 14; i += 1) {
        path.sample(rand() * path.length, here);
        const side = (rand() - 0.5) * 1.5;
        motes.push(here.x - here.tz * side, BELT.height, here.z + here.tx * side);
        phases.push(rand());
      }
    }
    const walls = buffer(curtain);
    walls.setAttribute('height', new THREE.Float32BufferAttribute(heights, 1));
    const beam = new THREE.Mesh(walls, shader(
      'attribute float height; varying float vH; varying float vX; void main(){ vH = height; vX = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      `uniform float uTime; varying float vH; varying float vX;
       void main(){
         float bars = 0.75 + 0.25 * step(0.5, fract(vX * 2.5 - uTime * 0.8));
         gl_FragColor = vec4(0.05, 0.66, 0.95, pow(1.0 - vH, 1.8) * 0.2 * bars);
       }`, { side: THREE.DoubleSide, blending },
    ));
    const risingGeometry = buffer(motes);
    risingGeometry.setAttribute('phase', new THREE.Float32BufferAttribute(phases, 1));
    const rising = new THREE.Points(risingGeometry, shader(
      `uniform float uTime; uniform float uPixel; attribute float phase; varying float vA;
       void main(){
         float t = fract(phase + uTime * (0.12 + phase * 0.12));
         vA = sin(t * 3.14159);
         vec3 p = position + vec3(0.0, t * 2.6, 0.0);
         gl_PointSize = 2.6 * uPixel;
         gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
       }`,
      'varying float vA; void main(){ if (length(gl_PointCoord - 0.5) > 0.5) discard; gl_FragColor = vec4(0.02, 0.45, 0.92, vA * 0.7); }',
      { blending },
    ));
    for (const part of [beam, rising]) {
      part.userData.night = true;
      part.frustumCulled = false;
      part.raycast = () => {};
      city.add(part);
    }
  }

  /* ---------------- fundo, brilho e desfoque ---------------- */

  const sky = document.createElement('canvas');
  sky.width = 256;
  sky.height = 256;
  const ctx = sky.getContext('2d');
  ctx.fillStyle = '#04101a';
  ctx.fillRect(0, 0, 256, 256);
  const glow = ctx.createRadialGradient(180, 40, 0, 180, 40, 200);
  glow.addColorStop(0, 'rgba(28,82,112,.75)');
  glow.addColorStop(1, 'rgba(4,16,26,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 256, 256);
  const background = own(new THREE.CanvasTexture(sky));
  background.colorSpace = THREE.SRGBColorSpace;
  scene.background = pale ? new THREE.Color(0xf5f8fd) : background;

  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: msaa }));
  composer.addPass(new RenderPass(scene, camera));
  if (bloom) composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.34, 0.5, 0.42));
  const finish = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uTime: uniforms.uTime, uTexel: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uTexel; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){
        vec2 d = vUv - 0.5;
        float blur = smoothstep(0.26, 0.52, abs(d.y + 0.02)) * 5.0 + smoothstep(0.38, 0.62, abs(d.x)) * 2.0;
        vec3 col = vec3(0.0);
        for (int i = 0; i < 16; i++) {
          float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / 16.0);
          col += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * blur * uTexel).rgb;
        }
        col /= 16.0;
        col += vec3(0.004,0.014,0.022);
        col *= 1.0 - dot(d, d) * 0.75;
        col += (h(vUv * 900.0 + fract(uTime)) - 0.5) * 0.025;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  composer.addPass(finish);

  dress(scene);
  scene.traverse((object) => { object.userData.night = true; });

  return {
    update(time) {
      uniforms.uTime.value = time;
      drive(time);
      // o que entrou na esteira desde o último passo
      for (const child of scene.children) if (child.name.startsWith('Flow:')) dress(child);
      for (const { glow: material, level } of cores) material.opacity = 0.16 + (level?.value ?? 0) * 0.6;
    },
    // sobre branco desenha-se direto: as cores saem como foram escolhidas
    render() { if (pale) renderer.render(scene, camera); else composer.render(); },
    resize(width, height, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      finish.uniforms.uTexel.value.set(1 / width, 1 / height);
      uniforms.uPixel.value = pixelRatio * Math.max(0.6, height / 800);
    },
    dispose() {
      composer.passes.forEach((pass) => pass.dispose?.());
      composer.dispose();
      owned.forEach((thing) => thing.dispose());
      city.removeFromParent();
    },
  };
}
