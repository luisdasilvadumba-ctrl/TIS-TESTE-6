/**
 * Secção "A linha da incubadora": a esteira das máquinas em holograma sobre fundo branco.
 * É a mesma esteira de "O processo"; o pop-up só abre quando se clica numa fase.
 */
const section = document.getElementById('esteira-clara');

if (section) {
  const io = new IntersectionObserver(async (entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    try {
      const { mountIncubator } = await import('../esteira/src/incubator/index.js?v=71');
      await mountIncubator(section.querySelector('.esc__palco'), { light: true });
    } catch (error) {
      console.error('[esteira-clara] não foi possível montar:', error);
    }
  }, { rootMargin: '100% 0px' });
  io.observe(section);
}
