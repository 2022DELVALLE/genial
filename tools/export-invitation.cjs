'use strict';

// Exporta la misma invitación a un HTML que puede abrirse sin servidor ni red.
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const project = path.join(root, '3dinvitacion');
const mimeTypes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'audio/mp4' };

function dataUrl(file) {
  const mime = mimeTypes[path.extname(file)];
  if (!mime) throw new Error(`Tipo de recurso no soportado: ${file}`);
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
}

function embedCss(file) {
  return fs.readFileSync(file, 'utf8').replace(/url\(['"]?([^)'"\s]+)['"]?\)/g, (_, url) => {
    if (/^(data:|https?:|#)/.test(url)) throw new Error(`Se esperaba un recurso local: ${url}`);
    return `url("${dataUrl(path.resolve(path.dirname(file), url))}")`;
  });
}

function embedResources(html, directory) {
  return html
    .replace(/<link\b[^>]*rel="preload"[^>]*>\s*/g, '')
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g, (_, url) => `<style>\n${embedCss(path.resolve(directory, url))}\n</style>`)
    // Al incrustar un script se pierde «defer»: esperar al DOM también sin servidor.
    .replace(/<script src="([^"]+)" defer><\/script>/g, (_, url) => `<script>\ndocument.addEventListener('DOMContentLoaded', () => {\n${fs.readFileSync(path.resolve(directory, url), 'utf8')}\n}, { once: true });\n</script>`)
    .replace(/(<a\b[^>]*href=")([^"]+)("[^>]*download)/g, (_, before, url, after) => `${before}${dataUrl(path.resolve(directory, url))}${after}`)
    .replace(/(<(?:img|source)\b[^>]*\bsrc=")([^"]+)(")/g, (_, before, url, after) => `${before}${dataUrl(path.resolve(directory, url))}${after}`);
}

const reader = embedResources(fs.readFileSync(path.join(project, 'pergamino.html'), 'utf8'), project);
const escapeAttribute = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

let output = embedResources(fs.readFileSync(path.join(project, 'index.html'), 'utf8'), project);
output = output
  .replace('<html lang="es">', '<html lang="es" data-embedded="true">')
  .replace('src="pergamino.html"', `srcdoc="${escapeAttribute(reader)}"`)
  .replace(/<script src="assets\/js\/invitacion.js" defer><\/script>/, () => `<script>\n${fs.readFileSync(path.join(project, 'assets/js/invitacion.js'), 'utf8')}\n</script>`)
  .replace('<a href="pergamino.html">Ver invitación</a>', 'La animación necesita JavaScript.');

const finalDestination = path.join(root, 'caja-mi-promo-3d-final.html');
fs.writeFileSync(finalDestination, output);
console.log(`Versión final: ${finalDestination}`);
console.log(`Tamaño: ${(Buffer.byteLength(output) / 1024 / 1024).toFixed(2)} MiB`);
