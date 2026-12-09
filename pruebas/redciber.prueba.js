'use strict';
const assert = require('node:assert/strict');
const { CursoRedCiber, CursoRedCiberEn, ValidarBash, Bash } = require('./contenido-redciber');

const es = {
  predicciones: [
    ['Un error: «Name or service not known»', 'ping: fantasma: Name or service not known', 2],
    ['HTTP/1.1 404 Not Found', 'HTTP/1.1 404 Not Found', 0],
    ['Could not resolve hostname fantasma', 'Could not resolve hostname fantasma', 255]
  ],
  ssh: [
    [['marea-7'], 'Conexión simulada con el relevo.\ncontenido secreto\nlogout\nConnection to relevo closed.\n', 0],
    [['mal'], 'vigia@relevo: Permission denied (password).\n', 255],
    [['marea-7'], 'aprendiz\nConexión simulada con el relevo.\nvigia\nlogout\nConnection to relevo closed.\naprendiz\n', 0]
  ]
};
const en = {
  predicciones: [
    ['An error: "Name or service not known"', 'ping: ghost: Name or service not known', 2],
    ['HTTP/1.1 404 Not Found', 'HTTP/1.1 404 Not Found', 0],
    ['Could not resolve hostname ghost', 'Could not resolve hostname ghost', 255]
  ],
  ssh: [
    [['tide-7'], 'Simulated connection to the relay.\nsecret contents\nlogout\nConnection to relay closed.\n', 0],
    [['wrong'], 'watcher@relay: Permission denied (password).\n', 255],
    [['tide-7'], 'apprentice\nSimulated connection to the relay.\nwatcher\nlogout\nConnection to relay closed.\napprentice\n', 0]
  ]
};

// Bash.correr se detiene en la primera pregunta: ssh necesita avanzar el iterador con las respuestas.
function ejecutar(paso, respuestas = []) {
  const { resultado, iterador } = Bash.preparar(paso.codigo, { entradas: [], ...paso });
  const cola = [...respuestas];
  let r = iterador.next();
  while (!r.done) r = iterador.next(cola.shift());
  return resultado;
}

function estructura(temas) {
  return temas.map(({ proyecto, pasos }) => ({ proyecto, pasos: pasos.map(paso => ({
    claves: Object.keys(paso).filter(c => c !== 'idioma').sort(),
    tipo: paso.tipo
  })) }));
}

function probarCurso(prueba, etiqueta, curso, { predicciones, ssh }) {
  prueba(etiqueta + ' · 4 temas, 24 pasos', () => {
    assert.deepEqual(curso.map(t => t.pasos.length), [7, 7, 7, 3]);
  });
  let p = 0, s = 0;
  for (const paso of curso.flatMap(t => t.pasos)) {
    if (paso.solucion) prueba(etiqueta + ' · solución e inicio · ' + paso.titulo, () => {
      const r = ValidarBash.comprobar(paso, paso.solucion);
      assert.ok(r.ok, JSON.stringify(r.checks.filter(c => !c.ok)));
      assert.equal(ValidarBash.comprobar(paso, paso.codigo).ok, false);
    });
    else if (paso.tipo === 'predice') {
      const [opcion, texto, codigo] = predicciones[p++];
      prueba(etiqueta + ' · predicción · ' + paso.titulo, () => {
        const r = ejecutar(paso);
        assert.equal(paso.opciones[paso.correcta], opcion);
        assert.ok((r.salida + r.error).includes(texto), r.salida + r.error);
        assert.equal(r.codigo, codigo);
      });
    } else if (paso.tipo === 'explica' && paso.remoto) {
      const [respuestas, esperado, codigo] = ssh[s++];
      prueba(etiqueta + ' · ssh · ' + paso.titulo, () => {
        const r = ejecutar(paso, respuestas);
        assert.deepEqual([codigo ? r.error : r.salida, r.codigo], [esperado, codigo]);
      });
    } else if (paso.tipo === 'explica') prueba(etiqueta + ' · ejemplo · ' + paso.titulo, () => {
      assert.equal(ejecutar(paso).error, '');
    });
  }
}

module.exports = prueba => {
  probarCurso(prueba, 'Red ofensiva', CursoRedCiber, es);
  probarCurso(prueba, 'Red ofensiva en', CursoRedCiberEn, en);
  prueba('Red ofensiva · misma estructura en inglés', () => {
    assert.deepEqual(estructura(CursoRedCiberEn), estructura(CursoRedCiber));
  });
  prueba('Red ofensiva · textos en inglés', () => {
    const textos = JSON.stringify(CursoRedCiberEn, (k, v) => k === 'idioma' ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|hola|aprendiz|fallo|faro7|boya|relevo|vigia)\b/iu);
  });
};
