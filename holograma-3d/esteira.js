/**
 * Esteira elétrica holográfica: tapete com ripas, rolos, motores, carris com impulsos de
 * corrente e arcos elétricos. Traz os monumentos para o centro, um de cada vez, sempre
 * no mesmo sentido.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DECK = 6; // altura do tapete
const HALF = 17; // meia largura
const END = 150;
const SPACING = 66;

export function createBelt({ scene, items, surfaceMaterial, lineMaterial, reducedMotion }) {
  const LOOP = SPACING * items.length;
  const belt = new THREE.Group();
  scene.add(belt);

  const lines = (list) => new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
  const segment = (list, ...p) => { for (let i = 1; i < p.length; i += 1) list.push(...p[i - 1].toArray(), ...p[i].toArray()); };
  const bright = lineMaterial(0xa6e4f4, 0.6);
  const soft = lineMaterial(0x4fb4d8, 0.3);
  const surface = surfaceMaterial(1);
  const solidBox = (w, h, d, x, y, z, parent = belt) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(g, surface);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), bright));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  };

  /* estrutura fixa */
  solidBox(END * 2, 0.5, HALF * 2, 0, DECK - 0.9, 0);
  for (const s of [-1, 1]) solidBox(END * 2, 1.5, 0.8, 0, DECK - 0.5, s * (HALF + 0.6));
  const frame = [];
  for (let x = -END; x <= END; x += 25) {
    for (const z of [-HALF, HALF]) {
      segment(frame, V(x, 0, z), V(x, DECK - 1.2, z));
      segment(frame, V(x - 1.6, 0, z), V(x + 1.6, 0, z));
      segment(frame, V(x, 0, z), V(x + 12.5, DECK - 1.2, z));
      segment(frame, V(x + 12.5, DECK - 1.2, z), V(x + 25, 0, z));
    }
    segment(frame, V(x, 1, -HALF), V(x, 1, HALF));
  }
  belt.add(new THREE.LineSegments(lines(frame), soft));

  /* rolos, e rodas dentadas dos motores nas pontas */
  const rollerGeo = new THREE.EdgesGeometry(new THREE.CylinderGeometry(1.5, 1.5, HALF * 2 - 1, 12).rotateX(Math.PI / 2), 10);
  const rollers = [];
  for (let x = -END; x <= END; x += 7.5) {
    const roller = new THREE.LineSegments(rollerGeo, soft);
    roller.position.set(x, DECK - 2.6, 0);
    belt.add(roller);
    rollers.push(roller);
  }
  const gearPoints = [];
  for (let i = 0; i < 40; i += 1) {
    const a = (i / 40) * Math.PI * 2;
    const r = i % 4 < 2 ? 4.2 : 3.4;
    gearPoints.push(V(Math.cos(a) * r, Math.sin(a) * r, 0));
  }
  gearPoints.push(gearPoints[0]);
  const gearList = [];
  segment(gearList, ...gearPoints);
  for (let i = 0; i < 6; i += 1) segment(gearList, V(0, 0, 0), V(Math.cos(i * 1.047) * 3.2, Math.sin(i * 1.047) * 3.2, 0));
  const gearGeo = lines(gearList);
  const gears = [];
  for (const x of [-END, -SPACING / 2, SPACING / 2, END]) for (const s of [-1, 1]) {
    const gear = new THREE.LineSegments(gearGeo, bright);
    gear.position.set(x, DECK - 2.6, s * (HALF + 1.4));
    belt.add(gear);
    gears.push(gear);
    solidBox(5, 3, 2, x, 1.5, s * (HALF + 2.6)); // motor
  }

  /* superfície em movimento: ripas e setas */
  const slats = [];
  for (let x = -END; x < END; x += 3) segment(slats, V(x, DECK - 0.6, -HALF), V(x, DECK - 0.6, HALF));
  const arrows = [];
  for (let x = -END; x < END; x += 15) {
    for (const z of [-HALF + 2.6, HALF - 2.6]) segment(arrows, V(x, DECK - 0.55, z - 1.8), V(x + 2.2, DECK - 0.55, z), V(x, DECK - 0.55, z + 1.8));
  }
  const slatLines = new THREE.LineSegments(lines(slats), soft);
  const arrowLines = new THREE.LineSegments(lines(arrows), lineMaterial(0x52ffc0, 0.75));
  belt.add(slatLines, arrowLines);

  /* corrente a correr nos carris */
  const power = { uFlow: { value: 0 }, uLevel: { value: 0.4 } };
  const currentList = [];
  for (const z of [-HALF - 1.05, HALF + 1.05]) for (const y of [DECK + 0.27, DECK - 0.5]) segment(currentList, V(-END, y, z), V(END, y, z));
  const current = new THREE.LineSegments(lines(currentList), new THREE.ShaderMaterial({
    uniforms: power,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vX; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vX = w.x; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `
      uniform float uFlow, uLevel; varying float vX;
      void main(){
        float pulse = pow(fract(vX * 0.045 - uFlow), 6.0);
        gl_FragColor = vec4(vec3(0.35, 0.9, 1.0) * (0.7 + pulse * (3.0 + uLevel * 3.0)), 0.5 + pulse * 0.5);
      }`,
  }));
  belt.add(current);

  /* arcos elétricos entre os carris e as paletes */
  const ARCS = 14;
  const STEPS = 9;
  const arcPositions = new THREE.BufferAttribute(new Float32Array(ARCS * STEPS * 6), 3);
  const arcGeo = new THREE.BufferGeometry().setAttribute('position', arcPositions);
  const arcMaterial = new THREE.LineBasicMaterial({ color: 0xc8f6ff, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending });
  arcMaterial.color.multiplyScalar(4); // acima de 1 para o brilho pegar
  const arcs = new THREE.LineSegments(arcGeo, arcMaterial);
  arcs.frustumCulled = false;
  arcs.visible = !reducedMotion;
  belt.add(arcs);
  const tips = new THREE.BufferAttribute(new Float32Array(ARCS * 6), 3);
  const sparks = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', tips),
    new THREE.PointsMaterial({ color: new THREE.Color(0x9fe8ff).multiplyScalar(3), size: 0.9, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  sparks.frustumCulled = false;
  sparks.visible = !reducedMotion;
  belt.add(sparks);
  const from = V(0, 0, 0);
  const to = V(0, 0, 0);
  const a = V(0, 0, 0);
  const b = V(0, 0, 0);
  const jitter = (v, k) => v.set(v.x + (Math.random() - 0.5) * k, v.y + (Math.random() - 0.5) * k, v.z + (Math.random() - 0.5) * k);
  function strike(level) {
    for (let i = 0; i < ARCS; i += 1) {
      const side = i % 2 ? 1 : -1;
      const pallet = carriers[(i >> 1) % carriers.length].position.x;
      const live = Math.random() < 0.5 + level * 0.5;
      from.set(pallet + (Math.random() - 0.5) * 40, DECK + 0.3, side * (HALF + 1));
      to.set(from.x + (Math.random() - 0.5) * 7, DECK + 0.6, side * 14.5);
      if (i >= 10) to.set(from.x + 6 + Math.random() * 6, DECK + 0.4, from.z);
      tips.setXYZ(i * 2, from.x, live ? from.y : -50, from.z);
      tips.setXYZ(i * 2 + 1, to.x, live ? to.y : -50, to.z);
      a.copy(from);
      for (let j = 0; j < STEPS; j += 1) {
        b.lerpVectors(from, to, (j + 1) / STEPS);
        if (j < STEPS - 1) jitter(b, 2.4), b.y += Math.sin(((j + 1) / STEPS) * Math.PI) * 3.4;
        const k = (i * STEPS + j) * 2;
        arcPositions.setXYZ(k, live ? a.x : 0, live ? a.y : -50, live ? a.z : 0);
        arcPositions.setXYZ(k + 1, live ? b.x : 0, live ? b.y : -50, live ? b.z : 0);
        a.copy(b);
      }
    }
    arcPositions.needsUpdate = true;
    tips.needsUpdate = true;
  }

  /* paletes com os monumentos */
  const carriers = items.map((item) => {
    const carrier = new THREE.Group();
    solidBox(40, 0.7, 29, 0, DECK - 0.2, 0, carrier);
    const model = new THREE.Group();
    model.position.set(-item.centre * item.scale, DECK + 0.15, 0);
    model.scale.setScalar(item.scale);
    const solids = item.parts.flatMap((p) => p.solids);
    solids.forEach((g) => g.clearGroups());
    // linhas ao nível do chão (praça, espelho de água) não viajam na palete
    const raised = (list) => {
      const out = [];
      for (let i = 0; i < list.length; i += 6) if (list[i + 1] > 0.3 || list[i + 4] > 0.3) out.push(...list.slice(i, i + 6));
      return out;
    };
    const edges = lines(raised(item.parts.flatMap((p) => p.edges)));
    model.add(
      new THREE.Mesh(mergeGeometries(solids), surface),
      new THREE.LineSegments(edges, lineMaterial(0xa6e4f4, 0.45)),
      new THREE.LineSegments(lines(raised(item.parts.flatMap((p) => p.fine))), lineMaterial(0x5ab4d4, 0.18)),
      new THREE.LineSegments(edges, lineMaterial(0x4fd8e0, 0.04, { depthTest: false })),
      ...item.extras,
    );
    carrier.add(model);
    belt.add(carrier);
    return carrier;
  });

  let offset = 0;
  let goal = 0;
  let spin = 0;
  let sinceStrike = 0;
  let speed = 0;
  const wrap = (x) => ((((x + LOOP / 2) % LOOP) + LOOP) % LOOP) - LOOP / 2;

  return {
    deck: DECK,
    get speed() { return speed; },
    get moving() { return goal - offset > 0.2; },
    /** leva o monumento i ao centro, avançando sempre no mesmo sentido */
    show(i) {
      const ahead = ((((i * SPACING - goal) % LOOP) + LOOP) % LOOP);
      goal += ahead;
      if (reducedMotion) offset = goal;
    },
    update(dt, time) {
      const before = offset;
      // acelera, anda a velocidade constante e trava ao chegar
      const wanted = Math.min(34, (goal - offset) * 1.6);
      speed += (wanted - speed) * Math.min(1, dt * 3);
      offset = Math.min(goal, offset + speed * dt);
      const moved = offset - before;
      if (!reducedMotion) spin += moved + dt * 1.2; // em repouso o tapete avança devagar
      carriers.forEach((carrier, i) => { carrier.position.x = wrap(i * SPACING - offset); });
      arrowLines.position.x = spin % 15;
      slatLines.position.x = (spin % 3);
      for (const roller of rollers) roller.rotation.z = -spin / 1.5;
      for (const gear of gears) gear.rotation.z = -spin / 4;
      const level = Math.min(1, speed / 22);
      power.uLevel.value = level;
      if (!reducedMotion) {
        power.uFlow.value += dt * (0.5 + level * 2.5);
        sinceStrike += dt;
        if (sinceStrike > 0.07) { sinceStrike = 0; strike(level); }
        arcMaterial.opacity = 0.55 + Math.random() * 0.45;
      }
    },
  };
}
