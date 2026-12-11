'use strict';
const assert = require('node:assert/strict');
const { CURSOS, LOGROS, RANGOS, PREGUNTAS_CAMINO, resumen } = require('../js/comun/perfil');

// Módulos de progreso de mentira: cada curso devuelve lo que diga «hechos» para su id.
const MODULOS = {
  ProgresoLinux: 'linux', ProgresoWindows: 'windows', ProgresoFaro: 'faro', ProgresoCurso: 'python', ProgresoAvanzado: 'pythonav',
  ProgresoSQL: 'sql', ProgresoSQLAvanzado: 'sqlav', ProgresoBash: 'bash', ProgresoBashAvanzado: 'bashav', ProgresoTaller: 'taller',
  ProgresoCamino: 'camino', ProgresoInicioCiber: 'ciberinicio', ProgresoBashCiber: 'ciberbash', ProgresoPyCiber: 'pyciber',
  ProgresoRedCiber: 'ciberred', ProgresoWebCiber: 'ciberweb', ProgresoSocCiber: 'cibersoc'
};
function falso(hechos = {}, aciertos = 0) {
  const C = Object.fromEntries(Object.entries(MODULOS).map(([modulo, id]) => [modulo, { total: () => hechos[id] ?? 0 }]));
  C.ProgresoCamino.aciertos = () => aciertos;
  C.Progreso = { total: demo => hechos[demo] ?? 0 };
  C.ProgresoAtalaya = { navegador: () => ({ resumen: () => ({ hechas: hechos.atalaya ?? 0 }) }) };
  return C;
}
const TODO = Object.fromEntries(CURSOS.map(c => [c.id, c.total]));
const TOTAL = CURSOS.reduce((suma, c) => suma + c.total, 0);
const conseguidos = perfil => perfil.logros.filter(l => l.conseguido).map(l => l.id);
// Reparte «n» avances entre los cursos, llenándolos en orden.
function repartir(n) {
  const hechos = {};
  for (const curso of CURSOS) {
    hechos[curso.id] = Math.min(n, curso.total);
    n -= hechos[curso.id];
  }
  return hechos;
}

function probarLogica(prueba) {
  prueba('Perfil · sin progreso: el rango de partida y ningún logro', () => {
    const perfil = resumen(falso());
    assert.equal(perfil.hechos, 0);
    assert.equal(perfil.total, TOTAL);
    assert.equal(perfil.porcentaje, 0);
    assert.equal(perfil.rango, 'aprendiz');
    assert.deepEqual(perfil.siguiente, { id: 'iniciado', desde: 15 });
    assert.equal(perfil.terminados, 0);
    assert.equal(perfil.logros.length, 22);
    assert.deepEqual(conseguidos(perfil), []);
  });
  prueba('Perfil · los logros salen del progreso de cada curso', () => {
    const perfil = resumen(falso({ linux: 116, taller: 10, atalaya: 1, sql: 66 }));
    assert.deepEqual(conseguidos(perfil), ['primer_paso', 'constancia', 'pinguino', 'manos', 'bandera']);
    assert.equal(perfil.terminados, 2);
    // Las estrellas de los minijuegos no son pasos: dan su logro, pero no el del primer paso.
    assert.deepEqual(conseguidos(resumen(falso({ robot: 15, mago: 15, granja: 15 }))), ['estrellas']);
    assert.deepEqual(conseguidos(resumen(falso({ robot: 15, mago: 15, granja: 14 }))), []);
    // Python, SQL y Bash piden el básico y el avanzado.
    assert.deepEqual(conseguidos(resumen(falso({ python: 114 }))), ['primer_paso', 'constancia']);
    assert.ok(conseguidos(resumen(falso({ python: 114, pythonav: 76 }))).includes('pythonista'));
    // Acertar todas las preguntas de El camino.
    assert.ok(conseguidos(resumen(falso({}, PREGUNTAS_CAMINO))).includes('buen_ojo'));
    assert.ok(!conseguidos(resumen(falso({}, PREGUNTAS_CAMINO - 1))).includes('buen_ojo'));
  });
  prueba('Perfil · equipos rojo, azul y morado', () => {
    const rojo = { ciberbash: 31, pyciber: 31, ciberred: 24, ciberweb: 24 };
    const azul = { cibersoc: 24, linux: 116, windows: 133 };
    const equipos = hechos => conseguidos(resumen(falso(hechos))).filter(id => ['rojo', 'azul', 'morado'].includes(id));
    assert.deepEqual(equipos(rojo), ['rojo']);
    assert.deepEqual(equipos({ ...rojo, ciberweb: 23 }), []);
    assert.deepEqual(equipos(azul), ['azul']);
    assert.deepEqual(equipos({ ...rojo, ...azul }), ['rojo', 'azul', 'morado']);
  });
  prueba('Perfil · con todo hecho, leyenda; con un paso menos, todavía no', () => {
    const todo = resumen(falso(TODO, PREGUNTAS_CAMINO));
    assert.equal(todo.porcentaje, 100);
    assert.equal(todo.rango, 'leyenda');
    assert.equal(todo.siguiente, null);
    assert.equal(todo.terminados, CURSOS.length);
    assert.deepEqual(conseguidos(todo), LOGROS.map(l => l.id));
    const casi = resumen(falso({ ...TODO, cibersoc: 23 }, PREGUNTAS_CAMINO));
    assert.equal(casi.porcentaje, 99);
    assert.equal(casi.rango, 'veterano');
    assert.ok(!conseguidos(casi).includes('leyenda'));
    assert.ok(!conseguidos(casi).includes('morado'));
  });
  prueba('Perfil · cada rango empieza justo en su tramo', () => {
    for (const { id, desde } of RANGOS.slice(1)) {
      const justo = Math.ceil(TOTAL * desde / 100);
      assert.equal(resumen(falso(repartir(justo))).rango, id, id);
      assert.notEqual(resumen(falso(repartir(justo - 1))).rango, id, id);
    }
  });
  prueba('Perfil · lo leído nunca pasa del total ni baja de cero', () => {
    const { cursos } = resumen(falso({ linux: 999, windows: -3, faro: NaN }, 999));
    const de = id => cursos.find(c => c.id === id);
    assert.equal(de('linux').hechos, 116);
    assert.equal(de('windows').hechos, 0);
    assert.equal(de('faro').hechos, 0);
    assert.equal(de('camino').aciertos, PREGUNTAS_CAMINO);
  });
}

