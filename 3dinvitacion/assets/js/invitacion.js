'use strict';

// Adaptación del HTML «caja-mi-promo-3d (3)» aportado por el usuario.
// X = ancho, Y = alto, Z = profundidad; las superficies miran hacia +Z.
const BOX = Object.freeze({ width: 280, height: 380, depth: 152, thickness: 7 });
const PRESENTATION_MS = 8000;
const REVEAL_MS = 2400;
const MUSIC_START_SECONDS = 3;
const REST_ANGLE = -26;
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');

const page = document.querySelector('#page');
const stage = document.querySelector('#stage');
const rig = document.querySelector('#rig');
const spin = document.querySelector('#spin');
const body = document.querySelector('#box-body');
const cover = document.querySelector('#cover');
const figures = document.querySelector('#figures');
const invitation = document.querySelector('#invitation');
const openButton = document.querySelector('#open');
const boxHit = document.querySelector('#box-hit');
const statusMessage = document.querySelector('#status');
const reading = document.querySelector('#reading');
const music = document.querySelector('#invitation-music');
let phase = 'loading';
let presentationTimer;
let revealTimer;

function face(parent, className, width, height, transform, html = '') {
  const element = document.createElement('div');
  element.className = `face ${className}`;
  Object.assign(element.style, {
    width: `${width}px`, height: `${height}px`,
    marginLeft: `${-width / 2}px`, marginTop: `${-height / 2}px`, transform,
  });
  element.innerHTML = html;
  parent.append(element);
  return element;
}

function createBox() {
  const { width: w, height: h, depth: d, thickness: t } = BOX;
  const sideArt = '<div class="portrait-sticker"></div><div class="side-title">MI PROMO</div><div class="side-subtitle">GENIAL</div><div class="year-badge">2026</div>';
  face(body, 'outer-panel', d, h, `translateX(${-w / 2}px) rotateY(-90deg)`, sideArt);
  face(body, 'inner-panel inner-left', d - t, h - t * 2, `translate3d(${-w / 2 + t}px,0,${t / 2}px) rotateY(90deg)`);
  face(body, 'outer-panel', d, h, `translateX(${w / 2}px) rotateY(90deg)`, sideArt);
  face(body, 'inner-panel inner-right', d - t, h - t * 2, `translate3d(${w / 2 - t}px,0,${t / 2}px) rotateY(-90deg)`);
  face(body, 'outer-panel back-panel', w, h, `translateZ(${-d / 2}px) rotateY(180deg)`, '<div class="brand"><span class="crown"></span>Mi Promo</div><div class="portrait-sticker"></div><div class="side-title">GENIAL</div><div class="side-subtitle">NUESTRA PROMOCIÓN · 2026</div>');
  face(body, 'inner-panel inner-back', w - t * 2, h - t * 2, `translateZ(${-d / 2 + t}px)`);
  face(body, 'top-panel', w, d, `translateY(${-h / 2}px) rotateX(90deg)`, '<div class="top-art">GENIAL · 2026</div>');
  face(body, 'inner-panel inner-top', w - t * 2, d - t, `translate3d(0,${-h / 2 + t}px,${t / 2}px) rotateX(-90deg)`);
  face(body, 'bottom-panel', w, d, `translateY(${h / 2}px) rotateX(-90deg)`);
  face(body, 'inner-panel inner-floor', w - t * 2, d - t, `translate3d(0,${h / 2 - t}px,${t / 2}px) rotateX(90deg)`);
  // Cantos frontales: cierran el espacio entre cada cara exterior e interior.
  for (const x of [-w / 2 + t / 2, w / 2 - t / 2]) {
    face(body, 'edge-panel', t, h, `translate3d(${x}px,0,${d / 2}px)`);
  }
  for (const y of [-h / 2 + t / 2, h / 2 - t / 2]) {
    face(body, 'edge-panel', w - t * 2, t, `translate3d(0,${y}px,${d / 2}px)`);
  }
}

