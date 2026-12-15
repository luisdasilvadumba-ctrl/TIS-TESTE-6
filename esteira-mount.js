// Monta a secção "O processo" só quando se aproxima do ecrã.
// Por omissão: a esteira 3D com aspeto holográfico. As outras versões continuam disponíveis:
//   ?estilo=solida    → a mesma esteira, clara
//   ?estilo=holograma → esteira desenhada em holograma, uma base de cada vez
//   ?estilo=arvore    → só a árvore
//   ?estilo=vidro     → painel de vidro sobre projetor
const el = document.getElementById("incubadora");

if (el) {
  const style = new URLSearchParams(location.search).get("estilo");
  const reveal = el.closest(".reveal");
  const io = new IntersectionObserver(async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    try {
      if (style === "holograma") {
        reveal.classList.add("is-holograma");
        const { mountEsteiraHolo } = await import("./jornada/esteira-holo.js?v=48");
        window.incubadora = await mountEsteiraHolo(el);
        return;
      }
      if (style === "arvore") {
        reveal.classList.add("is-holograma");
        const { mountHolograma } = await import("./jornada/holograma.js?v=48");
        window.incubadora = await mountHolograma(el);
        return;
      }
      if (style === "vidro") {
        reveal.classList.add("is-jornada");
        const { mountJornada } = await import("./jornada/jornada.js?v=31");
        window.incubadora = await mountJornada(el);
        return;
      }
      const { mountIncubator } = await import("./esteira/src/incubator/index.js?v=71");
      reveal.classList.toggle("is-holo", style !== "solida");
      window.incubadora = await mountIncubator(el, {
        // dentro de uma estação o scroll da página pára e o cartão da etapa esconde-se
        onVisitChange: (id) => {
          reveal.classList.toggle("is-inside", Boolean(id));
          const pinned = el.closest(".reveal.is-pinned");
          if (id && pinned) window.__lenis?.stop();
          else window.__lenis?.start();
        },
      });
    } catch (err) {
      console.error("Não foi possível montar a secção do processo:", err);
    }
  }, { rootMargin: "150% 0px" });
  // Em desktop a secção está escondida dentro do bloco fixo, por isso observa-se o bloco inteiro
  const pinned = matchMedia("(min-width: 901px) and (prefers-reduced-motion: no-preference)").matches;
  io.observe(pinned ? el.closest(".paths") : el);
}
