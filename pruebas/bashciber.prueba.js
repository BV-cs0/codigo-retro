'use strict';
const assert = require('node:assert/strict');
const { CursoBashCiber, CursoBashCiberEn, ValidarBash, Bash } = require('./contenido-bashciber');
const predicciones = [
  ['Las líneas que no contienen OK', '2 FALLO b\n'],
  ["La columna de 'otros' pasa a incluir w", '-rw-r--rw- 1 aprendiz aprendiz 5 Nov 16 03:14 nota.txt\n'],
  ['Sí, una huella completamente distinta',
    '133ee989293f92736301280c6f14c89d521200c17dcdcecca30cd20705332d44  -\n' +
    '562cb65860bff790c709f52e14bf5ba2315d573010462d2673c88385a90e330a  -\n'],
  ['Tres líneas, cada una contada una sola vez', '      1 a\n      1 b\n      1 a\n']
];
const prediccionesEn = [
  ['The lines that do not contain OK', '2 FAIL b\n'],
  ["The 'others' column now includes w", '-rw-r--rw- 1 apprentice apprentice 6 Nov 16 03:14 note.txt\n'],
  ['Yes, a completely different fingerprint',
    '5891b5b522d5df086d0ff0b110fbd9d21bb4fc7163af34d08286a2e846f6be03  -\n' +
    '9d8453505bdc6f269678e16b3e56c2a2948a41f2c792617cc9611ed363c95b63  -\n'],
  ['Three lines, each counted only once', '      1 a\n      1 b\n      1 a\n']
];
function estructura(temas) {
  return temas.map(({ proyecto, pasos }) => ({ proyecto, pasos: pasos.map(paso => ({
    claves: Object.keys(paso).filter(c => c !== 'idioma').sort(),
    tipo: paso.tipo
  })) }));
}
function probarCurso(prueba, etiqueta, CursoBashCiber, predicciones) {
  prueba(etiqueta + ' · 5 temas, 31 pasos', () => {
    assert.deepEqual(CursoBashCiber.map(t => t.pasos.length), [7, 7, 7, 3, 7]);
  });
  let p = 0;
  for (const paso of CursoBashCiber.flatMap(t => t.pasos)) {
    if (paso.solucion) prueba(etiqueta + ' · solución e inicio · ' + paso.titulo, () => {
      const r = ValidarBash.comprobar(paso, paso.solucion);
      assert.ok(r.ok, JSON.stringify(r.checks.filter(c => !c.ok)));
      assert.equal(ValidarBash.comprobar(paso, paso.codigo).ok, false);
    });
    else if (paso.tipo === 'predice') prueba(etiqueta + ' · predicción · ' + paso.titulo, () => {
      const [opcion, salida] = predicciones[p++];
      const r = Bash.correr(paso.codigo, paso);
      assert.deepEqual([paso.opciones[paso.correcta], r.salida, r.codigo], [opcion, salida, 0]);
    });
    else prueba(etiqueta + ' · ejemplo · ' + paso.titulo, () => {
      const r = Bash.correr(paso.codigo, paso);
      assert.equal(r.stderr, '');
    });
  }
}
module.exports = prueba => {
  probarCurso(prueba, 'Bash ofensivo', CursoBashCiber, predicciones);
  probarCurso(prueba, 'Bash ofensivo en', CursoBashCiberEn, prediccionesEn);
  prueba('Bash ofensivo · misma estructura en inglés', () => {
    assert.deepEqual(estructura(CursoBashCiberEn), estructura(CursoBashCiber));
  });
  prueba('Bash ofensivo · textos en inglés', () => {
    const textos = JSON.stringify(CursoBashCiberEn, (k, v) => k === 'idioma' ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|hola|aprendiz|fallo)\b/iu);
  });
};
