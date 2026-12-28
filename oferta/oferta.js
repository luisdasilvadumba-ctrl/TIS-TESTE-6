/* A linha escolhida (rato, toque ou teclado) fica marcada e o objecto 3D vai ter com ela. */
document.querySelectorAll('.of').forEach((seccao) => {
const lista = seccao.querySelector('.of__lista');
const linhas = [...lista.querySelectorAll('.of__linha')];
const caixa = lista.querySelector('.of__objecto');
let actual = 0, objecto = null;
const pousa = () => {
  const l = linhas[actual];
  caixa.style.transform = `translateY(${l.offsetTop + (l.offsetHeight - caixa.offsetHeight) / 2}px)`;
};
const escolhe = (i) => {
  if (i === actual && linhas[i].classList.contains('activa')) return;
  actual = i;
  linhas.forEach((l, k) => l.classList.toggle('activa', k === i));
  pousa();
  objecto?.forma(i);
};
linhas.forEach((l, i) => ['pointerenter', 'focus', 'click'].forEach((ev) => l.addEventListener(ev, () => escolhe(i))));
// a página também corre por baixo do rato parado, e aí o navegador só avisa quando ele se mexe: a linha é vista ao rolar.
// No toque, sem rato, a linha marcada é a que está mais perto do meio do ecrã.
const semRato = matchMedia('(hover: none)');
let rato = null, pedido = 0;
addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') rato = [e.clientX, e.clientY]; }, { passive: true });
addEventListener('scroll', () => {
  if (pedido || (!rato && !semRato.matches)) return;
  pedido = requestAnimationFrame(() => {
    pedido = 0;
    const c = lista.getBoundingClientRect();
    if (c.bottom < 0 || c.top > innerHeight) return;
    if (semRato.matches) {
      const d = linhas.map((l) => { const q = l.getBoundingClientRect(); return Math.abs((q.top + q.bottom - innerHeight) / 2); });
      return escolhe(d.indexOf(Math.min(...d)));
    }
    const i = linhas.indexOf(document.elementFromPoint(...rato)?.closest('.of__linha'));
    if (i >= 0) escolhe(i);
  });
}, { passive: true });
new ResizeObserver(pousa).observe(lista);
escolhe(0);

// Surgimento, como no menu do relats.com: cada palavra sobe de baixo de uma máscara, ligeiramente
// inclinada (105%, 5°), 1,4 s em expo.out, com 0,1 s entre palavras; uma só vez, a 90% do ecrã.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const titulos = seccao.querySelectorAll('h2, .of__linha h3, .of__n');
  titulos.forEach((el) => {
    el.setAttribute('aria-label', el.textContent);
    const palavras = el.textContent.split(' ').map((p, i) => {
      const mascara = document.createElement('span'), dentro = document.createElement('i');
      mascara.className = 'of__mascara';
      mascara.setAttribute('aria-hidden', 'true');
      dentro.textContent = p;
      dentro.style.transitionDelay = `${i * 0.1}s`;
      mascara.append(dentro);
      return mascara;
    });
    el.replaceChildren(...palavras.flatMap((p, i) => (i ? [' ', p] : [p])));
  });
  seccao.classList.add('of--anima');
  const ver = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    ver.unobserve(e.target);
  }), { rootMargin: '0px 0px -10% 0px' });
  [seccao.querySelector('.of__cab'), ...linhas].forEach((el) => ver.observe(el));
}
// o 3D é descarregado antes de a secção chegar ao ecrã, para estar pronto quando ela aparece
new IntersectionObserver(async (es, obs) => {
  if (!es.some((e) => e.isIntersecting)) return;
  obs.disconnect();
  try {
    const { criar } = await import('./objetos3d.js?v=15');
    objecto = criar(caixa.querySelector('canvas'), caixa.dataset.formas);
    objecto.forma(actual);
  } catch (erro) { caixa.hidden = true; console.warn('3D indisponível', erro); }
}, { rootMargin: '1200px' }).observe(lista);
});
