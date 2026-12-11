(function (CR) {
'use strict';
// PowerShell simulado: archivos, carpetas y registro (Get-ChildItem, Copy-Item, Get-ItemProperty…).
// Las rutas de C:, HKLM:, HKCU: y Env: pasan por las mismas órdenes, como en PowerShell.
const PS = CR.PS = CR.PS || {};
if (typeof module !== 'undefined') require('./interprete');
const { definir } = PS.Comandos;
const D = PS.Disco, V = PS.Valores;
const { Obj, aTexto, lista, comodin, tieneComodin } = V;

// --- Rutas.
const completa = (c, texto) => D.resolver(aTexto(texto), c.s.cwd, c.eq.casa);
function existe(c, ruta) {
  const p = D.proveedor(ruta);
  if (p === 'reg') return c.eq.registro.existe(ruta);
  if (p === 'env') return ruta === 'Env:' || c.eq.entorno.has(ruta.slice(5).toLowerCase());
  return c.eq.disco.existe(ruta);
}
const esCarpeta = (c, ruta) => D.proveedor(ruta) !== 'fs' ? ruta === 'Env:' || D.proveedor(ruta) === 'reg' : c.eq.disco.obtener(ruta)?.tipo === 'carpeta';
const visible = (nodo, force) => force || !(nodo.oculto || nodo.sistema);
function hijos(c, ruta, force) {
  const p = D.proveedor(ruta);
  if (p === 'reg') return c.eq.registro.hijos(ruta).map(k => D.corta(k.ruta));
  if (p === 'env') return [...c.eq.entorno.values()].map(v => 'Env:\\' + v.nombre).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  return c.eq.disco.hijos(ruta).filter(h => visible(c.eq.disco.obtener(h), force));
}
// Resuelve los comodines (* ? [ ]) de cualquier parte de la ruta. Sin comodines, devuelve la ruta aunque no exista.
function expandir(c, texto, force) {
  const ruta = completa(c, texto);
  if (!tieneComodin(ruta)) return [ruta];
  const [raiz, ...partes] = ruta.split('\\');
  let actuales = [raiz + '\\'];
  for (const parte of partes.filter(Boolean)) {
    if (!tieneComodin(parte)) { actuales = actuales.map(a => D.unir(a, parte)); continue; }
    const re = comodin(parte);
    actuales = actuales.flatMap(a => existe(c, a) && esCarpeta(c, a) ? hijos(c, a, force).filter(h => re.test(D.nombre(h))) : []);
  }
  return actuales.filter(a => existe(c, a));
}
function noEncontrada(c, ruta) {
  c.error({ mensaje: c.t(`No se encuentra la ruta de acceso '${ruta}' porque no existe.`, `Cannot find path '${ruta}' because it does not exist.`),
    categoria: 'ObjectNotFound', objetivo: ruta, excepcion: 'ItemNotFoundException', id: 'PathNotFound' });
}
function denegado(c, ruta, id) {
  c.error({ mensaje: c.t(`Acceso denegado a la ruta de acceso '${ruta}'.`, `Access to the path '${ruta}' is denied.`),
    categoria: 'PermissionDenied', objetivo: ruta, excepcion: 'UnauthorizedAccessException', id });
}
function registroDenegado(c, ruta) {
  c.error({ mensaje: c.t('No se permite el acceso al registro solicitado.', 'Requested registry access is not allowed.'), categoria: 'PermissionDenied',
    objetivo: D.Registro.nativa(ruta), excepcion: 'SecurityException', id: 'System.Security.SecurityException' });
}
function enUso(c, ruta, id) {
  c.error({ mensaje: c.t(`El proceso no tiene acceso al archivo '${ruta}' porque está siendo utilizado por otro proceso.`,
    `The process cannot access the file '${ruta}' because it is being used by another process.`),
  categoria: 'ReadError', objetivo: ruta, excepcion: 'IOException', id });
}
// Las rutas pedidas, ya resueltas. Las que no existen (sin comodines) dan su error y se saltan.
function rutasPedidas(c, textos, force) {
  const fuera = [];
  for (const texto of textos) {
    if (c.p.LiteralPath !== undefined) {
      const ruta = completa(c, texto);
      if (existe(c, ruta)) fuera.push(ruta); else noEncontrada(c, ruta);
      continue;
    }
    const rutas = expandir(c, texto, force);
    if (!tieneComodin(aTexto(texto)) && !existe(c, rutas[0])) { noEncontrada(c, rutas[0]); continue; }
    fuera.push(...rutas);
  }
  return fuera;
}
// Lo que llega por la tubería: objetos de archivo o clave (su ruta) o textos.
function rutaDe(o) {
  if (o instanceof Obj) return o.ref?.ruta ?? V.propiedad(o, 'FullName') ?? String(V.propiedad(o, 'PSPath') ?? '').replace(/^.*::/, '');
  return aTexto(o);
}
function textosRuta(c, parametro = 'Path') {
  if (c.p.LiteralPath !== undefined) return lista(c.p.LiteralPath);
  if (c.p[parametro] !== undefined) return lista(c.p[parametro]);
  if (c.entrada?.length) return c.entrada.map(rutaDe);
  return ['.'];
}

// --- Objetos que devuelven.
function expandirEntorno(c, texto) {
  return aTexto(texto).replace(/%([^%]+)%/g, (m, n) => c.eq.entorno.get(n.toLowerCase())?.valor ?? m);
}
const valorRegistro = (c, v) => v.tipo === 'ExpandString' ? expandirEntorno(c, v.dato) : v.dato;
function claveRegistro(c, ruta) {
  const k = c.eq.registro.obtener(ruta), nativa = k.ruta;
  const i = nativa.lastIndexOf('\\'), padre = nativa.slice(0, i), nombre = nativa.slice(i + 1);
  const ancho = Math.max(0, ...k.valores.map(v => v.nombre.length));
  const lineas = k.valores.map(v => v.nombre.padEnd(ancho) + ' : ' + aTexto(valorRegistro(c, v)));
  const corta = D.corta(nativa);
  return new Obj('Microsoft.Win32.RegistryKey', { Property: k.valores.map(v => v.nombre), PSPath: 'Microsoft.PowerShell.Core\\Registry::' + nativa,
    PSParentPath: 'Microsoft.PowerShell.Core\\Registry::' + padre, PSChildName: nombre, PSDrive: corta.slice(0, 4),
    PSProvider: 'Microsoft.PowerShell.Core\\Registry', PSIsContainer: true, SubKeyCount: c.eq.registro.hijos(corta).length, View: 'Default',
    ValueCount: k.valores.length, Name: nativa }, { vista: 'claveRegistro', texto: nativa, ref: { ruta: corta, hive: padre, lineas } });
}
function entradaEntorno(c, ruta) {
  const v = c.eq.entorno.get(ruta.slice(5).toLowerCase());
  return new Obj('System.Collections.DictionaryEntry', { Name: v.nombre, Key: v.nombre, Value: v.valor }, { vista: 'entorno', texto: 'System.Collections.DictionaryEntry' });
}
function elemento(c, ruta) {
  const p = D.proveedor(ruta);
  if (p === 'reg') return claveRegistro(c, ruta);
  if (p === 'env') return entradaEntorno(c, ruta);
  return D.info(c.eq.disco, ruta);
}
function propiedadesRegistro(c, ruta, nombres) {
  const k = c.eq.registro.obtener(ruta), nativa = k.ruta, i = nativa.lastIndexOf('\\');
  const valores = nombres ? k.valores.filter(v => nombres.some(n => comodin(n).test(v.nombre))) : k.valores;
  if (!valores.length) return null;
  const props = Object.fromEntries(valores.map(v => [v.nombre, valorRegistro(c, v)]));
  Object.assign(props, { PSPath: 'Microsoft.PowerShell.Core\\Registry::' + nativa, PSParentPath: 'Microsoft.PowerShell.Core\\Registry::' + nativa.slice(0, i),
    PSChildName: nativa.slice(i + 1), PSDrive: D.corta(nativa).slice(0, 4), PSProvider: 'Microsoft.PowerShell.Core\\Registry' });
  return new Obj('System.Management.Automation.PSCustomObject', props, { vista: 'listaCompleta' });
}

// --- Contenido de los archivos: se guarda con \n y Windows lo escribe con CRLF.
function lineasDe(nodo) {
  const texto = nodo.contenido || '';
  if (!texto) return [];
  const l = texto.split('\n');
  if (l[l.length - 1] === '') l.pop();
  return l;
}
function leerArchivo(c, ruta, id) {
  const nodo = c.eq.disco.obtener(ruta);
  if (nodo.tipo === 'carpeta') { denegado(c, ruta, id); return null; }
  if (nodo.bloqueado) { enUso(c, ruta, id); return null; }
  if (!c.eq.permiso(ruta, 'leer')) { denegado(c, ruta, id); return null; }
  return nodo;
}
const CODIFICACIONES = { unicode: 'utf16', utf8: 'utf8bom', ascii: 'ansi', default: 'ansi', oem: 'ansi', utf7: 'ansi', utf32: 'utf16',
  bigendianunicode: 'utf16', string: 'utf16', unknown: 'utf16', byte: 'ansi' };
const VALORES_CODIFICACION = ['Unknown', 'String', 'Unicode', 'Byte', 'BigEndianUnicode', 'UTF8', 'UTF7', 'UTF32', 'Ascii', 'Default', 'Oem', 'BigEndianUTF32'];
function escribir(c, texto, contenido, opciones) {
  try { return D.escribirTexto(c.s, texto, contenido, { ...opciones, c }); } catch (e) {
    if (e instanceof PS.Interprete.ErrorPS) { c.error(e.registro); return null; }
    throw e;
  }
}

// --- Navegar.
definir('Get-Location', { alias: ['gl', 'pwd'], parametros: [['PSProvider', 'lista'], ['PSDrive', 'lista'], ['Stack', 'switch']],
  ejecutar: c => PS.Equipo.automatica('pwd', c.s) });
definir('Set-Location', { alias: ['cd', 'sl', 'chdir'], parametros: [['Path', { pos: 0 }], ['LiteralPath', { alias: ['PSPath'] }], ['PassThru', 'switch']],
  ejecutar(c) {
    const texto = c.p.LiteralPath ?? c.p.Path ?? (c.entrada?.length ? rutaDe(c.entrada[0]) : undefined);
    if (texto === undefined) return [];
    const [ruta] = expandir(c, texto, true);
    if (!ruta || !existe(c, ruta) || !esCarpeta(c, ruta)) {
      c.fallar({ mensaje: c.t(`No se encuentra la ruta de acceso '${ruta ?? completa(c, texto)}' porque no existe.`,
        `Cannot find path '${ruta ?? completa(c, texto)}' because it does not exist.`), categoria: 'ObjectNotFound',
      objetivo: ruta ?? completa(c, texto), excepcion: 'ItemNotFoundException', id: 'PathNotFound' });
    }
    c.s.cwd = D.proveedor(ruta) === 'fs' ? c.eq.disco.clave(ruta) : ruta;
    return c.p.PassThru ? [PS.Equipo.automatica('pwd', c.s)] : [];
  } });

// --- Listar.
function listar(c, ruta, opciones, nivel = 0, relativa = '') {
  const fuera = [];
  const todos = hijos(c, ruta, opciones.force);
  for (const h of todos) {
    const carpeta = esCarpeta(c, h);
    const nombre = D.nombre(h);
    const pasa = (!opciones.filtro || opciones.filtro.test(nombre)) && (!opciones.incluir || opciones.incluir.some(re => re.test(nombre))) &&
      !(opciones.excluir || []).some(re => re.test(nombre)) && !(opciones.soloArchivos && carpeta) && !(opciones.soloCarpetas && !carpeta);
    if (pasa) fuera.push(opciones.nombres ? relativa + nombre : elemento(c, h));
  }
  if (opciones.recurse && (opciones.profundidad === undefined || nivel < opciones.profundidad)) {
    for (const h of todos.filter(x => esCarpeta(c, x))) {
      if (D.proveedor(h) === 'fs' && !c.eq.permiso(h, 'leer')) { denegado(c, h, 'DirUnauthorizedAccessError'); continue; }
      fuera.push(...listar(c, h, opciones, nivel + 1, relativa + D.nombre(h) + '\\'));
    }
  }
  return fuera;
}
definir('Get-ChildItem', { alias: ['gci', 'ls', 'dir'],
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }], ['Filter', { pos: 1 }],
    ['Include', 'lista'], ['Exclude', 'lista'], ['Recurse', { tipo: 'switch', alias: ['s'] }], ['Depth', 'numero'], ['Force', 'switch'],
    ['Name', 'switch'], ['File', 'switch'], ['Directory', { tipo: 'switch', alias: ['ad', 'd'] }], ['Hidden', { tipo: 'switch', alias: ['h'] }]],
  ejecutar(c) {
    const p = c.p, force = p.Force || p.Hidden;
    const opciones = { force, recurse: p.Recurse || p.Depth !== undefined, profundidad: p.Depth, nombres: p.Name,
      filtro: p.Filter ? comodin(p.Filter) : null, incluir: p.Include?.map(x => comodin(aTexto(x))), excluir: p.Exclude?.map(x => comodin(aTexto(x))),
      soloArchivos: p.File, soloCarpetas: p.Directory };
    const fuera = [];
    for (const ruta of rutasPedidas(c, textosRuta(c), force)) {
      if (!esCarpeta(c, ruta)) {
        const nombre = D.nombre(ruta);
        if (!opciones.filtro || opciones.filtro.test(nombre)) fuera.push(p.Name ? nombre : elemento(c, ruta));
        continue;
      }
      if (D.proveedor(ruta) === 'fs' && !c.eq.permiso(ruta, 'leer')) { denegado(c, ruta, 'DirUnauthorizedAccessError'); continue; }
      fuera.push(...listar(c, ruta, opciones));
    }
    return p.Hidden ? fuera.filter(o => !(o instanceof Obj) || /h/.test(V.propiedad(o, 'Mode') ?? '')) : fuera;
  } });
