'use strict';
const assert = require('node:assert/strict');
const { CursoWindows, CursoWindowsEn, ValidarPS, PS, consola } = require('./contenido-windows');

// Por cada «predice», en orden: opción correcta y lo que de verdad sale en la consola.
const es = [
  ['16/11/2024', /^16\/11\/2024\n$/],
  ['C:\\Windows', /^C:\\Windows\n$/],
  ['Los dos avisos «WhatIf» y luego 2', /^WhatIf: .*foto1\.jpg".\nWhatIf: .*foto2\.jpg".\n2\n$/],
  ['True', /^True\n$/],
  ['Un error: Acceso denegado', /^New-LocalUser : Acceso denegado\./],
  ['Un error: no reconoce hola.ps1', /^hola\.ps1 : El término 'hola\.ps1' no se reconoce/],
  ['El nombre del archivo, sin ningún permiso', /\nclaves\.txt\n\nSe procesaron correctamente 1 archivos/],
  ['Un error: no se permite el acceso al registro', /^Set-ItemProperty : No se permite el acceso al registro solicitado\./],
  ['Un error: Acceso denegado', /^Stop-Process : No se puede detener el proceso "MsMpEng \(3416\)".*Acceso denegado/],
  ['Un error: operación no autorizada', /^Get-WinEvent : Intento de realizar una operación no autorizada\./],
  ['Un error: Acceso denegado', /^New-NetFirewallRule : Acceso denegado\./]
];
const en = [
  ['11/16/2024', /^11\/16\/2024\n$/],
  ['C:\\Windows', /^C:\\Windows\n$/],
  ['The two "What if" lines and then 2', /^What if: .*photo1\.jpg".\nWhat if: .*photo2\.jpg".\n2\n$/],
  ['True', /^True\n$/],
  ['An error: Access denied', /^New-LocalUser : Access denied\./],
  ['An error: hello.ps1 is not recognized', /^hello\.ps1 : The term 'hello\.ps1' is not recognized/],
  ['The file name, with no permissions', /\nkeys\.txt\n\nSuccessfully processed 1 files/],
  ['An error: registry access is not allowed', /^Set-ItemProperty : Requested registry access is not allowed\./],
  ['An error: Access is denied', /^Stop-Process : Cannot stop process "MsMpEng \(3416\)".*Access is denied/],
  ['An error: unauthorized operation', /^Get-WinEvent : Attempted to perform an unauthorized operation\./],
  ['An error: Access is denied', /^New-NetFirewallRule : Access is denied\./]
];
// Pasos «explica» que enseñan a propósito un error (tema y paso, desde 1): no tener permiso es parte de la lección.
const CON_ERROR = ['6.3', '6.6', '7.6', '7.7'];

const correr = (codigo, paso) => PS.Interprete.correr(codigo, { ...(paso.equipo || {}), idioma: paso.idioma });
const estructura = temas => temas.map(({ proyecto, pasos }) => ({ proyecto, pasos: pasos.map(paso => ({
  claves: Object.keys(paso).filter(c => c !== 'idioma').sort(),
  tipo: paso.tipo
})) }));

function probarPaso(prueba, etiqueta, paso, numero, prediccion) {
  if (paso.tipo === 'reto') prueba(etiqueta + ' · solución e inicio · ' + paso.titulo, () => {
    const r = ValidarPS.comprobar(paso, paso.solucion);
    assert.ok(r.ok, JSON.stringify(r.checks.filter(c => !c.ok)));
    assert.equal(ValidarPS.comprobar(paso, paso.codigo).ok, false);
    assert.ok(paso.pistas[0], 'cada reto lleva su pista');
  });
  else if (paso.tipo === 'predice') prueba(etiqueta + ' · predicción · ' + paso.titulo, () => {
    const [opcion, esperado] = prediccion ?? [];
    assert.equal(paso.opciones[paso.correcta], opcion);
    assert.match(consola(correr(paso.codigo, paso)), esperado);
  });
  else if (paso.tipo === 'explica') prueba(etiqueta + ' · ejemplo · ' + paso.titulo, () => {
    const r = correr(paso.codigo, paso);
    assert.equal(Boolean(r.error), CON_ERROR.includes(numero), r.error);
    assert.notEqual(consola(r), '');
  });
}

