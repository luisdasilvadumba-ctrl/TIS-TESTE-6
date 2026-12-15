/**
 * O detalhe fino dos hologramas: maquetas com muita linha (como numa planta de arquitetura),
 * as molduras das plataformas, o mapa de ruas por baixo e os rótulos de leitura.
 * Cada maqueta devolve volumes (`solid`), linhas claras (`edges`) e linhas de realce (`accent`).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const buffer = (list) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3));

function builder() {
  const solids = [];
  const edges = [];
  const accent = [];
  const api = {
    edges,
    accent,
    seg(a, b, list = edges) { list.push(a.x, a.y, a.z, b.x, b.y, b.z); },
    path(points, list = edges) { for (let i = 1; i < points.length; i += 1) api.seg(points[i - 1], points[i], list); },
    /** Volume com as arestas vivas desenhadas por cima. */
    add(geometry, threshold = 24, list = edges) {
      const g = geometry.index ? geometry.toNonIndexed() : geometry;
      g.deleteAttribute('uv');
      solids.push(g);
      const lines = new THREE.EdgesGeometry(g, threshold).attributes.position.array;
      for (let i = 0; i < lines.length; i += 1) list.push(lines[i]);
    },
    ring(r, y, n = 48, list = edges, cx = 0, cz = 0) {
      api.path(Array.from({ length: n + 1 }, (_, i) => V(cx + Math.cos((i / n) * TAU) * r, y, cz + Math.sin((i / n) * TAU) * r)), list);
    },
    /** Sólido de revolução com meridianos e paralelos. */
    lathe(profile, { meridians = 16, x = 0, z = 0 } = {}) {
      const points = profile.map(([r, y]) => new THREE.Vector2(r, y));
      api.add(new THREE.LatheGeometry(points, 40).translate(x, 0, z), 40);
      for (let k = 0; k < meridians; k += 1) {
        const a = (k / meridians) * TAU;
        api.path(profile.map(([r, y]) => V(x + Math.sin(a) * r, y, z + Math.cos(a) * r)));
      }
      profile.forEach(([r, y]) => api.ring(r, y, 40, edges, x, z));
    },
    build() {
      return { solid: mergeGeometries(solids), edges: buffer(edges), accent: buffer(accent.length ? accent : [0, 0, 0, 0, 0, 0]) };
    },
  };
  return api;
}

/* ---------------- maquetas ---------------- */

function lamp() {
  const b = builder();
  b.lathe([[0.3, -0.45], [0.34, -0.28], [0.5, -0.02], [0.7, 0.26], [0.76, 0.52], [0.7, 0.8], [0.52, 1.02], [0.28, 1.15], [0.02, 1.2]], { meridians: 20 });
  // casquilho com rosca
  b.lathe([[0.3, -0.95], [0.33, -0.86], [0.33, -0.52], [0.3, -0.45]], { meridians: 12 });
  const thread = Array.from({ length: 200 }, (_, i) => {
    const a = (i / 40) * TAU;
    return V(Math.cos(a) * 0.37, -0.9 + i * 0.0019, Math.sin(a) * 0.37);
  });
  b.path(thread);
  b.lathe([[0.04, -1.18], [0.14, -1.14], [0.24, -0.97], [0.3, -0.95]], { meridians: 8 });
  // filamento e suportes
  b.path([V(-0.12, -0.45, 0), V(-0.24, 0.42, 0)], b.accent);
  b.path([V(0.12, -0.45, 0), V(0.24, 0.42, 0)], b.accent);
  b.path(Array.from({ length: 25 }, (_, i) => V(-0.24 + i * 0.02, 0.42 + (i % 2) * 0.16, 0)), b.accent);
  // raios de luz
  for (let k = 0; k < 14; k += 1) {
    const a = (k / 14) * Math.PI * 1.6 - Math.PI * 0.3;
    b.seg(V(Math.cos(a) * 0.95, 0.45 + Math.sin(a) * 0.95, 0), V(Math.cos(a) * 1.2, 0.45 + Math.sin(a) * 1.2, 0), b.accent);
  }
  return b.build();
}

