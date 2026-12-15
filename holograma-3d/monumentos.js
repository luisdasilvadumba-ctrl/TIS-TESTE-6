/**
 * Os outros dois monumentos do holograma, construídos em código: a Estátua da Liberdade
 * (sobre o forte em estrela) e um memorial com colunata.
 */
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const line = (list, a, b) => list.push(a.x, a.y, a.z, b.x, b.y, b.z);
const path = (list, points) => { for (let i = 1; i < points.length; i += 1) line(list, points[i - 1], points[i]); };

function builder(origin) {
  const part = { solids: [], edges: [], fine: [] };
  const at = (x, y, z) => V(origin.x + x, y, origin.z + z);
  function solid(geometry, x, y, z, { ry = 0, rx = 0, rz = 0, outline = part.edges, angle = 28 } = {}) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.applyMatrix4(new THREE.Matrix4().compose(
      at(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1),
    ));
    part.solids.push(g);
    const e = new THREE.EdgesGeometry(g, angle);
    for (const v of e.attributes.position.array) outline.push(v);
    e.dispose();
  }
  const box = (w, h, d, x, y, z, options) => solid(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, options);
  /** cilindro entre dois pontos (membros do corpo) */
  function limb(a, b, r0, r1, options) {
    const dir = V().subVectors(b, a);
    const g = new THREE.CylinderGeometry(r1, r0, dir.length(), 12, 3);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()));
    solid(g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, options);
  }
  /** retângulo no chão */
  const frame = (list, w, d, y = 0.05, z = 0) => path(list, [
    at(-w / 2, y, z - d / 2), at(w / 2, y, z - d / 2), at(w / 2, y, z + d / 2), at(-w / 2, y, z + d / 2), at(-w / 2, y, z - d / 2),
  ]);
  return { part, at, solid, box, limb, frame };
}

