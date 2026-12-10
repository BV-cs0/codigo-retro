'use strict';
const assert = require('node:assert/strict');
const { CursoInicio, CursoInicioEn, ValidarBash, Bash } = require('./contenido-ciberinicio');

// Por cada «predice», en orden: opción correcta y lo que de verdad sale (salida o error).
const es = [
  ['Solo «dos»', /^dos\n$/],
  ['2', /^2\n$/],
  ['Un error: «Permission denied»', /Permission denied/],
  ['443', /^443 HTTPS/],
  ['La contraseña: gato123', /^gato123\n$/],
  ['2', /^2\n$/]
];
const en = [
  ['Just “two”', /^two\n$/],
  ['2', /^2\n$/],
  ['An error: “Permission denied”', /Permission denied/],
  ['443', /^443 HTTPS/],
  ['The password: cat123', /^cat123\n$/],
  ['2', /^2\n$/]
];

const estructura = temas => temas.map(({ proyecto, pasos }) => ({ proyecto, pasos: pasos.map(paso => ({
  claves: Object.keys(paso).filter(c => c !== 'idioma').sort(),
  tipo: paso.tipo
})) }));

function probarCurso(prueba, etiqueta, curso, predicciones) {
  prueba(etiqueta + ' · 6 temas, 44 pasos', () => {
    assert.deepEqual(curso.map(t => t.pasos.length), [8, 8, 8, 8, 8, 4]);
  });
  prueba(etiqueta + ' · hay una predicción por cada caso esperado', () => {
    assert.equal(curso.flatMap(t => t.pasos).filter(p => p.tipo === 'predice').length, predicciones.length);
  });
  let p = 0;
  for (const paso of curso.flatMap(t => t.pasos)) {
    if (paso.solucion) prueba(etiqueta + ' · solución e inicio · ' + paso.titulo, () => {
      const r = ValidarBash.comprobar(paso, paso.solucion);
      assert.ok(r.ok, JSON.stringify(r.checks.filter(c => !c.ok)));
      assert.equal(ValidarBash.comprobar(paso, paso.codigo).ok, false);
      assert.ok(paso.pistas[0], 'cada reto lleva su pista');
    });
    else if (paso.tipo === 'predice') {
      const [opcion, esperado] = predicciones[p++] ?? [];
      prueba(etiqueta + ' · predicción · ' + paso.titulo, () => {
        const r = Bash.correr(paso.codigo, paso);
        assert.equal(paso.opciones[paso.correcta], opcion);
        assert.match(r.salida + r.stderr, esperado);
      });
    } else if (paso.tipo === 'explica') prueba(etiqueta + ' · ejemplo · ' + paso.titulo, () => {
      const r = Bash.correr(paso.codigo, paso);
      assert.equal(r.stderr, '');
      assert.notEqual(r.salida, '');
    });
  }
}

module.exports = prueba => {
  probarCurso(prueba, 'Primeros pasos', CursoInicio, es);
  probarCurso(prueba, 'Primeros pasos en', CursoInicioEn, en);
  prueba('Primeros pasos · misma estructura en inglés', () => {
    assert.deepEqual(estructura(CursoInicioEn), estructura(CursoInicio));
  });
  prueba('Primeros pasos · textos en inglés', () => {
    const textos = JSON.stringify(CursoInicioEn, (k, v) => k === 'idioma' ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|archivo|carpeta|clave|fallo|aprendiz|boya)\b/iu);
  });
};
