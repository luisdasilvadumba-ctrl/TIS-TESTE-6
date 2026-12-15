/**
 * Tema holográfico da esteira.
 *
 * Em vez de reescrever cada peça, "converte-se" a cena já construída: todos os materiais
 * passam a projetar luz (ciano/azul, aditiva) com rebordo de Fresnel, linhas de varrimento e um
 * feixe que percorre a cena; cada volume ganha as arestas desenhadas a luz. Por cima juntam-se
 * uma grelha de projeção no chão, partículas de dados a subir e um passe final com bloom,
 * scanlines, aberração cromática e flicker.
 *
 * Tudo é reversível: sem `holo`, nada disto é carregado.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const HOLO = {
  background: 0x020814,
  cyan: 0x3ee8ff,
  blue: 0x2f8bff,
  violet: 0x7b5cff,
};

/** Uniforms partilhados por todos os materiais convertidos. */
const shared = {
  uHoloTime: { value: 0 },
  uHoloCyan: { value: new THREE.Color(HOLO.cyan) },
  uHoloBlue: { value: new THREE.Color(HOLO.blue) },
  uHoloViolet: { value: new THREE.Color(HOLO.violet) },
};

/** Fundo escuro: tem de ser definido antes de criar os materiais (que se dissolvem nele). */
export function applyHoloPalette(palette) {
  palette.background = HOLO.background;
}

/* ------------------------------------------------------------------ */
/* Conversão dos materiais                                            */
/* ------------------------------------------------------------------ */

const VERTEX_PARTS = /* glsl */ `
  vec4 holoWorld = modelMatrix * vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    holoWorld = modelMatrix * instanceMatrix * vec4( transformed, 1.0 );
  #endif
  vHoloWorld = holoWorld.xyz;
  vHoloNormal = normalize( mat3( modelMatrix ) * normal );
  vHoloUv = uv;
`;

const FRAGMENT_PARTS = /* glsl */ `
  {
    float hLum = clamp( dot( gl_FragColor.rgb, vec3( 0.299, 0.587, 0.114 ) ), 0.0, 1.4 );
    float hAlpha = gl_FragColor.a;
    #if HOLO_ITEM == 1
      hLum = max( hLum, 0.7 );
    #endif
    vec3 hView = normalize( cameraPosition - vHoloWorld );
    vec3 hNormal = normalize( vHoloNormal );
    if ( ! gl_FrontFacing ) hNormal = - hNormal;
    float fres = pow( 1.0 - clamp( abs( dot( hNormal, hView ) ), 0.0, 1.0 ), 2.2 );

    // linhas finas horizontais que sobem devagar
    float bands = 0.5 + 0.5 * sin( vHoloWorld.y * 70.0 - uHoloTime * 2.4 );
    bands = mix( 1.0, 0.55 + 0.45 * bands, 0.7 );
    // feixe de varrimento que percorre a linha de ponta a ponta
    float sweep = fract( uHoloTime * 0.045 );
    float beamX = mix( -16.0, 17.0, sweep );
    float beam = exp( - pow( ( vHoloWorld.x - beamX ) * 0.55, 2.0 ) );
    // pequenos "saltos" de imagem
    float tick = step( 0.985, fract( sin( floor( uHoloTime * 9.0 ) * 91.7 ) * 437.5 ) );
    float jitter = 1.0 - 0.35 * tick * step( 0.5, fract( vHoloWorld.y * 8.0 ) );

    vec3 tint = mix( uHoloBlue, uHoloCyan, clamp( fres * 1.2 + hLum * 0.5, 0.0, 1.0 ) );
    tint = mix( tint, uHoloViolet, clamp( 0.35 - vHoloWorld.y * 0.12, 0.0, 0.35 ) * 0.6 );
    float strength = ( 0.012 + 0.085 * hLum + 0.55 * fres + 0.45 * beam * ( 0.25 + hLum ) ) * bands * jitter;
    #if HOLO_ITEM == 1
      strength = strength * 2.6 + 0.12;
    #endif
    gl_FragColor = vec4( tint * ( 0.45 + hLum * 0.35 + beam * 0.5 ), strength * hAlpha * uHoloOpacity );

    #if HOLO_KIND == 1
      // tapete: vidro escuro com setas de luz que correm no sentido do percurso
      float lane = abs( vHoloUv.x - 0.5 ) * 2.0;
      float chev = fract( vHoloUv.y * 1.8 - uHoloTime * 0.85 + lane * 0.5 );
      float chevron = smoothstep( 0.0, 0.06, chev ) * ( 1.0 - smoothstep( 0.12, 0.3, chev ) );
      float rimGlow = smoothstep( 0.8, 1.0, lane );
      float centre = exp( - lane * lane * 16.0 ) * 0.22;
      float level = 0.07 + chevron * 0.85 + rimGlow * 0.55 + centre;
      vec3 beltTint = mix( uHoloBlue, uHoloCyan, clamp( chevron + rimGlow, 0.0, 1.0 ) );
      gl_FragColor = vec4( beltTint * 1.15, level * hAlpha * uHoloOpacity );
    #elif HOLO_KIND == 2
      // aba: neon contínuo com pulsos
      float pulse = 0.5 + 0.5 * sin( vHoloUv.y * 12.0 - uHoloTime * 3.2 );
      gl_FragColor = vec4( uHoloCyan * 1.25, ( 0.5 + 0.4 * pulse ) * hAlpha * uHoloOpacity );
    #elif HOLO_KIND == 3
      gl_FragColor = vec4( uHoloBlue, ( 0.05 + 0.35 * fres ) * hAlpha * uHoloOpacity );
    #endif
  }
`;

