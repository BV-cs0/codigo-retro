(function (CR) {
'use strict';
// PowerShell simulado: los valores (objetos, tablas, fechas), sus conversiones y sus operadores.
// Igual que Windows PowerShell 5.1: al convertir a texto se usa la cultura invariable,
// y al mostrar en pantalla, la del idioma (3,5 en español).
const PS = CR.PS = CR.PS || {};

class Obj {
  // tipo: el tipo .NET, que decide cómo se muestra; props: propiedades en orden.
  constructor(tipo, props, opciones = {}) {
    this.tipo = tipo;
    this.props = props;
    this.texto = opciones.texto;
    this.ref = opciones.ref;
    this.vista = opciones.vista;
  }
}
class Tabla {
  constructor(ordenada = false) { this.mapa = new Map(); this.ordenada = ordenada; }
  obtener(k) { return this.mapa.get(aTexto(k).toLowerCase())?.valor ?? null; }
  poner(k, valor) {
    const c = aTexto(k).toLowerCase();
    this.mapa.set(c, { clave: this.mapa.get(c)?.clave ?? k, valor });
  }
  tiene(k) { return this.mapa.has(aTexto(k).toLowerCase()); }
  quitar(k) { this.mapa.delete(aTexto(k).toLowerCase()); }
  entradas() { return [...this.mapa.values()]; }
}
class Fecha {
  constructor(ms) { this.ms = ms; }
  static de(anio, mes, dia, hora = 0, minuto = 0, segundo = 0) {
    return new Fecha(Date.UTC(anio, mes - 1, dia, hora, minuto, segundo));
  }
  partes() {
    const d = new Date(this.ms);
    return { anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate(), hora: d.getUTCHours(),
      minuto: d.getUTCMinutes(), segundo: d.getUTCSeconds(), semana: d.getUTCDay() };
  }
  sumar(ms) { return new Fecha(this.ms + ms); }
}
class Bloque { constructor(nodo) { this.nodo = nodo; this.texto = nodo.texto; } }
class Secreto { constructor(texto) { this.texto = texto; } }
class TipoLit { constructor(nombre) { this.nombre = nombre; } }
class ErrorValor extends Error {
  constructor(clave, datos = {}) { super(clave); this.clave = clave; this.datos = datos; }
}

const DIAS = { es: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
  en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] };
const MESES = { es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre',
  'noviembre', 'diciembre'], en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'] };
const dos = n => String(n).padStart(2, '0');
const hora12 = h => (h % 12 || 12);
const ampm = h => h < 12 ? 'AM' : 'PM';
const fechas = {
  corta(f, idioma) { const p = f.partes(); return idioma === 'en' ? `${p.mes}/${p.dia}/${p.anio}` : `${dos(p.dia)}/${dos(p.mes)}/${p.anio}`; },
  horaCorta(f, idioma) { const p = f.partes(); return idioma === 'en' ? `${hora12(p.hora)}:${dos(p.minuto)} ${ampm(p.hora)}` : `${p.hora}:${dos(p.minuto)}`; },
  hora(f, idioma) {
    const p = f.partes();
    return idioma === 'en' ? `${hora12(p.hora)}:${dos(p.minuto)}:${dos(p.segundo)} ${ampm(p.hora)}` : `${p.hora}:${dos(p.minuto)}:${dos(p.segundo)}`;
  },
  general(f, idioma) { return fechas.corta(f, idioma) + ' ' + fechas.hora(f, idioma); },
  larga(f, idioma) {
    const p = f.partes();
    return idioma === 'en' ? `${DIAS.en[p.semana]}, ${MESES.en[p.mes - 1]} ${p.dia}, ${p.anio}` :
      `${DIAS.es[p.semana]}, ${p.dia} de ${MESES.es[p.mes - 1]} de ${p.anio}`;
  },
  invariable(f) { const p = f.partes(); return `${dos(p.mes)}/${dos(p.dia)}/${p.anio} ${dos(p.hora)}:${dos(p.minuto)}:${dos(p.segundo)}`; },
  // Formatos a medida: yyyy, MM, dd, HH, mm, ss (los que usa el curso).
  medida(f, formato) {
    const p = f.partes();
    return formato.replace(/yyyy|MM|dd|HH|mm|ss|M|d|H/g, t => ({ yyyy: p.anio, MM: dos(p.mes), dd: dos(p.dia),
      HH: dos(p.hora), mm: dos(p.minuto), ss: dos(p.segundo), M: p.mes, d: p.dia, H: p.hora })[t]);
  }
};

function numeroTexto(n, idioma) {
  if (Number.isInteger(n)) return String(n);
  if (!Number.isFinite(n)) return Number.isNaN(n) ? 'NaN' : n > 0 ? 'Infinity' : '-Infinity';
  const t = String(Number(n.toPrecision(15)));
  return idioma === 'es' ? t.replace('.', ',') : t;
}
function aTexto(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return numeroTexto(v);
  if (Array.isArray(v)) return v.map(aTexto).join(' ');
  if (v instanceof Fecha) return fechas.invariable(v);
  if (v instanceof Obj) {
    if (v.texto !== undefined) return v.texto;
    if (/PSCustomObject$|^Selected\./.test(v.tipo))
      return '@{' + Object.entries(v.props).map(([k, x]) => k + '=' + aTexto(x)).join('; ') + '}';
    return v.tipo;
  }
  if (v instanceof Tabla) return 'System.Collections.' + (v.ordenada ? 'Specialized.OrderedDictionary' : 'Hashtable');
  if (v instanceof Bloque) return v.texto;
  if (v instanceof Secreto) return 'System.Security.SecureString';
  if (v instanceof TipoLit) return v.nombre;
  return String(v);
}
// Para la pantalla: números y fechas con la cultura del idioma.
function aTextoCultura(v, idioma) {
  if (typeof v === 'number') return numeroTexto(v, idioma);
  if (v instanceof Fecha) return fechas.general(v, idioma);
  return aTexto(v);
}
function aBool(v) {
  if (v === null || v === undefined) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 1 || (v.length === 1 && aBool(v[0]));
  return true;
}
const MULTIPLOS = { kb: 1024, mb: 1024 ** 2, gb: 1024 ** 3, tb: 1024 ** 4 };
function intentaNumero(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return Number(v);
  if (v === null || v === undefined) return 0;
  if (typeof v !== 'string') return undefined;
  const t = v.trim();
  if (/^0x[0-9a-f]+$/i.test(t)) return parseInt(t, 16);
  const m = t.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(kb|mb|gb|tb)?$/i);
  return m ? Number(m[1]) * (m[2] ? MULTIPLOS[m[2].toLowerCase()] : 1) : undefined;
}
function aNumero(v, tipo = 'System.Int32') {
  const n = intentaNumero(v);
  if (n === undefined) throw new ErrorValor('conversion', { valor: aTexto(v), tipo });
  return n;
}
const lista = v => v === null || v === undefined ? [] : Array.isArray(v) ? v : [v];
// [int] redondea al par más cercano, como .NET.
function redondear(n, decimales = 0) {
  const f = 10 ** decimales, x = n * f, r = Math.round(x);
  return (Math.abs(x % 1) === 0.5 ? (r % 2 === 0 ? r : r - 1) : r) / f;
}