definir('Get-Item', { alias: ['gi'], parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }], ['Force', 'switch']],
  ejecutar: c => rutasPedidas(c, textosRuta(c), c.p.Force).map(r => elemento(c, r)) });
definir('Test-Path', { parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }],
  ['PathType', { tipo: 'conjunto', valores: ['Any', 'Container', 'Leaf'] }], ['IsValid', 'switch']],
  ejecutar(c) {
    return textosRuta(c).map(texto => {
      const rutas = expandir(c, texto, true);
      const hay = rutas.filter(r => existe(c, r));
      if (c.p.IsValid) return true;
      if (!hay.length) return false;
      if (c.p.PathType === 'Container') return hay.some(r => esCarpeta(c, r));
      if (c.p.PathType === 'Leaf') return hay.some(r => !esCarpeta(c, r));
      return true;
    });
  } });

// --- Crear, copiar, mover, renombrar y borrar.
function crearCarpetas(c, ruta) {
  const padre = D.padre(ruta);
  if (padre && !c.eq.disco.existe(padre)) { if (!crearCarpetas(c, padre)) return false; }
  if (c.eq.disco.existe(ruta)) return true;
  if (!c.eq.permiso(padre, 'carpeta')) { denegado(c, ruta, 'CreateDirectoryUnauthorizedAccessError'); return false; }
  c.eq.disco.poner(ruta, { tipo: 'carpeta', fecha: c.eq.reloj, creado: c.eq.reloj });
  return true;
}
function nuevoElemento(c, ruta, tipo, valor) {
  if (D.proveedor(ruta) === 'reg') {
    if (c.eq.registro.existe(ruta) && !c.p.Force) {
      return c.error({ mensaje: c.t(`Ya existe una clave en esta ruta de acceso.`, `A key at this path already exists.`), categoria: 'ResourceExists',
        objetivo: D.Registro.nativa(ruta), excepcion: 'IOException', id: 'System.IO.IOException' });
    }
    if (!c.eq.permiso(ruta, 'escribir')) return registroDenegado(c, ruta);
    const padre = D.padre(ruta);
    if (!c.eq.registro.existe(padre) && !c.p.Force) return noEncontrada(c, padre);
    if (!c.siDebe(c.t('Crear clave', 'New Item'), D.Registro.nativa(ruta))) return null;
    c.eq.registro.crear(ruta);
    return claveRegistro(c, ruta);
  }
  const disco = c.eq.disco, carpeta = /^(directory|dir|d|container)$/i.test(tipo ?? '');
  if (tipo && !carpeta && !/^(file|f|leaf)$/i.test(tipo)) {
    return c.error({ mensaje: c.t('El tipo especificado no es válido.', 'The type is not a known type for the file system. Only "file","directory" or "symboliclink" can be specified.'),
      categoria: 'InvalidArgument', objetivo: ruta, excepcion: 'PSArgumentException', id: 'Argument' });
  }
  if (disco.existe(ruta) && !(c.p.Force && !carpeta)) {
    if (carpeta) {
      return c.error({ mensaje: c.t(`Ya existe un elemento con el nombre especificado: ${ruta}.`, `An item with the specified name ${ruta} already exists.`),
        categoria: 'ResourceExists', objetivo: ruta, excepcion: 'IOException', id: 'DirectoryExist' });
    }
    return c.error({ mensaje: c.t(`El archivo '${ruta}' ya existe.`, `The file '${ruta}' already exists.`), categoria: 'WriteError', objetivo: ruta,
      excepcion: 'IOException', id: 'NewItemIOError' });
  }
  if (!c.siDebe(c.t(carpeta ? 'Crear directorio' : 'Crear archivo', carpeta ? 'Create Directory' : 'Create File'), c.t('Destino: ', 'Destination: ') + ruta)) return null;
  if (carpeta) return crearCarpetas(c, ruta) ? D.info(disco, ruta) : null;
  const padre = D.padre(ruta);
  if (!disco.existe(padre)) {
    if (!c.p.Force) {
      return c.error({ mensaje: c.t(`No se encuentra una parte de la ruta de acceso '${ruta}'.`, `Could not find a part of the path '${ruta}'.`),
        categoria: 'WriteError', objetivo: ruta, excepcion: 'DirectoryNotFoundException', id: 'NewItemIOError' });
    }
    if (!crearCarpetas(c, padre)) return null;
  }
  if (!c.eq.permiso(padre, 'escribir')) return denegado(c, ruta, 'NewItemUnauthorizedAccessError');
  disco.poner(ruta, { tipo: 'archivo', contenido: valor === undefined ? '' : aTexto(valor), codificacion: 'ansi', fecha: c.eq.reloj, creado: c.eq.reloj });
  return D.info(disco, ruta);
}
definir('New-Item', { alias: ['ni'], cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['Name', {}], ['ItemType', { alias: ['Type'] }], ['Value', { tipo: 'valor', tuberia: true }], ['Force', 'switch']],
  ejecutar(c) {
    const bases = c.p.Path ? c.p.Path : ['.'];
    if (c.p.Path === undefined && c.p.Name === undefined) {
      c.fallar({ mensaje: c.t('No se puede procesar el comando porque faltan uno o varios parámetros obligatorios: Path.',
        'Cannot process command because of one or more missing mandatory parameters: Path.'), categoria: 'InvalidArgument',
      excepcion: 'ParameterBindingException', id: 'MissingMandatoryParameter' });
    }
    return bases.map(b => nuevoElemento(c, c.p.Name !== undefined ? D.unir(completa(c, b), c.p.Name) : completa(c, b), c.p.ItemType, c.p.Value ?? c.entrada?.[0]))
      .filter(Boolean);
  } });
