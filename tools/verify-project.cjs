'use strict';

const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { Script } = require('node:vm');
const root = path.resolve(__dirname, '..');
const project = path.join(root, '3dinvitacion');
const sources = ['index.html', 'pergamino.html', 'assets/css/presentacion.css', 'assets/css/pergamino.css', 'assets/js/invitacion.js'];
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
