'use strict';
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { BashAvanzado, BashAvanzadoEn, ValidarBash, Bash } = require('./contenido-bash');
require('../js/curso/bash-progreso');

// [opción correcta, salida, código] de cada paso «predice», en orden.
const predicciones = {
  es: [
    ['copia.tar y después copia', 'copia.tar\ncopia\n'],
    ['<Ana>, <Ruiz> y <Leo>', '<Ana>\n<Ruiz>\n<Leo>\n'],
    ['42', '42\n'],
    ['noche,8', 'noche,8\n'],
    ['2 4', '2 4\n'],
    ['Código: 1 n=1', 'Código: 1 n=1\n'],
    ['Primero no y después sí', 'con comillas: no\nsin comillas: sí\n'],
    ['3, 2 y 1', '3\n2\n1\n'],
    ['Solo Inicio', 'Inicio\n', 1],
    ['Hola, Lumen y un error', 'Hola, Lumen\n', 127],
    ['Un aviso y Opción: ?', 'Opción: ?\n']
  ],
  en: [
    ['backup.tar and then backup', 'backup.tar\nbackup\n'],
    ['<Ana>, <Ruiz> and <Leo>', '<Ana>\n<Ruiz>\n<Leo>\n'],
    ['42', '42\n'],
    ['night,8', 'night,8\n'],
    ['2 4', '2 4\n'],
    ['Code: 1 n=1', 'Code: 1 n=1\n'],
    ['First no, then yes', 'quoted: no\nunquoted: yes\n'],
    ['3, 2 and 1', '3\n2\n1\n'],
    ['Only Start', 'Start\n', 1],
    ['Hello, Lumen and an error', 'Hello, Lumen\n', 127],
    ['A warning and Option: ?', 'Option: ?\n']
  ]
};
const etiquetas = ['if', 'for', 'while-read', 'funcion', 'aritmetica', 'arreglo', 'asociativo', 'regex',
  'stderr', 'getopts', 'printf', 'mapfile', 'trap', 'set-e'];

function estructura(temas) {
  return temas.map(({ proyecto, pasos }) => ({ proyecto, pasos: pasos.map(paso => ({
    claves: Object.keys(paso).filter(c => c !== 'idioma').sort(),
    tipo: paso.tipo, requiere: paso.requiere, correcta: paso.correcta,
    heredaCodigo: paso.codigo === 'anterior',
    codigos: paso.casos?.map(c => c.codigo ?? 0)
  })) }));
}

function probarPaso(paso, prediccion) {
  if (paso.solucion) {
    const r = ValidarBash.comprobar(paso, paso.solucion);
    assert.ok(r.ok, JSON.stringify(r.checks.filter(c => !c.ok)));
    assert.equal(ValidarBash.comprobar(paso, paso.anterior ?? paso.codigo).ok, false);
    return;
  }
  const r = Bash.correr(paso.codigo, paso);
  if (prediccion) {
    const [opcion, salida, codigo = 0] = prediccion;
    assert.deepEqual([paso.opciones[paso.correcta], r.salida, r.codigo], [opcion, salida, codigo]);
  } else assert.equal(r.stderr, '');
}

module.exports = prueba => {
  prueba('Bash avanzado · 11 temas y 100 pasos con la misma estructura en los dos idiomas', () => {
    assert.deepEqual(BashAvanzado.map(t => t.pasos.length), [9, 9, 9, 9, 9, 9, 9, 10, 10, 9, 8]);
    assert.deepEqual(estructura(BashAvanzadoEn), estructura(BashAvanzado));
    assert.equal(globalThis.CR.ProgresoBashAvanzado.cantidad, 100);
    assert.deepEqual(BashAvanzado.map(t => t.proyecto), [...Array(10).fill(false), true]);
    assert.equal(BashAvanzado[0].necesita, 'Bash básico.');
    assert.equal(BashAvanzadoEn[1].necesita, 'Variable expansions.');
  });
  prueba('Bash avanzado · textos y código en inglés, requisitos con descripción', () => {
    const textos = JSON.stringify(BashAvanzadoEn, (k, v) => k === 'requiere' ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|hola|imprime|escribe|fallos|faro7|aprendiz|saludo)\b/iu);
    const usados = new Set(BashAvanzado.flatMap(t => t.pasos.flatMap(p => p.requiere || [])));
    assert.deepEqual([...usados].filter(m => !etiquetas.includes(m)), []);
  });
  prueba('Bash avanzado · las respuestas correctas cambian de sitio', () => {
    const correctas = BashAvanzado.flatMap(t => t.pasos.filter(p => p.tipo === 'predice').map(p => p.correcta));
    assert.deepEqual([...new Set(correctas)].sort(), [0, 1, 2]);
  });
  for (const [idioma, temas] of [['es', BashAvanzado], ['en', BashAvanzadoEn]]) {
    let indice = 0;
    for (const [i, tema] of temas.entries()) for (const paso of tema.pasos) {
      const prediccion = paso.tipo === 'predice' ? predicciones[idioma][indice++] : undefined;
      prueba('Bash avanzado ' + idioma + ' · ' + (i + 1) + ' · ' + paso.titulo, () => probarPaso(paso, prediccion));
    }
  }
  prueba('Bash avanzado · los requisitos detectan lo que falta', () => {
    const paso = BashAvanzado[2].pasos[6];
    const sinDeclarar = paso.solucion.replace('declare -A cuenta\n', 'echo "Ana: 2, Leo: 5"; exit\n');
    const r = ValidarBash.comprobar(paso, sinDeclarar);
    assert.equal(r.ok, false);
    assert.ok(r.checks.some(c => !c.ok && c.texto === 'Usa un array asociativo (declare -A)'));
  });
  prueba('Exportar Bash · el curso avanzado se compara con Bash real en los dos idiomas', () => {
    for (const idioma of ['es', 'en']) {
      const comando = [require.resolve('./exportar-bash'), '--idioma', idioma];
      const casos = JSON.parse(execFileSync(process.execPath, comando)).filter(c => c.id.startsWith('avanzado-'));
      assert.equal(casos.length, 154);
      assert.equal(new Set(casos.map(c => c.id)).size, casos.length);
      const uso = casos.find(c => c.id === 'avanzado-11-2-2');
      assert.deepEqual([uso.args, uso.salida, uso.codigo], [[], '', 1]);
    }
  });
};
