'use strict';
const assert = require('node:assert/strict');
const python = require('../js/ejercicios/validar');
const sql = require('../js/ejercicios/sql-validar');
const { ValidarBash } = require('./contenido-bash');
const es = require('../js/ejercicios/ciber');
const en = require('../js/ejercicios/en/ciber');

const validador = e => ({ bash: ValidarBash, sql })[e.lenguaje] || python;
const estructura = ({ id, tema, tipo, dificultad, lenguaje, requiere, args, casos, datos, pruebas, fs, parametros }) =>
  ({ id, tema, tipo, dificultad, lenguaje, requiere, args: args?.length, casos: casos?.map(c => Object.keys(c).join()),
    datos: datos?.length, pruebas: pruebas?.map(p => p.tipo), fs: Object.keys(fs || {}).length, parametros });

module.exports = prueba => {
  prueba('Taller Ciberseguridad · 20 fichas (8 Python, 6 Bash, 6 SQL) con la misma estructura en cada idioma', () => {
    assert.equal(new Set(es.map(e => e.id)).size, 20);
    assert.deepEqual(es.map(e => e.lenguaje || 'python').join(), [...Array(8).fill('python'), ...Array(6).fill('bash'), ...Array(6).fill('sql')].join());
    assert.ok(es.every(e => e.tema === 'ciber' && e.pistas.length === 2));
    assert.deepEqual(en.map(estructura), es.map(estructura));
  });
  for (const [idioma, fichas] of [['es', es], ['en', en]]) {
    for (const e of fichas) prueba('Taller Ciberseguridad ' + idioma + ' · ' + e.id + ' acepta la solución y rechaza el inicio', () => {
      const r = validador(e).comprobar(e, e.solucion);
      assert.equal(r.ok, true, JSON.stringify(r.checks.filter(c => !c.ok)));
      assert.equal(validador(e).comprobar(e, e.codigo).ok, false);
    });
  }
  prueba('Taller Ciberseguridad · los textos en inglés no contienen palabras españolas', () => {
    for (const e of en) {
      const { titulo, enunciado, pistas, ejemplo, codigo, solucion, salidaEsperada, args, casos, datos, pruebas, fs, bd } = e;
      assert.doesNotMatch(JSON.stringify([titulo, enunciado, pistas, ejemplo, codigo, solucion, salidaEsperada, args, casos, datos, pruebas, fs, bd]),
        /[ñáéíóúü¿¡]|(?<![\p{L}_])(?:que|el|los|las|hola|clave|fallo|usuarios|accesos|segura|corta)(?![\p{L}_])/iu, e.id);
    }
  });
  prueba('Taller Ciberseguridad · el nombre pegado no usa el parámetro y falla', () => {
    const ficha = es.find(e => e.id === 'ciber-20');
    assert.match(sql.comprobar(ficha, ficha.codigo).checks[0].texto, /signo de interrogación/);
    assert.equal(sql.comprobar(ficha, "SELECT nombre, rol FROM usuarios WHERE nombre = 'ana' AND ? = ?;").ok, false);
  });
};