export function buildStatue(origin) {
  const { part, at, solid, box, limb, frame } = builder(origin);
  const { edges, fine } = part;

  // forte em estrela de onze pontas, em dois degraus
  for (const [outer, inner, y, h] of [[15, 11.5, 0, 1.6], [12, 10, 1.6, 0.9]]) {
    const shape = new THREE.Shape();
    for (let i = 0; i <= 22; i += 1) {
      const a = (i / 22) * Math.PI * 2;
      const r = i % 2 ? inner : outer;
      shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    solid(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }), 0, y, 0, { rx: -Math.PI / 2 });
  }
  // pedestal: base, galeria de pilares e cornijas
  for (const [w, y, h] of [[11, 2.5, 1.2], [9.4, 3.7, 2.2], [9.9, 5.9, 0.4], [7.6, 6.3, 3.4], [8.4, 9.7, 0.5], [6.4, 10.2, 2.9], [7.2, 13.1, 0.55], [5.6, 13.65, 0.8], [6, 14.45, 0.35], [4.6, 14.8, 1]]) {
    box(w, h, w, 0, y, 0);
  }
  for (let side = 0; side < 4; side += 1) {
    const ry = (side * Math.PI) / 2;
    const place = (u, o) => [Math.cos(ry) * u + Math.sin(ry) * o, -Math.sin(ry) * u + Math.cos(ry) * o];
    for (let i = -2; i <= 2; i += 1) {
      const [x, z] = place(i * 1.15, 3.45);
      solid(new THREE.CylinderGeometry(0.2, 0.24, 2.7, 10), x, 11.65, z, { outline: fine });
    }
    for (const u of [-2.2, 0, 2.2]) {
      const [x, z] = place(u, 3.82);
      box(1.3, 2.4, 0.12, x, 6.8, z, { ry, outline: fine });
    }
    const [x, z] = place(0, 4.72);
    box(1.8, 1.7, 0.15, x, 3.9, z, { ry, outline: fine });
  }
  for (let y = 3; y < 15; y += 0.45) frame(fine, y < 3.7 ? 11.04 : y < 6.3 ? 9.44 : y < 10.2 ? 7.64 : 6.44, y < 3.7 ? 11.04 : y < 6.3 ? 9.44 : y < 10.2 ? 7.64 : 6.44, y);

  // manto: perfil rodado, com pregas que variam com o ângulo
  const profile = [[2.25, 15.8], [2.1, 17], [1.75, 19.5], [1.55, 22], [1.42, 24], [1.65, 25.6], [1.5, 26.8], [0.85, 27.6], [0.38, 28]];
  const fold = (a, y) => 1 + 0.1 * Math.sin(a * 13 + y * 0.55) + 0.05 * Math.sin(a * 7 - y * 1.3);
  const robe = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 72);
  const p = robe.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const k = fold(Math.atan2(x, z), p.getY(i));
    p.setX(i, x * k);
    p.setZ(i, z * k * 0.82);
  }
  robe.computeVertexNormals();
  solid(robe, 0, 0, 0, { angle: 34 });
  for (let s = 0; s < 40; s += 1) {
    const a0 = (s / 40) * Math.PI * 2;
    path(fine, profile.map(([r, y], i) => {
      const a = a0 + i * 0.045;
      return at(Math.sin(a) * r * fold(a, y) * 1.01, y, Math.cos(a) * r * fold(a, y) * 0.83);
    }));
  }
  // faixa do manto a atravessar o peito
  path(edges, [at(-1.55, 24.2, 0.7), at(-0.4, 25, 1.45), at(0.7, 26.2, 1.2), at(1.2, 27.1, 0.5)]);
  path(edges, [at(-1.6, 23.7, 0.7), at(-0.35, 24.4, 1.5), at(0.85, 25.6, 1.3), at(1.5, 26.5, 0.5)]);

  // pescoço, cabeça, cabelo e coroa de sete raios
  solid(new THREE.CylinderGeometry(0.34, 0.42, 0.7, 12), 0, 28.25, 0);
  solid(new THREE.SphereGeometry(0.78, 18, 14), 0, 29.25, 0.05, { outline: fine, angle: 12 });
  solid(new THREE.SphereGeometry(0.88, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), 0, 29.35, -0.1, { outline: fine, angle: 12 });
  solid(new THREE.TorusGeometry(0.86, 0.13, 6, 28), 0, 29.65, 0, { rx: Math.PI / 2, outline: edges });
  for (let i = -3; i <= 3; i += 1) {
    const a = i * 0.42;
    const g = new THREE.ConeGeometry(0.13, 1.35, 6).translate(0, 1.45, 0);
    g.rotateZ(-a);
    solid(g, 0, 29.45, 0.15);
  }
  for (const [a, b] of [[[-0.32, 29.4, 0.76], [-0.1, 29.42, 0.82]], [[0.1, 29.42, 0.82], [0.32, 29.4, 0.76]], [[0, 29.35, 0.84], [0, 29.05, 0.86]], [[-0.2, 28.8, 0.72], [0.2, 28.8, 0.72]]]) {
    line(edges, at(...a), at(...b));
  }
  // braço direito erguido com a tocha
  limb(V(-1.15, 26.7, 0), V(-2.25, 29.6, 0.15), 0.52, 0.34);
  limb(V(-2.25, 29.6, 0.15), V(-2.55, 33, 0.2), 0.34, 0.22);
  solid(new THREE.SphereGeometry(0.3, 10, 8), -2.57, 33.2, 0.2, { outline: fine });
  limb(V(-2.55, 32.6, 0.2), V(-2.62, 34.4, 0.2), 0.12, 0.24);
  solid(new THREE.CylinderGeometry(0.75, 0.3, 0.45, 16), -2.63, 34.6, 0.2);
  solid(new THREE.TorusGeometry(0.76, 0.06, 6, 24), -2.63, 34.95, 0.2, { rx: Math.PI / 2 });
  // braço esquerdo com a tábua
  limb(V(1.2, 26.5, 0), V(1.75, 23.9, 0.5), 0.46, 0.32);
  limb(V(1.75, 23.9, 0.5), V(1.15, 24.4, 1.5), 0.32, 0.22);
  box(1.35, 2.5, 0.28, 1.5, 23.5, 1.45, { ry: 0.35, rz: -0.22 });
  for (let i = 0; i < 6; i += 1) line(fine, at(1.0, 24.1 + i * 0.28, 1.82), at(2.0, 24.32 + i * 0.28, 1.46));

  frame(edges, 36, 36);
  frame(fine, 33, 33);
  return { ...part, flame: at(-2.63, 35.75, 0.2) };
}

