/** Os cinco objetos em que o projeto se vai transformando, um por fase. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';

const flat = (geometry) => {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.deleteAttribute('uv');
  return g;
};
const at = (geometry, x = 0, y = 0, z = 0) => geometry.translate(x, y, z);

/** Ideia: uma lâmpada. */
function ideia() {
  return [
    at(new THREE.SphereGeometry(0.72, 20, 14), 0, 0.32, 0),
    at(new THREE.CylinderGeometry(0.34, 0.3, 0.42, 20, 1, true), 0, -0.5, 0),
    at(new THREE.TorusGeometry(0.32, 0.05, 6, 28).rotateX(Math.PI / 2), 0, -0.78, 0),
    at(new THREE.TorusGeometry(0.27, 0.05, 6, 28).rotateX(Math.PI / 2), 0, -0.94, 0),
  ];
}

/** Protótipo: um cubo em construção, com o núcleo à vista. */
function prototipo() {
  const parts = [
    new THREE.BoxGeometry(1.35, 1.35, 1.35),
    new THREE.BoxGeometry(0.62, 0.62, 0.62).rotateY(Math.PI / 4).rotateX(Math.PI / 5),
  ];
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) {
    parts.push(at(new THREE.BoxGeometry(0.2, 0.2, 0.2), x * 0.68, y * 0.68, z * 0.68));
  }
  return parts;
}

/** Validação: um escudo com o visto. */
function validado() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 1.02);
  shape.quadraticCurveTo(0.45, 0.78, 0.9, 0.72);
  shape.quadraticCurveTo(0.95, -0.45, 0, -1.02);
  shape.quadraticCurveTo(-0.95, -0.45, -0.9, 0.72);
  shape.quadraticCurveTo(-0.45, 0.78, 0, 1.02);
  const shield = at(new THREE.ExtrudeGeometry(shape, { depth: 0.22, bevelEnabled: false, curveSegments: 8 }), 0, 0, -0.11);
  const bar = (ax, ay, bx, by) => {
    const length = Math.hypot(bx - ax, by - ay);
    return at(new THREE.BoxGeometry(length + 0.14, 0.18, 0.12).rotateZ(Math.atan2(by - ay, bx - ax)), (ax + bx) / 2, (ay + by) / 2, 0.22);
  };
  return [shield, bar(-0.42, 0.05, -0.1, -0.28), bar(-0.1, -0.28, 0.46, 0.36)];
}

/** Aceleração: um foguetão. */
function produto() {
  const parts = [
    at(new THREE.CylinderGeometry(0.4, 0.44, 1.15, 20, 3, true), 0, 0, 0),
    at(new THREE.ConeGeometry(0.4, 0.66, 20, 2, true), 0, 0.9, 0),
    at(new THREE.TorusGeometry(0.17, 0.04, 6, 24), 0, 0.18, 0.43),
    at(new THREE.ConeGeometry(0.28, 0.55, 14, 1, true).rotateX(Math.PI), 0, -0.94, 0),
  ];
  for (let i = 0; i < 3; i += 1) {
    const fin = new THREE.Shape();
    fin.moveTo(0, 0.3);
    fin.lineTo(0.46, -0.35);
    fin.lineTo(0.42, -0.62);
    fin.lineTo(0, -0.4);
    const g = new THREE.ExtrudeGeometry(fin, { depth: 0.07, bevelEnabled: false });
    parts.push(g.translate(0.4, -0.12, -0.035).rotateY((i / 3) * Math.PI * 2 + 0.5));
  }
  return parts;
}

/** Escala: uma rede à volta do mundo. */
function escala() {
  const parts = [
    new THREE.IcosahedronGeometry(0.82, 2),
    new THREE.TorusGeometry(1.22, 0.025, 6, 80).rotateX(Math.PI / 2.4),
    new THREE.TorusGeometry(1.1, 0.02, 6, 80).rotateX(Math.PI / 1.7).rotateY(0.7),
  ];
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    parts.push(at(new THREE.IcosahedronGeometry(0.11, 0), Math.cos(a) * 1.22, Math.sin(a) * 1.22 * 0.26, Math.sin(a) * 1.22 * 0.97));
  }
  return parts;
}

/** Para cada fase: a geometria (fill), as arestas e `count` pontos na superfície. */
export function buildShapes(count) {
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  return [ideia, prototipo, validado, produto, escala].map((make) => {
    const parts = make().map(flat);
    const geometry = mergeGeometries(parts);
    const edges = mergeGeometries(parts.map((part) => new THREE.EdgesGeometry(part, 18)));
    const sampler = new MeshSurfaceSampler(new THREE.Mesh(geometry)).setRandomGenerator(random).build();
    const points = new Float32Array(count * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i < count; i += 1) {
      sampler.sample(p);
      p.toArray(points, i * 3);
    }
    return { geometry, edges, points };
  });
}
