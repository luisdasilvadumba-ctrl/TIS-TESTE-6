/**
 * O edifício do holograma, construído em código e dividido pelas cinco fases.
 * Usado pela página /holograma-3d/ e pelas bases da esteira.
 */
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** @returns {{solids: THREE.BufferGeometry[], edges: number[], fine: number[]}[]} uma entrada por fase */
export function buildModel() {
  /* ------------------------------------------------------------------ colectores de geometria */
  // uma gaveta por fase: o modelo completa-se da Descoberta à Escala
  const parts = Array.from({ length: 5 }, () => ({ solids: [], edges: [], fine: [] }));
  let solids;
  let edges; // arestas principais
  let fine; // caixilhos, balaústres, juntas
  const phase = (n) => ({ solids, edges, fine } = parts[n - 1]);
  phase(1);

  const matrix = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();

  /** Junta um volume (e as suas arestas) ao modelo. */
  function solid(geometry, x, y, z, { ry = 0, rx = 0, rz = 0, outline = edges, angle = 28 } = {}) {
    matrix.compose(V(x, y, z), quat.setFromEuler(euler.set(rx, ry, rz)), V(1, 1, 1));
    const g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    g.applyMatrix4(matrix);
    g.deleteAttribute('uv');
    solids.push(g);
    if (outline) {
      const e = new THREE.EdgesGeometry(g, angle);
      const p = e.attributes.position.array;
      for (let i = 0; i < p.length; i += 1) outline.push(p[i]);
      e.dispose();
    }
  }
  const box = (w, h, d, x, y, z, options) => solid(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, options);
  const line = (list, a, b) => list.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const path = (list, points) => { for (let i = 1; i < points.length; i += 1) line(list, points[i - 1], points[i]); };

  /** Referencial de uma fachada: u para a direita, v para cima, o para fora. */
  function facade(cx, cz, ry) {
    const right = V(Math.cos(ry), 0, -Math.sin(ry));
    const out = V(Math.sin(ry), 0, Math.cos(ry));
    return (u, v, o = 0) => V(cx + right.x * u + out.x * o, v, cz + right.z * u + out.z * o);
  }

  /** Janela de guilhotina, com arco opcional: moldura, vidraças, peitoril e verga. */
  function windowOn(at, u, v, w, h, arched) {
    const half = w / 2;
    const frame = (o, grow) => {
      const pts = [at(u - half - grow, v - grow, o), at(u - half - grow, v + h, o)];
      if (arched) {
        for (let i = 0; i <= 12; i += 1) {
          const a = Math.PI - (i / 12) * Math.PI;
          pts.push(at(u + Math.cos(a) * (half + grow), v + h + Math.sin(a) * (half + grow), o));
        }
      }
      pts.push(at(u + half + grow, v + h, o), at(u + half + grow, v - grow, o), at(u - half - grow, v - grow, o));
      return pts;
    };
    path(edges, frame(0.1, 0.14));
    path(fine, frame(0.04, 0));
    for (let i = 1; i < 3; i += 1) line(fine, at(u - half + (w * i) / 3, v, 0.05), at(u - half + (w * i) / 3, v + h + (arched ? half * 0.9 : 0), 0.05));
    for (let j = 1; j < 5; j += 1) line(fine, at(u - half, v + (h * j) / 5, 0.05), at(u + half, v + (h * j) / 5, 0.05));
    if (arched) for (let i = 1; i < 6; i += 1) {
      const a = (i / 6) * Math.PI;
      line(fine, at(u, v + h, 0.05), at(u + Math.cos(a) * half, v + h + Math.sin(a) * half, 0.05));
    }
    path(edges, [at(u - half - 0.3, v - 0.2, 0.28), at(u + half + 0.3, v - 0.2, 0.28)]);
    line(fine, at(u - half - 0.3, v - 0.34, 0.14), at(u + half + 0.3, v - 0.34, 0.14));
    if (!arched) path(edges, [at(u - half - 0.2, v + h + 0.3, 0.2), at(u, v + h + 0.52, 0.2), at(u + half + 0.2, v + h + 0.3, 0.2)]);
  }

  /** Guarda com balaústres entre dois pontos. */
  function balustrade(a, b, y, height = 0.9) {
    const length = a.distanceTo(b);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    const ry = Math.atan2(-(b.z - a.z), b.x - a.x);
    box(length, 0.14, 0.34, mid.x, y + height, mid.z, { ry });
    box(length, 0.12, 0.3, mid.x, y, mid.z, { ry, outline: fine });
    const count = Math.max(2, Math.round(length / 0.34));
    for (let i = 0; i <= count; i += 1) {
      const p = a.clone().lerp(b, i / count);
      path(fine, [V(p.x, y + 0.12, p.z), V(p.x + 0.07, y + 0.38, p.z + 0.07), V(p.x, y + height, p.z)]);
    }
    for (const p of [a, b]) {
      box(0.36, height + 0.35, 0.36, p.x, y, p.z);
      solid(new THREE.SphereGeometry(0.2, 8, 6), p.x, y + height + 0.6, p.z, { outline: fine, angle: 20 });
    }
  }

  /** Cornija em três degraus com dentículos. */
  function cornice(cx, cz, w, d, y) {
    box(w + 0.35, 0.22, d + 0.35, cx, y, cz);
    box(w + 0.75, 0.2, d + 0.75, cx, y + 0.22, cz);
    box(w + 1.05, 0.14, d + 1.05, cx, y + 0.42, cz);
    for (const [ry, len, off] of [[0, w, d], [Math.PI, w, d], [Math.PI / 2, d, w], [-Math.PI / 2, d, w]]) {
      const at = facade(cx, cz, ry);
      for (let u = -len / 2; u <= len / 2; u += 0.36) line(fine, at(u, y - 0.18, off / 2 + 0.12), at(u, y, off / 2 + 0.12));
    }
  }

  /** Juntas horizontais de alvenaria. */
  function courses(cx, cz, w, d, y0, y1, step) {
    for (let y = y0 + step; y < y1; y += step) {
      path(fine, [V(cx - w / 2 - 0.01, y, cz - d / 2), V(cx + w / 2 + 0.01, y, cz - d / 2), V(cx + w / 2 + 0.01, y, cz + d / 2 + 0.01), V(cx - w / 2 - 0.01, y, cz + d / 2 + 0.01), V(cx - w / 2 - 0.01, y, cz - d / 2)]);
    }
  }

  function quoins(cx, cz, w, d, y0, y1) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      let i = 0;
      for (let y = y0; y < y1 - 0.5; y += 0.55, i += 1) box(i % 2 ? 0.55 : 0.85, 0.45, i % 2 ? 0.85 : 0.55, cx + sx * (w / 2 - 0.15), y, cz + sz * (d / 2 - 0.15), { outline: fine });
    }
  }

  /** Telhado de duas águas com telhas, empenas e cumeeira. */
  function gable(x0, x1, cz, depth, y, rise) {
    const half = depth / 2;
    const shape = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false });
    solid(geo, x0, y, cz, { ry: Math.PI / 2 });
    for (const side of [-1, 1]) {
      for (let x = x0 + 0.4; x < x1; x += 0.55) line(fine, V(x, y + 0.03, cz + side * half), V(x, y + rise + 0.03, cz));
      for (let j = 1; j < 7; j += 1) line(fine, V(x0, y + (rise * j) / 7 + 0.03, cz + side * half * (1 - j / 7)), V(x1, y + (rise * j) / 7 + 0.03, cz + side * half * (1 - j / 7)));
    }
  }

  function dormer(x, y, z, ry) {
    const at = facade(x, z, ry);
    box(1.3, 1.1, 1.2, x, y, z, { ry });
    windowOn((u, v, o) => at(u, v, o + 0.6), 0, y + 0.18, 0.72, 0.55, true);
    path(edges, [at(-0.85, y + 1.1, 0.7), at(0, y + 1.75, 0.7), at(0.85, y + 1.1, 0.7)]);
  }

  function chimney(x, y, z) {
    box(1, 2.6, 1.5, x, y, z);
    box(1.3, 0.25, 1.8, x, y + 2.6, z);
    courses(x, z, 1, 1.5, y, y + 2.6, 0.3);
    for (const dz of [-0.4, 0.4]) solid(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 8), x, y + 3.1, z + dz, { outline: fine });
  }

  /* ------------------------------------------------------------------ corpo principal */
  function hall(cx, cz, w, d, height, bays, { roof = 3.4, rail = true, dormers = true } = {}) {
    box(w + 0.5, 0.7, d + 0.5, cx, 0, cz);
    box(w, height, d, cx, 0.7, cz);
    courses(cx, cz, w, d, 0.7, height, 0.34);
    quoins(cx, cz, w, d, 0.7, height + 0.7);
    box(w + 0.3, 0.22, d + 0.3, cx, height * 0.48, cz);
    cornice(cx, cz, w, d, height + 0.7);
    const floor = height * 0.48;
    for (const [ry, len, off, n] of [[0, w, d, bays], [Math.PI, w, d, bays], [Math.PI / 2, d, w, 2], [-Math.PI / 2, d, w, 2]]) {
      const at = facade(cx, cz, ry);
      const face = (u, v, o) => at(u, v, o + off / 2);
      const gap = len / n;
      for (let i = 0; i < n; i += 1) {
        const u = -len / 2 + gap * (i + 0.5);
        const winW = Math.min(1.3, gap * 0.5);
        windowOn(face, u, 1.6, winW, floor - 2.6, false);
        windowOn(face, u, floor + 0.9, winW, height - floor - 2.2, true);
      }
      for (let i = 0; i <= n; i += 1) {
        const u = -len / 2 + gap * i;
        for (const du of [-0.16, 0.16]) line(fine, face(u + du, 0.7, 0.06), face(u + du, height + 0.7, 0.06));
      }
    }
    const top = height + 1.26;
    gable(cx - w / 2 + 0.7, cx + w / 2 - 0.7, cz, d - 1.4, top, roof);
    if (rail) {
      box(w - 3, 0.2, 1.1, cx, top + roof - 0.12, cz);
      balustrade(V(cx - w / 2 + 1.5, 0, cz - 0.55), V(cx + w / 2 - 1.5, 0, cz - 0.55), top + roof + 0.08, 0.6);
      balustrade(V(cx - w / 2 + 1.5, 0, cz + 0.55), V(cx + w / 2 - 1.5, 0, cz + 0.55), top + roof + 0.08, 0.6);
      for (const side of [-1, 1]) balustrade(V(cx - w / 2, 0, cz + (side * d) / 2), V(cx + w / 2, 0, cz + (side * d) / 2), top, 0.7);
    }
    if (dormers) for (let i = 1; i < bays - 1; i += 2) {
      const x = cx - w / 2 + (w / bays) * (i + 0.5);
      dormer(x, top + 0.5, cz + (d - 1.4) / 2 - 0.9, 0);
      dormer(x, top + 0.5, cz - (d - 1.4) / 2 + 0.9, Math.PI);
    }
    chimney(cx - w / 2 + 1.6, top + 0.6, cz - d / 4);
    chimney(cx + w / 2 - 1.6, top + 0.6, cz - d / 4);
    chimney(cx - w / 2 + 1.6, top + 0.6, cz + d / 4);
    chimney(cx + w / 2 - 1.6, top + 0.6, cz + d / 4);
  }

  /* 1 · Descoberta: o terreno marcado — malha de medição, fundações e estacas */
  for (let x = -21; x <= 52; x += 4) line(fine, V(x, 0.05, -10), V(x, 0.05, 10));
  for (let z = -10; z <= 10; z += 4) line(fine, V(-21, 0.05, z), V(52, 0.05, z));
  for (const [x, z, w, d] of [[0, 0, 10.4, 10.4], [18.5, 0, 29, 12.5], [45, 0.5, 12, 10], [-14, 0.5, 12, 10]]) {
    box(w, 0.25, d, x, 0, z);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = V(x + (sx * w) / 2, 0, z + (sz * d) / 2);
      line(edges, p, p.clone().setY(2.4));
      solid(new THREE.ConeGeometry(0.35, 0.9, 6), p.x, 2.9, p.z, { rx: Math.PI });
    }
  }

  /* 2 · Incubação: o corpo principal */
  phase(2);
  hall(18.5, 0, 28, 11.5, 9.2, 11);
  phase(5);
  hall(45, 0.5, 11, 9, 5.6, 4, { roof: 2.6, rail: false });
  hall(-14, 0.5, 11, 9, 5.6, 4, { roof: 2.6, rail: false });
  // arcadas que ligam os corpos laterais
  for (const [from, to] of [[32.8, 39.3], [-8.3, -4.5]]) {
    const n = Math.round((to - from) / 1.6);
    const gap = (to - from) / n;
    box(to - from, 0.5, 3, (from + to) / 2, 3.6, 1);
    balustrade(V(from, 0, 2.4), V(to, 0, 2.4), 4.1, 0.6);
    for (let i = 0; i <= n; i += 1) solid(new THREE.CylinderGeometry(0.17, 0.22, 3.6, 10), from + gap * i, 1.8, 2.3);
    for (let i = 0; i < n; i += 1) {
      const pts = [];
      for (let k = 0; k <= 10; k += 1) pts.push(V(from + gap * (i + 0.5) - Math.cos((k / 10) * Math.PI) * gap * 0.42, 2.9 + Math.sin((k / 10) * Math.PI) * 0.6, 2.4));
      path(edges, pts);
    }
  }
  phase(2);
  // escadaria e frontão da entrada
  for (let i = 0; i < 4; i += 1) box(6 - i * 0.5, 0.18, 2.2 - i * 0.4, 18.5, i * 0.18, 7.1 - i * 0.2);

  /* ------------------------------------------------------------------ torre */
  function towerStage(size, y, height, { arch = true, pilasters = true } = {}) {
    box(size, height, size, 0, y, 0);
    courses(0, 0, size, size, y, y + height, 0.32);
    for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      const at = facade(0, 0, ry);
      const face = (u, v, o) => at(u, v, o + size / 2);
      windowOn(face, 0, y + height * 0.28, size * 0.22, height * 0.42, arch);
      for (const side of [-1, 1]) windowOn(face, side * size * 0.28, y + height * 0.28, size * 0.1, height * 0.3, false);
      if (pilasters) for (const u of [-0.44, -0.17, 0.17, 0.44]) {
        const p = at(u * size, 0, size / 2 + 0.12);
        box(0.26, height * 0.78, 0.2, p.x, y + 0.3, p.z, { ry, outline: fine });
        box(0.44, 0.18, 0.3, p.x, y + 0.3 + height * 0.78, p.z, { ry });
        box(0.42, 0.28, 0.3, p.x, y + 0.05, p.z, { ry });
      }
    }
  }

  /* 3 · Validação: a torre sobe */
  phase(3);
  box(9.6, 0.8, 9.6, 0, 0, 0);
  box(8.6, 12.4, 8.6, 0, 0.8, 0);
  courses(0, 0, 8.6, 8.6, 0.8, 13.2, 0.34);
  quoins(0, 0, 8.6, 8.6, 0.8, 13.2);
  for (const ry of [0, Math.PI, -Math.PI / 2]) {
    const at = facade(0, 0, ry);
    const face = (u, v, o) => at(u, v, o + 4.3);
    windowOn(face, 0, 0.9, 1.9, 2.8, true);
    windowOn(face, 0, 6.6, 1.7, 2.8, true);
    for (const s of [-1, 1]) { windowOn(face, s * 2.4, 2, 0.8, 1.8, false); windowOn(face, s * 2.4, 7, 0.8, 1.8, false); }
  }
  cornice(0, 0, 8.6, 8.6, 13.2);
  for (const s of [-1, 1]) {
    balustrade(V(-4.4, 0, s * 4.4), V(4.4, 0, s * 4.4), 13.76);
    balustrade(V(s * 4.4, 0, -4.4), V(s * 4.4, 0, 4.4), 13.76);
  }
  towerStage(7, 13.76, 6.2);
  cornice(0, 0, 7, 7, 19.96);

  /* 4 · Aceleração: relógio, campanário e cúpula */
  phase(4);
  /* relógio */
  box(5.8, 5, 5.8, 0, 20.52, 0);
  for (const ry of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const at = facade(0, 0, ry);
    const centre = 23;
    const ring = (r, o, list, n = 48) => path(list, Array.from({ length: n + 1 }, (_, i) => at(Math.cos((i / n) * Math.PI * 2) * r, centre + Math.sin((i / n) * Math.PI * 2) * r, o)));
    ring(1.9, 3.04, edges);
    ring(1.72, 3.05, fine);
    ring(1.2, 3.05, fine);
    ring(0.12, 3.08, edges, 12);
    for (let i = 0; i < 60; i += 1) {
      const a = (i / 60) * Math.PI * 2;
      const r = i % 5 ? 1.6 : 1.35;
      line(i % 5 ? fine : edges, at(Math.cos(a) * r, centre + Math.sin(a) * r, 3.06), at(Math.cos(a) * 1.72, centre + Math.sin(a) * 1.72, 3.06));
    }
    line(edges, at(0, centre, 3.1), at(-0.75, centre + 0.55, 3.1));
    line(edges, at(0, centre, 3.1), at(0.35, centre + 1.45, 3.1));
    path(edges, [at(-2.5, 25.52, 3), at(0, 26.7, 3), at(2.5, 25.52, 3)]);
    path(fine, [at(-2, 25.62, 3.02), at(0, 26.45, 3.02), at(2, 25.62, 3.02)]);
    for (const s of [-1, 1]) {
      for (const du of [0, 0.28]) line(fine, at(s * (2.35 + du), 20.6, 2.95), at(s * (2.35 + du), 25.4, 2.95));
      windowOn((u, v, o) => at(u, v, o + 2.9), s * 1.9, 20.9, 0.4, 0.8, true);
    }
  }
  cornice(0, 0, 5.8, 5.8, 25.52);
  for (const s of [-1, 1]) {
    balustrade(V(-3.1, 0, s * 3.1), V(3.1, 0, s * 3.1), 26.08, 0.75);
    balustrade(V(s * 3.1, 0, -3.1), V(s * 3.1, 0, 3.1), 26.08, 0.75);
  }

  /* campanário octogonal */
  const octagon = (r, y, h, options) => solid(new THREE.CylinderGeometry(r, r, h, 8), 0, y + h / 2, 0, { ry: Math.PI / 8, ...options });
  const corner = (r, i, y) => V(Math.sin((i / 8) * Math.PI * 2 + Math.PI / 8) * r, y, Math.cos((i / 8) * Math.PI * 2 + Math.PI / 8) * r);
  octagon(3.05, 26.08, 0.55);
  for (let i = 0; i < 8; i += 1) {
    const p = corner(2.65, i, 0);
    box(0.62, 0.3, 0.62, p.x, 26.63, p.z);
    for (const d of [-0.17, 0.17]) {
      const side = V(p.z, 0, -p.x).normalize().multiplyScalar(d);
      solid(new THREE.CylinderGeometry(0.11, 0.135, 3.5, 12), p.x + side.x, 28.68, p.z + side.z, { angle: 20 });
    }
    box(0.66, 0.26, 0.66, p.x, 30.43, p.z);
    const q = corner(2.65, i + 1, 0);
    const arch = [];
    for (let k = 0; k <= 14; k += 1) {
      const t = k / 14;
      arch.push(p.clone().lerp(q, 0.1 + t * 0.8).setY(29.35 + Math.sin(t * Math.PI) * 0.82));
    }
    path(edges, arch);
    path(fine, arch.map((v) => v.clone().setY(v.y + 0.16)));
    balustrade(p.clone().lerp(q, 0.14), p.clone().lerp(q, 0.86), 26.63, 0.6);
  }
  octagon(2.95, 30.7, 0.5);
  octagon(3.2, 31.2, 0.18);
  octagon(3.4, 31.38, 0.16);
  for (let i = 0; i < 8; i += 1) {
    const a = corner(3.25, i, 31.54);
    const b = corner(3.25, i + 1, 31.54);
    for (let k = 0; k < 8; k += 1) { const p = a.clone().lerp(b, k / 8); line(fine, p, p.clone().setY(31.98)); }
    line(edges, a.clone().setY(31.98), b.clone().setY(31.98));
    solid(new THREE.ConeGeometry(0.2, 0.8, 8), a.x, 32.35, a.z, { outline: fine });
  }

  /* cúpula com nervuras */
  const profile = [[2.65, 31.54], [2.7, 32.5], [2.55, 33.4], [2.15, 34.2], [1.5, 34.85], [0.85, 35.2]];
  const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(24);
  solid(new THREE.LatheGeometry(curve, 48), 0, 0, 0, { outline: null });
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    path(i % 3 ? fine : edges, curve.map((p) => V(Math.sin(a) * (p.x + 0.03), p.y, Math.cos(a) * (p.x + 0.03))));
  }
  for (const k of [0, 5, 10, 15, 20, 24]) {
    const p = curve[k];
    path(fine, Array.from({ length: 49 }, (_, i) => V(Math.sin((i / 48) * Math.PI * 2) * (p.x + 0.03), p.y, Math.cos((i / 48) * Math.PI * 2) * (p.x + 0.03))));
  }
  octagon(1.05, 35.2, 0.3);
  for (let i = 0; i < 8; i += 1) {
    const p = corner(0.82, i, 0);
    solid(new THREE.CylinderGeometry(0.07, 0.085, 1.5, 8), p.x, 36.25, p.z);
  }
  octagon(1.1, 37, 0.25);
  solid(new THREE.SphereGeometry(0.95, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0, 37.25, 0, { outline: fine, angle: 8 });
  solid(new THREE.CylinderGeometry(0.05, 0.09, 3.4, 8), 0, 39.8, 0);
  for (const [r, y] of [[0.34, 38.45], [0.18, 39.5], [0.13, 40.4]]) solid(new THREE.SphereGeometry(r, 10, 8), 0, y, 0, { outline: fine, angle: 15 });
  path(edges, [V(-1, 41.1, 0), V(1, 41.1, 0), V(0.6, 41.45, 0), V(1, 41.1, 0), V(0.6, 40.75, 0)]);
  line(edges, V(0, 40.4, 0), V(0, 42.2, 0));
  return parts;
}
