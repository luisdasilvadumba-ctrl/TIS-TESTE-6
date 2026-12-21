// Fotografia da Hero à resolução original, parada. É desenhada uma só vez numa tela que se apresenta
// ao main.js como um vídeo (play, pause, paused, readyState, videoWidth).
window.heroViva = (c) => {
  if (c.play) return c;
  const W = 1920, H = 944;
  c.width = W; c.height = H;
  const foto = new Image();
  Object.assign(c, { videoWidth: W, videoHeight: H, readyState: 0, paused: true, poster: c.dataset.foto });
  c.play = () => { c.paused = false; return Promise.resolve(); };
  c.pause = () => { c.paused = true; };
  foto.onload = () => { c.getContext("2d").drawImage(foto, 0, 0, W, H); c.readyState = 4; };
  foto.src = c.dataset.foto;
  return c;
};