definir('mkdir', { alias: ['md'], tipoComando: 'Function', modulo: '', version: '', cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['Name', {}], ['Value', 'valor'], ['Force', 'switch']],
  ejecutar: c => (c.p.Path ?? ['.']).map(b => nuevoElemento(c, c.p.Name !== undefined ? D.unir(completa(c, b), c.p.Name) : completa(c, b), 'Directory')).filter(Boolean) });

function copiarNodo(c, origen, destino, recursivo, mover) {
  const disco = c.eq.disco, nodo = disco.obtener(origen);
  const padre = D.padre(destino);
  if (!c.eq.permiso(padre, nodo.tipo === 'carpeta' ? 'carpeta' : 'escribir')) {
    denegado(c, destino, mover ? 'MoveDirectoryItemUnauthorizedAccessError' : 'CopyFileInfoItemUnauthorizedAccessError');
    return false;
  }
  disco.poner(destino, { ...nodo, fecha: nodo.tipo === 'carpeta' && !mover ? c.eq.reloj : nodo.fecha, acl: mover ? nodo.acl : undefined,
    hereda: mover ? nodo.hereda : undefined, creado: mover ? nodo.creado : c.eq.reloj });
  if (nodo.tipo === 'carpeta' && recursivo) for (const h of disco.hijos(origen)) copiarNodo(c, h, D.unir(destino, D.nombre(h)), true, mover);
  return true;
}
function destinoDe(c, origen, textoDestino) {
  const destino = completa(c, textoDestino);
  return c.eq.disco.obtener(destino)?.tipo === 'carpeta' ? D.unir(c.eq.disco.clave(destino), D.nombre(c.eq.disco.clave(origen))) : destino;
}
definir('Copy-Item', { alias: ['copy', 'cp', 'cpi'], cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }], ['Destination', { pos: 1 }],
    ['Recurse', 'switch'], ['Force', 'switch'], ['PassThru', 'switch'], ['Container', 'switch']],
  ejecutar(c) {
    const fuera = [];
    for (const origen of rutasPedidas(c, textosRuta(c), c.p.Force)) {
      if (D.proveedor(origen) !== 'fs') continue;
      const destino = destinoDe(c, origen, c.p.Destination ?? '.');
      if (destino.toLowerCase() === c.eq.disco.clave(origen).toLowerCase()) {
        c.error({ mensaje: c.t(`No se puede sobrescribir el elemento ${destino} consigo mismo.`, `Cannot overwrite the item ${destino} with itself.`),
          categoria: 'WriteError', objetivo: destino, excepcion: 'IOException', id: 'CopyError' });
        continue;
      }
      if (!c.eq.disco.existe(D.padre(destino))) {
        c.error({ mensaje: c.t(`No se encuentra una parte de la ruta de acceso '${destino}'.`, `Could not find a part of the path '${destino}'.`),
          categoria: 'WriteError', objetivo: destino, excepcion: 'DirectoryNotFoundException', id: 'CopyFileInfoItemIOError' });
        continue;
      }
      if (c.eq.disco.obtener(origen).bloqueado) { enUso(c, origen, 'CopyFileInfoItemIOError'); continue; }
      if (!c.siDebe(c.t('Copiar archivo', 'Copy File'), c.t(`Elemento: ${origen} Destino: ${destino}`, `Item: ${origen} Destination: ${destino}`))) continue;
      if (copiarNodo(c, origen, destino, c.p.Recurse, false) && c.p.PassThru) fuera.push(D.info(c.eq.disco, destino));
    }
    return fuera;
  } });
