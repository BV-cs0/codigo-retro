'use strict';
const assert = require('node:assert/strict');
const { CursoWebCiber, CursoWebCiberEn, ValidarBash, Bash } = require('./contenido-webciber');

// Por cada «predice»: opción correcta y un texto que debe aparecer (o no) en la salida real.
const es = [
  ['Solo las cabeceras, sin el texto de la página', /^HTTP\/1\.1 200 OK/, /oficina del puerto/],
  ['Entras en el panel de administración', /Panel de administración/, /Acceso denegado/],
  ['HTTP/1.1 404 Not Found', /^HTTP\/1\.1 404 Not Found/, /Factura no encontrada/]
];
const en = [
  ['Only the headers, without the page text', /^HTTP\/1\.1 200 OK/, /harbor office/],
  ['You get into the admin panel', /Admin panel/, /Access denied/],
  ['HTTP/1.1 404 Not Found', /^HTTP\/1\.1 404 Not Found/, /Invoice not found/]
];

function estructura(temas) {
  return temas.map(({ proyecto, pasos }) => ({ proyecto, pasos: pasos.map(paso => ({
    claves: Object.keys(paso).filter(c => c !== 'idioma').sort(),
    tipo: paso.tipo
  })) }));
}

function probarCurso(prueba, etiqueta, curso, predicciones) {
  prueba(etiqueta + ' · 4 temas, 24 pasos', () => {
    assert.deepEqual(curso.map(t => t.pasos.length), [7, 7, 7, 3]);
  });
  let p = 0;
  for (const paso of curso.flatMap(t => t.pasos)) {
    if (paso.solucion) prueba(etiqueta + ' · solución e inicio · ' + paso.titulo, () => {
      const r = ValidarBash.comprobar(paso, paso.solucion);
      assert.ok(r.ok, JSON.stringify(r.checks.filter(c => !c.ok)));
      assert.equal(ValidarBash.comprobar(paso, paso.codigo).ok, false);
    });
    else if (paso.tipo === 'predice') {
      const [opcion, aparece, noAparece] = predicciones[p++];
      prueba(etiqueta + ' · predicción · ' + paso.titulo, () => {
        const r = Bash.correr(paso.codigo, paso);
        assert.equal(paso.opciones[paso.correcta], opcion);
        assert.match(r.salida, aparece);
        assert.doesNotMatch(r.salida, noAparece);
      });
    } else if (paso.tipo === 'explica') prueba(etiqueta + ' · ejemplo · ' + paso.titulo, () => {
      const r = Bash.correr(paso.codigo, paso);
      assert.equal(r.stderr, '');
      assert.notEqual(r.salida, '');
    });
  }
}

module.exports = prueba => {
  probarCurso(prueba, 'Web ofensivo', CursoWebCiber, es);
  probarCurso(prueba, 'Web ofensivo en', CursoWebCiberEn, en);
  prueba('Web ofensivo · misma estructura en inglés', () => {
    assert.deepEqual(estructura(CursoWebCiberEn), estructura(CursoWebCiber));
  });
  prueba('Web ofensivo · textos en inglés', () => {
    const textos = JSON.stringify(CursoWebCiberEn, (k, v) => k === 'idioma' ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|puerto|factura|rol|visitante|clave)\b/iu);
  });
};
