(function (CR) {
'use strict';
// PowerShell simulado: cómo se ven los objetos en la consola (Out-Default), con las vistas de Windows PowerShell 5.1.
// Tablas: una línea en blanco antes y dos después. Listas: dos antes y tres después. Consola de 120 columnas.
const PS = CR.PS = CR.PS || {};
const V = PS.Valores || (typeof module !== 'undefined' ? require('./valores') : null);
const { Obj, Tabla, Fecha, aTexto, aTextoCultura, fechas, numeroTexto, formatoValor } = V;
const ANCHO = 120;

function celda(v, idioma, lista = false) {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return '{' + v.slice(0, 4).map(x => celda(x, idioma)).join(', ') + (v.length > 4 ? '...' : '') + '}';
  if (typeof v === 'number') return numeroTexto(v, idioma);
  if (v instanceof Fecha) return fechas.general(v, idioma);
  const texto = aTexto(v);
  if (lista || !texto.includes('\n')) return texto;
  return texto.split('\n')[0] + '...';
}
// columnas: [{ titulo, ancho?, derecha? }]; filas: textos ya preparados.
function tabla(columnas, filas) {
  const anchos = columnas.map((c, k) => c.ancho ?? Math.max(c.titulo.length, ...filas.map(f => f[k].length)));
  const inicios = [];
  let x = 0;
  for (const w of anchos) { inicios.push(x); x += w + 1; }
  const visibles = Math.max(1, inicios.filter(i => i < ANCHO).length);
  const linea = celdas => celdas.slice(0, visibles).map((t, k) => {
    const c = columnas[k], ultima = k === visibles - 1;
    const w = ultima && c.ancho === undefined ? ANCHO - inicios[k] : Math.min(anchos[k], ANCHO - inicios[k]);
    if (t.length > w) t = t.slice(0, Math.max(0, w - 3)) + '...';
    if (ultima && !c.derecha) return t;
    return c.derecha ? t.padStart(Math.min(anchos[k], w)) : t.padEnd(anchos[k]);
  }).join(' ').trimEnd();
  const lineas = [linea(columnas.map(c => c.titulo)), linea(columnas.map(c => '-'.repeat(c.titulo.length))), ...filas.map(linea)];
  return '\n' + lineas.join('\n') + '\n\n\n';
}
// Tabla automática: anchos a la medida y números a la derecha.
function tablaAuto(objetos, campos, idioma) {
  const filas = objetos.map(o => campos.map(c => celda(valorCampo(o, c), idioma)));
  const columnas = campos.map((c, k) => ({ titulo: tituloCampo(c),
    derecha: objetos.length > 0 && objetos.every(o => typeof valorCampo(o, c) === 'number' || filas[objetos.indexOf(o)][k] === '') &&
      objetos.some(o => typeof valorCampo(o, c) === 'number') }));
  return tabla(columnas, filas);
}
const tituloCampo = c => typeof c === 'string' ? c : c.titulo;
function valorCampo(o, c) {
  if (typeof c !== 'string') return c.valor(o);
  if (o instanceof Obj) return V.propiedad(o, c) ?? null;
  return V.miembro(o, c);
}
function listaObjeto(o, campos, idioma) {
  const titulos = campos.map(tituloCampo);
  const w = Math.max(...titulos.map(t => t.length));
  return campos.map((c, k) => {
    const texto = celda(valorCampo(o, c), idioma, true);
    const [primera, ...resto] = texto.split('\n');
    return (titulos[k].padEnd(w) + ' : ' + primera).trimEnd() + resto.map(r => '\n' + ' '.repeat(w + 3) + r).join('');
  }).join('\n');
}
function lista(objetos, campos, idioma) {
  return '\n\n' + objetos.map(o => listaObjeto(o, campos(o), idioma)).join('\n\n') + '\n\n\n\n';
}
const todos = o => o instanceof Obj ? Object.keys(o.props) : [];
// Agrupa objetos seguidos con la misma cabecera («Directorio:», «ProviderName:»…).
function agrupado(objetos, cabecera, pintar) {
  let texto = '', i = 0;
  while (i < objetos.length) {
    const titulo = cabecera(objetos[i]);
    let j = i + 1;
    while (j < objetos.length && cabecera(objetos[j]) === titulo) j++;
    texto += '\n\n' + titulo + '\n\n' + pintar(objetos.slice(i, j));
    i = j;
  }
  return texto;
}
const p = (o, n) => V.propiedad(o, n);
const kb = n => String(Math.trunc((n || 0) / 1024));

const VISTAS = {
  archivo: {
    pintar(objetos, idioma) {
      return agrupado(objetos, o => (idioma === 'en' ? '    Directory: ' : '    Directorio: ') + o.ref.padre, grupo =>
        tabla([{ titulo: 'Mode', ancho: 6 }, { titulo: 'LastWriteTime', ancho: 27, derecha: true },
          { titulo: 'Length', ancho: 14, derecha: true }, { titulo: 'Name' }],
        grupo.map(o => {
          const f = p(o, 'LastWriteTime');
          return [p(o, 'Mode'), fechas.corta(f, idioma).padStart(10) + '  ' + fechas.horaCorta(f, idioma).padStart(8),
            p(o, 'PSIsContainer') ? '' : String(p(o, 'Length')), p(o, 'Name')];
        })));
    },
    lista: ['Name', 'Length', 'CreationTime', 'LastWriteTime', 'LastAccessTime', 'Mode']
  },
  proceso: {
    columnas: [{ titulo: 'Handles', ancho: 7, derecha: true, v: o => String(p(o, 'Handles')) },
      { titulo: 'NPM(K)', ancho: 7, derecha: true, v: o => kb(p(o, 'NPM')) },
      { titulo: 'PM(K)', ancho: 8, derecha: true, v: o => kb(p(o, 'PM')) },
      { titulo: 'WS(K)', ancho: 10, derecha: true, v: o => kb(p(o, 'WS')) },
      { titulo: 'CPU(s)', ancho: 10, derecha: true, v: (o, i) => p(o, 'CPU') === null ? '' : formatoValor(p(o, 'CPU'), 'N2', i) },
      { titulo: 'Id', ancho: 6, derecha: true, v: o => String(p(o, 'Id')) },
      { titulo: 'SI', ancho: 3, derecha: true, v: o => String(p(o, 'SI')) },
      { titulo: 'ProcessName', v: o => p(o, 'ProcessName') }],
    lista: ['Id', 'Handles', 'CPU', 'SI', 'Name']
  },
  procesoUsuario: {
    columnas: [{ titulo: 'Handles', ancho: 7, derecha: true, v: o => String(p(o, 'Handles')) },
      { titulo: 'WS(K)', ancho: 10, derecha: true, v: o => kb(p(o, 'WS')) },
      { titulo: 'CPU(s)', ancho: 8, derecha: true, v: (o, i) => p(o, 'CPU') === null ? '' : formatoValor(p(o, 'CPU'), 'N2', i) },
      { titulo: 'Id', ancho: 6, derecha: true, v: o => String(p(o, 'Id')) },
      { titulo: 'UserName', ancho: 30, v: o => p(o, 'UserName') ?? '' }, { titulo: 'ProcessName', v: o => p(o, 'ProcessName') }],
    lista: ['Id', 'Handles', 'CPU', 'SI', 'Name', 'UserName']
  },
  servicio: {
    columnas: [{ titulo: 'Status', ancho: 8, v: o => p(o, 'Status') }, { titulo: 'Name', ancho: 18, v: o => p(o, 'Name') },
      { titulo: 'DisplayName', ancho: 38, v: o => p(o, 'DisplayName') }],
    lista: ['Name', 'DisplayName', 'Status', 'DependentServices', 'ServicesDependedOn', 'CanPauseAndContinue',
      'CanShutdown', 'CanStop', 'ServiceType']
  },
  evento: {
    pintar(objetos, idioma) {
      return agrupado(objetos, o => '   ProviderName: ' + p(o, 'ProviderName'), grupo => tabla(
        [{ titulo: 'TimeCreated', ancho: 24 }, { titulo: 'Id', ancho: 10, derecha: true },
          { titulo: 'LevelDisplayName', ancho: 16 }, { titulo: 'Message' }],
        grupo.map(o => [fechas.general(p(o, 'TimeCreated'), idioma), String(p(o, 'Id')), p(o, 'LevelDisplayName'),
          celda(p(o, 'Message'), idioma)])));
    },
    lista: ['TimeCreated', 'ProviderName', 'Id', 'Message']
  },
  comando: {
    columnas: [{ titulo: 'CommandType', ancho: 15, v: o => p(o, 'CommandType') },
      { titulo: 'Name', ancho: 50, v: o => p(o, 'CommandType') === 'Alias' ? p(o, 'DisplayName') : p(o, 'Name') },
      { titulo: 'Version', ancho: 10, v: o => p(o, 'Version') ?? '' }, { titulo: 'Source', v: o => p(o, 'Source') ?? '' }]
  },
  grupoObjetos: {
    columnas: [{ titulo: 'Count', ancho: 5, derecha: true, v: o => String(p(o, 'Count')) },
      { titulo: 'Name', ancho: 25, v: o => aTexto(p(o, 'Name')) }, { titulo: 'Group', v: (o, i) => celda(p(o, 'Group'), i) }]
  },
  grupoSinElementos: {
    columnas: [{ titulo: 'Count', ancho: 5, derecha: true, v: o => String(p(o, 'Count')) }, { titulo: 'Name', v: o => aTexto(p(o, 'Name')) }]
  },
  medida: { lista: ['Count', 'Average', 'Sum', 'Maximum', 'Minimum', 'Property'], soloLista: true },
  medidaTexto: { auto: ['Lines', 'Words', 'Characters', 'Property'] },
  usuario: { auto: ['Name', 'Enabled', 'Description'] },
  grupo: { auto: ['Name', 'Description'] },
  miembroGrupo: { auto: ['ObjectClass', 'Name', 'PrincipalSource'] },
  hotfix: {
    columnas: [{ titulo: 'Source', ancho: 13, v: o => p(o, 'Source') }, { titulo: 'Description', ancho: 16, v: o => p(o, 'Description') },
      { titulo: 'HotFixID', ancho: 13, v: o => p(o, 'HotFixID') }, { titulo: 'InstalledBy', ancho: 20, v: o => p(o, 'InstalledBy') },
      { titulo: 'InstalledOn', v: (o, i) => celda(p(o, 'InstalledOn'), i) }]
  },
  tcp: {
    columnas: [{ titulo: 'LocalAddress', ancho: 35, v: o => p(o, 'LocalAddress') }, { titulo: 'LocalPort', ancho: 9, v: o => String(p(o, 'LocalPort')) },
      { titulo: 'RemoteAddress', ancho: 35, v: o => p(o, 'RemoteAddress') }, { titulo: 'RemotePort', ancho: 10, v: o => String(p(o, 'RemotePort')) },
      { titulo: 'State', ancho: 11, v: o => p(o, 'State') }, { titulo: 'AppliedSetting', ancho: 14, v: () => '' },
      { titulo: 'OwningProcess', ancho: 13, v: o => String(p(o, 'OwningProcess')) }]
  },
  ping: {
    columnas: [{ titulo: 'Source', ancho: 13, v: o => p(o, 'Source') }, { titulo: 'Destination', ancho: 15, v: o => p(o, 'Destination') },
      { titulo: 'IPV4Address', ancho: 16, v: o => p(o, 'IPV4Address') }, { titulo: 'IPV6Address', ancho: 40, v: o => p(o, 'IPV6Address') },
      { titulo: 'Bytes', ancho: 8, v: o => String(p(o, 'Bytes')) }, { titulo: 'Time(ms)', ancho: 9, v: o => String(p(o, 'Time(ms)')) }]
  },
  registro: {
    columnas: [{ titulo: 'LogMode', ancho: 9, v: o => p(o, 'LogMode') },
      { titulo: 'MaximumSizeInBytes', ancho: 18, derecha: true, v: o => String(p(o, 'MaximumSizeInBytes')) },
      { titulo: 'RecordCount', ancho: 11, derecha: true, v: o => String(p(o, 'RecordCount')) }, { titulo: 'LogName', v: o => p(o, 'LogName') }]
  },
  claveRegistro: {
    pintar(objetos) {
      return agrupado(objetos, o => '    Hive: ' + o.ref.hive, grupo => {
        const filas = grupo.map(o => [p(o, 'PSChildName'), o.ref.lineas]);
        const cuerpo = filas.map(([nombre, props]) => {
          const [primera = '', ...resto] = props;
          return (nombre.padEnd(30) + ' ' + primera).trimEnd() + resto.map(r => '\n' + ' '.repeat(31) + r).join('');
        });
        return '\nName                           Property\n----                           --------\n' + cuerpo.join('\n') + '\n\n\n';
      });
    }
  },
  version: {
    columnas: ['Major', 'Minor', 'Build', 'Revision'].map((titulo, k) => ({ titulo, ancho: k === 3 ? 8 : 6, v: o => String(p(o, titulo) ?? '') }))
  },
  ruta: { auto: ['Path'] },
  politica: { columnas: [{ titulo: 'Scope', ancho: 13, derecha: true, v: o => p(o, 'Scope') },
    { titulo: 'ExecutionPolicy', ancho: 15, derecha: true, v: o => p(o, 'ExecutionPolicy') }] },
  entorno: { columnas: [{ titulo: 'Name', ancho: 30, v: o => p(o, 'Name') }, { titulo: 'Value', v: o => aTexto(p(o, 'Value')) }] },
  hash: {
    columnas: [{ titulo: 'Algorithm', ancho: 15, v: o => p(o, 'Algorithm') }, { titulo: 'Hash', ancho: 70, v: o => p(o, 'Hash') },
      { titulo: 'Path', v: o => p(o, 'Path') }]
  },
  miembro: {
    pintar(objetos, idioma) {
      return agrupado(objetos, o => '   TypeName: ' + p(o, 'TypeName'), grupo => tablaAuto(grupo, ['Name', 'MemberType', 'Definition'], idioma));
    }
  }
};
const vistaDe = o => o instanceof Obj ? VISTAS[o.vista] : undefined;

function pintarBloque(objetos, s) {
  const o = objetos[0], idioma = s.idioma;
  if (o instanceof Tabla) {
    return tabla([{ titulo: 'Name', ancho: 30 }, { titulo: 'Value' }],
      objetos.flatMap(t => t.entradas().map(e => [aTexto(e.clave), celda(e.valor, idioma)])));
  }
  if (o instanceof Fecha) return objetos.map(f => '\n' + fechas.larga(f, idioma) + ' ' + fechas.hora(f, idioma) + '\n\n\n').join('');
  if (o.vista === 'texto') return objetos.map(x => x.texto).join('');
  if (o.vista === 'coincidencia') return '\n' + objetos.map(x => x.texto).join('\n') + '\n\n\n';
  const vista = vistaDe(o);
  if (vista?.pintar) return vista.pintar(objetos, idioma);
  if (vista?.columnas) return tabla(vista.columnas, objetos.map(x => vista.columnas.map(c => c.v(x, idioma) ?? '')));
  if (vista?.auto) return tablaAuto(objetos, vista.auto, idioma);
  if (vista?.lista) return lista(objetos, () => vista.lista, idioma);
  const campos = todos(o);
  if (o.vista === 'listaCompleta' || campos.length > 4) return lista(objetos, todos, idioma);
  return tablaAuto(objetos, campos, idioma);
}
const forma = o => o instanceof Tabla ? 'tabla' : o instanceof Fecha ? 'fecha' :
  o.vista ? 'v:' + o.vista : 'o:' + o.tipo + ':' + Object.keys(o.props).join('|');
const simple = o => !(o instanceof Obj || o instanceof Tabla || o instanceof Fecha);

function formatear(objetos, s) {
  let texto = '';
  for (let i = 0; i < objetos.length;) {
    const o = objetos[i];
    if (o === null || o === undefined) { i++; continue; }
    if (simple(o)) { texto += aTextoCultura(o, s.idioma) + '\n'; i++; continue; }
    let j = i + 1;
    while (j < objetos.length && objetos[j] !== null && objetos[j] !== undefined && !simple(objetos[j]) && forma(objetos[j]) === forma(o)) j++;
    texto += pintarBloque(objetos.slice(i, j), s);
    i = j;
  }
  return texto;
}
// Format-Table y Format-List con las propiedades que se pidan (o todas con *).
function formatoTabla(objetos, campos, s) {
  const lista = objetos.filter(o => o !== null && o !== undefined);
  if (!lista.length) return '';
  const elegidos = campos?.length ? expandir(lista[0], campos) : (vistaDe(lista[0])?.auto ?? null);
  if (elegidos) return tablaAuto(lista, elegidos, s.idioma);
  const vista = vistaDe(lista[0]);
  if (!(lista[0] instanceof Obj) || vista?.pintar || vista?.columnas) return formatear(lista, s);
  return tablaAuto(lista, todos(lista[0]), s.idioma);
}
function formatoLista(objetos, campos, s) {
  const lista2 = objetos.filter(o => o !== null && o !== undefined);
  if (!lista2.length) return '';
  const elegir = typeof campos === 'function' ? campos : o => campos?.length ? expandir(o, campos) : (vistaDe(o)?.lista ?? todos(o));
  return lista(lista2, elegir, s.idioma);
}
function expandir(o, campos) {
  return campos.flatMap(c => {
    if (typeof c !== 'string') return [c];
    if (!V.tieneComodin(c)) return [c];
    const re = V.comodin(c);
    return todos(o).filter(n => re.test(n));
  });
}

PS.Formato = { formatear, formatoTabla, formatoLista, tabla, celda };
if (typeof module !== 'undefined') module.exports = PS.Formato;
})(globalThis.CR = globalThis.CR || {});
