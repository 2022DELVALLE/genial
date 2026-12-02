'use strict';

const slides = Array.from(document.querySelectorAll('[data-slide]'));
const photoControls = document.querySelector('.foto-controles');
const download = document.querySelector('#descargar');
let slideTimer;
let currentSlide = 0;
let started = false;
let revision = 0;

function showSlide(index) {
  clearTimeout(slideTimer);
  const activeRevision = ++revision;
  currentSlide = (index + slides.length) % slides.length;
  slides.forEach((slide, position) => { slide.hidden = position !== currentSlide; });
  const slide = slides[currentSlide];
  const foreground = slide.querySelector('.volante, .foto-principal');
  const background = slide.querySelector('.foto-fondo');
  if (background) background.src = foreground.src;
  download.href = foreground.src;
  download.download = foreground.dataset.download || 'Invitacion-GENIAL.png';
  photoControls.hidden = false;

  // Cada imagen dispone de cinco segundos desde que termina de cargar.
  const scheduleNext = () => {
    if (activeRevision !== revision || currentSlide === slides.length - 1) return;
    slideTimer = setTimeout(() => showSlide(currentSlide + 1), 5000);
  };
  if (foreground.complete) scheduleNext();
  else {
    const onReady = () => {
      foreground.removeEventListener('load', onReady);
      foreground.removeEventListener('error', onReady);
      scheduleNext();
    };
    foreground.addEventListener('load', onReady);
    foreground.addEventListener('error', onReady);
  }
}

function startReader() {
  if (started) return;
  started = true;
  showSlide(0);
}

document.querySelector('#regresar').addEventListener('click', () => showSlide(currentSlide - 1));
document.querySelector('#pasar').addEventListener('click', () => showSlide(currentSlide + 1));
document.addEventListener('keydown', event => {
  if (!started || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    showSlide(currentSlide + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
window.addEventListener('message', event => {
  if (event.source === window.parent && event.data === 'genial:show-reader') startReader();
});
window.addEventListener('pagehide', () => { clearTimeout(slideTimer); revision++; });
window.addEventListener('pageshow', event => {
  if (event.persisted && started) showSlide(currentSlide);
});
if (window.parent === window) startReader();
else window.parent.postMessage('genial:reader-ready', '*');