definir('Move-Item', { alias: ['move', 'mv', 'mi'], cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }], ['Destination', { pos: 1 }],
    ['Force', 'switch'], ['PassThru', 'switch']],
  ejecutar(c) {
    const fuera = [];
    for (const origen of rutasPedidas(c, textosRuta(c), c.p.Force)) {
      if (D.proveedor(origen) !== 'fs') continue;
      const destino = destinoDe(c, origen, c.p.Destination ?? '.');
      if (c.eq.disco.existe(destino) && !c.p.Force) {
        c.error({ mensaje: c.t('No se puede crear un archivo que ya existe.', 'Cannot create a file when that file already exists.'),
          categoria: 'WriteError', objetivo: origen, excepcion: 'IOException', id: 'MoveFileInfoItemIOError' });
        continue;
      }
      if (!c.eq.disco.existe(D.padre(destino))) {
        c.error({ mensaje: c.t(`No se encuentra una parte de la ruta de acceso.`, `Could not find a part of the path.`), categoria: 'WriteError',
          objetivo: origen, excepcion: 'DirectoryNotFoundException', id: 'MoveFileInfoItemIOError' });
        continue;
      }
      if (!c.eq.permiso(origen, 'borrar')) { denegado(c, origen, 'MoveFileInfoItemUnauthorizedAccessError'); continue; }
      if (!c.siDebe(c.t('Mover archivo', 'Move File'), c.t(`Elemento: ${origen} Destino: ${destino}`, `Item: ${origen} Destination: ${destino}`))) continue;
      if (!copiarNodo(c, origen, destino, true, true)) continue;
      c.eq.disco.quitar(origen);
      if (c.p.PassThru) fuera.push(D.info(c.eq.disco, destino));
    }
    return fuera;
  } });