function gearInto(b, radius, teeth, x, y) {
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth * 4; i += 1) {
    const a = (i / (teeth * 4)) * TAU;
    const r = i % 4 < 2 ? radius : radius * 0.84;
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.moveTo(r, 0);
  }
  shape.holes.push(new THREE.Path().absarc(0, 0, radius * 0.66, 0, TAU, true));
  b.add(new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: false, curveSegments: 20 }).translate(x, y, -0.13), 28);
  b.add(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, 0.42, 20).rotateX(Math.PI / 2).translate(x, y, 0));
  b.add(new THREE.CylinderGeometry(radius * 0.09, radius * 0.09, 0.6, 10).rotateX(Math.PI / 2).translate(x, y, 0));
  for (let k = 0; k < 6; k += 1) {
    const a = (k / 6) * TAU;
    b.add(new THREE.BoxGeometry(radius * 0.46, radius * 0.1, 0.14).translate(radius * 0.43, 0, 0).rotateZ(a).translate(x, y, 0));
  }
  for (const z of [-0.14, 0.14]) {
    for (const r of [0.74, 0.6, 0.3]) {
      b.path(Array.from({ length: 49 }, (_, i) => V(x + Math.cos((i / 48) * TAU) * radius * r, y + Math.sin((i / 48) * TAU) * radius * r, z)));
    }
    for (let k = 0; k < teeth; k += 1) {
      const a = ((k + 0.25) / teeth) * TAU;
      b.seg(V(x + Math.cos(a) * radius * 0.76, y + Math.sin(a) * radius * 0.76, z), V(x + Math.cos(a) * radius * 0.83, y + Math.sin(a) * radius * 0.83, z), b.accent);
    }
  }
}

function gears() {
  const b = builder();
  gearInto(b, 0.86, 18, -0.34, 0.14);
  gearInto(b, 0.55, 12, 0.78, -0.55);
  gearInto(b, 0.38, 9, 0.66, 0.82);
  // armação que segura os eixos
  for (const [x, y] of [[-0.34, 0.14], [0.78, -0.55], [0.66, 0.82]]) {
    b.seg(V(x, y, -0.3), V(x * 0.6, -1.2, -0.3));
    b.seg(V(x, y, -0.3), V(x * 0.6 + 0.2, -1.2, -0.3));
  }
  b.add(new THREE.BoxGeometry(2.1, 0.07, 0.7).translate(0.1, -1.2, -0.15));
  return b.build();
}

function shield() {
  const b = builder();
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.2);
  shape.quadraticCurveTo(0.5, 0.92, 1.02, 0.86);
  shape.quadraticCurveTo(1.08, -0.5, 0, -1.18);
  shape.quadraticCurveTo(-1.08, -0.5, -1.02, 0.86);
  shape.quadraticCurveTo(-0.5, 0.92, 0, 1.2);
  b.add(new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2, curveSegments: 24 }).translate(0, 0, -0.11));
  const outline = shape.getPoints(24);
  for (const [s, z] of [[0.9, 0.17], [0.8, 0.17], [0.74, 0.17], [0.9, -0.17]]) b.path(outline.map((p) => V(p.x * s, p.y * s, z)));
  outline.filter((_, i) => i % 4 === 0).forEach((p) => b.add(new THREE.SphereGeometry(0.028, 8, 6).translate(p.x * 0.85, p.y * 0.85, 0.18), 10, b.accent));
  // malha de verificação
  for (let y = -0.6; y <= 0.6; y += 0.15) b.seg(V(-0.62, y, 0.14), V(0.62, y, 0.14));
  for (let x = -0.6; x <= 0.6; x += 0.15) b.seg(V(x, -0.62, 0.14), V(x, 0.62, 0.14));
  b.add(new THREE.BoxGeometry(0.18, 0.5, 0.16).rotateZ(Math.PI / 4).translate(-0.28, -0.12, 0.3), 24, b.accent);
  b.add(new THREE.BoxGeometry(0.18, 0.98, 0.16).rotateZ(-Math.PI / 4).translate(0.2, 0.05, 0.3), 24, b.accent);
  return b.build();
}

