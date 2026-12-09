'use strict';
const assert = require('node:assert/strict');
const { Py, V, Temas, TemasEn } = require('./contenido-pyciber');

function salidaPredicha(r) {
  return r.error?.tipo || V.normal(r.salida) || 'Nada';
}

function estructura(temas) {
  return temas.map(({ proyecto, pasos }) => ({ proyecto, pasos: pasos.map(paso => ({
    claves: Object.keys(paso).sort(), tipo: paso.tipo
  })) }));
}

function probarCurso(prueba, etiqueta, Temas) {
  prueba(etiqueta + ' · 5 temas, 31 pasos', () => {
    assert.deepEqual(Temas.map(t => t.pasos.length), [7, 7, 7, 3, 7]);
  });
  for (const t of Temas) t.pasos.forEach((p, i) => prueba(etiqueta + ' · ' + t.nombre + ' · ' + (i + 1) + ' · ' + p.titulo, () => {
    if (p.tipo === 'resumen') {
      assert.equal(i, t.pasos.length - 1);
      assert.ok(p.chuleta.length >= 3 && p.chuleta.length <= 8);
    } else if (p.casos) {
      const previo = t.pasos[i - 1];
      const inicial = p.codigo === 'anterior' ? previo.solucion ?? previo.codigo : p.codigo;
      const resultado = V.comprobar(p, p.solucion);
      assert.equal(resultado.ok, true, JSON.stringify(resultado.filas));
      assert.equal(V.comprobar(p, inicial).ok, false);
    } else if (p.solucion !== undefined) {
      const comprobar = codigo => {
        const programa = Py.ejecutar(codigo, { integradas: undefined });
        const estado = V.terminar(programa);
        return [V.evaluar(p, programa, estado, null), estado.error?.tipo];
      };
      assert.equal(comprobar(p.solucion)[0], '');
      const [fallo] = comprobar(p.codigo);
      assert.ok(fallo);
    } else {
      const r = V.terminar(Py.ejecutar(p.codigo, { entradas: p.entradas || [] }));
      assert.equal(r.error?.tipo, undefined);
      if (p.tipo === 'predice') {
        assert.equal(p.opciones.length, 3);
        assert.equal(p.opciones[p.correcta], salidaPredicha(r));
      }
    }
  }));
}

module.exports = prueba => {
  probarCurso(prueba, 'Python ofensivo', Temas);
  probarCurso(prueba, 'Python ofensivo en', TemasEn);
  prueba('Python ofensivo · misma estructura en inglés', () => {
    assert.deepEqual(estructura(TemasEn), estructura(Temas));
  });
  prueba('Python ofensivo · textos en inglés', () => {
    const textos = JSON.stringify(TemasEn);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|contraseña|clave|cifrar)\b/iu);
  });
};