definir('Rename-Item', { alias: ['ren', 'rni'], cambia: true,
  parametros: [['Path', { pos: 0 }], ['LiteralPath', { alias: ['PSPath'] }], ['NewName', { pos: 1, obligatorio: true }], ['Force', 'switch'], ['PassThru', 'switch']],
  ejecutar(c) {
    const [origen] = rutasPedidas(c, textosRuta(c).slice(0, 1), true);
    if (!origen) return [];
    const nuevo = aTexto(c.p.NewName);
    if (/[\\/]/.test(nuevo)) {
      return c.error({ mensaje: c.t('No se puede cambiar el nombre porque el destino especificado representa una ruta de acceso o un dispositivo.',
        'Cannot rename the specified target, because it represents a path or device name.'), categoria: 'InvalidArgument', objetivo: origen,
      excepcion: 'PSArgumentException', id: 'Argument' });
    }
    if (D.proveedor(origen) === 'reg') {
      if (!c.eq.permiso(origen, 'escribir')) return registroDenegado(c, origen);
      const destino = D.unir(D.padre(origen), nuevo), valores = c.eq.registro.obtener(origen).valores;
      c.eq.registro.quitar(origen);
      c.eq.registro.crear(destino);
      for (const v of valores) c.eq.registro.ponerValor(destino, v);
      return c.p.PassThru ? [claveRegistro(c, destino)] : [];
    }
    const destino = D.unir(D.padre(c.eq.disco.clave(origen)), nuevo);
    if (c.eq.disco.existe(destino) && destino.toLowerCase() !== origen.toLowerCase()) {
      return c.error({ mensaje: c.t('No se puede crear un archivo que ya existe.', 'Cannot create a file when that file already exists.'),
        categoria: 'WriteError', objetivo: origen, excepcion: 'IOException', id: 'RenameItemIOError' });
    }
    if (!c.eq.permiso(origen, 'borrar')) return denegado(c, origen, 'RenameItemUnauthorizedAccessError');
    if (!c.siDebe(c.t('Cambiar nombre de archivo', 'Rename File'), c.t(`Elemento: ${origen} Destino: ${destino}`, `Item: ${origen} Destination: ${destino}`))) return [];
    copiarNodo(c, origen, destino, true, true);
    if (origen.toLowerCase() !== destino.toLowerCase()) c.eq.disco.quitar(origen);
    return c.p.PassThru ? [D.info(c.eq.disco, destino)] : [];
  } });
function quitarArchivo(c, ruta) {
  const disco = c.eq.disco, nodo = disco.obtener(ruta), carpeta = nodo.tipo === 'carpeta';
  const fallo = (mensaje, excepcion, id, categoria = 'WriteError') => c.error({ mensaje: c.t('No se puede quitar el elemento ', 'Cannot remove item ') + ruta + ': ' + mensaje,
    categoria, objetivo: ruta, excepcion, id });
  if (nodo.bloqueado) {
    return fallo(c.t(`El proceso no tiene acceso al archivo '${ruta}' porque está siendo utilizado por otro proceso.`,
      `The process cannot access the file '${ruta}' because it is being used by another process.`), 'IOException', 'RemoveFileSystemItemIOError');
  }
  if (!c.eq.permiso(ruta, 'borrar')) {
    return fallo(c.t(`Acceso denegado a la ruta de acceso '${ruta}'.`, `Access to the path '${ruta}' is denied.`), 'UnauthorizedAccessException',
      'RemoveFileSystemItemUnAuthorizedAccess', 'PermissionDenied');
  }
  if ((nodo.soloLectura || nodo.oculto) && !carpeta && !c.p.Force) {
    return fallo(c.t('No tiene suficientes permisos de acceso para realizar esta operación.', 'You do not have sufficient access rights to perform this operation.'),
      'IOException', 'RemoveFileSystemItemIOError', 'PermissionDenied');
  }
  if (carpeta && disco.hijos(ruta).length && !c.p.Recurse) {
    const seguro = c.confirmar(c.t(`El elemento situado en ${ruta} tiene elementos secundarios y no se especificó el parámetro Recurse. Si continúa, se quitarán todos los secundarios junto con el elemento. ¿Está seguro de que desea continuar?`,
      `The item at ${ruta} has children and the Recurse parameter was not specified. If you continue, all children will be removed with the item. Are you sure you want to continue?`));
    if (!seguro) return null;
  }
  const bloqueado = disco.descendientes(ruta).find(h => disco.obtener(h)?.bloqueado);
  if (bloqueado) return quitarArchivo(c, bloqueado);
  if (!c.siDebe(c.t(carpeta ? 'Quitar directorio' : 'Quitar archivo', carpeta ? 'Remove Directory' : 'Remove File'), ruta)) return null;
  disco.quitar(ruta);
  return null;
}
definir('Remove-Item', { alias: ['del', 'rm', 'rmdir', 'rd', 'erase', 'ri'], cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }], ['Recurse', { tipo: 'switch', alias: ['r'] }],
    ['Force', 'switch'], ['Include', 'lista'], ['Exclude', 'lista'], ['Filter', {}]],
  ejecutar(c) {
    for (const ruta of rutasPedidas(c, textosRuta(c), c.p.Force)) {
      const nombre = D.nombre(ruta);
      if (c.p.Filter && !comodin(c.p.Filter).test(nombre)) continue;
      if (c.p.Include && !c.p.Include.some(x => comodin(aTexto(x)).test(nombre))) continue;
      if (c.p.Exclude && c.p.Exclude.some(x => comodin(aTexto(x)).test(nombre))) continue;
      const proveedor = D.proveedor(ruta);
      if (proveedor === 'reg') {
        if (!c.eq.permiso(ruta, 'escribir')) { registroDenegado(c, ruta); continue; }
        if (c.eq.registro.hijos(ruta).length && !c.p.Recurse && !c.confirmar(c.t(`El elemento situado en ${ruta} tiene elementos secundarios y no se especificó el parámetro Recurse. Si continúa, se quitarán todos los secundarios junto con el elemento. ¿Está seguro de que desea continuar?`,
          `The item at ${ruta} has children and the Recurse parameter was not specified. If you continue, all children will be removed with the item. Are you sure you want to continue?`))) continue;
        if (c.siDebe(c.t('Quitar clave', 'Remove Key'), D.Registro.nativa(ruta))) c.eq.registro.quitar(ruta);
      } else if (proveedor === 'env') c.eq.entorno.delete(ruta.slice(5).toLowerCase());
      else quitarArchivo(c, ruta);
    }
    return [];
  } });