function createCover() {
  const { width: w, height: h, depth: d } = BOX;
  const rail = 16;
  const band = 88;
  // Cuatro piezas forman una ventana abierta, sin una imagen que tape el interior.
  for (const x of [-w / 2 + rail / 2, w / 2 - rail / 2]) {
    face(cover, 'frame-strip', rail, h, `translateX(${x}px)`);
    face(cover, 'frame-strip', rail, h, `translate3d(${x}px,0,-4px) rotateY(180deg)`);
    const innerX = x < 0 ? x + rail / 2 : x - rail / 2;
    face(cover, 'edge-panel', 4, h - band * 2, `translate3d(${innerX}px,0,-2px) rotateY(${x < 0 ? 90 : -90}deg)`);
  }
  for (const y of [-h / 2 + band / 2, h / 2 - band / 2]) {
    face(cover, 'frame-strip', w - rail * 2, band, `translateY(${y}px)`);
    face(cover, 'frame-strip', w - rail * 2, band, `translate3d(0,${y}px,-4px) rotateY(180deg)`);
    const innerY = y < 0 ? y + band / 2 : y - band / 2;
    face(cover, 'edge-panel', w - rail * 2, 4, `translate3d(0,${innerY}px,-2px) rotateX(${y < 0 ? -90 : 90}deg)`);
  }
  face(cover, 'front-band', w - 20, 69, `translate3d(0,-145px,1px)`, '<div class="brand"><span class="crown"></span>Mi Promo</div><div class="year-badge">2026</div>');
  face(cover, 'front-band footer-band', w - 20, 69, 'translate3d(0,145px,1px)', '<div class="promo-title">MI PROMO</div><div class="name-ribbon">GENIAL · 2026</div>');
  cover.style.transform = `translateZ(${d / 2 + 1}px)`;
  cover.style.setProperty('--cover-z', `${d / 2 + 1}px`);
  cover.style.setProperty('--cover-open-z', `${d / 2 + 220}px`);
}

function createInterior() {
  // Conservar las mejoras de la referencia: halo, pedestal y siluetas con espesor.
  face(figures, 'figure-halo', 280, 280, 'translate3d(0,-10px,-40px)');
  face(figures, 'figure-platform', 250, BOX.depth - 42, 'translate3d(0,84px,8px) rotateX(90deg)');
  for (let layer = 3; layer >= 0; layer--) {
    face(figures, `figure-cutout${layer ? ' figure-edge' : ''}`, 230, 183, `translate3d(0,-7px,${-layer * 2.4}px)`);
  }
  // La imagen completa conserva su proporción 9:16 durante la revelación.
  const cardHeight = 316;
  const cardWidth = cardHeight * 9 / 16;
  face(invitation, 'card-front', cardWidth, cardHeight, '');
  face(invitation, 'card-back', cardWidth, cardHeight, 'translateZ(-2px) rotateY(180deg)');
  invitation.style.transform = 'translate3d(0,18px,-49px) scale(.82)';
  invitation.style.setProperty('--card-open-z', `${BOX.depth / 2 + 170}px`);
}

function fitBox() {
  const scale = Math.max(.2, Math.min(1.28, (stage.clientWidth - 24) / 360, (stage.clientHeight - 32) / 470));
  rig.style.setProperty('--box-scale', scale);
  stage.style.setProperty('--floor-y', `${BOX.height / 2 * scale + 22}px`);
  stage.style.setProperty('--hit-width', `${Math.min(stage.clientWidth, 330 * scale)}px`);
  stage.style.setProperty('--hit-height', `${Math.min(stage.clientHeight, 420 * scale)}px`);
}

function finishPresentation() {
  if (phase !== 'presenting') return;
  clearTimeout(presentationTimer);
  phase = 'ready';
  page.classList.remove('presenting');
  page.classList.add('ready');
  statusMessage.textContent = 'Tu promoción, un recuerdo para siempre';
}

