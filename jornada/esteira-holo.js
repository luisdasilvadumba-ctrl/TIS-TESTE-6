/**
 * Esteira em holograma, uma base de cada vez: a ideia viaja de fase em fase (e cresce pelo caminho);
 * ao chegar a cada base abre-se o painel que a explica.
 */
import { createBelt, plusPoint } from './bases.js?v=48';
import { FORMS, STAGES, STAGE_GUIDE } from '../esteira/src/incubator/data/incubation-stages.js?v=48';

function loadStyle(file) {
  return new Promise((resolve) => {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL(file, import.meta.url).href;
    link.onload = resolve;
    link.onerror = resolve;
    document.head.append(link);
  });
}

export async function mountEsteiraHolo(container) {
  await loadStyle('./holograma.css?v=48');
  await loadStyle('./esteira-holo.css?v=48');

  const root = document.createElement('div');
  const light = !/[?&]fundo=escuro/.test(location.search);
  root.className = light ? 'tec est is-light' : 'tec est';
  root.innerHTML = `
    <div class="est__space" aria-hidden="true">
      <div class="est__wall"></div>
      <div class="est__hud"><i></i><i></i><i></i></div>
      <div class="est__rays">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37 + 5) % 100}%;--d:-${(i * 1.7) % 9}s;--t:${6 + (i % 5)}s"></i>`).join('')}</div>
      <div class="est__floor"><i></i></div>
      <div class="est__horizon"></div>
    </div>
    <div class="tec__stage">
      <nav class="tec__steps" aria-label="Bases da esteira">
        ${STAGES.map((s, i) => `<button type="button" data-go="${i}"><b>${i + 1}</b><span>${s.shortName}</span></button>`).join('')}
      </nav>
      <header class="tec__head" aria-live="polite">
        <h3 class="tec__title"></h3>
        <i class="tec__line" aria-hidden="true"></i>
        <p class="tec__eyebrow"></p>
      </header>
      <div class="tec__tree">
        <canvas aria-hidden="true"></canvas>
        <button type="button" class="est__plus" data-panel aria-label="Abrir ou fechar a explicação da fase" aria-expanded="true">+</button>
      </div>
      <aside class="est__panel"></aside>
      <footer class="tec__foot">
        <div class="tec__nav">
          <button type="button" data-move="-1">‹ Base anterior</button>
          <button type="button" class="is-main" data-move="1"></button>
        </div>
      </footer>
    </div>`;
  container.append(root);

  const $ = (selector) => root.querySelector(selector);
  const panel = $('.est__panel');
  const stageEl = $('.tec__stage');
  const done = STAGES.map(() => new Set());
  let index = -1;
  let tourIndex = null;

  const belt = createBelt($('canvas'), {
    names: STAGES.map((s) => s.shortName),
    light,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    // o painel recolhe-se durante a viagem e abre à chegada
    onMove: (moving) => stageEl.classList.toggle('is-moving', moving),
  });
  const plus = $('.est__plus');
  const openPanel = (open) => {
    stageEl.classList.toggle('is-closed', !open);
    plus.setAttribute('aria-expanded', String(open));
  };

  function renderSteps() {
    root.querySelectorAll('.tec__steps [data-go]').forEach((button, i) => {
      button.classList.toggle('is-active', i === index);
      button.classList.toggle('is-ready', done[i].size === STAGE_GUIDE[STAGES[i].id].needs.length);
      button.setAttribute('aria-current', i === index ? 'step' : 'false');
    });
  }

  function show(next) {
    const i = Math.max(0, Math.min(STAGES.length - 1, next));
    if (i === index) return;
    index = i;
    const stage = STAGES[i];
    const guide = STAGE_GUIDE[stage.id];
    $('.tec__title').textContent = stage.name;
    $('.tec__eyebrow').textContent = `Base ${i + 1} de ${STAGES.length} · ${stage.weeks}`;
    panel.innerHTML = `
      <div class="tec__code">
        <h4>// o que é esta fase</h4>
        <p class="est__what">${stage.description}</p>
        <h4>// o que precisas</h4>
        ${guide.needs.map((t, n) => `<label style="--n:${n}"><input type="checkbox" data-need="${n}" ${done[i].has(n) ? 'checked' : ''}><span>${t}</span></label>`).join('')}
        <h4>// o que se faz</h4>
        <ol>${guide.tasks.map((t, n) => `<li style="--n:${n}">${t}</li>`).join('')}</ol>
      </div>
      <p class="est__out"><small>Entras com ${FORMS[i].name} · sais com</small>${guide.outcome}</p>`;
    panel.scrollTop = 0;
    $('[data-move="-1"]').disabled = i === 0;
    $('[data-move="1"]').textContent = i === STAGES.length - 1 ? 'Recomeçar ↺' : `Avançar para ${STAGES[i + 1].shortName} ›`;
    renderSteps();
    openPanel(true);
    belt.set(i);
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.panel !== undefined) openPanel(stageEl.classList.contains('is-closed'));
    else if (button.dataset.go !== undefined) show(Number(button.dataset.go));
    else if (button.dataset.move) {
      const next = index + Number(button.dataset.move);
      show(next >= STAGES.length ? 0 : next);
    }
  });
  root.addEventListener('change', (event) => {
    const box = event.target.closest('[data-need]');
    if (!box) return;
    if (box.checked) done[index].add(Number(box.dataset.need));
    else done[index].delete(Number(box.dataset.need));
    renderSteps();
  });

  const fit = () => {
    const wide = container.clientWidth >= 760;
    root.classList.toggle('is-fluid', !wide);
    root.style.setProperty('--fit', wide ? Math.min(1.25, container.clientWidth / 1120, container.clientHeight / 840) : 1);
    // em ecrã largo a base fica à esquerda do painel; em ecrã estreito, ao centro
    const focus = wide ? 340 : 540;
    // em ecrã largo o desenho ocupa a largura toda, para a esteira não ter cortes
    const width = wide ? Math.ceil(container.clientWidth / Number(root.style.getPropertyValue('--fit'))) + 4 : 1080;
    const canvas = $('canvas');
    canvas.style.width = wide ? `${width}px` : '';
    canvas.style.marginLeft = wide ? `${(1080 - width) / 2}px` : '';
    belt.frame(focus, width);
    const [x, y] = plusPoint(focus);
    plus.style.left = `${(x / 1080) * 100}%`;
    plus.style.top = `${(y / 540) * 100}%`;
  };
  new ResizeObserver(fit).observe(container);
  fit();
  show(0);

  return {
    tour(t) {
      const next = Math.min(STAGES.length - 1, Math.floor(t * STAGES.length));
      if (next !== tourIndex) {
        tourIndex = next;
        show(next);
      }
      return STAGES[next].id;
    },
    highlight() {},
  };
}