// --- Leer y escribir.
definir('Get-Content', { alias: ['gc', 'cat', 'type'],
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }],
    ['TotalCount', { tipo: 'numero', alias: ['First', 'Head'] }], ['Tail', { tipo: 'numero', alias: ['Last'] }], ['Raw', 'switch'],
    ['Encoding', { tipo: 'conjunto', valores: VALORES_CODIFICACION }], ['Force', 'switch'], ['ReadCount', 'numero']],
  ejecutar(c) {
    const fuera = [];
    for (const ruta of rutasPedidas(c, textosRuta(c), true)) {
      if (D.proveedor(ruta) === 'env') { fuera.push(c.eq.entorno.get(ruta.slice(5).toLowerCase()).valor); continue; }
      if (D.proveedor(ruta) !== 'fs') continue;
      const nodo = leerArchivo(c, ruta, 'GetContentReaderUnauthorizedAccessError');
      if (!nodo) continue;
      if (c.p.Raw) { if (nodo.contenido) fuera.push(nodo.contenido.replace(/\n/g, '\r\n')); continue; }
      let lineas = lineasDe(nodo);
      if (c.p.TotalCount !== undefined && c.p.TotalCount >= 0) lineas = lineas.slice(0, c.p.TotalCount);
      if (c.p.Tail !== undefined) lineas = c.p.Tail > 0 ? lineas.slice(-c.p.Tail) : [];
      fuera.push(...lineas);
    }
    return fuera;
  } });
function textoValores(valores, sinSalto) {
  const lineas = lista(valores).map(v => aTexto(v));
  return sinSalto ? lineas.join('') : lineas.map(l => l + '\n').join('');
}
function ponerContenido(c, anexar) {
  const valores = c.p.Value !== undefined ? c.p.Value : c.entrada ?? [];
  const contenido = textoValores(valores, c.p.NoNewline);
  for (const texto of textosRuta(c)) {
    const rutas = tieneComodin(aTexto(texto)) ? expandir(c, texto, false) : [completa(c, texto)];
    for (const ruta of rutas) {
      const previo = c.eq.disco.obtener(ruta);
      if (previo?.bloqueado) { enUso(c, ruta, 'GetContentWriterIOError'); continue; }
      // Un archivo de solo lectura no se puede cambiar, salvo con -Force.
      if (previo && ((previo.soloLectura && !c.p.Force) || !c.eq.permiso(ruta, 'escribir'))) {
        denegado(c, ruta, 'GetContentWriterUnauthorizedAccessError');
        continue;
      }
      const accion = anexar ? c.t('Agregar contenido', 'Add Content') : c.t('Establecer contenido', 'Set Content');
      if (!c.siDebe(accion, c.t('Ruta de acceso: ', 'Path: ') + ruta)) continue;
      const codificacion = c.p.Encoding ? CODIFICACIONES[c.p.Encoding.toLowerCase()] : undefined;
      escribir(c, ruta, contenido, { anexar, codificacion: codificacion ?? 'ansi', forzar: Boolean(c.p.Force) });
    }
  }
  return [];
}
const CONTENIDO = [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }],
  ['Value', { tipo: 'listaValores', pos: 1, tuberia: true }], ['Encoding', { tipo: 'conjunto', valores: VALORES_CODIFICACION }],
  ['NoNewline', 'switch'], ['Force', 'switch'], ['PassThru', 'switch']];
definir('Set-Content', { alias: ['sc'], cambia: true, parametros: CONTENIDO, ejecutar: c => ponerContenido(c, false) });
definir('Add-Content', { alias: ['ac'], cambia: true, parametros: CONTENIDO, ejecutar: c => ponerContenido(c, true) });
definir('Clear-Content', { alias: ['clc'], cambia: true, parametros: [['Path', { tipo: 'lista', pos: 0 }]],
  ejecutar(c) {
    for (const ruta of rutasPedidas(c, textosRuta(c), false)) escribir(c, ruta, '', { codificacion: c.eq.disco.obtener(ruta).codificacion });
    return [];
  } });
definir('Out-File', { modulo: 'Microsoft.PowerShell.Utility', cambia: true,
  parametros: [['FilePath', { pos: 0, alias: ['Path'], obligatorio: true }], ['Encoding', { tipo: 'conjunto', pos: 1, valores: VALORES_CODIFICACION }],
    ['Append', 'switch'], ['Force', 'switch'], ['NoClobber', { tipo: 'switch', alias: ['NoOverwrite'] }], ['Width', 'numero'],
    ['NoNewline', 'switch'], ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    const objetos = c.p.InputObject !== undefined ? lista(c.p.InputObject) : c.entrada ?? [];
    const ruta = completa(c, c.p.FilePath);
    if (c.p.NoClobber && c.eq.disco.existe(ruta)) {
      return c.error({ mensaje: c.t(`El archivo '${ruta}' ya existe.`, `The file '${ruta}' already exists.`), categoria: 'ResourceExists',
        objetivo: ruta, excepcion: 'IOException', id: 'NoClobber' });
    }
    const codificacion = c.p.Encoding ? CODIFICACIONES[c.p.Encoding.toLowerCase()] : 'utf16';
    const texto = objetos.every(o => typeof o === 'string') ? textoValores(objetos, c.p.NoNewline) : c.formatear(objetos);
    if (c.siDebe('Output to File', ruta)) escribir(c, ruta, texto, { anexar: c.p.Append, codificacion });
    return [];
  } });

