(function (CR) {
'use strict';
// PowerShell simulado: el disco C: de Windows (rutas sin distinguir mayúsculas, atributos, permisos NTFS)
// y el registro (HKLM:, HKCU:). Los nodos no se modifican: cada cambio pone uno nuevo, así la pantalla ve qué cambió.
const PS = CR.PS = CR.PS || {};
const V = PS.Valores || (typeof module !== 'undefined' ? require('./valores') : null);
const { Obj, Fecha } = V;

const UNIDADES = { 'hklm:': 'HKEY_LOCAL_MACHINE', 'hkcu:': 'HKEY_CURRENT_USER' };
function proveedor(ruta) {
  if (/^hk(lm|cu):/i.test(ruta)) return 'reg';
  if (/^env:/i.test(ruta)) return 'env';
  return 'fs';
}
function separar(ruta) { return ruta.split('\\').filter((p, i) => p !== '' || i === 0); }
function normalizarPartes(partes) {
  const fuera = [];
  for (const p of partes) {
    if (p === '.' || p === '') continue;
    if (p === '..') { if (fuera.length > 1) fuera.pop(); continue; }
    fuera.push(p);
  }
  return fuera;
}
// Convierte lo que escribe el usuario en una ruta completa: C:\Users\aprendiz\notas.txt o HKCU:\Software.
function resolver(texto, cwd, casa) {
  let t = String(texto).replace(/\//g, '\\').trim();
  if (t === '~' || t.startsWith('~\\')) t = casa + t.slice(1);
  const unidad = t.match(/^([A-Za-z]+):/);
  if (unidad && proveedor(t) !== 'fs') {
    const prefijo = unidad[1].toUpperCase() === 'ENV' ? 'Env:' : unidad[1].toUpperCase() + ':';
    const resto = normalizarPartes(t.slice(unidad[0].length).split('\\'));
    return prefijo + (prefijo === 'Env:' ? (resto.length ? '\\' + resto.join('\\') : '') : '\\' + resto.join('\\'));
  }
  if (/^[A-Za-z]:/.test(t)) {
    const partes = normalizarPartes(t.slice(2).split('\\'));
    return t[0].toUpperCase() + ':\\' + partes.join('\\');
  }
  if (t.startsWith('\\')) {
    const base = proveedor(cwd) === 'fs' ? cwd.slice(0, 2) : 'C:';
    return base + '\\' + normalizarPartes(t.split('\\')).join('\\');
  }
  const [raiz, ...partes] = cwd.split('\\');
  return raiz + '\\' + normalizarPartes([...partes, ...t.split('\\')]).join('\\');
}
const padre = ruta => {
  const i = ruta.lastIndexOf('\\');
  if (i < 0) return null;
  if (/^[A-Za-z]:\\$/.test(ruta) || /^HK(LM|CU):\\$/i.test(ruta)) return null;
  const p = ruta.slice(0, i);
  return /^[A-Za-z]:$|^HK(LM|CU):$/i.test(p) ? p + '\\' : p;
};
const nombre = ruta => /^[A-Za-z]:\\$/.test(ruta) ? ruta : ruta.slice(ruta.lastIndexOf('\\') + 1);
const unir = (base, hijo) => base.endsWith('\\') ? base + hijo : base + '\\' + hijo;
const rutaVisible = cwd => cwd;

// --- Permisos NTFS. Una entrada: { quien, derechos: F|M|RX|R|W|AD, herencia: '(OI)(CI)' | '' }.
// Letras: r leer, w escribir, d borrar, c crear carpetas (AD es «agregar datos»: solo crear carpetas dentro).
const DERECHOS = { F: 'rwdc', M: 'rwdc', RX: 'r', R: 'r', W: 'wc', AD: 'c' };
function principales(idioma, equipo, usuario) {
  const en = idioma === 'en';
  return { sistema: 'NT AUTHORITY\\SYSTEM', admins: en ? 'BUILTIN\\Administrators' : 'BUILTIN\\Administradores',
    usuarios: en ? 'BUILTIN\\Users' : 'BUILTIN\\Usuarios', interactivo: 'NT AUTHORITY\\INTERACTIVE',
    autenticados: en ? 'NT AUTHORITY\\Authenticated Users' : 'NT AUTHORITY\\Usuarios autentificados',
    todos: en ? 'Everyone' : 'Todos', yo: equipo + '\\' + usuario };
}

class Disco {
  constructor() { this.nodos = new Map(); this.indice = new Map(); }
  clave(ruta) { return this.indice.get(ruta.toLowerCase()); }
  obtener(ruta) { const k = this.clave(ruta); return k === undefined ? undefined : this.nodos.get(k); }
  existe(ruta) { return this.clave(ruta) !== undefined; }
  canonica(ruta) {
    const k = this.clave(ruta);
    if (k !== undefined) return k;
    const p = padre(ruta);
    return p ? unir(this.canonica(p), nombre(ruta)) : ruta;
  }
  poner(ruta, nodo) {
    const k = this.clave(ruta) ?? this.canonica(ruta);
    this.indice.set(k.toLowerCase(), k);
    this.nodos.set(k, nodo);
    return k;
  }
  cambiar(ruta, cambios) { return this.poner(ruta, { ...this.obtener(ruta), ...cambios }); }
  quitar(ruta) {
    const k = this.clave(ruta);
    if (k === undefined) return;
    for (const h of this.descendientes(k)) { this.nodos.delete(h); this.indice.delete(h.toLowerCase()); }
    this.nodos.delete(k);
    this.indice.delete(k.toLowerCase());
  }
  hijos(ruta) {
    const k = this.clave(ruta);
    if (k === undefined) return [];
    const base = k.endsWith('\\') ? k : k + '\\';
    // Como Windows: primero las carpetas y después los archivos, cada grupo por orden alfabético.
    const archivo = r => this.nodos.get(r).tipo === 'carpeta' ? 0 : 1;
    return [...this.nodos.keys()].filter(r => r.startsWith(base) && r.length > base.length && !r.slice(base.length).includes('\\'))
      .sort((a, b) => archivo(a) - archivo(b) || nombre(a).localeCompare(nombre(b), 'en', { sensitivity: 'base' }));
  }
  descendientes(ruta) {
    const base = (this.clave(ruta) ?? ruta).replace(/\\?$/, '\\');
    return [...this.nodos.keys()].filter(r => r.toLowerCase().startsWith(base.toLowerCase()));
  }
  // Entradas efectivas: las propias y, si hereda, las de la carpeta de arriba que se heredan.
  acl(ruta) {
    const nodo = this.obtener(ruta);
    if (!nodo) return [];
    const propias = (nodo.acl || []).map(e => ({ ...e, heredada: false }));
    const p = padre(this.clave(ruta));
    if (nodo.hereda === false || !p) return propias;
    const carpeta = nodo.tipo === 'carpeta';
    const heredadas = this.acl(p).filter(e => carpeta ? /\((OI|CI)\)/.test(e.herencia) : e.herencia.includes('(OI)'))
      .map(e => ({ quien: e.quien, derechos: e.derechos, herencia: carpeta ? e.herencia.replace('(IO)', '') : '', heredada: true }));
    return [...propias, ...heredadas];
  }
  puede(ruta, accion, fichas) {
    const letra = { leer: 'r', borrar: 'd', carpeta: 'c' }[accion] ?? 'w';
    return this.acl(ruta).some(e => fichas.includes(e.quien.toLowerCase()) && !e.herencia.includes('(IO)') &&
      DERECHOS[e.derechos]?.includes(letra));
  }
}
// Longitud en bytes tal como la guarda Windows (saltos de línea CRLF).
function longitud(nodo) {
  if (nodo.tam !== undefined) return nodo.tam;
  const texto = nodo.contenido || '', saltos = (texto.match(/\n/g) || []).length;
  if (nodo.codificacion === 'utf16') return texto ? 2 + 2 * (texto.length + saltos) : 0;
  const bytes = nodo.codificacion === 'ansi' ? texto.length : new TextEncoder().encode(texto).length;
  return bytes + saltos + (nodo.codificacion === 'utf8bom' && texto ? 3 : 0);
}
function modo(nodo) {
  return (nodo.tipo === 'carpeta' ? 'd' : '-') + (nodo.tipo === 'carpeta' ? '-' : 'a') + (nodo.soloLectura ? 'r' : '-') +
    (nodo.oculto ? 'h' : '-') + (nodo.sistema ? 's' : '-') + '-';
}
function atributos(nodo) {
  const a = [];
  if (nodo.soloLectura) a.push('ReadOnly');
  if (nodo.oculto) a.push('Hidden');
  if (nodo.sistema) a.push('System');
  a.push(nodo.tipo === 'carpeta' ? 'Directory' : 'Archive');
  return a.join(', ');
}
// El objeto FileInfo o DirectoryInfo que devuelven Get-ChildItem y Get-Item.
function info(disco, ruta, texto) {
  const k = disco.clave(ruta), nodo = disco.nodos.get(k), carpeta = nodo.tipo === 'carpeta';
  const p = padre(k) ?? '', n = nombre(k), punto = n.lastIndexOf('.');
  const extension = punto > 0 ? n.slice(punto) : '';
  const fecha = new Fecha(nodo.fecha), creado = new Fecha(nodo.creado ?? nodo.fecha);
  const comunes = { PSPath: 'Microsoft.PowerShell.Core\\FileSystem::' + k, PSParentPath: p ? 'Microsoft.PowerShell.Core\\FileSystem::' + p : '',
    PSChildName: n, PSDrive: k[0], PSProvider: 'Microsoft.PowerShell.Core\\FileSystem', PSIsContainer: carpeta, Mode: modo(nodo),
    BaseName: carpeta || punto <= 0 ? n : n.slice(0, punto), Name: n };
  const props = carpeta ? { ...comunes, FullName: k, Parent: p ? nombre(p) : null, Exists: true, Root: k.slice(0, 3),
    Extension: extension, CreationTime: creado, LastAccessTime: fecha, LastWriteTime: fecha, Attributes: atributos(nodo) } :
    { ...comunes, Length: longitud(nodo), DirectoryName: p, IsReadOnly: Boolean(nodo.soloLectura), Exists: true, FullName: k,
      Extension: extension, CreationTime: creado, LastAccessTime: fecha, LastWriteTime: fecha, Attributes: atributos(nodo) };
  return new Obj(carpeta ? 'System.IO.DirectoryInfo' : 'System.IO.FileInfo', props,
    { vista: 'archivo', texto: texto ?? n, ref: { ruta: k, padre: p } });
}

// --- El registro: claves con valores { nombre, tipo, dato }.
class Registro {
  constructor() { this.claves = new Map(); }
  static nativa(ruta) {
    const m = ruta.match(/^(HK(?:LM|CU)):\\?(.*)$/i);
    const resto = m[2].replace(/\\+$/, '');
    return UNIDADES[m[1].toLowerCase() + ':'] + (resto ? '\\' + resto : '');
  }
  obtener(ruta) { return this.claves.get(Registro.nativa(ruta).toLowerCase()); }
  existe(ruta) { return this.claves.has(Registro.nativa(ruta).toLowerCase()); }
  crear(ruta) {
    const nativa = Registro.nativa(ruta);
    const partes = nativa.split('\\');
    for (let i = 1; i <= partes.length; i++) {
      const r = partes.slice(0, i).join('\\');
      if (!this.claves.has(r.toLowerCase())) this.claves.set(r.toLowerCase(), { ruta: r, valores: [] });
    }
    return this.claves.get(nativa.toLowerCase());
  }
  ponerValor(ruta, valor) {
    const clave = this.crear(ruta);
    const valores = clave.valores.filter(v => v.nombre.toLowerCase() !== valor.nombre.toLowerCase());
    const i = clave.valores.findIndex(v => v.nombre.toLowerCase() === valor.nombre.toLowerCase());
    valores.splice(i < 0 ? valores.length : i, 0, valor);
    this.claves.set(clave.ruta.toLowerCase(), { ...clave, valores });
  }
  quitarValor(ruta, n) {
    const clave = this.obtener(ruta);
    this.claves.set(clave.ruta.toLowerCase(), { ...clave, valores: clave.valores.filter(v => v.nombre.toLowerCase() !== n.toLowerCase()) });
  }
  quitar(ruta) {
    const nativa = Registro.nativa(ruta).toLowerCase();
    for (const k of [...this.claves.keys()]) if (k === nativa || k.startsWith(nativa + '\\')) this.claves.delete(k);
  }
  hijos(ruta) {
    const base = Registro.nativa(ruta).toLowerCase() + '\\';
    return [...this.claves.values()].filter(c => c.ruta.toLowerCase().startsWith(base) && !c.ruta.slice(base.length).includes('\\'))
      .sort((a, b) => a.ruta.localeCompare(b.ruta, 'en', { sensitivity: 'base' }));
  }
}
const corta = nativa => nativa.replace(/^HKEY_LOCAL_MACHINE/, 'HKLM:').replace(/^HKEY_CURRENT_USER/, 'HKCU:');

// Escribe texto en un archivo (redirección > y >>, Out-File, Set-Content…), comprobando permisos.
function escribirTexto(s, texto, contenido, { anexar = false, codificacion = 'ansi', c, forzar = false } = {}) {
  const ruta = resolver(texto, s.cwd, s.eq.casa);
  const disco = s.eq.disco;
  const previo = disco.obtener(ruta);
  const carpeta = padre(ruta);
  const error = (mensaje, categoria, excepcion, id) => {
    const registro = { mensaje, categoria, objetivo: ruta, excepcion, id };
    if (c) c.fallar(registro);
    throw new PS.Interprete.ErrorPS({ ...registro, pos: undefined });
  };
  if (!carpeta || !disco.existe(carpeta)) {
    error(s.t(`No se encuentra una parte de la ruta de acceso '${ruta}'.`, `Could not find a part of the path '${ruta}'.`),
      'OpenError', 'DirectoryNotFoundException', 'FileOpenFailure');
  }
  if (previo?.tipo === 'carpeta' || (previo?.soloLectura && !forzar) || !s.eq.permiso(previo ? ruta : carpeta, 'escribir')) {
    error(s.t(`Acceso denegado a la ruta de acceso '${ruta}'.`, `Access to the path '${ruta}' is denied.`),
      'OpenError', 'UnauthorizedAccessException', 'FileOpenFailure');
  }
  const ahora = s.eq.ahora().ms;
  disco.poner(ruta, { ...(previo || { tipo: 'archivo', creado: ahora }), tipo: 'archivo', fecha: ahora,
    contenido: anexar && previo ? previo.contenido + contenido : contenido,
    codificacion: anexar && previo ? previo.codificacion : codificacion });
  return disco.clave(ruta);
}
// Scripts .ps1 escritos con su ruta (.\saludo.ps1): la directiva de ejecución decide si se pueden ejecutar.
function programa(texto, s) {
  if (!/[\\/]/.test(texto) || !/\.ps1$/i.test(texto)) return null;
  const ruta = resolver(texto, s.cwd, s.eq.casa);
  const nodo = s.eq.disco.obtener(ruta);
  if (!nodo || nodo.tipo !== 'archivo') return null;
  return { nombre: ruta, nativo: true, ejecutar(c) {
    if (['Restricted', 'AllSigned', 'Undefined'].includes(s.eq.politica())) {
      c.fallar({ comando: undefined, mensaje: s.T.politica({ ruta: s.eq.disco.clave(ruta) }), categoria: 'SecurityError',
        excepcion: 'PSSecurityException', id: 'UnauthorizedAccess', clase: undefined });
    }
    return c.script(nodo.contenido, s.eq.disco.clave(ruta));
  } };
}

PS.Disco = { Disco, Registro, resolver, padre, nombre, unir, proveedor, rutaVisible, info, longitud, principales, corta,
  escribirTexto, programa };
if (typeof module !== 'undefined') module.exports = PS.Disco;
})(globalThis.CR = globalThis.CR || {});