function probarTextos(prueba) {
  prueba('Perfil · cada curso, rango y logro tiene su texto en los dos idiomas', () => {
    require('../js/comun/idioma');
    const { es, en } = globalThis.CR.Idiomas;
    const claves = [
      ...CURSOS.flatMap(c => [c.nombre, 'perfil.unidad_' + c.unidad]),
      ...RANGOS.map(r => 'perfil.rango_' + r.id),
      ...LOGROS.flatMap(l => ['perfil.logro_' + l.id, 'perfil.logro_' + l.id + '_texto'])
    ];
    for (const clave of claves) {
      assert.ok(Object.hasOwn(es, clave), 'es · ' + clave);
      assert.ok(Object.hasOwn(en, clave), 'en · ' + clave);
    }
    assert.equal(new Set(CURSOS.map(c => c.id)).size, CURSOS.length);
    assert.equal(new Set(LOGROS.map(l => l.id)).size, LOGROS.length);
  });
}

// Lo que tiene cada curso, contado en su propio contenido.
function contarContenido() {
  const pasos = temas => temas.reduce((suma, t) => suma + t.pasos.length, 0);
  const { CursoLinux, CursoLinuxEn } = require('./contenido-linux');
  const { CursoWindows, CursoWindowsEn } = require('./contenido-windows');
  const { CursoInicio } = require('./contenido-ciberinicio');
  const { CursoBashCiber } = require('./contenido-bashciber');
  const { CursoRedCiber } = require('./contenido-redciber');
  const { CursoWebCiber } = require('./contenido-webciber');
  const { CursoSocCiber } = require('./contenido-socciber');
  const { Temas: PyCiber } = require('./contenido-pyciber');
  const { CursoBash, BashAvanzado } = require('./contenido-bash');
  const camino = require('../js/curso/camino-temas');
  const python = require('../js/curso/progreso');
  for (const archivo of ['granja', 'lecciones', 'temas', 'temas-seguridad', 'progreso']) require('../js/sql/' + archivo);
  require('./datos-atalaya-bash');
  const { capitulos } = require('../js/terminal/misiones');
  const { CR } = globalThis;
  const estrellas = demo => require('../js/' + demo + '/niveles').length * 3;
  assert.equal(pasos(CursoLinuxEn), pasos(CursoLinux));
  assert.equal(pasos(CursoWindowsEn), pasos(CursoWindows));
  assert.equal(CR.Atalaya.lista('en').length, CR.Atalaya.lista('es').length);
  assert.equal(camino.flatMap(t => t.pasos).filter(p => p.tipo === 'pregunta').length, PREGUNTAS_CAMINO);
  return {
    linux: pasos(CursoLinux), windows: pasos(CursoWindows), faro: capitulos.flatMap(c => c.misiones).length,
    python: python.cantidad, pythonav: python.avanzado.cantidad, sql: CR.ProgresoSQL.pasos().length,
    sqlav: CR.ProgresoSQLAvanzado.cantidad, bash: pasos(CursoBash), bashav: pasos(BashAvanzado),
    robot: estrellas('robot'), mago: estrellas('mago'), granja: estrellas('granja'),
    camino: pasos(camino), ciberinicio: pasos(CursoInicio), atalaya: CR.Atalaya.lista('es').length,
    ciberbash: pasos(CursoBashCiber), pyciber: pasos(PyCiber), ciberred: pasos(CursoRedCiber),
    ciberweb: pasos(CursoWebCiber), cibersoc: pasos(CursoSocCiber)
  };
}

function probarTotales(prueba) {
  prueba('Perfil · el total de cada curso coincide con su contenido', () => {
    const contado = contarContenido();
    // El Taller se cuenta en pantalla (pantalla.prueba.js): sus fichas salen de varios temarios.
    assert.deepEqual(Object.keys(contado).sort(), CURSOS.map(c => c.id).filter(id => id !== 'taller').sort());
    for (const [id, total] of Object.entries(contado)) assert.equal(CURSOS.find(c => c.id === id).total, total, id);
  });
}

module.exports = prueba => {
  probarLogica(prueba);
  probarTextos(prueba);
  probarTotales(prueba);
};