function probarCurso(prueba, etiqueta, curso, predicciones) {
  prueba(etiqueta + ' · 12 temas y 133 pasos, con el proyecto al final', () => {
    assert.deepEqual(curso.map(t => t.pasos.length), [11, 11, 11, 12, 12, 10, 10, 11, 11, 10, 13, 11]);
    assert.deepEqual(curso.map(t => t.proyecto), [...Array(11).fill(false), true]);
    for (const tema of curso) assert.equal(tema.pasos.at(-1).tipo, 'resumen', tema.titulo);
  });
  prueba(etiqueta + ' · hay una predicción por cada caso esperado', () => {
    assert.equal(curso.flatMap(t => t.pasos).filter(p => p.tipo === 'predice').length, predicciones.length);
  });
  let p = 0;
  curso.forEach((tema, t) => tema.pasos.forEach((paso, i) =>
    probarPaso(prueba, etiqueta, paso, (t + 1) + '.' + (i + 1), paso.tipo === 'predice' ? predicciones[p++] : undefined)));
}

// Todo el proyecto final seguido, en el mismo equipo: al acabar no queda rastro del intruso.
function probarProyecto(prueba, etiqueta, curso, cuenta, grupoRdp) {
  prueba(etiqueta + ' · el proyecto deja el equipo limpio', () => {
    const proyecto = curso.at(-1).pasos;
    const codigo = proyecto.filter(paso => paso.tipo === 'reto').map(paso => paso.solucion).join('\n');
    const r = correr(codigo, proyecto[0]);
    assert.equal(r.error, '');
    assert.ok(!r.eq.procesos.some(p => p.nombre === 'winupdater'));
    assert.equal(r.eq.defender.tiempoReal, true);
    assert.equal(r.eq.disco.obtener('C:\\Users\\Public\\winupdater.exe'), undefined);
    assert.ok(r.eq.reglas.filter(regla => regla.grupo === grupoRdp).every(regla => !regla.habilitada));
    PS.Interprete.correrEn(r.sesion, `(Get-LocalUser ${cuenta}).Enabled`);
    assert.match(r.sesion.resultado.salida, /False\n$/);
  });
}

module.exports = prueba => {
  probarCurso(prueba, 'Windows', CursoWindows, es);
  probarCurso(prueba, 'Windows en', CursoWindowsEn, en);
  probarProyecto(prueba, 'Windows', CursoWindows, 'soporte', 'Escritorio remoto');
  probarProyecto(prueba, 'Windows en', CursoWindowsEn, 'support', 'Remote Desktop');
  prueba('Windows · misma estructura en inglés', () => {
    assert.deepEqual(estructura(CursoWindowsEn), estructura(CursoWindows));
  });
  prueba('Windows · textos en inglés', () => {
    // El equipo simulado y sus casos usan claves internas en español: solo se miran los textos.
    const textos = JSON.stringify(CursoWindowsEn, (k, v) => ['idioma', 'equipo', 'casos'].includes(k) ? undefined : v);
    assert.doesNotMatch(textos, /[ñáéíóúü¿¡]|\b(?:que|el|los|las|archivo|carpeta|aprendiz|faro7|Administradores|Usuarios|Escritorio|soporte)\b/iu);
  });
  prueba('Windows · los retos con varios equipos también se resuelven en cada uno', () => {
    const conCasos = [...CursoWindows, ...CursoWindowsEn].flatMap(t => t.pasos).filter(p => p.casos);
    assert.equal(conCasos.length, 2);
    for (const paso of conCasos) assert.equal(ValidarPS.casos(paso).length, 2);
  });
};