function rocket() {
  const b = builder();
  b.lathe([[0.3, -0.8], [0.42, -0.55], [0.43, 0.1], [0.42, 0.48], [0.36, 0.78], [0.22, 1.1], [0.02, 1.34]], { meridians: 18 });
  for (let y = -0.5; y < 0.5; y += 0.09) b.ring(0.436, y, 40);
  for (const y of [0.5, 0.16, -0.14]) {
    b.add(new THREE.TorusGeometry(0.11, 0.025, 6, 24).translate(0, y, 0.43), 30);
    b.path(Array.from({ length: 21 }, (_, i) => V(Math.cos((i / 20) * TAU) * 0.065, y + Math.sin((i / 20) * TAU) * 0.065, 0.45)), b.accent);
  }
  for (let k = 0; k < 3; k += 1) {
    const turn = (k / 3) * TAU + 0.5;
    const fin = new THREE.Shape([[0.4, -0.2], [0.86, -0.8], [0.86, -1.1], [0.36, -0.78]].map(([x, y]) => new THREE.Vector2(x, y)));
    b.add(new THREE.ExtrudeGeometry(fin, { depth: 0.05, bevelEnabled: false }).translate(0, 0, -0.025).rotateY(turn));
    for (let i = 1; i < 4; i += 1) b.seg(V(0.4, -0.2 - i * 0.15, 0).applyAxisAngle(V(0, 1, 0), turn), V(0.86, -0.8 - i * 0.07, 0).applyAxisAngle(V(0, 1, 0), turn));
    b.lathe([[0.17, -1.05], [0.09, -0.82]], { meridians: 10, x: Math.cos(turn + 1) * 0.18, z: Math.sin(turn + 1) * 0.18 });
  }
  // chamas
  for (let k = 0; k < 16; k += 1) {
    const a = (k / 16) * TAU;
    b.seg(V(Math.cos(a) * 0.24, -1.08, Math.sin(a) * 0.24), V(Math.cos(a) * 0.05, -1.45 - (k % 3) * 0.1, Math.sin(a) * 0.05), b.accent);
  }
  // torre de lançamento
  const x = -0.98;
  for (const dx of [-0.13, 0.13]) for (const dz of [-0.13, 0.13]) b.seg(V(x + dx, -1.2, dz), V(x + dx, 1.05, dz));
  for (let y = -1.2; y < 1.0; y += 0.22) {
    for (const dz of [-0.13, 0.13]) {
      b.seg(V(x - 0.13, y, dz), V(x + 0.13, y + 0.22, dz));
      b.seg(V(x - 0.13, y + 0.22, dz), V(x + 0.13, y + 0.22, dz));
    }
  }
  for (const y of [-0.3, 0.4]) b.add(new THREE.BoxGeometry(0.52, 0.04, 0.12).translate(x + 0.36, y, 0));
  return b.build();
}

function tower() {
  const b = builder();
  const half = (y) => 0.62 - (y + 1.2) * 0.22;
  const corner = (k, y) => V(k === 0 || k === 3 ? -half(y) : half(y), y, k < 2 ? -half(y) : half(y));
  const levels = Array.from({ length: 11 }, (_, i) => -1.2 + i * 0.23);
  for (let k = 0; k < 4; k += 1) {
    b.seg(corner(k, -1.2), corner(k, 1.1));
    for (let i = 0; i < levels.length - 1; i += 1) {
      const [y, y2] = [levels[i], levels[i + 1]];
      b.seg(corner(k, y2), corner((k + 1) % 4, y2));
      b.seg(corner(k, y), corner((k + 1) % 4, y2));
      b.seg(corner((k + 1) % 4, y), corner(k, y2));
    }
  }
  for (const [y, r] of [[0.18, 0.44], [0.87, 0.3]]) {
    b.add(new THREE.CylinderGeometry(r, r, 0.04, 24, 1, true).translate(0, y, 0), 10);
    b.ring(r, y + 0.13, 32);
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * TAU;
      b.seg(V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos(a) * r, y + 0.13, Math.sin(a) * r));
    }
  }
  for (let k = 0; k < 4; k += 1) {
    const a = (k / 4) * TAU + 0.4;
    b.add(new THREE.BoxGeometry(0.07, 0.36, 0.05).translate(0, 1.07, 0.3).rotateY(a));
  }
  for (const [y, a] of [[0.45, 0.6], [-0.1, -1.2]]) {
    b.add(new THREE.LatheGeometry([[0.01, 0], [0.12, 0.02], [0.22, 0.09]].map(([r, h]) => new THREE.Vector2(r, h)), 24)
      .rotateX(Math.PI / 2).translate(0, y, half(y) + 0.1).rotateY(a), 8);
  }
  b.seg(V(0, 1.1, 0), V(0, 1.55, 0));
  b.add(new THREE.SphereGeometry(0.045, 8, 6).translate(0, 1.56, 0), 10, b.accent);
  for (const r of [0.2, 0.34, 0.48]) b.ring(r, 1.56, 32, b.accent);
  return b.build();
}

