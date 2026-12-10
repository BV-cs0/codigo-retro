'use strict';
const assert = require('node:assert/strict');
require('../js/comun/copia');
const { Copia } = globalThis.CR;

// Un localStorage de mentira. Con un límite, simula que no queda espacio.
function almacen(inicial = {}, limite = Infinity) {
  const mapa = new Map(Object.entries(inicial));
  return {
    get length() { return mapa.size; },
    key: i => [...mapa.keys()][i] ?? null,
    getItem: k => mapa.get(k) ?? null,
    setItem(k, v) {
      if (!mapa.has(k) && mapa.size >= limite) throw new Error('QuotaExceededError');
      mapa.set(k, String(v));
    },
    removeItem: k => mapa.delete(k),
    todo: () => Object.fromEntries(mapa)
  };
}
const guardado = {
  'codigo-retro/robot/1/estrellas': '3',
  'codigo-retro-bash': '{"hechos":["0:1"]}',
  'codigo-retro:idioma': 'es',
  'cr-atalaya': '{"etica":true}'
};

module.exports = prueba => {
  prueba('Copia · lo descargado se recupera igual en otro navegador', () => {
    const texto = Copia.exportar(almacen({ ...guardado, 'otra-web': 'secreto' }), '2026-12-10');
    assert.doesNotMatch(texto, /secreto/);
    const nuevo = almacen({ 'cr-sql': 'viejo', 'otra-web': 'se queda' });
    Copia.restaurar(nuevo, Copia.leer(texto));
    assert.deepEqual(nuevo.todo(), { ...guardado, 'otra-web': 'se queda' });
  });
  prueba('Copia · rechaza archivos que no son una copia del juego', () => {
    const copia = datos => JSON.stringify({ juego: 'codigo-retro', datos });
    for (const texto of ['', 'hola', '[]', 'null', '{"datos":{"cr-sql":"1"}}', copia(null), copia([]), copia({}),
      copia({ 'otra-web': '1' }), copia({ 'cr-sql': 5 }), copia({ 'cr-sql': 'x'.repeat(3_000_000) })]) {
      assert.equal(Copia.leer(texto), null, texto.slice(0, 60));
    }
  });
  prueba('Copia · si no cabe, el progreso anterior queda intacto', () => {
    const lleno = almacen({ 'cr-sql': 'el mío' }, 2);
    assert.throws(() => Copia.restaurar(lleno, guardado));
    assert.deepEqual(lleno.todo(), { 'cr-sql': 'el mío' });
  });
};