// --- Huella de un archivo (SHA-256).
const K = Uint32Array.from([0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01,
  0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa,
  0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138,
  0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624,
  0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f,
  0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]);
function sha256(bytes) {
  const largo = bytes.length, bloques = Math.ceil((largo + 9) / 64) * 64, m = new Uint8Array(bloques);
  m.set(bytes);
  m[largo] = 0x80;
  const bits = largo * 8;
  new DataView(m.buffer).setUint32(bloques - 4, bits >>> 0);
  new DataView(m.buffer).setUint32(bloques - 8, Math.floor(bits / 2 ** 32));
  const h = Uint32Array.from([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const w = new Uint32Array(64), rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < bloques; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = new DataView(m.buffer).getUint32(i + j * 4);
    for (let j = 16; j < 64; j++) {
      const s0 = rot(w[j - 15], 7) ^ rot(w[j - 15], 18) ^ (w[j - 15] >>> 3), s1 = rot(w[j - 2], 17) ^ rot(w[j - 2], 19) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    let [a, b, cc, d, e, f, g, hh] = h;
    for (let j = 0; j < 64; j++) {
      const t1 = (hh + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[j] + w[j]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & cc) ^ (b & cc))) | 0;
      [hh, g, f, e, d, cc, b, a] = [g, f, e, (d + t1) | 0, cc, b, a, (t1 + t2) | 0];
    }
    [a, b, cc, d, e, f, g, hh].forEach((x, k) => { h[k] = (h[k] + x) | 0; });
  }
  return [...h].map(x => (x >>> 0).toString(16).padStart(8, '0')).join('').toUpperCase();
}
function bytesDe(ruta, nodo) {
  if (nodo.binario) return new TextEncoder().encode(nodo.contenido + ruta.toLowerCase() + nodo.tam);
  const texto = (nodo.contenido || '').replace(/\n/g, '\r\n');
  if (nodo.codificacion === 'utf16') {
    const b = new Uint8Array(2 + texto.length * 2);
    b[0] = 0xff; b[1] = 0xfe;
    for (let i = 0; i < texto.length; i++) { b[2 + i * 2] = texto.charCodeAt(i) & 0xff; b[3 + i * 2] = texto.charCodeAt(i) >> 8; }
    return b;
  }
  if (nodo.codificacion === 'ansi') return Uint8Array.from(texto, ch => ch.charCodeAt(0) & 0xff);
  const utf8 = new TextEncoder().encode(texto);
  return nodo.codificacion === 'utf8bom' ? Uint8Array.from([0xef, 0xbb, 0xbf, ...utf8]) : utf8;
}
definir('Get-FileHash', { modulo: 'Microsoft.PowerShell.Utility', clase: 'Microsoft.PowerShell.Commands.GetFileHashCommand',
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }],
    ['Algorithm', { tipo: 'conjunto', valores: ['SHA1', 'SHA256', 'SHA384', 'SHA512', 'MACTripleDES', 'MD5', 'RIPEMD160'] }]],
  ejecutar(c) {
    const algoritmo = c.p.Algorithm ?? 'SHA256';
    if (algoritmo !== 'SHA256') {
      return c.error({ mensaje: c.t(`Este simulador solo calcula SHA256.`, `This simulator only computes SHA256.`), categoria: 'NotImplemented',
        objetivo: algoritmo, excepcion: 'NotSupportedException', id: 'UnsupportedHashAlgorithm' });
    }
    return rutasPedidas(c, textosRuta(c), true).flatMap(ruta => {
      const nodo = leerArchivo(c, ruta, 'FileReadError');
      if (!nodo) return [];
      return [new Obj('Microsoft.Powershell.Utility.FileHash', { Algorithm: 'SHA256', Hash: sha256(bytesDe(ruta, nodo)), Path: c.eq.disco.clave(ruta) },
        { vista: 'hash' })];
    });
  } });

// --- Valores del registro.
function claveEscribible(c, ruta) {
  if (!existe(c, ruta)) { noEncontrada(c, ruta); return false; }
  if (!c.eq.permiso(ruta, 'escribir')) { registroDenegado(c, ruta); return false; }
  return true;
}
const TIPOS_REGISTRO = ['String', 'ExpandString', 'Binary', 'DWord', 'MultiString', 'QWord', 'Unknown'];
definir('Get-ItemProperty', { alias: ['gp'], parametros: [['Path', { tipo: 'lista', pos: 0 }], ['LiteralPath', { tipo: 'lista', alias: ['PSPath'] }],
  ['Name', { tipo: 'lista', pos: 1 }]],
  ejecutar(c) {
    return rutasPedidas(c, textosRuta(c), true).flatMap(ruta => {
      if (D.proveedor(ruta) !== 'reg') {
        const info = D.info(c.eq.disco, ruta);
        return [c.p.Name ? new Obj('System.Management.Automation.PSCustomObject',
          Object.fromEntries(c.p.Name.map(n => [n, V.propiedad(info, n)])), {}) : info];
      }
      const o = propiedadesRegistro(c, ruta, c.p.Name?.map(aTexto));
      if (!o && c.p.Name) {
        c.error({ mensaje: c.t(`La propiedad ${c.p.Name[0]} no existe en la ruta de acceso ${D.Registro.nativa(ruta)}.`,
          `Property ${c.p.Name[0]} does not exist at path ${D.Registro.nativa(ruta)}.`), categoria: 'InvalidArgument', objetivo: c.p.Name[0],
        excepcion: 'PSArgumentException', id: 'System.Management.Automation.PSArgumentException' });
      }
      return o ? [o] : [];
    });
  } });