function freezeRotation() {
  const currentTransform = getComputedStyle(spin).transform;
  spin.style.transform = currentTransform;
  page.classList.remove('presenting');
  // Conservar exactamente el ángulo visible antes de iniciar la apertura.
  void spin.offsetWidth;
  spin.style.transition = motionPreference.matches ? 'none' : 'transform 1.45s cubic-bezier(.22,.8,.23,1)';
  // La representación equivalente más cercana evita una vuelta adicional al abrir.
  let angle = REST_ANGLE;
  if (currentTransform !== 'none') {
    const matrix = new DOMMatrixReadOnly(currentTransform);
    angle = Math.atan2(-matrix.m13, matrix.m11) * 180 / Math.PI;
  }
  spin.style.transform = `rotateY(${angle}deg)`;
  void spin.offsetWidth;
  spin.style.transform = 'rotateY(0deg)';
}

function playMusic() {
  const seekToIntro = () => {
    if (Number.isFinite(music.duration) && music.duration > MUSIC_START_SECONDS) music.currentTime = MUSIC_START_SECONDS;
  };
  if (music.readyState >= 1) seekToIntro();
  else music.addEventListener('loadedmetadata', seekToIntro, { once: true });
  music.play().catch(() => {
    // Un bloqueo del audio no debe interrumpir la apertura de la invitación.
  });
}

function showInvitation() {
  if (phase !== 'opening') return;
  clearTimeout(revealTimer);
  phase = 'reading';
  reading.hidden = false;
  page.inert = true;
  document.body.classList.add('reading-open');
  reading.focus({ preventScroll: true });
  document.querySelector('#invitation-frame').contentWindow.postMessage('genial:show-reader', '*');
}

function openBox() {
  if (phase !== 'presenting' && phase !== 'ready') return;
  clearTimeout(presentationTimer);
  freezeRotation();
  phase = 'opening';
  page.classList.remove('ready');
  page.classList.add('opening');
  openButton.disabled = true;
  boxHit.disabled = true;
  statusMessage.textContent = 'Un momento especial está por comenzar…';
  playMusic();
  revealTimer = setTimeout(showInvitation, motionPreference.matches ? 80 : REVEAL_MS);
}

function loadImage(url) {
  return new Promise(resolve => {
    const image = new Image();
    image.onload = image.onerror = resolve;
    image.src = url;
    if (image.complete) resolve();
  });
}

async function startPresentation() {
  // Dar una oportunidad de cargar a los recursos sin bloquear por una red lenta.
  let loadingTimeout;
  await Promise.race([
    Promise.all(document.documentElement.dataset.embedded ? [] : [
      loadImage('assets/imagenes/caja/figuras-mi-promo.jpg'),
      loadImage('assets/imagenes/caja/figuras-recortadas.webp'),
      loadImage('assets/imagenes/caja/fondo-graduacion-azul.png'),
      loadImage('assets/imagenes/caja/invitacion-genial-9x16.png'),
    ]),
    new Promise(resolve => { loadingTimeout = setTimeout(resolve, 4000); }),
  ]);
  clearTimeout(loadingTimeout);
  phase = 'presenting';
  boxHit.disabled = false;
  openButton.disabled = false;
  statusMessage.textContent = 'Toca la caja para descubrir tu invitación';
  if (motionPreference.matches) finishPresentation();
  else {
    page.classList.add('presenting');
    presentationTimer = setTimeout(finishPresentation, PRESENTATION_MS + 150);
  }
}

createBox();
createCover();
createInterior();
new ResizeObserver(fitBox).observe(stage);
fitBox();
openButton.addEventListener('click', openBox);
boxHit.addEventListener('click', openBox);
spin.addEventListener('animationend', event => {
  if (event.target === spin && event.animationName === 'presentation-spin') finishPresentation();
});
motionPreference.addEventListener('change', () => {
  if (motionPreference.matches && phase === 'presenting') finishPresentation();
  if (motionPreference.matches && phase === 'opening') showInvitation();
});
window.addEventListener('pagehide', () => { clearTimeout(presentationTimer); clearTimeout(revealTimer); });
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  if (phase === 'presenting') finishPresentation();
  if (phase === 'opening') showInvitation();
});
startPresentation();
window.addEventListener('message', event => {
  const frame = document.querySelector('#invitation-frame');
  if (event.source === frame.contentWindow && event.data === 'genial:reader-ready' && phase === 'reading') {
    frame.contentWindow.postMessage('genial:show-reader', '*');
  }
});
