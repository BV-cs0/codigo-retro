'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const es = require('../js/curso/camino-temas');
const en = require('../js/curso/en/camino-temas');

// Lo que cabe en una línea de esquema en un móvil de 375 px.
const ANCHO = 36;
const pasos = temas => temas.flatMap(t => t.pasos);
const forma = temas => temas.map(t => t.pasos.map(p => ({
  tipo: p.tipo, correcta: p.correcta, opciones: p.opciones?.length,
  esquema: p.esquema?.split('\n').length ?? 0
})));
const total = (idioma, clave) => readFileSync(join(__dirname, '../js/idiomas/' + idioma + '.js'), 'utf8')
  .match(new RegExp('"' + clave + '": " / (\\d+) '))[1];

module.exports = prueba => {
  prueba('El camino · 13 temas, 132 pasos y 44 preguntas', () => {
    assert.deepEqual(es.map(t => t.pasos.length), [11, 10, 9, 10, 9, 10, 10, 10, 11, 12, 10, 10, 10]);
    assert.equal(pasos(es).filter(p => p.tipo === 'pregunta').length, 44);
    assert.ok(es.every(t => t.pasos.at(-1).tipo === 'resumen'), 'cada tema acaba con su resumen');
    assert.equal(Number(total('es', 'camino.pasos')), pasos(es).length);
    assert.equal(Number(total('en', 'camino.pasos')), pasos(en).length);
  });
  prueba('El camino · los dos idiomas tienen la misma forma', () => {
    assert.deepEqual(forma(en), forma(es));
    assert.equal(es[0].necesita, 'Nada: empieza aquí.');
    assert.equal(es[1].necesita, '¿Qué es la ciberseguridad?');
    assert.equal(en[4].necesita, 'IP addresses.');
  });
  prueba('El camino · las respuestas correctas cambian de sitio', () => {
    const correctas = pasos(es).filter(p => p.tipo === 'pregunta').map(p => p.correcta);
    for (const sitio of [0, 1, 2]) assert.ok(correctas.filter(c => c === sitio).length >= 10, 'sitio ' + sitio);
    // Nunca tres seguidas en el mismo sitio dentro de un tema.
    for (const tema of es) {
      const sitios = tema.pasos.filter(p => p.tipo === 'pregunta').map(p => p.correcta).join('');
      assert.doesNotMatch(sitios, /(.)\1\1/, tema.titulo);
    }
  });
  for (const [idioma, temas] of [['es', es], ['en', en]]) {
    prueba('El camino ' + idioma + ' · preguntas completas y sin opciones repetidas', () => {
      for (const p of pasos(temas).filter(p => p.tipo === 'pregunta')) {
        assert.ok(p.opciones.length >= 2 && p.correcta < p.opciones.length, p.titulo);
        assert.equal(new Set(p.opciones).size, p.opciones.length, p.titulo);
        assert.ok(p.texto[0].trim().endsWith('?'), p.titulo + ': el enunciado es una pregunta');
        assert.ok(p.explicacion.length > 30, p.titulo + ': explica la respuesta');
      }
    });
    prueba('El camino ' + idioma + ' · los esquemas caben en un móvil', () => {
      for (const p of pasos(temas)) for (const linea of (p.esquema ?? '').split('\n'))
        assert.ok([...linea].length <= ANCHO, p.titulo + ': «' + linea + '»');
      assert.ok(pasos(temas).filter(p => p.tipo === 'resumen').every(p => p.esquema), 'cada resumen lleva su chuleta');
    });
  }
  prueba('El camino · el inglés no deja texto en español', () => {
    const textos = JSON.stringify(en);
    assert.doesNotMatch(textos, /[ñáéíóú¿¡]|\b(?:que|los|las|para|una|con|del)\b/u);
  });
};
