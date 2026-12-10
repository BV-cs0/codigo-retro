'use strict';
const assert = require('node:assert/strict');
const { readFileSync, readdirSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const raiz = join(__dirname, '..');

// Carga sw.js sin navegador, solo para leer sus listas.
function listas() {
  const contexto = vm.createContext({
    self: { addEventListener() {} }, location: { href: 'https://local.invalid/sw.js?v=1.0.0' }, URL
  });
  return vm.runInContext(readFileSync(join(raiz, 'sw.js'), 'utf8') + '\n;({ PAGINAS, FIJOS })', contexto);
}

module.exports = prueba => {
  prueba('Sin conexión · se guardan todas las páginas del juego', () => {
    const paginas = readdirSync(raiz).filter(n => n.endsWith('.html')).sort();
    assert.deepEqual(Array.from(listas().PAGINAS).filter(p => p !== './').sort(), paginas);
  });
  prueba('Sin conexión · el manifiesto y sus iconos existen y se guardan', () => {
    const manifiesto = JSON.parse(readFileSync(join(raiz, 'manifest.webmanifest'), 'utf8'));
    assert.equal(manifiesto.display, 'standalone');
    assert.deepEqual(manifiesto.icons.map(i => i.sizes), ['192x192', '512x512']);
    for (const icono of manifiesto.icons) {
      const bytes = readFileSync(join(raiz, icono.src));
      assert.equal(bytes.readUInt32BE(16) + 'x' + bytes.readUInt32BE(20), icono.sizes);
    }
    for (const archivo of listas().FIJOS) assert.ok(existsSync(join(raiz, archivo)), archivo);
  });
};
