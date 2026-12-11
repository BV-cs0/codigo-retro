(function (CR) {
'use strict';
// PowerShell simulado: el registro de cmdlets, alias y programas, y cómo se enlazan sus parámetros.
const PS = CR.PS = CR.PS || {};
const V = PS.Valores || (typeof module !== 'undefined' ? require('./valores') : null);
const { aTexto, aBool, aNumero, lista } = V;

const REGISTRO = new Map();
const ALIAS = new Map();
const TIPOS_NET = { texto: 'System.String', lista: 'System.String[]', numero: 'System.Int32', bloque: 'System.Management.Automation.ScriptBlock',
  valor: 'System.Object', tabla: 'System.Collections.Hashtable', conjunto: 'System.String', listaValores: 'System.Object[]' };
function parametro([nombre, opciones = {}]) {
  const o = typeof opciones === 'string' ? { tipo: opciones } : opciones;
  return { nombre, tipo: 'texto', alias: [], ...o };
}
const COMUNES = [
  ['ErrorAction', { tipo: 'conjunto', alias: ['EA'], valores: ['Continue', 'Ignore', 'Inquire', 'SilentlyContinue', 'Stop', 'Suspend'] }],
  ['WarningAction', { tipo: 'conjunto', alias: ['WA'], valores: ['Continue', 'Ignore', 'Inquire', 'SilentlyContinue', 'Stop', 'Suspend'] }],
  ['InformationAction', { tipo: 'texto', alias: ['InfA'] }], ['Verbose', { tipo: 'switch', alias: ['vb'] }],
  ['Debug', { tipo: 'switch', alias: ['db'] }], ['ErrorVariable', { alias: ['EV'] }], ['WarningVariable', { alias: ['WV'] }],
  ['InformationVariable', { alias: ['IV'] }], ['OutVariable', { alias: ['OV'] }], ['OutBuffer', { tipo: 'numero', alias: ['OB'] }],
  ['PipelineVariable', { alias: ['PV'] }]
].map(parametro);
const CONFIRMAR = [['WhatIf', { tipo: 'switch', alias: ['wi'] }], ['Confirm', { tipo: 'switch', alias: ['cf'] }]].map(parametro);

// def: { alias, modulo, version, parametros: [[nombre, opciones]], cambia (admite -WhatIf), ejecutar(c) }
function definir(nombre, def) {
  const d = { nombre, tipoComando: 'Cmdlet', version: '3.1.0.0', modulo: 'Microsoft.PowerShell.Management', ...def,
    parametros: (def.parametros || []).map(parametro) };
  d.clase ??= 'Microsoft.PowerShell.Commands.' + nombre.replace('-', '') + 'Command';
  d.todos = [...d.parametros, ...COMUNES, ...(d.cambia ? CONFIRMAR : [])];
  REGISTRO.set(nombre.toLowerCase(), d);
  for (const a of d.alias || []) ALIAS.set(a.toLowerCase(), d);
  return d;
}
// Programas de Windows (whoami.exe, ipconfig.exe…): reciben los argumentos como texto.
function nativo(nombre, ejecutar, opciones = {}) {
  const d = { nombre: nombre + '.exe', tipoComando: 'Application', nativo: true, ejecutar, version: '10.0.26100.1',
    ruta: 'C:\\Windows\\system32\\' + nombre + '.exe', ...opciones };
  REGISTRO.set(nombre.toLowerCase(), d);
  REGISTRO.set(nombre.toLowerCase() + '.exe', d);
  return d;
}
function resolver(nombre) {
  const n = nombre.toLowerCase();
  return REGISTRO.get(n) ?? ALIAS.get(n) ?? null;
}
const cmdlets = () => [...new Set(REGISTRO.values())].filter(d => !d.nativo);
const alias = () => [...ALIAS.entries()].map(([a, d]) => ({ alias: (d.aliasVisibles?.[a] ?? a), destino: d.nombre }));
const programas = () => [...new Set(REGISTRO.values())].filter(d => d.nativo);

class ErrorEnlace extends Error {
  constructor(clave, datos, nodo, id, categoria = 'InvalidArgument') {
    super(clave);
    Object.assign(this, { clave, datos, nodo, id, categoria });
  }
}
function buscarParametro(def, nombre, nodo) {
  const n = nombre.toLowerCase();
  const nombres = p => [p.nombre, ...p.alias].map(x => x.toLowerCase());
  const exacto = def.todos.find(p => nombres(p).includes(n));
  if (exacto) return exacto;
  const candidatos = def.todos.filter(p => nombres(p).some(x => x.startsWith(n)));
  if (candidatos.length === 1) return candidatos[0];
  if (!candidatos.length) throw new ErrorEnlace('parametro_no_encontrado', { n: nombre }, nodo, 'NamedParameterNotFound');
  throw new ErrorEnlace('parametro_ambiguo', { n: nombre, lista: candidatos.map(p => '-' + p.nombre).join(' ') }, nodo, 'AmbiguousParameter');
}
function convertir(par, valor, nodo) {
  switch (par.tipo) {
    case 'switch': return aBool(valor);
    case 'texto': return Array.isArray(valor) && valor.length === 1 ? aTexto(valor[0]) : aTexto(valor);
    case 'lista': return lista(valor).map(x => x === null ? x : typeof x === 'string' || typeof x === 'number' ? aTexto(x) : x);
    case 'listaValores': return lista(valor);
    case 'numero':
      try { return aNumero(Array.isArray(valor) ? valor[0] : valor); } catch {
        throw new ErrorEnlace('enlace_conversion', { n: par.nombre, v: aTexto(valor), tipo: 'System.Int32' }, nodo, 'CannotConvertArgumentNoMessage');
      }
    case 'conjunto': {
      const valores = par.lista ? lista(valor).map(aTexto) : [aTexto(Array.isArray(valor) ? valor[0] : valor)];
      const normales = valores.map(v => {
        const encontrado = par.valores.find(x => x.toLowerCase() === v.toLowerCase());
        if (!encontrado) throw new ErrorEnlace('conjunto', { n: par.nombre, v, lista: par.valores.join(',') }, nodo, 'ParameterArgumentValidationError');
        return encontrado;
      });
      return par.lista ? normales : normales[0];
    }
    default: return valor;
  }
}
// args: [{ parametro?, valor, nodo }] ya evaluados. Devuelve los parámetros con su nombre canónico.
function ligar(def, args, nodoComando, hayEntrada) {
  const p = {}, posicionales = [];
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (a.parametro === undefined) { posicionales.push(a); continue; }
    const par = buscarParametro(def, a.parametro, a.nodo);
    if (par.tipo === 'switch') { p[par.nombre] = a.valor === undefined ? true : aBool(a.valor); continue; }
    let valor = a.valor;
    if (valor === undefined) {
      const sig = args[k + 1];
      if (!sig || sig.parametro !== undefined)
        throw new ErrorEnlace('falta_argumento', { n: par.nombre, tipo: par.tipoNet ?? TIPOS_NET[par.tipo] ?? 'System.Object' }, a.nodo, 'MissingArgument');
      valor = sig.valor;
      k++;
    }
    p[par.nombre] = valor;
  }
  const libres = def.parametros.filter(x => x.pos !== undefined && !(x.nombre in p)).sort((x, y) => x.pos - y.pos);
  for (const a of posicionales) {
    const par = libres.shift();
    if (!par) throw new ErrorEnlace('posicional', { a: aTexto(a.valor) }, nodoComando, 'PositionalParameterNotFound');
    p[par.nombre] = a.valor;
  }
  for (const par of def.todos) if (par.nombre in p) p[par.nombre] = convertir(par, p[par.nombre], nodoComando);
  const faltan = def.parametros.filter(x => x.obligatorio && !(x.nombre in p) && !(x.tuberia && hayEntrada));
  if (faltan.length) throw new ErrorEnlace('obligatorio', { lista: faltan.map(x => x.nombre).join(', ') }, nodoComando, 'MissingMandatoryParameter');
  return p;
}

PS.Comandos = { definir, nativo, resolver, cmdlets, alias, programas, ligar, ErrorEnlace };
if (typeof module !== 'undefined') module.exports = PS.Comandos;
})(globalThis.CR = globalThis.CR || {});
