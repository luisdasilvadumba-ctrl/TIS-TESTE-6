/**
 * Percurso em holograma: a ideia é uma semente que cresce até floresta, uma fase de cada vez,
 * com o que é preciso e o que se faz a flutuar dos lados.
 */
import { createTree } from './arvore.js?v=39';
import { FORMS, STAGES, STAGE_GUIDE } from '../esteira/src/incubator/data/incubation-stages.js?v=39';

const GROWTH = ['Semente', 'Raízes', 'Tronco', 'Frutos', 'Floresta'];

export async function mountHolograma(container) {
  if (!document.querySelector('link[data-holograma]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./holograma.css?v=39', import.meta.url).href;
    link.dataset.holograma = '';
    document.head.append(link);
    await new Promise((resolve) => { link.onload = resolve; link.onerror = resolve; });
  }

  const root = document.createElement('div');
  root.className = 'tec';
  root.innerHTML = `
    <div class="tec__room" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="tec__stage">
      <nav class="tec__steps" aria-label="Fases do percurso">
        ${STAGES.map((s, i) => `<button type="button" data-go="${i}"><b>${i + 1}</b><span>${s.shortName}</span></button>`).join('')}
      </nav>
      <header class="tec__head" aria-live="polite">
        <h3 class="tec__title"></h3>
        <i class="tec__line" aria-hidden="true"></i>
        <p class="tec__eyebrow"></p>
        <p class="tec__desc"></p>
      </header>

      <div class="tec__tree">
        <canvas aria-hidden="true"></canvas>
      </div>

      <section class="tec__code tec__code--left"></section>
      <section class="tec__code tec__code--right"></section>

      <footer class="tec__foot">
        <p class="tec__growth"></p>
        <p class="tec__out"></p>
        <div class="tec__nav">
          <button type="button" data-move="-1">‹ Anterior</button>
          <button type="button" class="is-main" data-move="1"></button>
        </div>
      </footer>
    </div>`;
  container.append(root);

  const $ = (selector) => root.querySelector(selector);
  const tree = createTree($('canvas'), { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches });
  const stageEl = $('.tec__stage');
  const done = STAGES.map(() => new Set());
  let index = -1;
  let tourIndex = null;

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
    $('.tec__eyebrow').textContent = `Fase ${i + 1} de ${STAGES.length} · ${stage.weeks}`;
    $('.tec__desc').textContent = stage.description;
    tree.set(i);
    $('.tec__growth').innerHTML = `<b>${GROWTH[i]}</b><span>${FORMS[i].name} → ${FORMS[i + 1].name}</span>`;
    $('.tec__code--left').innerHTML = `
      <h4>// o que precisas</h4>
      ${guide.needs.map((t, n) => `<label style="--n:${n}"><input type="checkbox" data-need="${n}" ${done[i].has(n) ? 'checked' : ''}><span>${t}</span></label>`).join('')}`;
    $('.tec__code--right').innerHTML = `
      <h4>// o que fazes</h4>
      <ol>${guide.tasks.map((t, n) => `<li style="--n:${n}">${t}</li>`).join('')}</ol>`;
    $('.tec__out').innerHTML = `<small>Sais com</small> ${guide.outcome}`;
    $('[data-move="-1"]').disabled = i === 0;
    $('[data-move="1"]').textContent = i === STAGES.length - 1 ? 'Recomeçar ↺' : `Passar a ${STAGES[i + 1].shortName} ›`;
    renderSteps();
    stageEl.classList.remove('is-in');
    void stageEl.offsetWidth;
    stageEl.classList.add('is-in');
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button.dataset.go !== undefined) show(Number(button.dataset.go));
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