definir('Get-ItemPropertyValue', { alias: ['gpv'], parametros: [['Path', { tipo: 'lista', pos: 0 }], ['Name', { tipo: 'lista', pos: 1, obligatorio: true }]],
  ejecutar(c) {
    return rutasPedidas(c, textosRuta(c), true).flatMap(ruta => c.p.Name.flatMap(n => {
      const v = c.eq.registro.obtener(ruta)?.valores.find(x => x.nombre.toLowerCase() === aTexto(n).toLowerCase());
      if (v) return [valorRegistro(c, v)];
      c.error({ mensaje: c.t(`La propiedad ${n} no existe en la ruta de acceso ${D.Registro.nativa(ruta)}.`, `Property ${n} does not exist at path ${D.Registro.nativa(ruta)}.`),
        categoria: 'InvalidArgument', objetivo: n, excepcion: 'PSArgumentException', id: 'System.Management.Automation.PSArgumentException' });
      return [];
    }));
  } });
function datoRegistro(valor, tipo) {
  if (tipo === 'DWord' || tipo === 'QWord') return V.aNumero(valor);
  if (tipo === 'MultiString') return lista(valor).map(aTexto);
  return aTexto(valor);
}
definir('New-ItemProperty', { cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['Name', { pos: 1, obligatorio: true }], ['PropertyType', { tipo: 'conjunto', alias: ['Type'], valores: TIPOS_REGISTRO }],
    ['Value', { tipo: 'valor' }], ['Force', 'switch']],
  ejecutar(c) {
    return rutasPedidas(c, textosRuta(c), true).flatMap(ruta => {
      if (!claveEscribible(c, ruta)) return [];
      const ya = c.eq.registro.obtener(ruta).valores.find(v => v.nombre.toLowerCase() === c.p.Name.toLowerCase());
      if (ya && !c.p.Force) {
        c.error({ mensaje: c.t(`La propiedad ${c.p.Name} ya existe.`, `The property already exists.`), categoria: 'ResourceExists',
          objetivo: D.Registro.nativa(ruta), excepcion: 'IOException', id: 'System.IO.IOException' });
        return [];
      }
      if (!c.siDebe(c.t('Nueva propiedad', 'New Property'), c.t(`Elemento: ${D.Registro.nativa(ruta)} Propiedad: ${c.p.Name}`,
        `Item: ${D.Registro.nativa(ruta)} Property: ${c.p.Name}`))) return [];
      const tipo = c.p.PropertyType ?? 'String';
      c.eq.registro.ponerValor(ruta, { nombre: c.p.Name, dato: datoRegistro(c.p.Value ?? '', tipo), tipo });
      return [propiedadesRegistro(c, ruta, [c.p.Name.replace(/[*?[]/g, '`$&')])];
    });
  } });
definir('Set-ItemProperty', { alias: ['sp'], cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['Name', { pos: 1 }], ['Value', { tipo: 'valor', pos: 2 }], ['Type', { tipo: 'conjunto', valores: TIPOS_REGISTRO }],
    ['PassThru', 'switch'], ['Force', 'switch']],
  ejecutar(c) {
    return rutasPedidas(c, textosRuta(c), true).flatMap(ruta => {
      if (D.proveedor(ruta) === 'fs') {
        if (aTexto(c.p.Name).toLowerCase() === 'isreadonly') c.eq.disco.cambiar(ruta, { soloLectura: V.aBool(c.p.Value) });
        return [];
      }
      if (!claveEscribible(c, ruta)) return [];
      const previo = c.eq.registro.obtener(ruta).valores.find(v => v.nombre.toLowerCase() === aTexto(c.p.Name).toLowerCase());
      const tipo = c.p.Type ?? previo?.tipo ?? (typeof c.p.Value === 'number' ? 'DWord' : 'String');
      if (!c.siDebe(c.t('Establecer propiedad', 'Set Property'), c.t(`Elemento: ${D.Registro.nativa(ruta)} Propiedad: ${c.p.Name}`,
        `Item: ${D.Registro.nativa(ruta)} Property: ${c.p.Name}`))) return [];
      c.eq.registro.ponerValor(ruta, { nombre: previo?.nombre ?? c.p.Name, dato: datoRegistro(c.p.Value ?? '', tipo), tipo });
      return c.p.PassThru ? [propiedadesRegistro(c, ruta, [c.p.Name])] : [];
    });
  } });
definir('Remove-ItemProperty', { alias: ['rp'], cambia: true,
  parametros: [['Path', { tipo: 'lista', pos: 0 }], ['Name', { tipo: 'lista', pos: 1, obligatorio: true }], ['Force', 'switch']],
  ejecutar(c) {
    for (const ruta of rutasPedidas(c, textosRuta(c), true)) {
      if (!claveEscribible(c, ruta)) continue;
      for (const n of c.p.Name.map(aTexto)) {
        const valores = c.eq.registro.obtener(ruta).valores.filter(v => comodin(n).test(v.nombre));
        if (!valores.length && !tieneComodin(n)) {
          c.error({ mensaje: c.t(`La propiedad ${n} no existe en la ruta de acceso ${D.Registro.nativa(ruta)}.`, `Property ${n} does not exist at path ${D.Registro.nativa(ruta)}.`),
            categoria: 'InvalidArgument', objetivo: n, excepcion: 'PSArgumentException', id: 'System.Management.Automation.PSArgumentException' });
          continue;
        }
        for (const v of valores) {
          if (c.siDebe(c.t('Quitar propiedad', 'Remove Property'), c.t(`Elemento: ${D.Registro.nativa(ruta)} Propiedad: ${v.nombre}`,
            `Item: ${D.Registro.nativa(ruta)} Property: ${v.nombre}`))) c.eq.registro.quitarValor(ruta, v.nombre);
        }
      }
    }
    return [];
  } });

PS.Archivos = { completa, expandir, existe, elemento, claveRegistro, rutasPedidas, lineasDe, sha256 };
if (typeof module !== 'undefined') module.exports = PS.Archivos;
})(globalThis.CR = globalThis.CR || {});
