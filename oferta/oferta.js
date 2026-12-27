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
  actual = i;
  linhas.forEach((l, k) => l.classList.toggle('activa', k === i));
  pousa();
  objecto?.forma(i);
};
linhas.forEach((l, i) => ['pointerenter', 'focus', 'click'].forEach((ev) => l.addEventListener(ev, () => escolhe(i))));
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
// o 3D só é descarregado quando a secção está perto do ecrã
new IntersectionObserver(async ([e], obs) => {
  if (!e.isIntersecting) return;
  obs.disconnect();
  try {
    const { criar } = await import('./objetos3d.js?v=7');
    objecto = criar(caixa.querySelector('canvas'), caixa.dataset.formas);
    objecto.forma(actual);
  } catch (erro) { caixa.hidden = true; console.warn('3D indisponível', erro); }
}, { rootMargin: '400px' }).observe(lista);
});