/** Mercado: um pequeno bairro de clientes, com pessoas à frente. */
function market() {
  const b = builder();
  const block = (x, z, w, h, d, roof) => {
    b.add(new THREE.BoxGeometry(w, h, d).translate(x, -1.2 + h / 2, z));
    for (let y = -1.08; y < -1.2 + h - 0.06; y += 0.14) {
      for (let wx = x - w / 2 + 0.07; wx < x + w / 2 - 0.05; wx += 0.11) {
        b.seg(V(wx, y, z + d / 2 + 0.005), V(wx + 0.05, y, z + d / 2 + 0.005), (wx * 31 + y * 17) % 1 > 0.55 ? b.accent : b.edges);
        b.seg(V(wx, y + 0.06, z + d / 2 + 0.005), V(wx + 0.05, y + 0.06, z + d / 2 + 0.005));
      }
      for (const side of [-1, 1]) b.seg(V(x + side * (w / 2 + 0.005), y, z - d / 2 + 0.05), V(x + side * (w / 2 + 0.005), y, z + d / 2 - 0.05));
    }
    b.add(new THREE.BoxGeometry(w * 0.6, 0.08, d * 0.6).translate(x, -1.2 + h + 0.04, z));
    if (roof) b.seg(V(x, -1.2 + h + 0.08, z), V(x, -1.2 + h + 0.45, z));
  };
  block(-0.05, -0.35, 0.62, 2.25, 0.5, true);
  block(-0.72, -0.15, 0.48, 1.45, 0.46);
  block(0.68, -0.2, 0.52, 1.72, 0.46, true);
  block(1.12, 0.12, 0.32, 0.9, 0.36);
  block(-1.12, 0.18, 0.34, 0.68, 0.36);
  for (const [x, s] of [[-0.42, 0.8], [0, 1], [0.42, 0.8]]) {
    b.lathe([[0.02, -1.2], [0.17 * s, -1.12], [0.15 * s, -1.2 + 0.4 * s], [0.02, -1.2 + 0.5 * s]], { meridians: 8, x, z: 0.55 });
    b.add(new THREE.SphereGeometry(0.11 * s, 12, 8).translate(x, -1.2 + 0.63 * s, 0.55), 18);
  }
  return b.build();
}

/** Pela ordem das plataformas: Descoberta, Incubação, Validação, Aceleração, Escala, Mercado. */
export const buildModels = () => [lamp(), gears(), shield(), rocket(), tower(), market()];

/* ---------------- molduras das plataformas ---------------- */

/** Pilares, janelas e marcações à volta de uma laje quadrada de lado `size` entre `y0` e `y1`. */
export function plinthLines(size, y0, y1, list = []) {
  const h = size / 2 + 0.012;
  const reach = size / 2 - size * 0.18;
  const line = (a, b) => list.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const up = V(0, 1, 0);
  for (let side = 0; side < 4; side += 1) {
    const turn = (v) => v.applyAxisAngle(up, side * Math.PI / 2);
    const n = Math.round(reach * 2 / 0.16);
    for (let i = 0; i <= n; i += 1) {
      const x = -reach + (i / n) * reach * 2;
      const short = i % 4 ? 0.22 : 0;
      line(turn(V(x, y0 + (y1 - y0) * (0.12 + short), h)), turn(V(x, y1 - (y1 - y0) * (0.12 + short), h)));
    }
    for (const t of [0.12, 0.88]) line(turn(V(-reach, y0 + (y1 - y0) * t, h)), turn(V(reach, y0 + (y1 - y0) * t, h)));
    // régua no tampo
    for (let i = 0; i <= 18; i += 1) {
      const x = -reach + (i / 18) * reach * 2;
      line(turn(V(x, y1 + 0.012, size / 2 - 0.08)), turn(V(x, y1 + 0.012, size / 2 - (i % 3 ? 0.15 : 0.25))));
    }
  }
  return list;
}