export function buildMemorial(origin) {
  const { part, at, solid, box, frame } = builder(origin);
  const { edges, fine } = part;

  for (const [w, d, y] of [[42, 27, 0], [40, 25, 0.7], [38, 23, 1.4]]) box(w, 0.7, d, 0, y, 0);
  // escadaria da frente
  for (let i = 0; i < 12; i += 1) box(16 - i * 0.12, 0.18, 0.55, 0, i * 0.17, 19.8 - i * 0.55);
  for (const s of [-1, 1]) box(1.4, 2.1, 7, s * 8.8, 0, 17);

  const column = (x, z) => {
    box(2, 0.25, 2, x, 2.1, z, { outline: fine });
    solid(new THREE.CylinderGeometry(0.7, 0.86, 9.4, 16), x, 7.05, z, { outline: edges, angle: 40 });
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      line(fine, at(x + Math.cos(a) * 0.87, 2.4, z + Math.sin(a) * 0.87), at(x + Math.cos(a) * 0.71, 11.7, z + Math.sin(a) * 0.71));
    }
    solid(new THREE.CylinderGeometry(1, 0.72, 0.5, 16), x, 12, z, { outline: fine });
    box(2, 0.3, 2, x, 12.25, z, { outline: fine });
  };
  for (let i = 0; i < 12; i += 1) for (const z of [-9.5, 9.5]) column(-17.05 + i * 3.1, z);
  for (let i = 1; i < 6; i += 1) for (const x of [-17.05, 17.05]) column(x, -9.5 + i * (19 / 6));

  // interior, com a porta ao centro e a figura sentada
  box(28, 9.8, 0.8, 0, 2.1, -6);
  for (const s of [-1, 1]) {
    box(0.8, 9.8, 12, s * 14, 2.1, 0);
    box(9.2, 9.8, 0.8, s * 9.4, 2.1, 6);
  }
  box(4.4, 1.6, 3, 0, 2.1, -3.4);
  box(2.6, 2.4, 2, 0, 3.7, -3.6);
  box(1.8, 2.6, 1.1, 0, 5.4, -4);
  solid(new THREE.SphereGeometry(0.7, 14, 10), 0, 8.7, -3.9, { outline: fine, angle: 12 });
  for (const s of [-1, 1]) { box(0.7, 2.6, 0.8, s * 0.7, 3.7, -2.4); box(0.45, 0.45, 2.2, s * 1.25, 6, -3.2); }

  // entablamento, friso, cornijas e ático
  for (const [w, d, y, h] of [[36.4, 21.2, 12.55, 1], [36, 20.8, 13.55, 1.3], [37.2, 22, 14.85, 0.45], [31, 16.5, 15.3, 2.6], [32, 17.4, 17.9, 0.5], [28, 14, 18.4, 0.4]]) {
    box(w, h, d, 0, y, 0);
  }
  for (let x = -17.5; x <= 17.5; x += 1.4) for (const z of [-10.42, 10.42]) {
    path(fine, [at(x - 0.35, 13.8, z), at(x, 14.55, z), at(x + 0.35, 13.8, z), at(x - 0.35, 13.8, z)]);
  }
  for (let x = -14; x <= 14; x += 3.1) for (const z of [-8.28, 8.28]) {
    path(fine, [at(x - 0.9, 15.8, z), at(x + 0.9, 15.8, z), at(x + 0.9, 17.4, z), at(x - 0.9, 17.4, z), at(x - 0.9, 15.8, z)]);
  }

  // espelho de água e passeios em frente
  for (const [w, d] of [[13, 34], [11.6, 32.6]]) frame(edges, w, d, 0.05, 39);
  for (let z = 24; z < 55; z += 2.2) line(fine, at(-5.4, 0.05, z), at(5.4, 0.05, z));
  frame(edges, 48, 44, 0.05, 2);
  return part;
}
