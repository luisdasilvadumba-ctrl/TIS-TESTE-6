/* Títulos das secções: cada palavra sobe de baixo de uma máscara, uma só vez, como em «O que a TIS põe na mesa» (oferta/oferta.js). */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const titulos = [...document.querySelectorAll('.i-cab h2, .i-duas__texto h2, .i-num h3')].filter((el) => !el.children.length);
  const ver = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    ver.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  titulos.forEach((el) => {
    const texto = el.textContent;
    const palavras = texto.split(' ').map((p, i) => {
      const mascara = document.createElement('span'), dentro = document.createElement('i');
      mascara.className = 'i-mascara';
      dentro.textContent = p;
      dentro.style.transitionDelay = `${i * 0.06}s`;
      mascara.append(dentro);
      return mascara;
    });
    el.replaceChildren(...palavras.flatMap((p, i) => (i ? [' ', p] : [p])));
    ver.observe(el);
  });
})();