/* ---------------- mapa de ruas ---------------- */

/** Ruas curvas e retas, quarteirões com edifícios baixos e os caminhos por onde passa o trânsito. */
export function buildCity(rand, clear) {
  const roads = [];
  const edges = [];
  const buildings = [];
  const grid = [];
  const paths = [];
  const road = (points, width = 0.55) => {
    paths.push(points);
    for (const side of [-1, 1]) {
      let last = null;
      points.forEach((p, i) => {
        const next = points[Math.min(i + 1, points.length - 1)];
        const prev = points[Math.max(i - 1, 0)];
        const n = V(-(next.z - prev.z), 0, next.x - prev.x).normalize().multiplyScalar(side * width);
        const q = p.clone().add(n);
        if (last) roads.push(last.x, last.y, last.z, q.x, q.y, q.z);
        last = q;
      });
    }
  };
  const arc = (r, a0 = 0, a1 = TAU, n = 120) => Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + (i / n) * (a1 - a0);
    return V(Math.sin(a) * r, -0.62, Math.cos(a) * r);
  });
  road(arc(clear, 0, TAU, 160), 0.7);
  road(arc(clear + 9, 0, TAU, 180), 0.5);
  road(arc(clear + 22, 0, TAU, 200), 0.8);
  for (let k = 0; k < 9; k += 1) {
    const a = (k / 9) * TAU + 0.52;
    road([clear, clear + 9, clear + 22, clear + 48].map((r, i) => V(Math.sin(a + i * 0.03) * r, -0.62, Math.cos(a + i * 0.03) * r)), 0.45);
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  const boxEdges = new THREE.EdgesGeometry(box).attributes.position.array;
  for (let i = 0; i < 430; i += 1) {
    const a = rand() * TAU;
    const r = clear + 1.6 + rand() * 32;
    if (Math.abs(r - clear - 9) < 1.4 || Math.abs(r - clear - 22) < 1.8) continue;
    const [w, d] = [0.5 + rand() * 1.5, 0.5 + rand() * 1.5];
    const h = 0.12 + rand() ** 3 * 1.7;
    const [x, z] = [Math.sin(a) * r, Math.cos(a) * r];
    for (let k = 0; k < boxEdges.length; k += 3) buildings.push(x + boxEdges[k] * w, -0.65 + (boxEdges[k + 1] + 0.5) * h, z + boxEdges[k + 2] * d);
    for (let y = 0.18; y < h - 0.1; y += 0.18) {
      edges.push(x - w / 2, -0.65 + y, z + d / 2, x + w / 2, -0.65 + y, z + d / 2, x + w / 2, -0.65 + y, z - d / 2, x + w / 2, -0.65 + y, z + d / 2);
    }
  }
  for (let x = -44; x <= 44; x += 0.9) for (let z = -44; z <= 44; z += 0.9) if (rand() > 0.45) grid.push(x, -0.66, z);
  return { roads, floors: edges, buildings, grid, paths };
}

/* ---------------- rótulos ---------------- */

/** Rótulo de leitura (fase, semanas) desenhado numa tela, para flutuar ao lado da maqueta. */
export function tagTexture(title, lines) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d');
  const draw = () => {
    ctx.clearRect(0, 0, 512, 192);
    ctx.fillStyle = '#4dffc8';
    ctx.fillRect(0, 22, 10, 56);
    ctx.fillRect(0, 96, 430, 2);
    for (let i = 0; i < 18; i += 1) ctx.fillRect(250 + i * 10, 112, 5, i % 5 ? 8 : 16);
    ctx.font = '600 46px Manrope, system-ui, sans-serif';
    ctx.fillStyle = '#f2fdff';
    ctx.fillText(title, 28, 66);
    ctx.font = '500 27px ui-monospace, Menlo, monospace';
    ctx.fillStyle = '#9fe8ff';
    lines.forEach((text, i) => ctx.fillText(text, 28, 128 + i * 36));
  };
  draw();
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  document.fonts?.ready.then(() => { draw(); texture.needsUpdate = true; });
  return texture;
}
