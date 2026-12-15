/**
 * Secção "O núcleo da incubadora": o logótipo da TIS ao centro (vai-se acendendo) ligado por
 * feixes de dados a seis plataformas, tudo em holograma sobre uma cidade à noite.
 * `update(f, dt, painel)`: f é a plataforma em foco (-1 é a vista geral, 0 a 5 as plataformas).
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { buffer as geom, buildModels, buildCity, plinthLines, tagTexture } from './detalhe.js?v=1';
import { TIS_LOGO, TIS_LOGO_BOX } from '../esteira/src/incubator/logo.js?v=30';

const { clamp, lerp, smoothstep } = THREE.MathUtils;
const RADIUS = 10;
const STEP = Math.PI / 3;

/** Desfoque nas bordas (como uma lente), vinheta e um grão muito leve. */
const LENS = {
  uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2() }, uTime: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uTime; varying vec2 vUv;
    void main(){
      float blur = smoothstep(0.26, 0.52, abs(vUv.y - 0.48)) * 4.5 + smoothstep(0.36, 0.52, abs(vUv.x - 0.5)) * 2.0;
      vec4 color = texture2D(tDiffuse, vUv);
      if (blur > 0.05) {
        for (int i = 1; i <= 12; i++) {
          float a = float(i) * 2.39996; float r = sqrt(float(i) / 12.0) * blur;
          color += texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * r * uTexel);
        }
        color /= 13.0;
      }
      float vignette = 1.0 - smoothstep(0.42, 0.85, distance(vUv, vec2(0.5))) * 0.55;
      float grain = fract(sin(dot(vUv * 913.0 + uTime, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      gl_FragColor = vec4(color.rgb * vignette + grain * 0.006, color.a);
    }`,
};

export function createScene(canvas, { reducedMotion = false, tags = [] } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03111c);
  scene.fog = new THREE.Fog(0x03111c, 30, 75);
  const camera = new THREE.PerspectiveCamera(32, 1, 1, 200);
  const uniforms = { uTime: { value: 0 } };

  const owned = [];
  const own = (thing) => { owned.push(thing); return thing; };
  const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  /** Vidro de luz: contorno forte, linhas de varrimento a subir. */
  const holo = (color, strength) => own(new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uColor: { value: new THREE.Color(color) }, uStrength: { value: strength } },
    ...additive,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec3 vWorld; varying vec3 vNormalW;
      void main(){
        vec4 w = modelMatrix * vec4(position,1.0);
        vWorld = w.xyz; vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uColor; uniform float uStrength; varying vec3 vWorld; varying vec3 vNormalW;
      void main(){
        float rim = pow(1.0 - abs(dot(normalize(vNormalW), normalize(cameraPosition - vWorld))), 2.0);
        float scan = 0.82 + 0.18 * step(0.5, fract(vWorld.y * 9.0 - uTime * 1.4));
        gl_FragColor = vec4(uColor, (0.16 + rim * 0.75) * uStrength * scan);
      }`,
  }));
  const lines = (color, opacity) => own(new THREE.LineBasicMaterial({ color, opacity, ...additive }));

  const spark = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.3, 'rgba(170,230,255,.75)');
    g.addColorStop(1, 'rgba(60,150,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const t = own(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const sprite = (color, size, opacity = 1) => {
    const s = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: spark, color, opacity, ...additive })));
    s.scale.setScalar(size);
    return s;
  };

  /* ---------------- mapa de ruas visto de cima ---------------- */

  let seed = 5;
  const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const buffer = (list) => own(geom(list));
  const dots = (list, color, size, opacity = 1) => new THREE.Points(buffer(list), own(new THREE.PointsMaterial({ color, size, opacity, map: spark, ...additive })));
  const city = buildCity(rand, RADIUS + 4.5);
  scene.add(
    new THREE.LineSegments(buffer(city.roads), lines(0x3fa6c8, 0.42)),
    new THREE.LineSegments(buffer(city.buildings), lines(0x3f8fc4, 0.34)),
    new THREE.LineSegments(buffer(city.floors), lines(0x3f8fc4, 0.16)),
    dots(city.grid, 0x2f7f9a, 0.09, 0.7),
  );
  // trânsito: luzes que seguem as ruas
  const cars = Array.from({ length: 700 }, (_, i) => ({
    path: city.paths[i % city.paths.length], u: rand(), speed: (0.004 + rand() * 0.014) * (i % 2 ? 1 : -1), side: i % 2 ? 0.24 : -0.24,
  }));
  const traffic = ['#ffb45e', '#ff5a4a', '#e8fbff', '#4dffc8'].map((color, k) => {
    const list = new Float32Array(Math.ceil(cars.length / 4) * 3);
    const points = new THREE.Points(own(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(list, 3))),
      own(new THREE.PointsMaterial({ color, size: 0.24, map: spark, ...additive })));
    points.frustumCulled = false;
    scene.add(points);
    return { points, list, cars: cars.filter((_, i) => i % 4 === k) };
  });
  const drive = () => traffic.forEach((lane) => {
    lane.cars.forEach((car, i) => {
      const t = (((car.u + time * car.speed) % 1) + 1) % 1 * (car.path.length - 1);
      const n = Math.floor(t);
      const [a, b] = [car.path[n], car.path[n + 1]];
      const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      lane.list.set([a.x + (b.x - a.x) * (t - n) - ((b.z - a.z) / length) * car.side, -0.58, a.z + (b.z - a.z) * (t - n) + ((b.x - a.x) / length) * car.side], i * 3);
    });
    lane.points.geometry.attributes.position.needsUpdate = true;
  });
  const dust = [];
  for (let i = 0; i < 900; i += 1) dust.push((rand() - 0.5) * 46, rand() * 13, (rand() - 0.5) * 46);
  const motes = dots(dust, 0x9fe8ff, 0.075, 0.6);
  scene.add(motes);

  /* ---------------- plataformas ---------------- */

  const rounded = (size, radius) => {
    const h = size / 2;
    const s = new THREE.Shape();
    s.moveTo(-h + radius, -h);
    s.lineTo(h - radius, -h);
    s.quadraticCurveTo(h, -h, h, -h + radius);
    s.lineTo(h, h - radius);
    s.quadraticCurveTo(h, h, h - radius, h);
    s.lineTo(-h + radius, h);
    s.quadraticCurveTo(-h, h, -h, h - radius);
    s.lineTo(-h, -h + radius);
    s.quadraticCurveTo(-h, -h, -h + radius, -h);
    return s;
  };
  const slab = (size, height, y, parent, strength = 0.55) => {
    const geometry = own(new THREE.ExtrudeGeometry(rounded(size, size * 0.18), { depth: height, bevelEnabled: false, curveSegments: 8 }));
    geometry.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geometry, holo(0x2486e8, strength));
    const edge = new THREE.LineSegments(own(new THREE.EdgesGeometry(geometry, 30)), lines(0x6fd2ff, 0.85));
    mesh.position.y = y;
    edge.position.y = y;
    parent.add(mesh, edge);
    const trim = new THREE.LineSegments(buffer(plinthLines(size, 0, height)), lines(0x5fc4e8, 0.5));
    trim.position.y = y;
    parent.add(trim);
    return edge;
  };

  const hub = new THREE.Group();
  scene.add(hub);
  slab(6.4, 0.45, -0.1, hub, 0.28);
  slab(5.2, 0.4, 0.45, hub, 0.28);
  slab(4.2, 0.3, 0.95, hub, 0.3);

  // ao centro, o logótipo da TIS: três formas do símbolo e três letras, que se acendem fase a fase
  const logo = new THREE.Group();
  logo.position.y = 3.25;
  hub.add(logo);
  const scale = 6.2 / TIS_LOGO_BOX.width;
  const blocks = TIS_LOGO.map((d, i) => {
    const outline = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d}"/></svg>`)
      .paths.flatMap((path) => SVGLoader.createShapes(path));
    const geometry = own(new THREE.ExtrudeGeometry(outline, { depth: 46, bevelEnabled: false, curveSegments: 10 }));
    geometry.translate(-(TIS_LOGO_BOX.x + TIS_LOGO_BOX.width / 2), -(TIS_LOGO_BOX.y + TIS_LOGO_BOX.height / 2), -23);
    geometry.rotateX(Math.PI); // no SVG o eixo vertical aponta para baixo
    geometry.scale(scale, scale, scale);
    const fill = new THREE.Mesh(geometry, holo(i < 3 ? 0x2f9bff : 0xbfeaff, 0.5));
    const edge = new THREE.LineSegments(own(new THREE.EdgesGeometry(geometry, 30)), lines(i < 3 ? 0x7fd0ff : 0xffffff, 0.9));
    logo.add(fill, edge);
    // cortes no interior do volume, como num varrimento
    for (const z of [-0.12, -0.04, 0.04, 0.12]) {
      const slice = new THREE.LineSegments(edge.geometry, lines(0x5fd8ff, 0.14));
      slice.scale.set(0.985, 0.985, 0.2);
      slice.position.z = z;
      logo.add(slice);
    }
    return { fill, edge };
  });
  const graduated = (radius, ticks, color, opacity) => {
    const list = [];
    for (let i = 0; i < ticks; i += 1) {
      const a = (i / ticks) * Math.PI * 2;
      const b = ((i + 1) / ticks) * Math.PI * 2;
      const inner = radius - (i % 5 ? 0.14 : 0.34);
      if (i % 30 < 24) list.push(Math.cos(a) * radius, 0, Math.sin(a) * radius, Math.cos(b) * radius, 0, Math.sin(b) * radius);
      list.push(Math.cos(a) * radius, 0, Math.sin(a) * radius, Math.cos(a) * inner, 0, Math.sin(a) * inner);
    }
    return new THREE.LineSegments(buffer(list), lines(color, opacity));
  };
  const orbits = [graduated(4.4, 150, 0x6fd8ff, 0.5), graduated(5.1, 90, 0x4dffc8, 0.35), graduated(RADIUS + 2.7, 360, 0x4dbfe0, 0.3)];
  orbits[0].position.y = 1.35;
  orbits[1].position.y = 0.0;
  orbits[2].position.y = -0.4;
  hub.add(...orbits);
  const mirror = logo.clone();
  mirror.scale.y = -0.8;
  mirror.position.y = -2.6;
  mirror.traverse((o) => {
    if (!o.material) return;
    o.material = o.isMesh ? holo(0x2f9bff, 0.1) : lines(0x5fc4e8, o.scale.z < 1 ? 0.03 : 0.16);
  });
  hub.add(mirror);
  const core = sprite(0xbfeaff, 2, 0.7);
  core.position.y = 5.3;
  hub.add(core);
  const rays = [];
  for (let i = 0; i < 70; i += 1) rays.push({ x: (rand() - 0.5) * 1.7, z: (rand() - 0.5) * 1.7, phase: rand(), speed: 0.12 + rand() * 0.25 });
  const rayPositions = new Float32Array(rays.length * 6);
  const rayGeometry = own(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(rayPositions, 3)));
  const rayLines = new THREE.LineSegments(rayGeometry, lines(0x5fc8ff, 0.55));
  rayLines.frustumCulled = false;
  hub.add(rayLines);

  /* ---------------- satélites e feixes de dados ---------------- */

  const flow = (strength) => own(new THREE.ShaderMaterial({
    uniforms: { uTime: uniforms.uTime, uStrength: { value: strength } },
    ...additive,
    vertexShader: 'attribute float along; varying float vS; void main(){ vS = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float uTime; uniform float uStrength; varying float vS;
      void main(){
        float pulse = pow(fract(vS * 0.32 + uTime * 0.7), 5.0);
        gl_FragColor = vec4(vec3(0.15,0.55,1.0) + pulse * 0.7, (0.22 + pulse) * uStrength);
      }`,
  }));
  const shapes = buildModels();
  const satellites = shapes.map((shape, i) => {
    const angle = i * STEP;
    const position = new THREE.Vector3(Math.sin(angle) * RADIUS, 0, Math.cos(angle) * RADIUS);
    const group = new THREE.Group();
    group.position.copy(position);
    group.rotation.y = angle;
    scene.add(group);
    slab(3.7, 0.42, -0.1, group, 0.26);
    const top = slab(2.9, 0.2, 0.34, group, 0.32);

    const object = new THREE.Group();
    object.position.y = 2.4;
    const fill = new THREE.Mesh(own(shape.solid), holo(0x3fbfe8, 0.3));
    const edge = new THREE.LineSegments(own(shape.edges), lines(0xd4f6ff, 0.6));
    const accent = new THREE.LineSegments(own(shape.accent), lines(0x4dffc8, 0.95));
    object.add(fill, edge, accent);
    // reflexo no chão
    const reflection = new THREE.Group();
    reflection.add(new THREE.LineSegments(shape.edges, lines(0x4fb8e0, 0.13)), new THREE.LineSegments(shape.accent, lines(0x4dffc8, 0.18)));
    reflection.position.y = -2.7;
    // mira à volta da maqueta e rótulo ao lado
    const reticle = new THREE.Group();
    const [inner, outer] = [graduated(1.75, 72, 0x4dffc8, 0.6), graduated(2.05, 120, 0x6fd8ff, 0.3)];
    inner.position.y = -1.55;
    outer.position.y = -1.7;
    reticle.add(inner, outer);
    reticle.position.y = 2.4;
    const tag = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: own(tagTexture(...(tags[i] ?? ['', []]))), transparent: true, depthWrite: false, depthTest: false })));
    tag.scale.set(4.2, 1.575, 1);
    const leader = new THREE.Line(own(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))), lines(0x4dffc8, 0.8));
    leader.frustumCulled = false;
    scene.add(tag, leader);
    const halo = sprite(0x2f8cff, 2.8, 0.16);
    halo.position.y = 2.1;
    const ground = sprite(0x2f8cff, 4.6, 0.18);
    ground.position.y = 0.2;
    group.add(halo, ground, reflection, reticle, object);

    // 7 linhas paralelas do núcleo até à plataforma
    const points = [];
    const along = [];
    for (let k = -3; k <= 3; k += 1) {
      const from = 3.2;
      const to = RADIUS - 1.85;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(k * 0.17, 0.12, from),
        new THREE.Vector3(k * 0.19, 0.12, (from + to) / 2),
        new THREE.Vector3(k * 0.17, 0.12, to),
      ]);
      const p = curve.getPoints(24);
      for (let n = 0; n < 24; n += 1) {
        for (const m of [n, n + 1]) {
          points.push(p[m].x, p[m].y, p[m].z);
          along.push((m / 24) * (to - from) + Math.abs(k) * 0.6);
        }
      }
    }
    const geometry = buffer(points);
    geometry.setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
    const beam = flow(0.7);
    const link = new THREE.LineSegments(geometry, beam);
    link.rotation.y = angle;
    scene.add(link);
    return { group, position, object, reflection, reticle, tag, leader, fill, edge, halo, top, beam, angle };
  });

  // anel que liga as plataformas entre si
  const circle = [];
  const circleAlong = [];
  for (let i = 0; i < 240; i += 1) {
    for (const m of [i, i + 1]) {
      const a = (m / 240) * Math.PI * 2;
      circle.push(Math.sin(a) * RADIUS, 0, Math.cos(a) * RADIUS);
      circleAlong.push(a * RADIUS);
    }
  }
  const circleGeometry = buffer(circle);
  circleGeometry.setAttribute('along', new THREE.Float32BufferAttribute(circleAlong, 1));
  scene.add(new THREE.LineSegments(circleGeometry, flow(0.45)));

  const mine = sprite(0xc27bff, 1.6);
  mine.visible = false;
  scene.add(mine);
  let launched = null;

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.38, 0.5, 0.42));
  const lens = new ShaderPass(LENS);
  composer.addPass(lens);
  composer.addPass(new OutputPass());

  const size = { width: 1, height: 1 };
  let time = 0;
  let closeness = 0;
  const pulses = shapes.map(() => 0);
  const target = new THREE.Vector3();
  const scratch = new THREE.Vector3();
  const project = (v) => {
    v.project(camera);
    return [(v.x * 0.5 + 0.5) * size.width, (-v.y * 0.5 + 0.5) * size.height];
  };

  return {
    resize(width, height) {
      size.width = width;
      size.height = height;
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      lens.uniforms.uTexel.value.set(1 / width, 1 / height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    update(f, dt, panel = 0) {
      if (!reducedMotion) time += dt;
      uniforms.uTime.value = time;
      const narrow = size.width <= 800;
      // da vista geral (f = -1) até à primeira plataforma aproxima-se; depois roda à volta do núcleo
      const near = smoothstep(f, -1, 0);
      closeness = near;
      const azimuth = (f < 0 ? lerp(-STEP / 2, 0, near) : f * STEP) + (reducedMotion ? 0 : Math.sin(time * 0.12) * 0.05 * (1 - near));
      const elevation = THREE.MathUtils.degToRad(lerp(33, 25, near));
      const fit = Math.max(1, (narrow ? 0.9 : 1.35) / camera.aspect);
      // na vista geral têm de caber as seis plataformas, mesmo num ecrã ao alto
      const distance = lerp(41 * Math.max(1, 1.12 / camera.aspect), (narrow ? 29 : 23.5) * fit, near);
      const reach = RADIUS * (narrow ? 0.75 : 0.6) * near;
      target.set(Math.sin(azimuth) * reach, lerp(0.1, 1.1, near), Math.cos(azimuth) * reach);
      camera.position.set(
        target.x + Math.sin(azimuth) * Math.cos(elevation) * distance,
        target.y + Math.sin(elevation) * distance,
        target.z + Math.cos(azimuth) * Math.cos(elevation) * distance,
      );
      camera.lookAt(target);
      scene.fog.near = distance + 6;
      scene.fog.far = distance + 55;
      camera.setViewOffset(size.width, size.height, narrow ? 0 : size.width * 0.225 * panel, narrow ? size.height * 0.2 * panel : 0, size.width, size.height);

      const focus = Math.round(f);
      satellites.forEach((s, i) => {
        const on = i === focus ? near : 0;
        pulses[i] = Math.max(0, pulses[i] - dt * 1.5);
        s.beam.uniforms.uStrength.value = lerp(0.7, i === focus ? 1.25 : 0.4, near);
        // as maquetas olham sempre para quem vê, com um leve balanço
        s.object.rotation.y = azimuth - s.angle + (reducedMotion ? 0.3 : Math.sin(time * 0.55 + i) * 0.45);
        s.object.position.y = 2.45 + Math.sin(time * 1.1 + i) * 0.06;
        s.object.scale.setScalar(1.5 + on * 0.2 + pulses[i] * 0.35);
        s.reflection.scale.set(s.object.scale.x, -s.object.scale.x * 0.75, s.object.scale.x);
        s.reflection.rotation.y = s.object.rotation.y;
        s.fill.material.uniforms.uStrength.value = lerp(0.24, 0.36, on);
        s.edge.material.opacity = lerp(0.5, 0.78, on);
        s.reticle.children[0].rotation.y = time * 0.25;
        s.reticle.children[1].rotation.y = -time * 0.12;
        s.reticle.children.forEach((ring, k) => { ring.material.opacity = lerp(0.18, k ? 0.5 : 0.85, on); });
        // rótulo à direita de quem vê, ligado à maqueta por uma linha
        const side = narrow ? 1.4 : 4.8;
        const right = scratch.set(Math.cos(azimuth), 0, -Math.sin(azimuth));
        s.tag.position.copy(s.position).addScaledVector(right, side);
        s.tag.position.y = narrow ? 5.3 : 2.5;
        s.tag.material.opacity = smoothstep(on, 0.55, 1) * (narrow ? 1 - panel : 1);
        s.tag.visible = s.tag.material.opacity > 0.01;
        s.leader.visible = s.tag.visible && !narrow;
        s.leader.material.opacity = s.tag.material.opacity * 0.8;
        const wire = s.leader.geometry.attributes.position;
        wire.setXYZ(0, s.position.x + right.x * 1.3, 1.9, s.position.z + right.z * 1.3);
        wire.setXYZ(1, s.position.x + right.x * 1.9, 2.4, s.position.z + right.z * 1.9);
        wire.setXYZ(2, s.tag.position.x - right.x * 2.1, 2.4, s.tag.position.z - right.z * 2.1);
        wire.needsUpdate = true;
        s.halo.material.opacity = lerp(0.14, 0.26, on);
        s.top.material.opacity = lerp(0.75, 1, on);
      });

      drive();
      motes.position.y = Math.sin(time * 0.15) * 0.4;
      orbits[0].rotation.y = time * 0.12;
      orbits[1].rotation.y = -time * 0.08;
      orbits[2].rotation.y = time * 0.02;
      mirror.rotation.y = azimuth;
      lens.uniforms.uTime.value = time % 10;

      // o logótipo acende-se à medida que se avança, e fica sempre de frente para quem vê
      logo.rotation.y = azimuth;
      const lit = clamp((f + 1) / 6, 0, 1) * blocks.length;
      blocks.forEach((b, i) => {
        const k = clamp(lit - i, 0, 1);
        b.fill.material.uniforms.uStrength.value = lerp(0.35, 0.75, k);
        b.edge.material.opacity = lerp(0.75, 1, k);
      });
      core.material.opacity = 0.08 + clamp((f + 1) / 6, 0, 1) * 0.18 + Math.sin(time * 2) * 0.05;
      rays.forEach((r, i) => {
        const p = (r.phase + time * r.speed) % 1;
        const y = 4.8 + p * 6;
        rayPositions.set([r.x, y, r.z, r.x, y + 0.25 + (1 - p) * 0.9, r.z], i * 6);
      });
      rayGeometry.attributes.position.needsUpdate = true;
      rayLines.material.opacity = 0.2 + clamp((f + 1) / 6, 0, 1) * 0.45;

      // a ideia do utilizador: sai do núcleo e passa por todas as plataformas
      if (launched !== null) {
        launched.at ??= time;
        const u = (time - launched.at) * 0.7;
        const a = (u - 1) * STEP;
        const r = Math.min(u, 1) * RADIUS;
        mine.visible = u < 7;
        mine.position.set(Math.sin(Math.max(a, 0)) * r, 0.7, Math.cos(Math.max(a, 0)) * r);
        if (u >= 7) launched = null;
      }
      composer.render();
    },
    /** Onde pôr o nome e a área de clique de cada plataforma. */
    box(index) {
      const s = satellites[index];
      const at = (x, y) => {
        scratch.set(x, 0, 0).applyQuaternion(camera.quaternion).add(s.position);
        scratch.y += y;
        return project(scratch);
      };
      const [left] = at(-2, 1.6);
      const [right] = at(2, 1.6);
      const [, top] = at(0, 4.6);
      const [, bottom] = at(0, -0.9);
      scratch.copy(s.position);
      const distance = camera.position.distanceTo(scratch);
      scratch.y -= 0.5;
      scratch.x += Math.sin(s.angle) * 1.2;
      scratch.z += Math.cos(s.angle) * 1.2;
      const [x, y] = project(scratch);
      return {
        left, top, width: right - left, height: bottom - top, distance,
        labelX: x - left, labelY: y - top,
        visible: right > 0 && left < size.width && distance < camera.position.length() + RADIUS * lerp(0.98, 0.55, closeness),
      };
    },
    pulse(index) { pulses[index] = 1; },
    launch() { launched = {}; },
    dispose() {
      composer.dispose();
      owned.forEach((thing) => thing.dispose());
      renderer.dispose();
    },
  };
}
