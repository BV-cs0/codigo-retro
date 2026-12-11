(function (CR) {
'use strict';
// PowerShell simulado: las órdenes que trabajan con objetos en la tubería (Where-Object, Select-Object…),
// las que escriben o preguntan (Write-Host, Read-Host) y las que explican PowerShell (Get-Help, Get-Command).
const PS = CR.PS = CR.PS || {};
if (typeof module !== 'undefined') { require('./interprete'); require('./ayuda'); require('./cmd-archivos'); }
const { definir } = PS.Comandos;
const V = PS.Valores, F = PS.Formato;
const { Obj, Tabla, Fecha, Bloque, Secreto, aTexto, aBool, lista, comodin, tieneComodin } = V;
const UTILIDAD = { modulo: 'Microsoft.PowerShell.Utility' }, NUCLEO = { modulo: 'Microsoft.PowerShell.Core', version: '' };

// --- Propiedades de cualquier valor, también las calculadas (@{Name='…'; Expression={…}}).
function valorDe(c, o, campo) {
  if (campo instanceof Bloque) return PS.Interprete.colapsar(c.bloque(campo, o));
  if (campo instanceof Tabla) return valorDe(c, o, campo.obtener('Expression') ?? campo.obtener('e'));
  const n = aTexto(campo);
  if (o instanceof Obj) return V.propiedad(o, n) ?? V.miembro(o, n);
  if (o instanceof Tabla) return o.obtener(n);
  return V.miembro(o, n);
}
const nombreCampo = campo => campo instanceof Tabla ?
  aTexto(campo.obtener('Name') ?? campo.obtener('n') ?? campo.obtener('Label') ?? campo.obtener('l') ?? aTexto(campo.obtener('Expression'))) : aTexto(campo);
const propiedadesDe = o => o instanceof Obj ? Object.keys(o.props) : o instanceof Tabla ? ['IsReadOnly', 'IsFixedSize', 'IsSynchronized', 'Keys', 'Values', 'SyncRoot', 'Count'] :
  typeof o === 'string' ? ['Length'] : [];
function campos(c, o, pedidos) {
  return pedidos.flatMap(campo => {
    if (campo instanceof Tabla || campo instanceof Bloque) return [campo];
    const n = aTexto(campo);
    if (!tieneComodin(n)) return [n];
    const re = comodin(n);
    return propiedadesDe(o).filter(x => re.test(x));
  });
}
const entrada = c => c.p.InputObject !== undefined ? lista(c.p.InputObject) : c.entrada ?? [];

// --- Filtrar.
const OPERADORES = ['EQ', 'NE', 'GT', 'GE', 'LT', 'LE', 'Like', 'NotLike', 'Match', 'NotMatch', 'Contains', 'NotContains', 'In', 'NotIn',
  'Is', 'IsNot', 'CEQ', 'CNE', 'CGT', 'CLT', 'CLike', 'CNotLike', 'CMatch', 'CNotMatch', 'CContains', 'CIn'];
definir('Where-Object', { alias: ['where', '?'], ...NUCLEO,
  parametros: [['Property', { tipo: 'valor', pos: 0 }], ['Value', { tipo: 'valor', pos: 1 }], ['FilterScript', 'bloque'],
    ['InputObject', { tipo: 'valor', tuberia: true }], ...OPERADORES.map(o => [o, 'switch'])],
  ejecutar(c) {
    const filtro = c.p.FilterScript ?? (c.p.Property instanceof Bloque ? c.p.Property : null);
    const operador = OPERADORES.find(o => c.p[o]);
    return entrada(c).filter(o => {
      if (filtro) return aBool(PS.Interprete.colapsar(c.bloque(filtro, o)));
      const valor = valorDe(c, o, c.p.Property);
      if (!operador) return aBool(valor);
      return aBool(V.operar(operador.toLowerCase(), valor, c.p.Value, { idioma: c.idioma, coincidencias: () => {} }));
    });
  } });
definir('ForEach-Object', { alias: ['foreach', '%'], ...NUCLEO,
  parametros: [['Process', { tipo: 'listaValores', pos: 0 }], ['Begin', 'bloque'], ['End', 'bloque'], ['MemberName', {}],
    ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    const pasos = lista(c.p.Process);
    const fuera = [];
    if (c.p.Begin) fuera.push(...c.bloque(c.p.Begin, null));
    for (const o of entrada(c)) {
      if (c.p.MemberName !== undefined || (pasos.length === 1 && !(pasos[0] instanceof Bloque))) {
        const v = valorDe(c, o, c.p.MemberName ?? pasos[0]);
        fuera.push(...(Array.isArray(v) ? v : v === null ? [] : [v]));
        continue;
      }
      for (const b of pasos) fuera.push(...c.bloque(b, o));
    }
    if (c.p.End) fuera.push(...c.bloque(c.p.End, null));
    return fuera;
  } });

// --- Elegir, ordenar, contar y agrupar.
function unicos(objetos, clave) {
  const vistos = new Set();
  return objetos.filter(o => { const k = clave(o).toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; });
}
definir('Select-Object', { alias: ['select'], ...UTILIDAD,
  parametros: [['Property', { tipo: 'listaValores', pos: 0 }], ['ExcludeProperty', 'lista'], ['ExpandProperty', {}], ['First', 'numero'],
    ['Last', 'numero'], ['Skip', 'numero'], ['Unique', 'switch'], ['Index', 'listaValores'], ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    let objetos = entrada(c);
    if (c.p.Skip) objetos = objetos.slice(c.p.Skip);
    if (c.p.Index) objetos = c.p.Index.map(i => objetos[V.aNumero(i)]).filter(o => o !== undefined);
    if (c.p.First !== undefined || c.p.Last !== undefined) {
      const primeros = c.p.First !== undefined ? objetos.slice(0, c.p.First) : [];
      const ultimos = c.p.Last !== undefined ? objetos.slice(Math.max(0, objetos.length - c.p.Last)) : [];
      objetos = c.p.First !== undefined && c.p.Last !== undefined ? [...primeros, ...ultimos] : c.p.First !== undefined ? primeros : ultimos;
    }
    let fuera = objetos;
    if (c.p.Property) {
      fuera = objetos.map(o => {
        const elegidos = campos(c, o, c.p.Property).filter(x => !(c.p.ExcludeProperty || []).some(e => comodin(aTexto(e)).test(nombreCampo(x))));
        const props = Object.fromEntries(elegidos.map(x => [nombreCampo(x), valorDe(c, o, x)]));
        const tipo = o instanceof Obj ? o.tipo : V.nombreTipo(o);
        return new Obj('Selected.' + tipo.replace(/^Selected\./, ''), props);
      });
    }
    if (c.p.ExpandProperty !== undefined) {
      fuera = objetos.flatMap(o => {
        const v = valorDe(c, o, c.p.ExpandProperty);
        if (v === null && !(o instanceof Obj && V.propiedad(o, c.p.ExpandProperty) !== undefined)) {
          c.error({ mensaje: c.t(`La propiedad "${c.p.ExpandProperty}" no se encuentra.`, `Property "${c.p.ExpandProperty}" cannot be found.`),
            categoria: 'InvalidArgument', objetivo: aTexto(o), tipoObjetivo: o instanceof Obj ? o.tipo.split('.').pop() : 'String',
            excepcion: 'PSArgumentException', id: 'ExpandPropertyNotFound' });
          return [];
        }
        return Array.isArray(v) ? v : [v];
      });
    }
    if (c.p.Unique) fuera = unicos(fuera, o => o instanceof Obj ? JSON.stringify(Object.values(o.props).map(aTexto)) : aTexto(o));
    return fuera;
  } });
function criterios(c) {
  return lista(c.p.Property).map(x => {
    if (x instanceof Tabla) {
      const desc = x.obtener('Descending') ?? x.obtener('Ascending');
      return { campo: x.obtener('Expression') ?? x.obtener('e'), descendente: x.tiene('Descending') ? aBool(desc) : x.tiene('Ascending') ? !aBool(desc) : c.p.Descending };
    }
    return { campo: x, descendente: c.p.Descending };
  });
}
definir('Sort-Object', { alias: ['sort'], ...UTILIDAD,
  parametros: [['Property', { tipo: 'listaValores', pos: 0 }], ['Descending', 'switch'], ['Unique', 'switch'], ['CaseSensitive', 'switch'],
    ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    const lista_ = c.p.Property ? criterios(c) : [{ campo: null, descendente: c.p.Descending }];
    const valor = (o, campo) => campo === null ? (o instanceof Obj ? aTexto(o) : o) : valorDe(c, o, campo);
    const ordenados = entrada(c).map((o, i) => ({ o, i })).sort((a, b) => {
      for (const { campo, descendente } of lista_) {
        const r = V.comparar(valor(a.o, campo), valor(b.o, campo), c.p.CaseSensitive);
        if (r) return descendente ? -r : r;
      }
      return a.i - b.i;
    }).map(x => x.o);
    if (!c.p.Unique) return ordenados;
    return ordenados.filter((o, i) => i === 0 || V.comparar(valor(o, lista_[0].campo), valor(ordenados[i - 1], lista_[0].campo), c.p.CaseSensitive) !== 0);
  } });
definir('Measure-Object', { alias: ['measure'], ...UTILIDAD,
  parametros: [['Property', { tipo: 'listaValores', pos: 0 }], ['Sum', 'switch'], ['Average', 'switch'], ['Maximum', 'switch'], ['Minimum', 'switch'],
    ['Line', 'switch'], ['Word', 'switch'], ['Character', 'switch'], ['IgnoreWhiteSpace', 'switch'], ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    const objetos = entrada(c).filter(o => o !== null);
    if (c.p.Line || c.p.Word || c.p.Character) {
      const textos = objetos.map(aTexto);
      return [new Obj('Microsoft.PowerShell.Commands.TextMeasureInfo', { Lines: c.p.Line ? textos.length : null,
        Words: c.p.Word ? textos.reduce((n, t) => n + t.split(/\s+/).filter(Boolean).length, 0) : null,
        Characters: c.p.Character ? textos.reduce((n, t) => n + (c.p.IgnoreWhiteSpace ? t.replace(/\s/g, '') : t).length, 0) : null,
        Property: null }, { vista: 'medidaTexto' })];
    }
    const propiedades = c.p.Property ? c.p.Property.map(aTexto) : [null];
    return propiedades.map(prop => {
      const valores = prop === null ? objetos : objetos.map(o => valorDe(c, o, prop)).filter(v => v !== null);
      if (prop !== null && !valores.length && objetos.length) {
        c.error({ mensaje: c.t(`No se encuentra la propiedad "${prop}" en la entrada para ningún objeto.`, `The property "${prop}" cannot be found in the input for any objects.`),
          categoria: 'InvalidArgument', excepcion: 'PSArgumentException', id: 'GenericMeasurePropertyNotFound' });
      }
      const numeros = (c.p.Sum || c.p.Average || c.p.Maximum || c.p.Minimum) ? valores.map(v => V.aNumero(v, 'System.Double')) : [];
      const suma = numeros.reduce((a, b) => a + b, 0);
      return new Obj('Microsoft.PowerShell.Commands.GenericMeasureInfo', { Count: valores.length,
        Average: c.p.Average ? (numeros.length ? suma / numeros.length : null) : null, Sum: c.p.Sum ? suma : null,
        Maximum: c.p.Maximum ? (numeros.length ? Math.max(...numeros) : null) : null, Minimum: c.p.Minimum ? (numeros.length ? Math.min(...numeros) : null) : null,
        Property: prop }, { vista: 'medida' });
    });
  } });
definir('Group-Object', { alias: ['group'], ...UTILIDAD,
  parametros: [['Property', { tipo: 'listaValores', pos: 0 }], ['NoElement', 'switch'], ['CaseSensitive', 'switch'], ['AsHashTable', 'switch'],
    ['AsString', 'switch'], ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    const grupos = new Map();
    for (const o of entrada(c)) {
      const valores = c.p.Property ? c.p.Property.map(p => valorDe(c, o, p)) : [o];
      const nombre = valores.map(v => aTexto(v)).join(', ');
      const k = c.p.CaseSensitive ? nombre : nombre.toLowerCase();
      if (!grupos.has(k)) grupos.set(k, { nombre, valores, grupo: [] });
      grupos.get(k).grupo.push(o);
    }
    if (c.p.AsHashTable) {
      const t = new Tabla();
      for (const g of grupos.values()) t.poner(g.valores.length === 1 ? g.valores[0] : g.nombre, g.grupo);
      return [t];
    }
    return [...grupos.values()].map(g => new Obj('Microsoft.PowerShell.Commands.GroupInfo' + (c.p.NoElement ? 'NoElement' : ''),
      c.p.NoElement ? { Count: g.grupo.length, Name: g.nombre, Values: g.valores } : { Count: g.grupo.length, Name: g.nombre, Group: g.grupo, Values: g.valores },
      { vista: c.p.NoElement ? 'grupoSinElementos' : 'grupoObjetos' }));
  } });

// --- Dar formato: el resultado es ya el texto de la tabla o la lista.
const texto = t => new Obj('Microsoft.PowerShell.Commands.Internal.Format.FormatEntryData', {}, { vista: 'texto', texto: t });
definir('Format-Table', { alias: ['ft'], ...UTILIDAD,
  parametros: [['Property', { tipo: 'listaValores', pos: 0 }], ['AutoSize', 'switch'], ['Wrap', 'switch'], ['HideTableHeaders', 'switch'],
    ['GroupBy', 'valor'], ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    const objetos = entrada(c).filter(o => o !== null);
    if (!objetos.length) return [];
    const nombres = c.p.Property ? campos(c, objetos[0], c.p.Property) : null;
    const visibles = nombres?.map(x => ({ titulo: nombreCampo(x), valor: o => valorDe(c, o, x) }));
    let t = visibles ? F.formatoTabla(objetos, visibles, c.s) : F.formatoTabla(objetos, null, c.s);
    if (c.p.HideTableHeaders) t = t.replace(/^\n[^\n]*\n[^\n]*\n/, '\n');
    return [texto(t)];
  } });
definir('Format-List', { alias: ['fl'], ...UTILIDAD,
  parametros: [['Property', { tipo: 'listaValores', pos: 0 }], ['GroupBy', 'valor'], ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    const objetos = entrada(c).filter(o => o !== null);
    if (!objetos.length) return [];
    const pedidos = c.p.Property ? o => campos(c, o, c.p.Property).map(x => ({ titulo: nombreCampo(x), valor: y => valorDe(c, y, x) })) : null;
    return [texto(F.formatoLista(objetos, pedidos, c.s))];
  } });

// --- Mostrar y guardar.
definir('Out-Null', { ...NUCLEO, parametros: [['InputObject', { tipo: 'valor', tuberia: true }]], ejecutar: () => [] });
definir('Out-Host', { alias: ['oh'], ...NUCLEO, parametros: [['InputObject', { tipo: 'valor', tuberia: true }], ['Paging', 'switch']],
  ejecutar(c) { c.host(c.formatear(entrada(c))); return []; } });
definir('Out-Default', { ...NUCLEO, parametros: [['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) { c.host(c.formatear(entrada(c))); return []; } });
definir('Out-String', { ...UTILIDAD, parametros: [['InputObject', { tipo: 'valor', tuberia: true }], ['Stream', 'switch'], ['Width', 'numero']],
  ejecutar(c) {
    const t = c.formatear(entrada(c)).replace(/\n/g, '\r\n');
    return c.p.Stream ? t.split('\r\n').slice(0, -1) : [t];
  } });
definir('Write-Output', { alias: ['echo', 'write'], ...UTILIDAD,
  parametros: [['InputObject', { tipo: 'listaValores', pos: 0, tuberia: true }], ['NoEnumerate', 'switch']],
  ejecutar: c => c.p.InputObject !== undefined ? lista(c.p.InputObject) : c.entrada ?? [] });
const COLORES = ['Black', 'DarkBlue', 'DarkGreen', 'DarkCyan', 'DarkRed', 'DarkMagenta', 'DarkYellow', 'Gray', 'DarkGray', 'Blue', 'Green', 'Cyan',
  'Red', 'Magenta', 'Yellow', 'White'];
definir('Write-Host', { ...UTILIDAD,
  parametros: [['Object', { tipo: 'listaValores', pos: 0, tuberia: true }], ['NoNewline', 'switch'], ['Separator', 'valor'],
    ['ForegroundColor', { tipo: 'conjunto', valores: COLORES }], ['BackgroundColor', { tipo: 'conjunto', valores: COLORES }]],
  ejecutar(c) {
    const objetos = c.p.Object !== undefined ? lista(c.p.Object) : c.entrada ?? [];
    const t = objetos.map(o => V.aTextoCultura(o, c.idioma)).join(c.p.Separator !== undefined ? aTexto(c.p.Separator) : ' ');
    c.s.escribir(t + (c.p.NoNewline ? '' : '\n'), c.p.ForegroundColor ? 'color-' + c.p.ForegroundColor.toLowerCase() : '');
    return [];
  } });
definir('Write-Warning', { ...UTILIDAD, parametros: [['Message', { pos: 0, obligatorio: true, tuberia: true }]],
  ejecutar(c) { c.s.escribir(c.t('ADVERTENCIA: ', 'WARNING: ') + c.p.Message + '\n', 'aviso'); return []; } });
definir('Write-Error', { ...UTILIDAD, parametros: [['Message', { pos: 0, tuberia: true }], ['Category', {}], ['ErrorId', {}], ['TargetObject', 'valor']],
  ejecutar(c) {
    c.error({ comando: c.s.fuente ? c.s.fuente.codigo.slice(c.nodo.pos, c.nodo.fin).trim() : 'Write-Error', actividad: 'Write-Error', mensaje: aTexto(c.p.Message),
      categoria: c.p.Category ?? 'NotSpecified', excepcion: 'WriteErrorException', id: c.p.ErrorId ?? 'Microsoft.PowerShell.Commands.WriteErrorException',
      clase: c.p.ErrorId ? undefined : null, pos: undefined });
    return [];
  } });
definir('Clear-Host', { alias: ['cls', 'clear'], tipoComando: 'Function', modulo: '', version: '', parametros: [],
  ejecutar(c) { c.s.resultado.eventos = []; return []; } });
definir('Start-Sleep', { alias: ['sleep'], ...UTILIDAD, parametros: [['Seconds', { tipo: 'numero', pos: 0 }], ['Milliseconds', 'numero']], ejecutar: () => [] });

// --- Preguntar.
definir('Read-Host', { ...UTILIDAD, parametros: [['Prompt', { tipo: 'listaValores', pos: 0 }], ['AsSecureString', 'switch']],
  ejecutar(c) {
    const pregunta = c.p.Prompt !== undefined ? lista(c.p.Prompt).map(aTexto).join(' ') + ': ' : '';
    const respuesta = c.leer(pregunta, c.p.AsSecureString);
    return [c.p.AsSecureString ? new Secreto(respuesta) : respuesta];
  } });
definir('ConvertTo-SecureString', { modulo: 'Microsoft.PowerShell.Security', parametros: [['String', { pos: 0, tuberia: true }], ['AsPlainText', 'switch'], ['Force', 'switch'],
  ['Key', 'valor']],
  ejecutar(c) {
    if (c.p.AsPlainText && !c.p.Force) {
      return c.error({ mensaje: c.t('El sistema no puede proteger cadenas de texto sin formato de entrada. Para suprimir esta advertencia y convertir la cadena de texto sin formato en SecureString, vuelva a emitir el comando especificando el parámetro Force.',
        'The system cannot protect plain text input. To suppress this warning and convert the plain text to a SecureString, reissue the command specifying the Force parameter.'),
      categoria: 'InvalidArgument', excepcion: 'ArgumentException', id: 'ImportSecureString_InvalidArgument' });
    }
    return [new Secreto(aTexto(c.p.String ?? c.entrada?.[0]))];
  } });

// --- Fechas, números y rutas.
definir('Get-Date', { ...UTILIDAD,
  parametros: [['Date', { tipo: 'valor', pos: 0, tuberia: true }], ['Format', { alias: ['f'] }], ['UFormat', {}], ['Year', 'numero'], ['Month', 'numero'],
    ['Day', 'numero'], ['Hour', 'numero'], ['Minute', 'numero'], ['Second', 'numero'], ['DisplayHint', { tipo: 'conjunto', valores: ['Date', 'Time', 'DateTime'] }]],
  ejecutar(c) {
    let f = c.p.Date !== undefined ? V.convertir('datetime', c.p.Date) : c.eq.ahora();
    const pt = f.partes();
    const cambios = { Year: 'anio', Month: 'mes', Day: 'dia', Hour: 'hora', Minute: 'minuto', Second: 'segundo' };
    if (Object.keys(cambios).some(k => c.p[k] !== undefined)) {
      const v = k => c.p[k] ?? pt[cambios[k]];
      f = Fecha.de(v('Year'), v('Month'), v('Day'), v('Hour'), v('Minute'), v('Second'));
    }
    if (c.p.Format !== undefined) return [V.fechas.medida(f, aTexto(c.p.Format))];
    if (c.p.UFormat !== undefined) {
      const p = f.partes(), dos = n => String(n).padStart(2, '0');
      return [aTexto(c.p.UFormat).replace(/%([YmdHMSjAB])/g, (m, l) => ({ Y: p.anio, m: dos(p.mes), d: dos(p.dia), H: dos(p.hora), M: dos(p.minuto),
        S: dos(p.segundo) })[l] ?? m)];
    }
    return [f];
  } });
let semilla = 31415;
definir('Get-Random', { ...UTILIDAD, parametros: [['Maximum', { tipo: 'valor', pos: 0 }], ['Minimum', 'valor'], ['Count', 'numero'], ['InputObject', { tipo: 'listaValores', tuberia: true }]],
  ejecutar(c) {
    const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648; };
    const objetos = c.p.InputObject ?? c.entrada;
    if (objetos?.length) {
      const copia = objetos.slice(), fuera = [];
      for (let i = 0; i < Math.min(c.p.Count ?? 1, copia.length); i++) fuera.push(copia.splice(Math.floor(azar() * copia.length), 1)[0]);
      return fuera;
    }
    const min = c.p.Minimum !== undefined ? V.aNumero(c.p.Minimum) : 0, max = c.p.Maximum !== undefined ? V.aNumero(c.p.Maximum) : 2147483647;
    return [min + Math.floor(azar() * (max - min))];
  } });
definir('Join-Path', { parametros: [['Path', { tipo: 'lista', pos: 0, obligatorio: true }], ['ChildPath', { pos: 1 }], ['AdditionalChildPath', { tipo: 'lista', pos: 2 }]],
  ejecutar: c => c.p.Path.map(p => [p, c.p.ChildPath ?? '', ...(c.p.AdditionalChildPath || [])].map(aTexto).filter(Boolean)
    .reduce((a, b) => a.replace(/[\\/]+$/, '') + '\\' + b.replace(/^[\\/]+/, ''))) });
definir('Split-Path', { parametros: [['Path', { tipo: 'lista', pos: 0, tuberia: true }], ['Leaf', 'switch'], ['Parent', 'switch'], ['Qualifier', 'switch'],
  ['NoQualifier', 'switch'], ['Extension', 'switch'], ['LeafBase', 'switch']],
  ejecutar(c) {
    return (c.p.Path ?? c.entrada ?? []).map(x => {
      const t = aTexto(x).replace(/[\\/]+$/, ''), i = t.search(/[\\/][^\\/]*$/), hoja = t.slice(i + 1);
      if (c.p.Leaf) return hoja;
      if (c.p.Qualifier) return t.match(/^[A-Za-z]+:/)?.[0] ?? '';
      if (c.p.NoQualifier) return t.replace(/^[A-Za-z]+:/, '');
      return i < 0 ? '' : t.slice(0, i) || '\\';
    });
  } });
definir('New-Object', { ...UTILIDAD, parametros: [['TypeName', { pos: 0 }], ['ArgumentList', { tipo: 'listaValores', pos: 1 }], ['Property', 'tabla']],
  ejecutar(c) {
    const tipo = aTexto(c.p.TypeName).toLowerCase().replace(/^system\.management\.automation\./, '');
    if (!['psobject', 'pscustomobject'].includes(tipo)) {
      return c.error({ mensaje: c.t(`No se encuentra el tipo [${c.p.TypeName}]: compruebe que el ensamblado que contiene este tipo está cargado.`,
        `Cannot find type [${c.p.TypeName}]: verify that the assembly containing this type is loaded.`), categoria: 'InvalidType',
      excepcion: 'PSArgumentException', id: 'TypeNotFound' });
    }
    const props = c.p.Property instanceof Tabla ? Object.fromEntries(c.p.Property.entradas().map(e => [aTexto(e.clave), e.valor])) : {};
    return [new Obj('System.Management.Automation.PSCustomObject', props)];
  } });

// --- Buscar texto.
definir('Select-String', { alias: ['sls'], ...UTILIDAD,
  parametros: [['Pattern', { tipo: 'lista', pos: 0, obligatorio: true }], ['Path', { tipo: 'lista', pos: 1 }], ['LiteralPath', { tipo: 'lista' }],
    ['InputObject', { tipo: 'valor', tuberia: true }], ['SimpleMatch', 'switch'], ['CaseSensitive', 'switch'], ['NotMatch', 'switch'],
    ['Quiet', 'switch'], ['List', 'switch'], ['AllMatches', 'switch'], ['Context', 'listaValores']],
  ejecutar(c) {
    const p = c.p;
    const prueba = linea => p.Pattern.some(pat => p.SimpleMatch ? (p.CaseSensitive ? linea.includes(pat) : linea.toLowerCase().includes(pat.toLowerCase())) :
      (() => { try { return new RegExp(pat, p.CaseSensitive ? '' : 'i').test(linea); } catch { throw new V.ErrorValor('regex', { patron: pat }); } })());
    const fuera = [];
    const buscar = (lineas, archivo, ruta) => {
      let hallado = false;
      lineas.forEach((linea, i) => {
        if (prueba(linea) === Boolean(p.NotMatch) || (p.List && hallado)) return;
        hallado = true;
        const relativa = ruta && ruta.toLowerCase().startsWith(c.s.cwd.toLowerCase() + '\\') ? ruta.slice(c.s.cwd.length + 1) : ruta;
        fuera.push(new Obj('Microsoft.PowerShell.Commands.MatchInfo', { IgnoreCase: !p.CaseSensitive, LineNumber: i + 1, Line: linea,
          Filename: archivo ?? 'InputStream', Path: ruta ?? 'InputStream', Pattern: p.Pattern[0] },
        { vista: 'coincidencia', texto: ruta ? `${relativa}:${i + 1}:${linea}` : linea }));
      });
    };
    const archivos = p.Path ?? p.LiteralPath;
    if (archivos) {
      for (const ruta of PS.Archivos.rutasPedidas(c, archivos, false)) {
        const nodo = c.eq.disco.obtener(ruta);
        if (!nodo || nodo.tipo === 'carpeta') continue;
        if (!c.eq.permiso(ruta, 'leer') || nodo.bloqueado) {
          c.error({ mensaje: c.t(`Acceso denegado a la ruta de acceso '${ruta}'.`, `Access to the path '${ruta}' is denied.`), categoria: 'PermissionDenied',
            objetivo: ruta, excepcion: 'UnauthorizedAccessException', id: 'ProcessingFile' });
          continue;
        }
        buscar(PS.Archivos.lineasDe(nodo), PS.Disco.nombre(ruta), c.eq.disco.clave(ruta));
      }
    } else {
      for (const o of (p.InputObject !== undefined ? lista(p.InputObject) : c.entrada ?? [])) {
        const ruta = o instanceof Obj && o.ref?.ruta && o.tipo === 'System.IO.FileInfo' ? o.ref.ruta : null;
        if (ruta) buscar(PS.Archivos.lineasDe(c.eq.disco.obtener(ruta)), PS.Disco.nombre(ruta), ruta);
        else buscar([aTexto(o)], null, null);
      }
    }
    return p.Quiet ? [fuera.length > 0] : fuera;
  } });

// --- Explorar objetos y órdenes.
const METODOS_COMUNES = [['Equals', 'bool Equals(System.Object obj)'], ['GetHashCode', 'int GetHashCode()'], ['GetType', 'type GetType()'],
  ['ToString', 'string ToString()']];
const METODOS = {
  'System.String': [['Contains', 'bool Contains(string value)'], ['EndsWith', 'bool EndsWith(string value)'], ['IndexOf', 'int IndexOf(string value)'],
    ['Replace', 'string Replace(string oldValue, string newValue)'], ['Split', 'string[] Split(Params char[] separator)'],
    ['StartsWith', 'bool StartsWith(string value)'], ['Substring', 'string Substring(int startIndex)'], ['ToLower', 'string ToLower()'],
    ['ToUpper', 'string ToUpper()'], ['Trim', 'string Trim()']],
  'System.IO.FileInfo': [['CopyTo', 'System.IO.FileInfo CopyTo(string destFileName)'], ['Delete', 'void Delete()'], ['MoveTo', 'void MoveTo(string destFileName)']],
  'System.IO.DirectoryInfo': [['CreateSubdirectory', 'System.IO.DirectoryInfo CreateSubdirectory(string path)'], ['Delete', 'void Delete()'],
    ['GetFiles', 'System.IO.FileInfo[] GetFiles()']],
  'System.Diagnostics.Process': [['Kill', 'void Kill()'], ['Refresh', 'void Refresh()'], ['WaitForExit', 'bool WaitForExit(int milliseconds)']],
  'System.ServiceProcess.ServiceController': [['Pause', 'void Pause()'], ['Start', 'void Start()'], ['Stop', 'void Stop()']]
};
// Archivos y carpetas: lo que .NET declara de otra forma que el valor que tienen.
const MIEMBROS_ARCHIVO = {
  Mode: ['CodeProperty', 'System.String Mode{get=Mode;}'],
  BaseName: ['ScriptProperty', 'System.Object BaseName {get=if ($this.Extension.Length -gt 0){$this.Name.Remove($this.Name.Length - $this.Extension.Length)}else{$this.Name};}'],
  Attributes: ['Property', 'System.IO.FileAttributes Attributes {get;set;}'], CreationTime: ['Property', 'datetime CreationTime {get;set;}'],
  IsReadOnly: ['Property', 'bool IsReadOnly {get;set;}'], LastAccessTime: ['Property', 'datetime LastAccessTime {get;set;}'],
  LastWriteTime: ['Property', 'datetime LastWriteTime {get;set;}'], Length: ['Property', 'long Length {get;}']
};
// -MemberType admite un tipo exacto o los grupos Properties, Methods y All.
function tipoPedido(pedidos, tipo) {
  return pedidos.some(x => {
    const p = String(x).toLowerCase();
    return p === 'all' || (p === 'properties' && /Property$/.test(tipo)) || (p === 'methods' && /Method$/.test(tipo)) || p === tipo.toLowerCase();
  });
}
const NOMBRES_TIPO = { string: 'string', number: 'int', boolean: 'bool' };
function tipoCorto(v) {
  if (v === null || v === undefined) return 'System.Object';
  if (typeof v === 'number') return Number.isInteger(v) ? (Math.abs(v) > 2147483647 ? 'long' : 'int') : 'double';
  if (NOMBRES_TIPO[typeof v]) return NOMBRES_TIPO[typeof v];
  if (v instanceof Fecha) return 'datetime';
  if (Array.isArray(v)) return 'System.Object[]';
  return V.nombreTipo(v);
}
definir('Get-Member', { alias: ['gm'], ...UTILIDAD,
  parametros: [['Name', { tipo: 'lista', pos: 0 }], ['MemberType', { tipo: 'lista' }], ['InputObject', { tipo: 'valor', tuberia: true }], ['Force', 'switch']],
  ejecutar(c) {
    const objetos = entrada(c);
    if (!objetos.length) {
      return c.error({ mensaje: c.t('Debe especificar un objeto para el cmdlet Get-Member.', 'You must specify an object for the Get-Member cmdlet.'),
        categoria: 'CloseError', excepcion: 'InvalidOperationException', id: 'NoObjectInGetMember' });
    }
    const vistos = new Set(), fuera = [];
    for (const o of objetos) {
      const tipo = V.nombreTipo(o);
      if (vistos.has(tipo)) continue;
      vistos.add(tipo);
      const nota = /PSCustomObject$|^Selected\./.test(tipo), archivo = /^System\.IO\.(File|Directory)Info$/.test(tipo);
      const metodos = [...METODOS_COMUNES, ...(METODOS[tipo] || [])].map(([n, d]) => [n, 'Method', d]);
      const props = typeof o === 'string' ? [['Length', 'Property', 'int Length {get;}']] :
        propiedadesDe(o).map(n => {
          const v = valorDe(c, o, n);
          // PowerShell añade PSPath, PSChildName… a lo que sale de un proveedor: son NoteProperty.
          if (nota || /^PS/.test(n)) return [n, 'NoteProperty', `${tipoCorto(v)} ${n}=${aTexto(v)}`];
          if (archivo && MIEMBROS_ARCHIVO[n]) return [n, ...MIEMBROS_ARCHIVO[n]];
          return [n, 'Property', `${tipoCorto(v)} ${n} {get;}`];
        });
      // Como PowerShell: por tipo de miembro (en orden alfabético) y luego por nombre.
      let miembros = [...metodos, ...props].sort((a, b) => a[1].localeCompare(b[1], 'en') || a[0].localeCompare(b[0], 'en', { sensitivity: 'base' }));
      if (c.p.Name) miembros = miembros.filter(([n]) => c.p.Name.some(x => comodin(x).test(n)));
      if (c.p.MemberType) miembros = miembros.filter(([, t]) => tipoPedido(c.p.MemberType, t));
      fuera.push(...miembros.map(([Name, MemberType, Definition]) => new Obj('Microsoft.PowerShell.Commands.MemberDefinition',
        { TypeName: tipo, Name, MemberType, Definition }, { vista: 'miembro' })));
    }
    return fuera;
  } });
const ORDEN_TIPOS = { Alias: 0, Function: 1, Filter: 2, Cmdlet: 3, Application: 4 };
function infoComando(d, alias) {
  if (alias) {
    return new Obj('System.Management.Automation.AliasInfo', { CommandType: 'Alias', Name: alias, Version: '', Source: '', Definition: d.nombre,
      DisplayName: alias + ' -> ' + d.nombre, ResolvedCommand: d.nombre }, { vista: 'comando', texto: alias });
  }
  return new Obj(d.nativo ? 'System.Management.Automation.ApplicationInfo' : d.tipoComando === 'Function' ? 'System.Management.Automation.FunctionInfo' :
    'System.Management.Automation.CmdletInfo', { CommandType: d.tipoComando, Name: d.nombre, Version: d.version, Source: d.nativo ? d.ruta : d.modulo,
    Definition: d.nativo ? d.ruta : d.nombre, DisplayName: d.nombre, ModuleName: d.nativo ? '' : d.modulo }, { vista: 'comando', texto: d.nombre });
}
function todosLosComandos() {
  return [...PS.Comandos.alias().map(a => ({ d: PS.Comandos.resolver(a.alias), alias: a.alias, tipo: 'Alias', nombre: a.alias })),
    ...PS.Comandos.cmdlets().map(d => ({ d, tipo: d.tipoComando, nombre: d.nombre })),
    ...PS.Comandos.programas().map(d => ({ d, tipo: 'Application', nombre: d.nombre }))];
}
definir('Get-Command', { alias: ['gcm'], ...NUCLEO,
  parametros: [['Name', { tipo: 'lista', pos: 0 }], ['Verb', 'lista'], ['Noun', 'lista'], ['CommandType', { tipo: 'conjunto', lista: true, alias: ['Type'],
    valores: ['Alias', 'Function', 'Filter', 'Cmdlet', 'ExternalScript', 'Application', 'Script', 'Workflow', 'Configuration', 'All'] }],
  ['Module', { tipo: 'lista' }], ['Syntax', 'switch']],
  ejecutar(c) {
    let lista_ = todosLosComandos();
    const pide = (valores, texto) => valores.some(v => comodin(aTexto(v)).test(texto));
    if (c.p.Verb || c.p.Noun) {
      lista_ = lista_.filter(x => x.tipo !== 'Alias' && x.tipo !== 'Application' && x.nombre.includes('-') &&
        (!c.p.Verb || pide(c.p.Verb, x.nombre.split('-')[0])) && (!c.p.Noun || pide(c.p.Noun, x.nombre.split('-').slice(1).join('-'))));
    }
    if (c.p.CommandType && !c.p.CommandType.includes('All')) lista_ = lista_.filter(x => c.p.CommandType.includes(x.tipo));
    if (c.p.Module) lista_ = lista_.filter(x => x.d && pide(c.p.Module, x.d.modulo ?? ''));
    const fuera = [];
    if (c.p.Name) {
      for (const n of c.p.Name.map(aTexto)) {
        const hallados = lista_.filter(x => comodin(n).test(x.nombre) || (!tieneComodin(n) && x.tipo === 'Application' && x.nombre.toLowerCase() === n.toLowerCase() + '.exe'));
        const unico = tieneComodin(n) ? hallados : hallados.slice(0, 1);
        if (!unico.length && !tieneComodin(n)) {
          c.error({ mensaje: c.s.T.comando_no_encontrado({ n }), categoria: 'ObjectNotFound', objetivo: n, excepcion: 'CommandNotFoundException',
            id: 'CommandNotFoundException' });
        }
        fuera.push(...unico);
      }
    } else fuera.push(...lista_.filter(x => x.tipo !== 'Application' || c.p.CommandType));
    if (c.p.Syntax) return fuera.map(x => x.alias ? x.d.nombre : '\n' + PS.Ayuda.sintaxis(x.d) + '\n');
    return unicos(fuera.sort((a, b) => (ORDEN_TIPOS[a.tipo] - ORDEN_TIPOS[b.tipo]) || a.nombre.localeCompare(b.nombre, 'en', { sensitivity: 'base' })),
      x => x.tipo + x.nombre).map(x => infoComando(x.d, x.alias));
  } });
definir('Get-Alias', { alias: ['gal'], ...UTILIDAD, parametros: [['Name', { tipo: 'lista', pos: 0 }], ['Definition', 'lista']],
  ejecutar(c) {
    let todos = PS.Comandos.alias();
    if (c.p.Definition) todos = todos.filter(a => c.p.Definition.some(d => comodin(aTexto(d)).test(a.destino)));
    const fuera = [];
    for (const n of c.p.Name ? c.p.Name.map(aTexto) : ['*']) {
      const hallados = todos.filter(a => comodin(n).test(a.alias));
      if (!hallados.length && !tieneComodin(n)) {
        c.error({ mensaje: c.t(`No se encuentra ningún alias porque no existe ningún alias con el nombre: ${n}.`, `Cannot find alias because alias '${n}' does not exist.`),
          categoria: 'ObjectNotFound', objetivo: n, excepcion: 'ItemNotFoundException', id: 'ItemNotFoundException' });
      }
      // Como el de verdad: cada nombre pedido, en su orden; los que encaja un comodín, por orden alfabético.
      fuera.push(...hallados.sort((a, b) => a.alias.localeCompare(b.alias, 'en', { sensitivity: 'base' })));
    }
    return unicos(fuera, a => a.alias)
      .map(a => infoComando(PS.Comandos.resolver(a.alias), a.alias));
  } });
definir('Get-Help', { alias: ['help', 'man'], ...NUCLEO,
  parametros: [['Name', { pos: 0 }], ['Examples', 'switch'], ['Detailed', 'switch'], ['Full', 'switch'], ['Online', 'switch'], ['Parameter', {}]],
  ejecutar(c) {
    if (c.p.Name === undefined) return [c.t(PS.Ayuda.general.es, PS.Ayuda.general.en)];
    const d = PS.Comandos.resolver(c.p.Name);
    if (!d || d.nativo) {
      return c.error({ mensaje: c.t(`Get-Help no encuentra la Ayuda para este tema: ${c.p.Name}.`, `Get-Help could not find ${c.p.Name} in a help file in this session.`),
        categoria: 'ResourceUnavailable', objetivo: c.p.Name, excepcion: 'HelpNotFoundException', id: 'HelpNotFound' });
    }
    if (c.p.Online) return [c.t('(Aquí se abriría el navegador con la ayuda en línea.)', '(This would open the browser with the online help.)')];
    return [PS.Ayuda.texto(d, c)];
  } });

PS.Objetos = { valorDe, infoComando };
if (typeof module !== 'undefined') module.exports = PS.Objetos;
})(globalThis.CR = globalThis.CR || {});
