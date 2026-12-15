/**
 * A esteira que liga as bases: um tapete de luz com rails, setas em movimento e o projeto
 * a avançar em miniatura, já com a forma que ganhou na última base por onde passou.
 * As posições medem-se em "bases": -1 é o início, 0 a 4 as fases, 5 o fim.
 */
import * as THREE from 'three';

const START = -1;
const END = 5;
const ITEMS = 14;
const { clamp } = THREE.MathUtils;

export function createBelt({ shapes, place, spacing, own, glow, pale = false }) {
  const blending = pale ? THREE.NormalBlending : THREE.AdditiveBlending;
  const group = new THREE.Group();
  const uniforms = { uFlow: { value: 0 }, uMin: { value: 0 }, uMax: { value: 0 } };

  // fita desenhada uma vez no espaço "distância ao foco"; o scroll só muda os extremos e o fluxo
  const steps = 480;
  const half = 1.05;
  const position = [];
  const uv = [];
  const index = [];
  const point = new THREE.Vector3();
  const next = new THREE.Vector3();
  for (let i = 0; i <= steps; i += 1) {
    const d = -6 + (12 * i) / steps;
    point.copy(place(d));
    next.copy(place(d + 0.001)).sub(point).normalize();
    for (const side of [-1, 1]) {
      position.push(point.x - next.z * half * side, point.y + 0.06, point.z + next.x * half * side);
      uv.push(d, side * 0.5 + 0.5);
    }
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const geometry = own(new THREE.BufferGeometry());
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const ribbon = new THREE.Mesh(geometry, own(new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float uFlow; uniform float uMin; uniform float uMax; varying vec2 vUv;
      void main(){
        float d = vUv.x, v = vUv.y;
        float inside = smoothstep(uMin - 0.05, uMin + 0.05, d) * smoothstep(uMax + 0.05, uMax - 0.05, d);
        float fade = inside * (1.0 - smoothstep(1.7, 2.6, abs(d)));
        float edge = abs(v - 0.5) * 2.0;
        float rail = smoothstep(0.84, 0.9, edge) * (1.0 - smoothstep(0.95, 1.0, edge));
        float s = (d * ${spacing.toFixed(1)} + uFlow) / 0.9 - edge * 0.45;
        float arrow = smoothstep(0.62, 0.72, fract(s)) * (1.0 - smoothstep(0.86, 0.94, fract(s))) * (1.0 - step(0.6, edge));
        vec3 col = vec3(0.04, 0.22, 0.55) * 0.55 + vec3(0.35, 0.85, 1.0) * (rail * 1.1 + arrow * 0.5);
        float alpha = fade * (0.5 + rail * 0.5 + arrow * 0.3);
        ${pale ? `
        // fita azul clara, com rails e setas em azul cheio
        float mark = clamp(rail + arrow, 0.0, 1.0);
        col = mix(vec3(0.66, 0.82, 0.99), vec3(0.07, 0.39, 0.84), mark);
        alpha = fade * (0.55 + mark * 0.45);` : ''}
        gl_FragColor = vec4(col, alpha);
      }`,
  })));
  ribbon.frustumCulled = false;
  group.add(ribbon);

  const lineMaterial = (color) => own(new THREE.LineBasicMaterial({
    color, transparent: true, depthWrite: false, blending,
  }));
  const raw = own(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.75, 0)));
  const blue = lineMaterial(pale ? 0x1258c4 : 0xbdf0ff);
  const purple = lineMaterial(pale ? 0x7a2fd0 : 0xc78bff);
  const items = Array.from({ length: ITEMS }, () => new THREE.LineSegments(raw, blue));
  const mine = new THREE.LineSegments(raw, purple);
  for (const item of [...items, mine]) group.add(item);

  /** Pontos de partida e de chegada. */
  const ends = [START, END].map(() => {
    const pad = new THREE.Group();
    for (const [radius, y] of [[1.25, 0.1], [0.8, 0.28]]) {
      const ring = new THREE.Mesh(own(new THREE.TorusGeometry(radius, 0.035, 6, 72)), own(glow(pale ? 0x1f74e0 : 0x6fd6ff, 0.9)));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      pad.add(ring);
    }
    group.add(pad);
    return pad;
  });

  let launched = null;
  const put = (item, u, f, time, size) => {
    const d = u - f;
    const station = Math.round(u);
    // dentro de uma base o projeto está "a ser trabalhado": não se vê
    const hidden = station >= 0 && station <= 4 && Math.abs(u - station) < 0.38;
    item.visible = !hidden && Math.abs(d) < 2.2;
    if (!item.visible) return;
    item.geometry = u < 0 ? raw : shapes[clamp(Math.floor(u), 0, shapes.length - 1)].edges;
    item.position.copy(place(d));
    item.position.y += 0.62;
    item.rotation.y = time * 0.8 + u * 3;
    item.scale.setScalar(size);
  };

  return {
    group,
    START,
    END,
    update(f, time) {
      uniforms.uFlow.value = f * spacing - time * 1.6;
      uniforms.uMin.value = START - f;
      uniforms.uMax.value = END - f;
      items.forEach((item, k) => put(item, START + (((k * (END - START)) / ITEMS + time * 0.16) % (END - START)), f, time, 0.3));
      mine.visible = false;
      if (launched !== null) {
        launched.at ??= time;
        const u = START + (time - launched.at) * 0.45;
        if (u > END) launched = null;
        else put(mine, u, f, time, 0.52);
      }
      ends.forEach((pad, i) => {
        const d = (i ? END : START) - f;
        pad.visible = Math.abs(d) < 2.2;
        pad.position.copy(place(d));
      });
    },
    /** A ideia do utilizador entra no início, em roxo, e percorre a esteira. */
    launch() { launched = {}; },
    end: (i) => ends[i],
  };
}
