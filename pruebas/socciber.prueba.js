'use strict';
const assert = require('node:assert/strict');
const { CursoSocCiber, CursoSocCiberEn, ValidarBash, Bash } = require('./contenido-socciber');

// Por cada «predice»: opción correcta y salida real del script.
const es = [
  ['Solo el número 3', '3\n'],
  ['banco-seguro.example.net.acceso.example.org', 'banco-seguro.example.net.acceso.example.org\n'],
  ['3', '3\n']
];
const en = [
  ['Just the number 3', '3\n'],
  ['safe-bank.example.net.access.example.org', 'safe-bank.example.net.access.example.org\n'],
  ['3', '3\n']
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
      const [opcion, salida] = predicciones[p++];
      prueba(etiqueta + ' · predicción · ' + paso.titulo, () => {
        const r = Bash.correr(paso.codigo, paso);
        assert.deepEqual([paso.opciones[paso.correcta], r.salida, r.codigo], [opcion, salida, 0]);
      });
    } else if (paso.tipo === 'explica') prueba(etiqueta + ' · ejemplo · ' + paso.titulo, () => {
      const r = Bash.correr(paso.codigo, paso);
      assert.equal(r.stderr, '');
      assert.notEqual(r.salida, '');
    });
  }
}

module.exports = prueba => {
  probarCurso(prueba, 'Defensa SOC', CursoSocCiber, es);
  probarCurso(prueba, 'Defensa SOC en', CursoSocCiberEn, en);
  prueba('Defensa SOC · misma estructura en inglés', () => {
    assert.deepEqual(estructura(CursoSocCiberEn), estructura(CursoSocCiber));
  });
  prueba('Defensa SOC · textos en inglés', () => {
    const textos = JSON.stringify(CursoSocCiberEn, (k, v) => k === 'idioma' ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|alertas|correo|fallo|aprendiz)\b/iu);
  });
};
