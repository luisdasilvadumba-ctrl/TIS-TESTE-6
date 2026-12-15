/**
 * Cena 3D da secção "Cada fase, uma evolução": uma base de luz por fase e uma nuvem de pontos
 * que viaja de base em base, mudando de forma. `update(f, dt)` recebe a fase em foco (0 a 4,
 * com valores intermédios durante a passagem); quem manda no `f` é o scroll da página.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { buildShapes } from './objetos.js?v=1';
import { createBelt } from './tapete.js?v=2';

const SPACING = 7;
const OBJECT_Y = 3.5;
const POINTS = 3600;
const { clamp, lerp, smoothstep } = THREE.MathUtils;

export function createScene(canvas, { reducedMotion = false, light: pale = false } = {}) {
  // no fundo branco a luz não soma: pinta-se com azuis cheios, sem brilho (bloom)
  const ink = (dark, onWhite) => (pale ? onWhite : dark);
  const blending = pale ? THREE.NormalBlending : THREE.AdditiveBlending;
  const background = ink(0x031226, 0xf5f8fd);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  scene.fog = new THREE.Fog(background, 22, 40);
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 80);

  const owned = [];
  const own = (thing) => { owned.push(thing); return thing; };
  const glow = (color, opacity, extra) => own(new THREE.MeshBasicMaterial({
    color, opacity, transparent: true, depthWrite: false, blending, side: THREE.DoubleSide, ...extra,
  }));
  const texture = (size, draw) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    draw(c.getContext('2d'), size);
    const t = own(new THREE.CanvasTexture(c));
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };

  /* ---------------- texturas desenhadas ---------------- */

  const arc = (ctx, r, from, to, width, color) => {
    ctx.beginPath();
    ctx.arc(0, 0, r, from, to);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  };
  // anel de segmentos grossos (roda devagar)
  const segments = texture(512, (ctx, s) => {
    ctx.translate(s / 2, s / 2);
    for (let i = 0; i < 24; i += 1) arc(ctx, 222, (i / 24) * Math.PI * 2, ((i + 0.68) / 24) * Math.PI * 2, 22, ink('#46c4ff', '#2583ea'));
  });
  // anéis finos, tracejado e quatro setas (fixos)
  const dial = texture(512, (ctx, s) => {
    ctx.translate(s / 2, s / 2);
    arc(ctx, 250, 0, Math.PI * 2, 2, ink('rgba(80,170,255,.35)', 'rgba(25,95,200,.4)'));
    arc(ctx, 196, 0, Math.PI * 2, 2, ink('rgba(110,200,255,.5)', 'rgba(25,95,200,.55)'));
    ctx.setLineDash([9, 9]);
    arc(ctx, 180, 0, Math.PI * 2, 2.5, ink('rgba(110,200,255,.7)', 'rgba(25,95,200,.75)'));
    ctx.setLineDash([]);
    for (let i = 0; i < 4; i += 1) {
      arc(ctx, 148, i * (Math.PI / 2) + 0.16, (i + 1) * (Math.PI / 2) - 0.16, 3, ink('rgba(90,190,255,.65)', 'rgba(25,100,210,.75)'));
      ctx.save();
      ctx.rotate(i * (Math.PI / 2));
      ctx.fillStyle = ink('#7fd8ff', '#1b66d0');
      ctx.beginPath();
      ctx.moveTo(-11, -160);
      ctx.lineTo(11, -160);
      ctx.lineTo(0, -141);
      ctx.fill();
      ctx.restore();
    }
  });
  // tampo da base: luz ao centro e remoinho
  const swirl = texture(512, (ctx, s) => {
    ctx.translate(s / 2, s / 2);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 256);
    const stops = pale
      ? ['rgba(255,255,255,1)', 'rgba(150,225,255,.95)', 'rgba(70,150,240,.9)', 'rgba(120,195,255,.8)', 'rgba(55,130,230,.55)', 'rgba(55,130,230,0)']
      : ['rgba(190,255,250,1)', 'rgba(30,215,225,.95)', 'rgba(4,60,120,.9)', 'rgba(30,150,255,.85)', 'rgba(10,60,170,.55)', 'rgba(10,60,170,0)'];
    [0, 0.18, 0.32, 0.62, 0.86, 1].forEach((at, i) => g.addColorStop(at, stops[i]));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 256, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i += 1) {
      const r = 60 + ((i * 53) % 180);
      const a = i * 2.39996;
      arc(ctx, r, a, a + 0.5 + ((i * 7) % 10) / 9, 2 + (i % 4) * 2, `rgba(${ink('170,235,255', '255,255,255')},${0.12 + (i % 5) * 0.07 + ink(0, 0.25)})`);
    }
  });
  // feixe: transparente em cima
  const beam = texture(128, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, 0, s);
    g.addColorStop(0, 'rgba(60,160,255,0)');
    g.addColorStop(1, ink('rgba(60,160,255,.55)', 'rgba(60,140,245,.4)'));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
  const spark = texture(64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, ink('rgba(255,255,255,1)', 'rgba(16,80,190,1)'));
    g.addColorStop(0.35, ink('rgba(160,230,255,.8)', 'rgba(35,125,235,.85)'));
    g.addColorStop(1, ink('rgba(60,160,255,0)', 'rgba(60,150,255,0)'));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });

  /* ---------------- chão ---------------- */

  const dots = [];
  for (let x = -34; x <= 34; x += 0.8) for (let z = -26; z <= 9; z += 0.8) dots.push(x, -0.02, z);
  const floor = new THREE.Points(
    own(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dots, 3))),
    own(new THREE.PointsMaterial({ color: ink(0x1d5c9c, 0xffffff), opacity: ink(1, 0.3), size: 0.07, map: spark, transparent: true, depthWrite: false, blending })),
  );
  scene.add(floor);

  /* ---------------- bases ---------------- */

  const shapes = buildShapes(POINTS);
  const disc = (radius, height, material) => {
    const mesh = new THREE.Mesh(own(new THREE.CylinderGeometry(radius, radius, height, 72, 1, true)), material);
    mesh.position.y = height / 2;
    return mesh;
  };

  const bases = shapes.map((shape, index) => {
    const group = new THREE.Group();
    const fades = [];
    const fade = (material) => { fades.push([material, material.opacity]); return material; };
    const rim = (r, y, tube, opacity, color = ink(0x3bb4ff, 0x1f74e0)) => {
      const mesh = new THREE.Mesh(own(new THREE.TorusGeometry(r, tube, 6, 110)), fade(glow(color, opacity)));
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = y;
      group.add(mesh);
    };
    group.add(disc(2.75, 0.14, fade(glow(ink(0x1459c4, 0x5f9df0), ink(0.35, 0.28)))), disc(2.25, 0.36, fade(glow(ink(0x1c78e8, 0x4a90ee), 0.3))), disc(1.8, 0.58, fade(glow(0x2f9bff, ink(0.28, 0.36)))));
    rim(2.75, 0.14, 0.025, 0.9);
    rim(2.25, 0.36, 0.022, 0.75);
    rim(1.8, 0.58, 0.04, 1, ink(0x8fe4ff, 0x0f63d6));
    rim(3.05, 0.02, 0.012, 0.45);

    const top = new THREE.Mesh(own(new THREE.CircleGeometry(1.76, 72)), fade(glow(0xffffff, 0.95, { map: swirl })));
    top.rotation.x = -Math.PI / 2;
    top.position.y = 0.59;
    const light = new THREE.Mesh(own(new THREE.CylinderGeometry(2.35, 1.72, 3.9, 56, 1, true)), fade(glow(0xffffff, 0.3, { map: beam })));
    light.position.y = 0.6 + 1.95;
    group.add(top, light);

    const ring = new THREE.Group();
    ring.position.y = OBJECT_Y;
    const plane = own(new THREE.PlaneGeometry(4.2, 4.2));
    const outer = new THREE.Mesh(plane, fade(glow(0xffffff, 0.85, { map: segments })));
    const inner = new THREE.Mesh(plane, fade(glow(0xffffff, 0.9, { map: dial })));
    outer.position.z = -0.01;
    ring.add(inner, outer);

    const object = new THREE.Group();
    object.position.y = OBJECT_Y;
    const fill = new THREE.Mesh(own(shape.geometry), glow(ink(0x2a9dff, 0x2f86ea), 0.1));
    const lines = new THREE.LineSegments(own(shape.edges), own(new THREE.LineBasicMaterial({
      color: ink(0xa8ecff, 0x1258c4), transparent: true, depthWrite: false, blending,
    })));
    object.add(fill, lines);

    group.add(ring, object);
    scene.add(group);
    return { group, ring, outer, object, fill, lines, top, fades, index };
  });

  /* ---------------- o projeto: a nuvem que viaja e muda de forma ---------------- */

  const cloudGeometry = own(new THREE.BufferGeometry());
  const positions = new Float32Array(POINTS * 3);
  cloudGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const scatter = Float32Array.from({ length: POINTS * 3 }, (_, i) => Math.sin(i * 91.7) * Math.cos(i * 12.3));
  const cloud = new THREE.Points(cloudGeometry, own(new THREE.PointsMaterial({
    color: ink(0x9fe6ff, 0xffffff), size: ink(0.075, 0.085), map: spark, transparent: true, depthWrite: false, blending,
  })));
  cloud.frustumCulled = false;
  scene.add(cloud);

  // rasto de luz à volta da base em foco
  const orbit = new THREE.Group();
  const streak = new THREE.Mesh(own(new THREE.TorusGeometry(2.7, 0.018, 6, 140)), glow(ink(0x7fd4ff, 0x1f74e0), 0.55));
  const comet = new THREE.Sprite(own(new THREE.SpriteMaterial({ map: spark, transparent: true, depthWrite: false, blending })));
  comet.scale.set(1.1, 0.45, 1);
  orbit.add(streak, comet);
  orbit.rotation.set(Math.PI / 2 - 0.28, 0.12, 0);
  scene.add(orbit);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.55, 0.5, 0.35);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const size = { width: 1, height: 1 };
  let time = 0;
  const anchor = new THREE.Vector3();

  /** Posição de uma base conforme a distância à fase em foco: a do foco vem à frente. */
  const place = (d) => {
    // curva suave, para a esteira não fazer bico na base da frente
    const a = Math.min(Math.sqrt(d * d + 0.12) - Math.sqrt(0.12), 2.4);
    return anchor.set(d * SPACING, a * 0.35, -a * 3.4);
  };
  const belt = createBelt({ shapes, place, spacing: SPACING, own, glow, pale });
  scene.add(belt.group);
  const pulses = shapes.map(() => 0);

  return {
    resize(width, height) {
      size.width = width;
      size.height = height;
      renderer.setSize(width, height, false);
      composer.setSize(width, height);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    },
    /**
     * @param {number} f fase em foco (0 a 4)
     * @param {number} dt segundos desde o último desenho
     * @param {number} panel 0 sem pop-up, 1 com pop-up: afasta a base para a parte livre
     */
    update(f, dt, panel = 0) {
      if (!reducedMotion) time += dt;
      const narrow = size.width <= 800;
      // em ecrãs ao alto a câmara recua para caber a base, e o nevoeiro acompanha
      const distance = 21 * Math.max(narrow ? 1.32 : 1, (narrow ? 0.85 : 1.25) / camera.aspect);
      scene.fog.near = distance + 1;
      scene.fog.far = distance + 19;
      camera.position.set(0, 3.2 + distance * 0.13, distance);
      camera.lookAt(0, narrow ? 2.6 : 3.1, 0);
      const shiftX = narrow ? 0 : size.width * 0.225 * panel;
      const shiftY = narrow ? size.height * 0.2 * panel : 0;
      camera.setViewOffset(size.width, size.height, shiftX, shiftY, size.width, size.height);

      belt.update(f, time);

      for (const base of bases) {
        const d = base.index - f;
        const visible = 1 - smoothstep(Math.abs(d), 1.35, 2.1);
        base.group.visible = visible > 0.001;
        base.group.position.copy(place(d));
        for (const [material, opacity] of base.fades) material.opacity = opacity * visible;
        base.outer.rotation.z = time * 0.14 * (base.index % 2 ? -1 : 1);
        base.top.rotation.z = -time * 0.35;
        pulses[base.index] = Math.max(0, pulses[base.index] - dt * 1.6);
        base.top.scale.setScalar(1 + pulses[base.index] * 0.35);
        base.object.rotation.y = reducedMotion ? 0.4 : Math.sin(time * 0.5 + base.index) * 0.55;
        base.object.position.y = OBJECT_Y + Math.sin(time * 1.1 + base.index) * 0.07;
        // longe do foco vê-se o objeto em linhas; no foco é a nuvem que o desenha
        const near = 1 - smoothstep(Math.abs(d), 0.02, 0.4);
        base.lines.material.opacity = visible * lerp(ink(0.4, 0.75), ink(0.75, 1), near);
        base.fill.material.opacity = visible * lerp(ink(0.04, 0.09), ink(0.12, 0.18), near);
      }

      const from = clamp(Math.floor(f), 0, shapes.length - 1);
      const to = Math.min(from + 1, shapes.length - 1);
      const t = smoothstep(f - from, 0.05, 0.95);
      const loose = reducedMotion ? 0 : Math.sin(Math.PI * t);
      const centre = place(from - f).clone().lerp(place(to - f), t);
      const a = shapes[from].points;
      const b = shapes[to].points;
      const turn = bases[t < 0.5 ? from : to].object.rotation.y;
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      for (let i = 0; i < POINTS; i += 1) {
        const k = i * 3;
        const x = lerp(a[k], b[k], t) + scatter[k] * loose * 1.5;
        const y = lerp(a[k + 1], b[k + 1], t) + scatter[k + 1] * loose * 1.2;
        const z = lerp(a[k + 2], b[k + 2], t) + scatter[k + 2] * loose * 1.5;
        positions[k] = centre.x + x * cos + z * sin;
        positions[k + 1] = centre.y + OBJECT_Y + y + loose * 0.8 + Math.sin(time * 2 + i) * 0.008;
        positions[k + 2] = centre.z - x * sin + z * cos;
      }
      cloudGeometry.attributes.position.needsUpdate = true;

      const nearest = place(Math.round(f) - f);
      orbit.position.set(nearest.x, nearest.y + OBJECT_Y - 0.5, nearest.z);
      streak.material.opacity = 0.5 * (1 - loose);
      comet.material.opacity = 1 - loose;
      comet.position.set(Math.cos(time * 1.3) * 2.7, Math.sin(time * 1.3) * 2.7, 0);

      if (pale) renderer.render(scene, camera);
      else composer.render();
    },
    /** Retângulo no ecrã que a base e o seu objeto ocupam, para o clique. */
    box(index, out) {
      const base = bases[index];
      const at = (x, y, z) => {
        out.copy(base.group.position);
        out.x += x;
        out.y += y;
        out.z += z;
        out.project(camera);
        return [(out.x * 0.5 + 0.5) * size.width, (-out.y * 0.5 + 0.5) * size.height];
      };
      const [left] = at(-2.3, OBJECT_Y, 0);
      const [right] = at(2.3, OBJECT_Y, 0);
      const [, top] = at(0, OBJECT_Y + 2.1, 0);
      const [, bottom] = at(0, 0, 2.75);
      return { left, top, width: right - left, height: bottom - top };
    },
    launch: () => belt.launch(),
    pulse(index) { pulses[index] = 1; },
    /** Etiquetas de "Início" (0) e "Fim" (1). */
    endLabel(i, out) {
      const pad = belt.end(i);
      out.copy(pad.position);
      out.y += 1.1;
      out.project(camera);
      return { x: (out.x * 0.5 + 0.5) * size.width, y: (-out.y * 0.5 + 0.5) * size.height, visible: pad.visible };
    },
    /** Ponto no ecrã por cima de cada base, para a etiqueta HTML. */
    label(index, out) {
      const base = bases[index];
      out.copy(base.group.position);
      out.y += 1.15;
      out.z += 1.4;
      out.project(camera);
      return {
        x: (out.x * 0.5 + 0.5) * size.width,
        y: (-out.y * 0.5 + 0.5) * size.height,
        visible: base.group.visible && base.fades[0][0].opacity > base.fades[0][1] * 0.5,
      };
    },
    dispose() {
      composer.dispose();
      owned.forEach((thing) => thing.dispose());
      renderer.dispose();
    },
  };
}