function convertMeshMaterial(material, opacityScale) {
  const baseKey = material.customProgramCacheKey();
  const previous = material.onBeforeCompile;
  material.userData.holo = true;
  material.defines = {
    ...material.defines,
    HOLO_KIND: material.userData.holoKind ?? 0,
    HOLO_ITEM: material.userData.holoItem ? 1 : 0,
  };
  material.transparent = true;
  material.depthWrite = false;
  material.blending = THREE.AdditiveBlending;
  material.toneMapped = false;
  material.onBeforeCompile = (shader, renderer) => {
    previous.call(material, shader, renderer);
    Object.assign(shader.uniforms, shared, { uHoloOpacity: { value: opacityScale } });
    shader.vertexShader = 'varying vec3 vHoloWorld;\nvarying vec3 vHoloNormal;\nvarying vec2 vHoloUv;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>\n${VERTEX_PARTS}`,
    );
    shader.fragmentShader = `uniform float uHoloTime;
      uniform vec3 uHoloCyan, uHoloBlue, uHoloViolet;
      uniform float uHoloOpacity;
      varying vec3 vHoloWorld;
      varying vec3 vHoloNormal;
      varying vec2 vHoloUv;\n` + shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `#include <dithering_fragment>\n${FRAGMENT_PARTS}`,
    );
  };
  material.customProgramCacheKey = () => `${baseKey}|holo`;
  material.needsUpdate = true;
}

/* ------------------------------------------------------------------ */
/* Arestas de luz                                                     */
/* ------------------------------------------------------------------ */

function createEdgeMaterial(opacity) {
  return new THREE.LineBasicMaterial({
    color: HOLO.cyan, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  });
}

/* ------------------------------------------------------------------ */
/* Grelha de projeção no chão                                         */
/* ------------------------------------------------------------------ */

