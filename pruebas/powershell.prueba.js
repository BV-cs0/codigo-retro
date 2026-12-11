'use strict';
const assert = require('node:assert/strict');
const { ValidarPS, PS, consola } = require('./contenido-windows');

// El PowerShell 5.1 simulado (js/ps): lo que el curso de Windows necesita que salga como en un Windows de verdad.
const correr = (codigo, opciones = {}) => PS.Interprete.correr(codigo, { idioma: 'es', ...opciones });
const escritorio = { carpeta: 'Desktop', archivos: { 'Desktop\\lista.txt': 'pan\n', 'Desktop\\foto.jpg': { tam: 2048 },
  'Desktop\\viejo\\borrador.txt': 'Primer borrador\n' } };
const claves = { archivos: { 'claves.txt': 'wifi=girasol-42\n', 'notas.txt': 'Comprar pan\n' } };
const script = { archivos: { 'hola.ps1': 'Write-Output "Hola desde un script"\n' } };
const textos = resultado => resultado.checks.filter(c => !c.ok).map(c => c.texto).join('\n');

function probarListados(prueba) {
  prueba('PowerShell · Get-ChildItem enseña primero las carpetas y después los archivos', () => {
    assert.equal(correr('Get-ChildItem -Name', escritorio).salida, 'viejo\nfoto.jpg\nlista.txt\n');
  });
  prueba('PowerShell · Get-Alias respeta el orden de los nombres pedidos', () => {
    const lineas = correr('Get-Alias dir, cd').salida.split('\n').filter(l => l.startsWith('Alias'));
    assert.deepEqual(lineas.map(l => l.split(/\s+/)[1]), ['dir', 'cd']);
  });
  prueba('PowerShell · Get-Member -MemberType Property no cuenta las propiedades añadidas', () => {
    const salida = correr('Get-Item lista.txt | Get-Member -MemberType Property', escritorio).salida;
    assert.match(salida, /TypeName: System\.IO\.FileInfo/);
    assert.match(salida, /Length\s+Property\s+long Length \{get;\}/);
    assert.doesNotMatch(salida, /PSPath|NoteProperty/);
  });
}

function probarPermisos(prueba) {
  prueba('PowerShell · un archivo de solo lectura no se sobrescribe sin -Force', () => {
    const r = correr('Set-ItemProperty notas.txt -Name IsReadOnly -Value $true\nSet-Content notas.txt "Borrado"\nGet-Content notas.txt', claves);
    assert.match(r.error, /^Set-Content : Acceso denegado a la ruta de acceso '.*notas\.txt'\./);
    assert.equal(r.salida, 'Comprar pan\n');
    assert.equal(correr('Set-ItemProperty notas.txt -Name IsReadOnly -Value $true\nSet-Content notas.txt "Nuevo" -Force\nGet-Content notas.txt', claves).salida, 'Nuevo\n');
  });
  prueba('PowerShell · sin herencia nadie lee el archivo, pero su dueño puede volver a darse permiso', () => {
    const r = correr('icacls claves.txt /inheritance:r\nGet-Content claves.txt\nicacls claves.txt /grant aprendiz:F\nGet-Content claves.txt', claves);
    assert.match(r.error, /^Get-Content : Acceso denegado/);
    assert.match(r.salida, /wifi=girasol-42\n$/);
  });
  prueba('PowerShell · una redirección sin permiso da el error de out-file', () => {
    const r = correr('"hola" > C:\\Windows\\prueba.txt');
    assert.match(r.error, /^out-file : Acceso denegado a la ruta de acceso 'C:\\Windows\\prueba\.txt'\.\nEn línea: 1 Carácter: 1\n/);
  });
  prueba('PowerShell · el registro de seguridad solo se lee como administrador', () => {
    assert.match(correr('Get-WinEvent -LogName Security -MaxEvents 1').error, /operación no autorizada/);
    assert.equal(correr('Get-WinEvent -LogName Security -MaxEvents 1', { admin: true }).error, '');
  });
  prueba('PowerShell · la directiva Restricted bloquea los scripts hasta poner RemoteSigned', () => {
    assert.match(correr('.\\hola.ps1', script).error, /la ejecución de scripts está deshabilitada/);
    const r = correr('Set-ExecutionPolicy RemoteSigned -Scope CurrentUser -Force\n.\\hola.ps1', script);
    assert.equal(r.error, '');
    assert.equal(r.salida, 'Hola desde un script\n');
  });
}

function probarIdiomas(prueba) {
  prueba('PowerShell · el equipo en inglés tiene su usuario, sus grupos y su escenario', () => {
    assert.equal(correr('whoami', { idioma: 'en' }).salida, 'beacon7\\apprentice\n');
    const r = correr('Get-Content Desktop\\notice.txt\n(Get-LocalUser support).Enabled', { idioma: 'en', escenario: 'recepcion', admin: true });
    assert.match(r.salida, /^FRONT DESK NOTICE\n[\s\S]*True\n$/);
    assert.match(consola(correr('Get-LocalGroupMember Administrators', { idioma: 'en' })), /BEACON7\\apprentice/);
  });
}

function probarValidador(prueba) {
  const reto = { solucion: 'Get-ChildItem -Name', equipo: escritorio };
  prueba('Validar PS · acepta un alias en lugar del cmdlet', () => {
    assert.equal(ValidarPS.comprobar(reto, 'dir -Name').ok, true);
  });
  prueba('Validar PS · dice en qué línea cambia la salida', () => {
    const r = ValidarPS.comprobar(reto, 'Get-ChildItem *.txt -Name');
    assert.equal(r.ok, false);
    assert.match(textos(r), /en la línea 1 esperaba «viejo» y salió «lista\.txt»/);
  });
  prueba('Validar PS · da una pista si la orden no existe o se usa sudo', () => {
    assert.match(textos(ValidarPS.comprobar(reto, 'Get-Childitems -Name')), /PowerShell no conoce esa orden/);
    assert.match(textos(ValidarPS.comprobar(reto, 'sudo Get-ChildItem -Name')), /En Windows no hay sudo/);
  });
  prueba('Validar PS · comprueba el resultado con las órdenes de verificar', () => {
    const cuenta = { solucion: 'New-LocalUser luis -NoPassword', comparar: 'nada', equipo: { admin: true },
      verificar: ['Get-LocalUser luis | Select-Object Name, Enabled'] };
    assert.equal(ValidarPS.comprobar(cuenta, 'net user luis /add').ok, true);
    assert.equal(ValidarPS.comprobar(cuenta, 'New-LocalUser marta -NoPassword').ok, false);
  });
  prueba('Validar PS · exige las órdenes y marcas que pide el reto', () => {
    const tuberia = { solucion: 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 1', requiere: ['tuberia', 'Sort-Object'] };
    assert.equal(ValidarPS.comprobar(tuberia, tuberia.solucion).ok, true);
    assert.deepEqual(ValidarPS.usadas('gps | sort CPU'), new Set(['get-process', 'sort-object', 'tuberia']));
  });
}

module.exports = prueba => {
  probarListados(prueba);
  probarPermisos(prueba);
  probarIdiomas(prueba);
  probarValidador(prueba);
};