// --- Comparaciones: las de texto no distinguen mayúsculas salvo con el prefijo c (-ceq, -clike…).
function cmpTexto(a, b, sensible) {
  if (sensible) return a < b ? -1 : a > b ? 1 : 0;
  return a.localeCompare(b, 'es', { sensitivity: 'accent' }) || a.localeCompare(b, 'es');
}
function comparar(a, b, sensible = false) {
  const nulo = x => x === null || x === undefined;
  if (nulo(a) || nulo(b)) return nulo(a) && nulo(b) ? 0 : nulo(a) ? -1 : 1;
  if (typeof a === 'number' || typeof a === 'boolean') {
    const nb = intentaNumero(b);
    return nb === undefined ? cmpTexto(aTexto(a), aTexto(b), sensible) : Number(a) - nb;
  }
  if (a instanceof Fecha && b instanceof Fecha) return a.ms - b.ms;
  return cmpTexto(aTexto(a), aTexto(b), sensible);
}
function igual(a, b, sensible = false) {
  if (a === null || a === undefined) return b === null || b === undefined;
  if (b === null || b === undefined) return false;
  if (typeof a === 'number') return intentaNumero(b) === a;
  if (typeof a === 'boolean') return a === aBool(b);
  if (a instanceof Fecha) return b instanceof Fecha && a.ms === b.ms;
  if (typeof a === 'string' || typeof b === 'string') {
    const x = aTexto(a), y = aTexto(b);
    return sensible ? x === y : x.toLowerCase() === y.toLowerCase();
  }
  return a === b;
}
const escapar = c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function comodin(patron, sensible = false) {
  let re = '';
  for (let i = 0; i < patron.length; i++) {
    const c = patron[i];
    const fin = c === '[' ? patron.indexOf(']', i + 1) : -1;
    if (c === '*') re += '.*';
    else if (c === '?') re += '.';
    else if (fin > i) { re += '[' + patron.slice(i + 1, fin).replace(/\\/g, '\\\\') + ']'; i = fin; }
    else if (c === '`' && i + 1 < patron.length) re += escapar(patron[++i]);
    else re += escapar(c);
  }
  return new RegExp('^' + re + '$', sensible ? 's' : 'is');
}
const tieneComodin = t => /[*?[]/.test(t);
function expresionRegular(patron, sensible, global = false) {
  try { return new RegExp(aTexto(patron), (sensible ? '' : 'i') + (global ? 'g' : '')); } catch {
    throw new ErrorValor('regex', { patron: aTexto(patron) });
  }
}

// --- Operadores binarios. ctx.coincidencias(m) guarda $Matches.
const BASE = new Set(['eq', 'ne', 'gt', 'ge', 'lt', 'le', 'like', 'notlike', 'match', 'notmatch', 'contains',
  'notcontains', 'in', 'notin', 'replace', 'split']);
function prefijo(op) { return /^[ci]/.test(op) && BASE.has(op.slice(1)) ? [op.slice(1), op[0] === 'c'] : [op, false]; }
function escalar(op, x, b, sensible, ctx, solo) {
  switch (op) {
    case 'eq': return igual(x, b, sensible);
    case 'ne': return !igual(x, b, sensible);
    case 'gt': return comparar(x, b, sensible) > 0;
    case 'ge': return comparar(x, b, sensible) >= 0;
    case 'lt': return comparar(x, b, sensible) < 0;
    case 'le': return comparar(x, b, sensible) <= 0;
    case 'like': return comodin(aTexto(b), sensible).test(aTexto(x));
    case 'notlike': return !comodin(aTexto(b), sensible).test(aTexto(x));
    case 'match': case 'notmatch': {
      const m = expresionRegular(b, sensible).exec(aTexto(x));
      if (m && solo) ctx?.coincidencias(m);
      return op === 'match' ? Boolean(m) : !m;
    }
  }
}
function formatoValor(v, formato, idioma) {
  if (v instanceof Fecha && formato) return fechas.medida(v, formato);
  const m = formato?.match(/^([NFDP])(\d*)$/i);
  if (!m || typeof intentaNumero(v) !== 'number') return aTextoCultura(v, idioma);
  const n = aNumero(v), letra = m[1].toUpperCase();
  const decimales = m[2] === '' ? (letra === 'D' ? 0 : 2) : Number(m[2]);
  if (letra === 'D') return String(Math.trunc(n)).padStart(decimales, '0');
  const valor = letra === 'P' ? n * 100 : n;
  let t = new Intl.NumberFormat(idioma === 'en' ? 'en-US' : 'de-DE', { minimumFractionDigits: decimales,
    maximumFractionDigits: decimales, useGrouping: letra !== 'F' }).format(valor);
  if (letra === 'P') t += idioma === 'en' ? '%' : ' %';
  return t;
}
function formatear(plantilla, args, idioma) {
  return aTexto(plantilla).replace(/\{\{|\}\}|\{(\d+)(?:,(-?\d+))?(?::([^}]*))?\}/g, (m, i, ancho, formato) => {
    if (m === '{{' || m === '}}') return m[0];
    let t = formatoValor(args[Number(i)], formato, idioma);
    if (ancho) t = Number(ancho) < 0 ? t.padEnd(-Number(ancho)) : t.padStart(Number(ancho));
    return t;
  });
}
function sumar(a, b) {
  if (Array.isArray(a)) return [...a, ...lista(b)];
  if (a instanceof Tabla) {
    const t = new Tabla(a.ordenada);
    for (const { clave, valor } of [...a.entradas(), ...(b instanceof Tabla ? b.entradas() : [])]) t.poner(clave, valor);
    return t;
  }
  if (typeof a === 'string') return a + aTexto(b);
  if (a === null || a === undefined) return b;
  return aNumero(a) + aNumero(b);
}
function operar(op, a, b, ctx) {
  const [base, sensible] = prefijo(op);
  switch (base) {
    case 'eq': case 'ne': case 'gt': case 'ge': case 'lt': case 'le':
    case 'like': case 'notlike': case 'match': case 'notmatch':
      return Array.isArray(a) ? a.filter(x => escalar(base, x, b, sensible, ctx, false)) : escalar(base, a, b, sensible, ctx, true);
    case 'contains': return lista(a).some(x => igual(x, b, sensible));
    case 'notcontains': return !lista(a).some(x => igual(x, b, sensible));
    case 'in': return lista(b).some(x => igual(x, a, sensible));
    case 'notin': return !lista(b).some(x => igual(x, a, sensible));
    case 'replace': {
      const [patron, reemplazo = ''] = lista(b);
      const re = expresionRegular(patron, sensible, true), r = aTexto(reemplazo).replace(/\$0/g, '$$&');
      return Array.isArray(a) ? a.map(x => aTexto(x).replace(re, r)) : aTexto(a).replace(re, r);
    }
    case 'split': return lista(a).flatMap(x => aTexto(x).split(expresionRegular(lista(b)[0], sensible)));
    case 'join': return lista(a).map(aTexto).join(aTexto(b));
    case 'f': return formatear(a, lista(b), ctx?.idioma);
    case 'is': return esTipo(a, b);
    case 'isnot': return !esTipo(a, b);
    case 'as': try { return convertir(aTexto(b), a); } catch { return null; }
    case '+': return sumar(a, b);
    case '-': return aNumero(a) - aNumero(b);
    case '*':
      if (typeof a === 'string') return a.repeat(Math.max(0, aNumero(b)));
      if (Array.isArray(a)) return Array.from({ length: Math.max(0, aNumero(b)) }, () => a).flat();
      return aNumero(a) * aNumero(b);
    case '/': case '%': {
      const x = aNumero(a), y = aNumero(b);
      if (y === 0) throw new ErrorValor('division');
      return base === '/' ? x / y : x % y;
    }
  }
  throw new ErrorValor('operador', { op });
}
function esTipo(v, tipo) {
  const t = (tipo instanceof TipoLit ? tipo.nombre : aTexto(tipo)).toLowerCase();
  if (['int', 'int32', 'long', 'double'].includes(t)) return typeof v === 'number' && (t === 'double' || Number.isInteger(v));
  if (t === 'string') return typeof v === 'string';
  if (t === 'bool' || t === 'boolean') return typeof v === 'boolean';
  if (t === 'array' || t === 'object[]') return Array.isArray(v);
  if (t === 'datetime') return v instanceof Fecha;
  if (t === 'hashtable') return v instanceof Tabla;
  return v instanceof Obj && v.tipo.toLowerCase().endsWith(t);
}
function convertir(tipo, v) {
  const t = tipo.toLowerCase().replace(/^system\./, '');
  if (['int', 'int32', 'long', 'int64', 'byte'].includes(t)) return redondear(aNumero(v));
  if (['double', 'float', 'single', 'decimal'].includes(t)) return aNumero(v, 'System.Double');
  if (t === 'string') return aTexto(v);
  if (t === 'bool' || t === 'boolean') return aBool(v);
  if (t === 'array' || t === 'object[]' || t === 'string[]') return lista(v).map(x => t === 'string[]' ? aTexto(x) : x);
  if (t === 'datetime') {
    if (v instanceof Fecha) return v;
    const m = aTexto(v).match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (!m) throw new ErrorValor('conversion', { valor: aTexto(v), tipo: 'System.DateTime' });
    return Fecha.de(+m[1], +m[2], +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  }
  if (t === 'pscustomobject') {
    if (!(v instanceof Tabla)) return v;
    return new Obj('System.Management.Automation.PSCustomObject', Object.fromEntries(v.entradas().map(e => [aTexto(e.clave), e.valor])));
  }
  if (t === 'ordered') return v;
  if (t === 'char') return aTexto(v)[0] ?? '';
  throw new ErrorValor('tipo', { tipo });
}

// --- Miembros: propiedades y métodos de los valores.
function propiedad(o, nombre) {
  const clave = Object.keys(o.props).find(k => k.toLowerCase() === nombre.toLowerCase());
  return clave === undefined ? undefined : o.props[clave];
}
function miembro(v, nombre) {
  const n = nombre.toLowerCase();
  if (v === null || v === undefined) return null;
  if (Array.isArray(v)) {
    if (n === 'count' || n === 'length') return v.length;
    return v.flatMap(x => { const r = miembro(x, nombre); return r === null ? [] : [r]; });
  }
  if (typeof v === 'string') return n === 'length' ? v.length : n === 'count' ? 1 : null;
  if (v instanceof Tabla) {
    if (n === 'count' && !v.tiene('count')) return v.mapa.size;
    if (n === 'keys' && !v.tiene('keys')) return v.entradas().map(e => e.clave);
    if (n === 'values' && !v.tiene('values')) return v.entradas().map(e => e.valor);
    return v.obtener(nombre);
  }
  if (v instanceof Fecha) {
    const p = v.partes();
    const valores = { year: p.anio, month: p.mes, day: p.dia, hour: p.hora, minute: p.minuto, second: p.segundo,
      dayofweek: DIAS.en[p.semana], date: Fecha.de(p.anio, p.mes, p.dia) };
    return valores[n] ?? null;
  }
  if (v instanceof Obj) {
    const p = propiedad(v, nombre);
    if (p !== undefined) return p;
    return n === 'count' || n === 'length' ? 1 : null;
  }
  return n === 'count' ? 1 : null;
}
const METODOS_TEXTO = {
  toupper: t => t.toUpperCase(), tolower: t => t.toLowerCase(), trim: (t, a) => a.length ? recortar(t, a[0], 3) : t.trim(),
  trimstart: (t, a) => a.length ? recortar(t, a[0], 1) : t.trimStart(), trimend: (t, a) => a.length ? recortar(t, a[0], 2) : t.trimEnd(),
  contains: (t, a) => t.includes(aTexto(a[0])), startswith: (t, a) => t.startsWith(aTexto(a[0])),
  endswith: (t, a) => t.endsWith(aTexto(a[0])), replace: (t, a) => t.split(aTexto(a[0])).join(aTexto(a[1])),
  split: (t, a) => a.length ? t.split(new RegExp('[' + escapar(aTexto(a[0])) + ']')) : t.split(/\s/),
  substring: (t, a) => a.length > 1 ? t.substr(aNumero(a[0]), aNumero(a[1])) : t.slice(aNumero(a[0])),
  indexof: (t, a) => t.indexOf(aTexto(a[0])), tostring: t => t, padleft: (t, a) => t.padStart(aNumero(a[0])),
  padright: (t, a) => t.padEnd(aNumero(a[0])), equals: (t, a) => t === aTexto(a[0])
};
function recortar(t, caracteres, lados) {
  const juego = new Set(aTexto(caracteres));
  let i = 0, j = t.length;
  if (lados & 1) while (i < j && juego.has(t[i])) i++;
  if (lados & 2) while (j > i && juego.has(t[j - 1])) j--;
  return t.slice(i, j);
}
function nombreTipo(v) {
  if (typeof v === 'string') return 'System.String';
  if (typeof v === 'number') return Number.isInteger(v) ? 'System.Int32' : 'System.Double';
  if (typeof v === 'boolean') return 'System.Boolean';
  if (Array.isArray(v)) return 'System.Object[]';
  if (v instanceof Fecha) return 'System.DateTime';
  if (v instanceof Tabla) return 'System.Collections.Hashtable';
  if (v instanceof Obj) return v.tipo;
  return 'System.Object';
}
function metodo(v, nombre, args, idioma) {
  const n = nombre.toLowerCase();
  if (typeof v === 'string' && METODOS_TEXTO[n]) return METODOS_TEXTO[n](v, args);
  if (n === 'tostring') {
    if (v instanceof Fecha) return args.length ? fechas.medida(v, aTexto(args[0])) : fechas.general(v, idioma);
    if (typeof v === 'number' && args.length) return formatoValor(v, aTexto(args[0]), idioma);
    return aTexto(v);
  }
  if (v instanceof Fecha) {
    const unidades = { adddays: 864e5, addhours: 36e5, addminutes: 6e4, addseconds: 1e3 };
    if (unidades[n]) return v.sumar(aNumero(args[0]) * unidades[n]);
    if (n === 'toshortdatestring') return fechas.corta(v, idioma);
  }
  if (Array.isArray(v) && n === 'contains') return v.some(x => igual(x, args[0], true));
  if (v instanceof Tabla) {
    if (n === 'containskey') return v.tiene(args[0]);
    if (n === 'add') { v.poner(args[0], args[1]); return undefined; }
    if (n === 'remove') { v.quitar(args[0]); return undefined; }
  }
  if (v === null || v === undefined) throw new ErrorValor('metodo_nulo');
  throw new ErrorValor('metodo', { tipo: nombreTipo(v), nombre });
}

PS.Valores = { Obj, Tabla, Fecha, Bloque, Secreto, TipoLit, ErrorValor, fechas, aTexto, aTextoCultura, aBool, aNumero,
  intentaNumero, lista, redondear, comparar, igual, comodin, tieneComodin, operar, convertir, esTipo, miembro, metodo,
  propiedad, nombreTipo, formatear, formatoValor, numeroTexto };
if (typeof module !== 'undefined') module.exports = PS.Valores;
})(globalThis.CR = globalThis.CR || {});
