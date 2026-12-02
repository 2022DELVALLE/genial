'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { Script, runInNewContext } = require('node:vm');
const root = path.resolve(__dirname, '..');
const project = path.join(root, '3dinvitacion');
const sources = ['index.html', 'pergamino.html', 'assets/css/presentacion.css', 'assets/css/pergamino.css', 'assets/js/invitacion.js', 'assets/js/pergamino.js'];
const references = new Set();

function requireLocalResource(source, url) {
  if (/^(?:data:|https?:|#)/i.test(url)) return;
  assert.ok(!/^(?:file:|[a-z]:|\/)/i.test(url), `La ruta debe ser relativa: ${url}`);
  const resource = path.resolve(path.dirname(source), url.split(/[?#]/)[0]);
  assert.ok(resource.startsWith(project + path.sep), `Recurso fuera de la carpeta publicable: ${url}`);
  assert.ok(fs.statSync(resource).isFile(), `Falta el archivo: ${url}`);
  references.add(resource);
}

function filesUnder(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? filesUnder(file) : [file];
  });
}

async function main() {
  for (const relative of sources) {
    const file = path.join(project, relative);
    const source = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /Valeria|proyecto-pergamino|LA CA[JG]ITA/i);
    if (file.endsWith('.html')) {
      for (const match of source.matchAll(/\b(?:src|href)="([^"]+)"/g)) requireLocalResource(file, match[1]);
    } else if (file.endsWith('.css')) {
      for (const match of source.matchAll(/url\(['"]?([^)'"\s]+)['"]?\)/g)) requireLocalResource(file, match[1]);
    } else {
      new Script(source, { filename: file });
      for (const match of source.matchAll(/loadImage\('([^']+)'\)/g)) requireLocalResource(path.join(project, 'index.html'), match[1]);
    }
  }

  const assets = filesUnder(path.join(project, 'assets'));
  const unused = assets.filter(file => !references.has(file));
  assert.deepEqual(unused, [], 'Quedan recursos que la web no utiliza.');

  for (const [directory, output] of [[project, '.'], [root, '3dinvitacion']]) {
    const config = JSON.parse(fs.readFileSync(path.join(directory, 'vercel.json'), 'utf8'));
    assert.equal(config.framework, null);
    assert.equal(config.buildCommand, '');
    assert.equal(config.installCommand, '');
    assert.equal(config.outputDirectory, output);
    assert.ok(fs.existsSync(path.join(directory, output, 'index.html')));
  }

  const portable = fs.readFileSync(path.join(root, 'caja-mi-promo-3d-final.html'), 'utf8');
  assert.match(portable, /data-embedded="true"/);
  assert.match(portable, /srcdoc="/);
  assert.doesNotMatch(portable, /(?:src|href)="(?:assets\/|pergamino\.html|\.\.\/)/);
  for (const match of portable.matchAll(/<script>([\s\S]*?)<\/script>/g)) new Script(match[1]);

  // El lector se carga en <head>: su script incrustado debe esperar al DOM.
  const reader = portable.match(/srcdoc="([^"]+)"/)[1]
    .replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');
  const readerScript = reader.match(/<script>([\s\S]*?)<\/script>/)[1];
  const elements = Object.fromEntries(['.invitacion', '.foto', '.foto-controles', '#regresar', '#pasar', '#descargar'].map(selector => [selector, {
    hidden: selector !== '.invitacion',
    addEventListener(type, handler) { this[type] = handler; },
  }]));
  const slides = Array.from(reader.matchAll(/<(?:main|section)\b[^>]*data-slide[^>]*>([\s\S]*?)<\/(?:main|section)>/g), (match, index) => {
    const imageTag = match[1].match(/<img\b[^>]*class="(?:capa volante|foto-principal)"[^>]*>/)[0];
    const foreground = {
      src: imageTag.match(/src="([^"]+)"/)[1],
      complete: true,
      dataset: { download: imageTag.match(/data-download="([^"]+)"/)?.[1] },
      addEventListener(type, handler) { this[type] = handler; },
      removeEventListener(type) { delete this[type]; },
    };
    const background = index ? {} : null;
    return {
      hidden: index !== 0,
      foreground,
      background,
      querySelector(selector) { return selector === '.foto-fondo' ? background : foreground; },
    };
  });
  assert.equal(slides.length, 10, 'Pergamino, grupo y ocho estudiantes');
  elements['.invitacion'] = slides[0];
  elements['.foto'] = slides[1];
  const handlers = {};
  const timers = new Map();
  let domReady = false;
  let clock = 0;
  let nextTimer = 0;
  const parent = { postMessage() {} };
  const context = {
    document: {
      querySelector: selector => domReady ? elements[selector] : null,
      querySelectorAll: () => domReady ? slides : [],
      addEventListener(type, handler) { handlers[type] = handler; },
    },
    window: { parent, addEventListener(type, handler) { handlers[type] = handler; } },
    setTimeout(handler, delay) { timers.set(++nextTimer, { handler, due: clock + delay }); return nextTimer; },
    clearTimeout(id) { timers.delete(id); },
  };
  const tick = milliseconds => {
    clock += milliseconds;
    for (const [id, timer] of timers) if (timer.due <= clock) { timers.delete(id); timer.handler(); }
  };
  runInNewContext(readerScript, context); // Todavía no existen botones ni imágenes.
  assert.equal(timers.size, 0);
  domReady = true;
  handlers.DOMContentLoaded();
  tick(10000);
  assert.equal(elements['.foto'].hidden, true, 'No avanzar mientras se muestra la caja');
  handlers.message({ source: parent, data: 'genial:show-reader' });
  tick(4999);
  assert.equal(elements['.foto'].hidden, true);
  tick(1);
  assert.equal(elements['.foto'].hidden, false);
  assert.equal(elements['.foto-controles'].hidden, false);
  elements['#regresar'].click();
  assert.equal(elements['.invitacion'].hidden, false);
  elements['#pasar'].click();
  assert.equal(elements['.foto'].hidden, false);
  const studentFiles = fs.readdirSync(path.join(project, 'assets/estudiantes')).sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  assert.deepEqual(slides.slice(2).map(slide => slide.foreground.dataset.download), studentFiles);
  for (let index = 2; index < slides.length; index++) {
    tick(4999);
    assert.equal(slides[index - 1].hidden, false, 'Mantener cada imagen cinco segundos completos');
    tick(1);
    assert.equal(slides[index].hidden, false);
    assert.equal(slides.filter(slide => !slide.hidden).length, 1);
    assert.equal(slides[index].background.src, slides[index].foreground.src);
    assert.equal(elements['#descargar'].href, slides[index].foreground.src);
    assert.equal(elements['#descargar'].download, studentFiles[index - 2]);
  }
  tick(10000);
  assert.equal(slides.at(-1).hidden, false, 'La secuencia termina en la última estudiante');
  elements['#regresar'].click();
  assert.equal(slides.at(-2).hidden, false);
  elements['#pasar'].click();
  elements['#pasar'].click();
  assert.equal(slides[0].hidden, false, 'La navegación manual permite volver al inicio');

  // Una foto lenta recibe cinco segundos completos; una carga antigua no crea temporizadores.
  slides[1].foreground.complete = false;
  elements['#pasar'].click();
  tick(10000);
  assert.equal(slides[1].hidden, false);
  const staleLoad = slides[1].foreground.load;
  elements['#pasar'].click();
  staleLoad();
  assert.equal(timers.size, 1);
  elements['#regresar'].click();
  slides[1].foreground.complete = true;
  slides[1].foreground.load();
  tick(4999);
  assert.equal(slides[1].hidden, false);
  tick(1);
  assert.equal(slides[2].hidden, false);
  handlers.pagehide();
  assert.equal(timers.size, 0);
  handlers.pageshow({ persisted: true });
  tick(5000);
  assert.equal(slides[3].hidden, false);
  console.log('Lector exportado: diez imágenes en orden, intervalos de 5 segundos, cargas lentas, fondos, navegación y descargas correctos.');

  const urlFlag = process.argv.indexOf('--url');
  if (urlFlag !== -1) {
    assert.ok(process.argv[urlFlag + 1], 'Indica la URL base después de --url.');
    const base = process.argv[urlFlag + 1].replace(/\/?$/, '/');
    const requests = [path.join(project, 'index.html'), ...references];
    await Promise.all(requests.map(async file => {
      const relative = path.relative(project, file).split(path.sep).join('/');
      const response = await fetch(new URL(relative, base), { signal: AbortSignal.timeout(15000) });
      assert.equal(response.status, 200, `Error HTTP en ${relative}`);
      await response.arrayBuffer();
    }));
    const range = await fetch(new URL('assets/audio/musica-invitacion.mp4', base), { headers: { Range: 'bytes=0-31' }, signal: AbortSignal.timeout(15000) });
    assert.equal(range.status, 206, 'El servidor debe permitir lectura parcial del audio.');
    await range.arrayBuffer();
    console.log(`HTTP: ${requests.length} rutas correctas y audio con solicitudes parciales.`);
  }

  const size = assets.reduce((sum, file) => sum + fs.statSync(file).size, 0);
  console.log(`Proyecto correcto: ${assets.length} recursos activos, ${(size / 1024 / 1024).toFixed(2)} MiB, ninguna dependencia fuera de 3dinvitacion.`);
  console.log('Configuración estática de Vercel y HTML independiente comprobados.');
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
