'use strict';
const assert = require('node:assert/strict');
const { comprobar } = require('../js/ejercicios/sql-validar');
const es = require('../js/ejercicios/sql-retos');
const en = require('../js/ejercicios/en/sql-retos');

const estructura = ({ id, tema, tipo, dificultad, lenguaje, requiere, casos }) =>
  ({ id, tema, tipo, dificultad, lenguaje, requiere, casos: casos.map(c => Object.keys(c).join()) });

module.exports = prueba => {
  prueba('Taller SQL · 10 fichas con identificadores únicos y la misma estructura en cada idioma', () => {
    assert.equal(es.length, 10);
    assert.equal(new Set(es.map(e => e.id)).size, 10);
    assert.deepEqual(en.map(estructura), es.map(estructura));
  });
  for (const [idioma, fichas] of [['es', es], ['en', en]]) {
    for (const e of fichas) prueba('Taller SQL ' + idioma + ' · ' + e.id + ' acepta la solución y rechaza el inicio', () => {
      const r = comprobar(e, e.solucion);
      assert.equal(r.ok, true, JSON.stringify(r.checks));
      assert.equal(comprobar(e, e.codigo).ok, false);
    });
  }
  prueba('Taller SQL · los textos en inglés no contienen palabras españolas', () => {
    for (const e of en) {
      const { titulo, enunciado, pistas, codigo, solucion, casos, bd } = e;
      assert.doesNotMatch(JSON.stringify([titulo, enunciado, pistas, codigo, solucion, casos, bd]),
        /[ñáéíóúü¿¡]|(?<![\p{L}_])(?:que|el|los|las|juegos|partidas|titulo|genero|precio)(?![\p{L}_])/iu, e.id);
    }
  });
  prueba('Taller SQL · cada ejercicio parte de la base original', () => {
    const [actualizar] = es.filter(e => e.id === 'sql-10');
    assert.equal(comprobar(actualizar, actualizar.solucion).ok, true);
    assert.equal(comprobar(actualizar, actualizar.solucion).ok, true);
    assert.equal(actualizar.bd.tablas.juegos.filas[3][4], 8);
  });
  prueba('Taller SQL · mensajes de fallo útiles', () => {
    const [primero] = es;
    assert.equal(comprobar(primero, 'SELECT titulo FROM juegos;').checks[0].texto, 'Falta la columna precio.');
    assert.match(comprobar(primero, 'SELECT * FROM jugadores;').checks[0].texto, /^no such table: jugadores/);
    const [, , , ultimos] = es;
    assert.equal(comprobar(ultimos, 'SELECT titulo FROM juegos ORDER BY lanzamiento LIMIT 3;').checks[0].texto,
      'Revisa los valores de las filas.');
  });
};