function createProjectionFloor() {
  const material = new THREE.ShaderMaterial({
    uniforms: { ...shared },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vWorld = ( modelMatrix * vec4( position, 1.0 ) ).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4( vWorld, 1.0 );
      }`,
    fragmentShader: /* glsl */ `
      uniform float uHoloTime;
      uniform vec3 uHoloCyan, uHoloBlue;
      varying vec3 vWorld;
      float grid( vec2 p, float size, float width ) {
        vec2 g = abs( fract( p / size - 0.5 ) - 0.5 ) / ( fwidth( p / size ) );
        return 1.0 - min( min( g.x, g.y ) / width, 1.0 );
      }
      void main() {
        vec2 p = vWorld.xz;
        float minor = grid( p, 0.5, 1.0 ) * 0.22;
        float major = grid( p, 2.5, 1.4 ) * 0.6;
        // ondas de dados a percorrer o chão ao longo da linha
        float wave = exp( - pow( ( p.x - mix( -18.0, 18.0, fract( uHoloTime * 0.06 ) ) ) * 0.35, 2.0 ) );
        float ring = exp( - pow( ( length( p * vec2( 0.55, 1.0 ) ) - mod( uHoloTime * 1.6, 14.0 ) ) * 1.6, 2.0 ) ) * 0.25;
        float reach = 1.0 - smoothstep( 0.35, 1.0, length( ( p - vec2( 0.0, -0.8 ) ) / vec2( 19.0, 8.5 ) ) );
        float line = ( minor + major ) * ( 0.55 + wave * 1.6 ) + ring * reach;
        // faixa de luz sob a esteira
        float lane = exp( - pow( p.y / 1.15, 2.0 ) ) * 0.04;
        float a = ( line + lane ) * reach;
        gl_FragColor = vec4( mix( uHoloBlue, uHoloCyan, clamp( major + wave, 0.0, 1.0 ) ), a );
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(70, 46).rotateX(-Math.PI / 2), material);
  mesh.position.y = -0.012;
  mesh.renderOrder = -3;
  mesh.userData.holoSkip = true;
  mesh.frustumCulled = false;
  return mesh;
}

/* ------------------------------------------------------------------ */
/* Partículas de dados a subir                                        */
/* ------------------------------------------------------------------ */

function createMotes(count) {
  const seed = new Float32Array(count * 4).map(() => Math.random());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const uniforms = { ...shared, uHeight: { value: 800 } };
  const points = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 seed;
      uniform float uHoloTime, uHeight;
      varying float vA;
      varying float vK;
      void main() {
        float t = fract( seed.w + uHoloTime * ( 0.03 + seed.z * 0.05 ) );
        vec3 p = vec3( mix( -16.0, 17.0, seed.x ) + sin( uHoloTime * 0.4 + seed.y * 30.0 ) * 0.25,
                       t * 3.6,
                       ( seed.y - 0.5 ) * 7.0 );
        vA = smoothstep( 0.0, 0.12, t ) * ( 1.0 - smoothstep( 0.7, 1.0, t ) );
        vK = seed.z;
        gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
        gl_PointSize = max( 1.2, uHeight * 0.5 * projectionMatrix[ 1 ][ 1 ] * ( 0.018 + seed.z * 0.03 ) / gl_Position.w );
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uHoloCyan, uHoloBlue;
      varying float vA;
      varying float vK;
      void main() {
        float d = length( gl_PointCoord - 0.5 ) * 2.0;
        if ( d > 1.0 ) discard;
        float core = pow( 1.0 - d, 2.0 );
        gl_FragColor = vec4( mix( uHoloBlue, uHoloCyan, vK ), core * vA * 0.9 );
      }`,
  }));
  points.frustumCulled = false;
  points.renderOrder = 8;
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => { uniforms.uHeight.value = renderer.getDrawingBufferSize(size).y; };
  return points;
}

/* ------------------------------------------------------------------ */
/* Passe final                                                        */
/* ------------------------------------------------------------------ */

const HoloFinish = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uResolution: { value: new THREE.Vector2(1, 1) } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    varying vec2 vUv;
    float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
    void main() {
      vec2 centered = vUv - 0.5;
      float edge = dot( centered, centered );
      // aberração cromática que cresce para as margens
      vec2 shift = centered * edge * 0.012;
      float r = texture2D( tDiffuse, vUv + shift ).r;
      float g = texture2D( tDiffuse, vUv ).g;
      float b = texture2D( tDiffuse, vUv - shift ).b;
      vec3 color = vec3( r, g, b );
      // scanlines do projetor
      float line = 0.5 + 0.5 * sin( vUv.y * uResolution.y * 1.15 + uTime * 6.0 );
      color *= 0.93 + 0.07 * line;
      // barra de interferência lenta
      float bar = exp( - pow( ( fract( vUv.y - uTime * 0.045 ) - 0.5 ) * 9.0, 2.0 ) );
      color += vec3( 0.0, 0.05, 0.09 ) * bar;
      // flicker e grão
      color *= 0.97 + 0.03 * sin( uTime * 41.0 ) * sin( uTime * 7.3 );
      color += ( hash( vUv * uResolution + uTime ) - 0.5 ) * 0.02;
      // vinheta para o fundo escuro
      color *= 1.0 - smoothstep( 0.18, 0.62, edge ) * 0.55;
      gl_FragColor = vec4( color, 1.0 );
    }`,
};

/* ------------------------------------------------------------------ */
/* API                                                                */
/* ------------------------------------------------------------------ */

/**
 * @param {THREE.Scene} scene
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Camera} camera
 * @param {{ msaa: number, particles: number, bloom: boolean }} options
 */
export function createHologram(scene, renderer, camera, { msaa = 4, particles = 520, bloom = true } = {}) {
  scene.background = new THREE.Color(HOLO.background);
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.needsUpdate = false;

  const floor = createProjectionFloor();
  const motes = createMotes(particles);
  scene.add(floor, motes);

  const edgeMaterial = createEdgeMaterial(0.42);
  const edgeCache = new WeakMap();
  const converted = new WeakSet();
  const skipped = new WeakSet();
  const shadowOnly = new Set();

  const edgesFor = (geometry) => {
    if (!edgeCache.has(geometry)) {
      const count = geometry.getAttribute('position')?.count ?? 0;
      const eligible = count > 0 && count < 60000
        && !geometry.getAttribute('aFade')
        && geometry.type !== 'PlaneGeometry'
        && geometry.type !== 'EdgesGeometry';
      edgeCache.set(geometry, eligible ? new THREE.EdgesGeometry(geometry, 38) : null);
    }
    return edgeCache.get(geometry);
  };

  /** Converte o que ainda não foi convertido: peças criadas mais tarde (objetos, caixas) entram aqui. */
  const scan = () => {
    const additions = [];
    scene.traverse((object) => {
      if (object.userData.holoSkip || object.userData.holoEdge) return;
      const material = object.material;
      if (!material || Array.isArray(material)) return;
      if (object.isMesh) {
        if (!object.visible || material.colorWrite === false) return;
        if (material.isShadowMaterial) { object.visible = false; return; }
        if (material.map?.userData?.holoHide) { object.visible = false; return; }
        if (material.isShaderMaterial) {
          if (!converted.has(material)) {
            converted.add(material);
            material.blending = THREE.AdditiveBlending;
            material.depthWrite = false;
          }
          return;
        }
        if (!converted.has(material)) {
          converted.add(material);
          convertMeshMaterial(material, material.transparent && material.opacity < 0.7 ? 1.0 : 1.0);
        }
        if (!object.isInstancedMesh && !object.userData.holoHasEdges && !skipped.has(object)) {
          const edges = edgesFor(object.geometry);
          if (edges && material.userData.holo && material.opacity > 0.15) {
            const lines = new THREE.LineSegments(edges, edgeMaterial);
            lines.userData.holoEdge = true;
            lines.renderOrder = (object.renderOrder || 0) + 1;
            lines.raycast = () => {};
            additions.push([object, lines]);
            object.userData.holoHasEdges = true;
          } else skipped.add(object);
        }
      } else if (object.isLine || object.isLineSegments) {
        if (!converted.has(material)) {
          converted.add(material);
          material.color.set(HOLO.cyan);
          material.transparent = true;
          material.blending = THREE.AdditiveBlending;
          material.depthWrite = false;
          material.toneMapped = false;
        }
      } else if (object.isPoints && material.isShaderMaterial && !converted.has(material)) {
        converted.add(material);
        material.blending = THREE.AdditiveBlending;
      }
    });
    for (const [parent, lines] of additions) parent.add(lines);
  };
  scan();

  // pós-processamento
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: msaa });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  let bloomPass = null;
  if (bloom) {
    bloomPass = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 0.32);
    composer.addPass(bloomPass);
  }
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(HoloFinish);
  composer.addPass(finish);

  let lastScan = 0;
  return {
    /** Chamado a cada passo da simulação. */
    update(time) {
      shared.uHoloTime.value = time;
      finish.uniforms.uTime.value = time;
      if (time - lastScan > 0.5 || time < lastScan) {
        lastScan = time;
        scan();
      }
    },
    render() { composer.render(); },
    resize(width, height, pixelRatio) {
      composer.setPixelRatio(pixelRatio);
      composer.setSize(width, height);
      finish.uniforms.uResolution.value.set(width * pixelRatio, height * pixelRatio);
    },
    dispose() {
      composer.passes.forEach((pass) => pass.dispose?.());
      composer.dispose();
      floor.geometry.dispose();
      floor.material.dispose();
      motes.geometry.dispose();
      motes.material.dispose();
      edgeMaterial.dispose();
      shadowOnly.clear();
    },
  };
}
