/**
 * A esteira das cinco fases em holograma elétrico. A estrutura é a mesma do site (funil,
 * estações, túneis, desvio em U da Aceleração e mercado), com as peças originais vestidas
 * de luz sobre o fundo escuro.
 */
import * as THREE from 'three';
import { LAYOUT, MOTION } from '../esteira/src/incubator/config.js?v=30';
import { STAGES, STAGE_GUIDE } from '../esteira/src/incubator/data/incubation-stages.js?v=30';
import { createConveyorSystem, createPaths } from '../esteira/src/incubator/ConveyorSystem.js?v=30';
import { createStation } from '../esteira/src/incubator/ConveyorStation.js?v=30';
import { createIncubatorMaterials } from '../esteira/src/incubator/materials.js?v=30';
import { createFlow } from '../esteira/src/incubator/simulation.js?v=30';
import { createFlowItems } from '../esteira/src/incubator/FlowItems.js?v=30';

const S = 6; // as unidades da esteira original são pequenas para esta cena
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function createPhases({ scene, surfaceMaterial, lineMaterial, reducedMotion }) {
  const root = new THREE.Group();
  root.scale.setScalar(S);
  scene.add(root);

  const surface = surfaceMaterial(1);
  const edge = lineMaterial(0xa6e4f4, 0.5);
  const soft = lineMaterial(0x4fb4d8, 0.28);
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const glass = new THREE.MeshBasicMaterial({ color: 0x2a86b8, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending });
  const cargo = new THREE.MeshBasicMaterial({ color: 0x39c6ee, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending });
  const cargoEdge = new THREE.LineBasicMaterial({ color: 0xe4fcff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });

  const materials = createIncubatorMaterials();
  const paths = createPaths();

  /** troca os materiais claros pelos do holograma e acrescenta as arestas */
  function holo(object, solid = surface, line = edge) {
    const meshes = [];
    const wires = [];
    object.traverse((child) => {
      if (child.userData.holo) return;
      if (child.isPoints || (child.isMesh && child.geometry.isInstancedBufferGeometry)) {
        // as partículas escrevem a posição à mão: falta-lhes a escala do grupo
        const m = child.material;
        m.vertexShader = m.vertexShader.replace('viewMatrix * vec4(', 'viewMatrix * modelMatrix * vec4(').replace('/ gl_Position.w', `* ${S}. / gl_Position.w`);
        m.blending = THREE.AdditiveBlending;
        m.needsUpdate = true;
        child.userData.holo = true;
      } else if (child.isMesh) meshes.push(child);
      else if (child.isLineSegments || child.isLine) wires.push(child);
    });
    for (const wire of wires) { wire.userData.holo = true; if (wire.material.visible) wire.material = soft; }
    for (const mesh of meshes) {
      mesh.userData.holo = true;
      const m = mesh.material;
      if (!mesh.visible && !mesh.parent) continue;
      if (m === materials.plate) mesh.material = hidden;
      else if (m.map || m.isShadowMaterial || m.transparent) {
        mesh.material = !m.map && mesh.geometry.type === 'BoxGeometry' ? glass : hidden;
        continue;
      } else mesh.material = solid;
      const lines = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 28), line);
      lines.userData.holo = true;
      mesh.add(lines);
    }
  }

  const conveyor = createConveyorSystem(paths, materials, { fragments: 220 });
  root.add(conveyor.group);
  holo(conveyor.group);

  const stations = LAYOUT.stations.map((config) => {
    const stage = STAGES.find((item) => item.id === config.stage);
    const station = createStation(config, stage, materials);
    root.add(station.group);
    holo(station.group);
    const core = station.group.getObjectByName('StationBand');
    const glow = new THREE.MeshBasicMaterial({ color: 0x1fb8f0, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending });
    core.material = glow;
    return { config, stage, station, glow };
  });

  const flow = createFlow({
    ...MOTION,
    length: paths.line.length,
    stops: LAYOUT.stations.map((c) => ({ stage: c.stage, s: paths.line.closest(...(c.stop ?? [c.x, c.z])) })),
  });
  flow.warm(reducedMotion ? 70 : 55);
  const cargoGroup = new THREE.Group();
  root.add(cargoGroup);
  const items = createFlowItems(cargoGroup, paths.line, materials);
  function dress() {
    items.update(flow.items(), 0);
    for (const child of cargoGroup.children) if (!child.userData.dressed) { child.userData.dressed = true; holo(child, cargo, cargoEdge); }
  }
  dress();

  /* reflexo no chão polido: as peças imóveis, viradas ao contrário */
  root.updateMatrixWorld(true);
  const flip = new THREE.Matrix4().makeScale(1, -1, 1);
  const shine = surfaceMaterial(0.35, THREE.DoubleSide);
  const faint = lineMaterial(0x7fd8f0, 0.14);
  const mirror = new THREE.Group();
  mirror.renderOrder = -2;
  const twin = (object, Type, material) => {
    const copy = new Type(object.geometry, material);
    copy.matrixAutoUpdate = false;
    copy.matrix.multiplyMatrices(flip, object.matrixWorld);
    mirror.add(copy);
  };
  root.traverse((child) => {
    if (child.isMesh && child.material === surface) twin(child, THREE.Mesh, shine);
    else if (child.isLineSegments && child.material === edge) twin(child, THREE.LineSegments, faint);
  });
  scene.add(mirror);

  /* corrente a correr nas duas abas, ao longo de todo o percurso (U incluído) */
  const power = { uFlow: { value: 0 } };
  const positions = [];
  const along = [];
  const at = {};
  for (const path of [paths.line, paths.bridge]) {
    for (const side of [-0.64, 0.64]) {
      for (let s = 0; s < path.length - 0.1; s += 0.1) {
        for (const u of [s, s + 0.1]) {
          path.sample(u, at);
          positions.push(at.x - at.tz * side, 0.22, at.z + at.tx * side);
          along.push(u);
        }
      }
    }
  }
  const currentGeo = new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    .setAttribute('along', new THREE.Float32BufferAttribute(along, 1));
  root.add(new THREE.LineSegments(currentGeo, new THREE.ShaderMaterial({
    uniforms: power,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float along; varying float vS; void main(){ vS = along; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `
      uniform float uFlow; varying float vS;
      void main(){
        float pulse = pow(fract(vS * 0.55 - uFlow), 6.0);
        gl_FragColor = vec4(vec3(0.35, 0.9, 1.0) * (0.5 + pulse * 2.0), 0.35 + pulse * 0.55);
      }`,
  })));

  /* ---------------- vistas e etiquetas ---------------- */

  const view = (name, target, radius, azimuth, polar, sway, top) => ({ name, target, radius, azimuth, polar, sway, top, mark: top, size: 1 });
  const views = [
    view('(ESTEIRA DA INCUBADORA)', V(1, 2, -4), 184, 0, 0.99, 0.05, V(0, 24, -4)),
    ...stations.map(({ config, stage }) => {
      const bridge = Boolean(config.pillars);
      return view(`(${stage.name.toUpperCase()})`, V(config.x * S, 6, bridge ? 10 : 0), bridge ? 84 : 54, -0.3, 1.12, 0.14, V(config.x * S, 19, 0));
    }),
  ];

  const hud = document.createElement('div');
  hud.className = 'marcas';
  document.body.append(hud);
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls ?? '', textContent: text ?? '' });
  const marks = [];
  const mark = (node, position) => { hud.append(node); marks.push({ node, position }); return node; };
  for (const [title, text, x] of [['INÍCIO', 'As ideias entram aqui', LAYOUT.start.x], ['FIM', 'Mercado: novos clientes', LAYOUT.end.x]]) {
    const node = el('p', 'ponta');
    node.append(el('b', '', title), el('span', '', text));
    mark(node, V(x * S, 22, 0));
  }

  const panel = el('aside', 'painel');
  panel.hidden = true;
  panel.setAttribute('aria-live', 'polite');
  document.body.append(panel);
  let opened = null;
  const api = { views, onOpen: null };
  function close() {
    const button = opened?.button;
    opened = null;
    panel.hidden = true;
    api.onToggle?.(false);
    button?.focus();
  }
  function open(index, button) {
    const { stage } = stations[index];
    const guide = STAGE_GUIDE[stage.id] ?? {};
    const list = (title, entries) => {
      if (!entries?.length) return [];
      const ul = el('ul');
      ul.append(...entries.map((text) => el('li', '', text)));
      return [el('h3', '', title), ul];
    };
    const shut = el('button', 'fechar', '✕');
    shut.type = 'button';
    shut.setAttribute('aria-label', 'Fechar painel');
    shut.addEventListener('click', close);
    panel.replaceChildren(shut, el('p', 'olho', `Fase ${stage.order} de 5 · ${stage.weeks}`), el('h2', '', stage.name),
      el('p', '', stage.description), ...list('O que precisas', guide.needs), ...list('O que vais fazer', guide.tasks));
    panel.hidden = false;
    opened = { index, button };
    api.onOpen?.(index + 1);
    api.onToggle?.(true);
  }
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && opened) close(); });

  stations.forEach(({ config, stage }, i) => {
    mark(el('p', 'nome-fase', `${String(stage.order).padStart(2, '0')} ${stage.shortName}`), V(config.x * S, 17, 0));
    const button = el('button', 'mais', '+');
    button.type = 'button';
    button.setAttribute('aria-label', `${stage.name}: abrir fase`);
    button.addEventListener('click', () => open(i, button));
    mark(button, V(config.x * S, 7.4, 1.35 * S));
  });

  const projected = V(0, 0, 0);
  return Object.assign(api, {
    close,
    update(dt, time, camera, width, height) {
      if (!reducedMotion) {
        flow.step(dt);
        dress();
        conveyor.update(time);
        power.uFlow.value += dt * 1.2;
      }
      for (const { stage, station, glow } of stations) {
        const busy = flow.isProcessing(stage.id);
        station.setState({ processing: busy });
        station.update(time, dt);
        glow.opacity = busy ? 0.45 + 0.25 * Math.sin(time * 9) : 0.16;
      }
      for (const { node, position } of marks) {
        projected.copy(position).project(camera);
        const x = (projected.x * 0.5 + 0.5) * width;
        const y = (-projected.y * 0.5 + 0.5) * height;
        const seen = projected.z < 1 && x > 20 && x < width - 20 && y > 20 && y < height - 60;
        node.style.visibility = seen ? 'visible' : 'hidden';
        // as placas de início e fim nunca saem cortadas pela margem
        const half = node.classList.contains('ponta') ? node.offsetWidth / 2 + 8 : 0;
        node.style.transform = `translate(${Math.max(half, Math.min(width - half, x))}px, ${y}px) translate(-50%, -50%)`;
      }
    },
  });
}
