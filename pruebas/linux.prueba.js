'use strict';
const assert = require('node:assert/strict');
const { CursoLinux, CursoLinuxEn, ValidarBash, Bash } = require('./contenido-linux');

// Por cada «predice», en orden: opción correcta y lo que de verdad sale (salida o error).
const es = [
  ['PRETTY_NAME="Ubuntu 24.04.1 LTS"', /^PRETTY_NAME="Ubuntu 24\.04\.1 LTS"\n$/],
  ['/var', /^\/var\n$/],
  ['nuevo.txt', /^nuevo\.txt\n$/],
  ['0', /^0\n$/],
  ['Un error: «Permission denied»', /cat: \/etc\/shadow: Permission denied/],
  ['Un error: «Permission denied»', /\.\/saludo\.sh: Permission denied/],
  ['root y luego aprendiz', /^root\naprendiz\n$/],
  ['«Command \'cowsay\' not found» y cómo instalarlo', /Command 'cowsay' not found[\s\S]*sudo apt install cowsay/],
  ['failed', /^failed\n$/],
  ['root y una línea con COMMAND=/usr/bin/whoami', /^root\n.* sudo: aprendiz : .*COMMAND=\/usr\/bin\/whoami\n$/],
  ['8', /^8\n$/],
  ['«Rules updated» y luego «Status: inactive»', /^Rules updated\n[\s\S]*Status: inactive\n$/]
];
const en = [
  ['PRETTY_NAME="Ubuntu 24.04.1 LTS"', /^PRETTY_NAME="Ubuntu 24\.04\.1 LTS"\n$/],
  ['/var', /^\/var\n$/],
  ['new.txt', /^new\.txt\n$/],
  ['0', /^0\n$/],
  ['An error: “Permission denied”', /cat: \/etc\/shadow: Permission denied/],
  ['An error: “Permission denied”', /\.\/hello\.sh: Permission denied/],
  ['root and then apprentice', /^root\napprentice\n$/],
  ['“Command \'cowsay\' not found” and how to install it', /Command 'cowsay' not found[\s\S]*sudo apt install cowsay/],
  ['failed', /^failed\n$/],
  ['root and a line with COMMAND=/usr/bin/whoami', /^root\n.* sudo: apprentice : .*COMMAND=\/usr\/bin\/whoami\n$/],
  ['8', /^8\n$/],
  ['“Rules updated” and then “Status: inactive”', /^Rules updated\n[\s\S]*Status: inactive\n$/]
];

const estructura = temas => temas.map(({ id, proyecto, pasos }) => ({ id, proyecto, pasos: pasos.map(paso => ({
  claves: Object.keys(paso).filter(c => c !== 'idioma').sort(),
  tipo: paso.tipo
})) }));

function probarPaso(prueba, etiqueta, paso, prediccion) {
  if (paso.solucion) prueba(etiqueta + ' · solución e inicio · ' + paso.titulo, () => {
    const r = ValidarBash.comprobar(paso, paso.solucion);
    assert.ok(r.ok, JSON.stringify(r.checks.filter(c => !c.ok)));
    assert.equal(ValidarBash.comprobar(paso, paso.codigo).ok, false);
    assert.ok(paso.pistas[0], 'cada reto lleva su pista');
  });
  else if (paso.tipo === 'predice') prueba(etiqueta + ' · predicción · ' + paso.titulo, () => {
    const [opcion, esperado] = prediccion ?? [];
    const r = Bash.correr(paso.codigo, paso);
    assert.equal(paso.opciones[paso.correcta], opcion);
    assert.match(r.salida + r.stderr, esperado);
  });
  else if (paso.tipo === 'explica') prueba(etiqueta + ' · ejemplo · ' + paso.titulo, () => {
    const r = Bash.correr(paso.codigo, paso);
    assert.equal(r.stderr, '');
    assert.notEqual(r.salida, '');
  });
}

function probarCurso(prueba, etiqueta, curso, predicciones) {
  prueba(etiqueta + ' · 13 temas y 116 pasos, con el proyecto al final', () => {
    assert.deepEqual(curso.map(t => t.pasos.length), [8, 8, 9, 9, 9, 9, 9, 9, 9, 9, 11, 9, 8]);
    assert.deepEqual(curso.map(t => t.proyecto), [...Array(12).fill(false), true]);
    // «Registros a fondo» (12) va antes de «Red y cortafuegos» (10) y del proyecto (11), que conservan su número.
    assert.deepEqual(curso.map(t => t.id), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 10, 11]);
  });
  prueba(etiqueta + ' · hay una predicción por cada caso esperado', () => {
    assert.equal(curso.flatMap(t => t.pasos).filter(p => p.tipo === 'predice').length, predicciones.length);
  });
  prueba(etiqueta + ' · cada paso corre en el Ubuntu simulado', () => {
    for (const paso of curso.flatMap(t => t.pasos)) assert.ok(paso.sistema, paso.titulo);
  });
  let p = 0;
  for (const paso of curso.flatMap(t => t.pasos)) probarPaso(prueba, etiqueta, paso, paso.tipo === 'predice' ? predicciones[p++] : undefined);
}

module.exports = prueba => {
  probarCurso(prueba, 'Linux', CursoLinux, es);
  probarCurso(prueba, 'Linux en', CursoLinuxEn, en);
  prueba('Linux · misma estructura en inglés', () => {
    assert.deepEqual(estructura(CursoLinuxEn), estructura(CursoLinux));
  });
  prueba('Linux · textos en inglés', () => {
    const textos = JSON.stringify(CursoLinuxEn, (k, v) => k === 'idioma' ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|archivo|carpeta|clave|fallo|aprendiz|faro7|boya)\b/iu);
  });
  prueba('Linux · instalar nginx en el proyecto lo deja en marcha y con su página', () => {
    const instalar = CursoLinux.at(-1).pasos.find(paso => paso.titulo === 'Instala nginx');
    const r = Bash.correr(instalar.solucion, instalar);
    assert.equal(r.sistema.servicios.get('nginx').activo, true);
    assert.match(r.fs.obtener('/var/www/html/index.nginx-debian.html').contenido, /Welcome to nginx!/);
  });
};
