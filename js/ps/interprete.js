(function (CR) {
'use strict';
// PowerShell simulado: ejecuta el árbol de sintaxis. El programa se trata como si se tecleara en una consola:
// cada entrada completa se muestra tras su prompt («PS C:\Users\aprendiz> orden», «>> » si sigue en otra línea)
// y la salida de cada sentencia se formatea al terminar, como al escribirla a mano.
const PS = CR.PS = CR.PS || {};
if (typeof module !== 'undefined') {
  for (const m of ['valores', 'textos', 'sintaxis', 'formato', 'comandos', 'disco', 'equipo']) require('./' + m);
}
const V = PS.Valores;
const { Obj, Tabla, Bloque, TipoLit, ErrorValor, aTexto, aBool, aNumero, lista } = V;
const { ErrorSintaxis } = PS.Sintaxis;
const LIMITE = 200000;

class ErrorPS extends Error { constructor(registro) { super(registro.mensaje); this.registro = registro; } }
class Control { constructor(tipo, valor) { this.tipo = tipo; this.valor = valor; } }
class Pendiente { constructor(pregunta, oculta) { this.pregunta = pregunta; this.oculta = oculta; } }

const colapsar = a => a.length === 0 ? null : a.length === 1 ? a[0] : a;
const enumerar = v => Array.isArray(v) ? v : v === null || v === undefined ? [] : [v];

class Sesion {
  constructor(opciones = {}) {
    this.idioma = opciones.idioma === 'en' ? 'en' : 'es';
    this.T = PS.Textos[this.idioma];
    this.eq = PS.Equipo.crear(opciones, this.idioma);
    this.fs = this.eq.disco;
    this.variables = new Map();
    this.entradas = (opciones.entradas || []).slice();
    this.interactiva = Boolean(opciones.interactiva);
    this.cwd = this.eq.inicio;
    this.pasos = 0;
    this.items = [];
    this.errores = [];
    this.exito = true;
    this.fuente = null;
    this.resultado = { salida: '', error: '', eventos: [], codigo: 0, guia: [], bloques: [] };
  }
  t(es, en) { return this.idioma === 'en' ? en : es; }
  escribir(texto, estilo = '') {
    if (!texto) return;
    this.resultado.salida += texto;
    this.resultado.eventos.push({ texto, estilo });
  }
  escribirError(texto) {
    this.resultado.error += texto;
    this.resultado.eventos.push({ texto, estilo: 'error' });
  }
  // Lo que se ve en la consola pero no es salida del programa: el prompt con la orden y lo que se teclea en Read-Host.
  eco(texto) { this.resultado.eventos.push({ texto, estilo: 'eco' }); }
  get prompt() { return 'PS ' + PS.Disco.rutaVisible(this.cwd) + '> '; }
}

// --- Errores con el formato de PowerShell 5.1 en una consola de 120 columnas.
const ANCHO_ERROR = 119;
// fuente: { codigo, base, archivo }. En la consola, las líneas se cuentan desde la orden escrita (base);
// en un script .ps1, desde el principio del archivo.
function ubicar(fuente, pos) {
  const { codigo, base = 0 } = fuente;
  const inicioLinea = Math.max(base, codigo.lastIndexOf('\n', pos - 1) + 1);
  const finLinea = codigo.indexOf('\n', pos) < 0 ? codigo.length : codigo.indexOf('\n', pos);
  const linea = codigo.slice(base, pos).split('\n').length;
  return { linea, columna: pos - inicioLinea + 1, texto: codigo.slice(inicioLinea, finLinea), finLinea };
}
function lineaPosicion(fuente, u, s) {
  if (!fuente.archivo) return s.T.enLinea(u.linea, u.columna);
  return s.idioma === 'en' ? `At ${fuente.archivo}:${u.linea} char:${u.columna}` : `En ${fuente.archivo}: ${u.linea} Carácter: ${u.columna}`;
}
// El mensaje se parte por palabras; las líneas de CategoryInfo, por letras y con sangría, como hace la consola.
function partirPalabras(texto) {
  return texto.split('\n').map(linea => {
    const lineas = [];
    let actual = '';
    for (const palabra of linea.split(' ')) {
      if (actual && (actual + ' ' + palabra).length > ANCHO_ERROR) { lineas.push(actual); actual = palabra; }
      else actual = actual ? actual + ' ' + palabra : palabra;
    }
    return [...lineas, actual].join('\n');
  }).join('\n');
}
function partirLetras(linea) {
  const trozos = [];
  while (linea.length > ANCHO_ERROR) { trozos.push(linea.slice(0, ANCHO_ERROR - 1) + ' '); linea = '   ' + linea.slice(ANCHO_ERROR - 1); }
  return [...trozos, linea].join('\n');
}
const acortar = t => t.length > 40 ? t.slice(0, 15) + '...' + t.slice(-15) : t;
function textoError(r, s) {
  let t = partirPalabras((r.comando ? r.comando + ' : ' : '') + r.mensaje) + '\n';
  const fuente = r.fuente ?? s.fuente;
  if (r.pos !== undefined && fuente) {
    const u = ubicar(fuente, r.pos);
    const trozo = fuente.codigo.slice(r.pos, Math.min(r.fin ?? r.pos + 1, u.finLinea)).replace(/\s+$/, '');
    t += lineaPosicion(fuente, u, s) + '\n+ ' + u.texto + '\n+ ' + ' '.repeat(u.columna - 1) + '~'.repeat(Math.max(1, trozo.length)) + '\n';
  }
  const objetivo = r.objetivo === undefined || r.objetivo === '' ? ':' : acortar(String(r.objetivo)) + ':' + (r.tipoObjetivo ?? 'String');
  t += partirLetras('    + CategoryInfo          : ' + (r.categoria ?? 'NotSpecified') + ': (' + objetivo + ') [' +
    (r.actividad ?? r.comando ?? '') + '], ' + (r.excepcion ?? 'RuntimeException')) + '\n';
  t += partirLetras('    + FullyQualifiedErrorId : ' + (r.id ?? 'RuntimeException') + (r.clase ? ',' + r.clase : '')) + '\n \n';
  return t;
}
function textoErrorSintaxis(e, s, fuente) {
  const u = ubicar(fuente, Math.min(e.pos, fuente.codigo.length));
  return lineaPosicion(fuente, u, s) + '\n+ ' + u.texto + '\n+ ' + ' '.repeat(u.columna - 1) + '~\n' +
    partirPalabras(s.T[e.clave](e.datos)) + '\n    + CategoryInfo          : ParserError: (:) [], ParentContainsErrorRecordException\n' +
    '    + FullyQualifiedErrorId : ' + (PS.Textos.IDS_SINTAXIS[e.clave] ?? 'ParseException') + '\n \n';
}
const CATEGORIAS_VALOR = {
  conversion: ['InvalidArgument', 'InvalidCastFromStringToInteger'], division: ['NotSpecified', 'RuntimeException'],
  metodo: ['InvalidOperation', 'MethodNotFound'], metodo_nulo: ['InvalidOperation', 'InvokeMethodOnNull'],
  tipo: ['InvalidOperation', 'TypeNotFound'], indice_nulo: ['InvalidOperation', 'NullArray'],
  propiedad: ['InvalidOperation', 'PropertyNotFound'], regex: ['InvalidOperation', 'InvalidRegularExpression']
};
function deValor(e, s, nodo) {
  const [categoria, id] = CATEGORIAS_VALOR[e.clave] ?? ['NotSpecified', 'RuntimeException'];
  return new ErrorPS({ mensaje: s.T[e.clave]?.(e.datos) ?? e.clave, categoria, id, pos: nodo?.pos, fin: nodo?.fin });
}

// --- Variables.
function leerVariable(nombre, s) {
  const n = nombre.toLowerCase();
  if (n === 'true') return true;
  if (n === 'false') return false;
  if (n === 'null') return null;
  if (n === '_' || n === 'psitem') return s.items.length ? s.items[s.items.length - 1] : null;
  if (n.startsWith('env:')) return s.eq.entorno.get(n.slice(4))?.valor ?? null;
  if (s.variables.has(n)) return s.variables.get(n).valor;
  return PS.Equipo.automatica(n, s) ?? null;
}
function ponerVariable(nombre, valor, s) {
  const n = nombre.toLowerCase();
  if (n.startsWith('env:')) {
    if (valor === null || valor === '') s.eq.entorno.delete(n.slice(4));
    else s.eq.entorno.set(n.slice(4), { nombre: nombre.slice(4), valor: aTexto(valor) });
    return;
  }
  s.variables.set(n, { nombre, valor });
}

// --- Expresiones.
const ctxOperar = s => ({ idioma: s.idioma, coincidencias: m => ponerVariable('Matches', tablaCoincidencias(m), s) });
function tablaCoincidencias(m) {
  const t = new Tabla();
  m.forEach((v, i) => { if (v !== undefined) t.poner(i, v); });
  for (const [k, v] of Object.entries(m.groups || {})) if (v !== undefined) t.poner(k, v);
  return t;
}
function nombreMiembro(n, s) { return n.tipo === 'palabra' ? n.texto : aTexto(evaluar(n, s)); }
function evaluar(n, s) {
  if (++s.pasos > LIMITE) throw new ErrorPS({ mensaje: s.T.limite(), id: 'Limite' });
  switch (n.tipo) {
    case 'numero': case 'cadena': return n.valor;
    case 'palabra': return valorPalabra(n.texto);
    case 'expandible': return n.partes.map(p => p.texto ?? aTexto(evaluar(p.expr, s))).join('');
    case 'variable': return leerVariable(n.nombre, s);
    case 'subexpresion': return colapsar(ejecutarSentencias(n.sentencias, s));
    case 'arreglo': return ejecutarSentencias(n.sentencias, s);
    case 'parentesis': return valorSentencia(n.tuberia, s);
    case 'tabla': {
      const t = new Tabla(n.ordenada);
      for (const e of n.entradas) t.poner(e.clave.tipo === 'palabra' ? e.clave.texto : evaluar(e.clave, s), valorSentencia(e.valor, s));
      return t;
    }
    case 'bloqueScript': return new Bloque(n);
    case 'listaValores': case 'lista': return n.elementos.map(e => evaluar(e, s));
    case 'rango': {
      const a = Math.trunc(aNumero(evaluar(n.izq, s))), b = Math.trunc(aNumero(evaluar(n.der, s)));
      if (Math.abs(b - a) > 50000) throw new ErrorPS({ mensaje: s.T.limite(), id: 'Limite' });
      return Array.from({ length: Math.abs(b - a) + 1 }, (_, i) => a <= b ? a + i : a - i);
    }
    case 'no': return !aBool(evaluar(n.expr, s));
    case 'negativo': return -aNumero(evaluar(n.expr, s));
    case 'logico': {
      const a = aBool(evaluar(n.izq, s));
      if (n.op === 'and') return a && aBool(evaluar(n.der, s));
      if (n.op === 'or') return a || aBool(evaluar(n.der, s));
      return a !== aBool(evaluar(n.der, s));
    }
    case 'binario': return V.operar(n.op, evaluar(n.izq, s), n.unarioTexto ? n.der : evaluar(n.der, s), ctxOperar(s));
    case 'conversion': {
      if (n.a.toLowerCase() === 'ordered' && n.expr.tipo === 'tabla') return evaluar({ ...n.expr, ordenada: true }, s);
      return V.convertir(n.a, evaluar(n.expr, s));
    }
    case 'tipo': return new TipoLit(n.nombre);
    case 'miembro':
      if (n.estatico) return estatico(n.objeto, nombreMiembro(n.nombre, s), null, s);
      return V.miembro(evaluar(n.objeto, s), nombreMiembro(n.nombre, s));
    case 'metodo': {
      const args = n.args.map(a => evaluar(a, s));
      if (n.objeto.tipo === 'tipo' || n.estatico) return estatico(n.objeto, nombreMiembro(n.nombre, s), args, s);
      return V.metodo(evaluar(n.objeto, s), nombreMiembro(n.nombre, s), args, s.idioma);
    }
    case 'indice': return indexar(evaluar(n.objeto, s), evaluar(n.indice, s));
  }
  throw new ErrorValor('operador', { op: n.tipo });
}
function valorPalabra(texto) {
  const n = V.intentaNumero(texto);
  return n !== undefined && /^[+-]?[\d.]/.test(texto) && !/^\d+\.\d+\./.test(texto) ? n : texto;
}
function indexar(v, i) {
  if (v === null || v === undefined) throw new ErrorValor('indice_nulo');
  if (v instanceof Tabla) return v.obtener(i);
  if (Array.isArray(i)) return i.map(k => indexar(v, k));
  const arr = typeof v === 'string' ? [...v] : enumerar(v);
  const k = aNumero(i);
  return arr[k < 0 ? arr.length + k : k] ?? null;
}
function estatico(tipo, nombre, args, s) {
  const t = (tipo.nombre ?? '').toLowerCase().replace(/^system\./, ''), n = nombre.toLowerCase();
  if (t === 'math') {
    const a = (args || []).map(x => aNumero(x));
    const f = { round: () => V.redondear(a[0], a[1] ?? 0), max: () => Math.max(a[0], a[1]), min: () => Math.min(a[0], a[1]),
      abs: () => Math.abs(a[0]), floor: () => Math.floor(a[0]), ceiling: () => Math.ceil(a[0]), sqrt: () => Math.sqrt(a[0]),
      pow: () => a[0] ** a[1], pi: () => Math.PI }[n];
    if (f) return f();
  }
  if (t === 'datetime' && n === 'now') return s.eq.ahora();
  if (t === 'environment' && n === 'username') return s.eq.usuario;
  if (t === 'environment' && n === 'machinename') return s.eq.equipo;
  throw new ErrorValor('metodo', { tipo: tipo.nombre, nombre });
}

// --- Sentencias.
function valorSentencia(n, s) {
  if (n.tipo === 'tuberia' && n.elementos.length === 1 && n.elementos[0].tipo === 'expresion' && !n.redirecciones.length)
    return evaluar(n.elementos[0].expr, s);
  if (n.tipo === 'asignar') { asignar(n, s); return leerObjetivo(n.objetivo, s); }
  return colapsar(ejecutarSentencia(n, s));
}
function leerObjetivo(o, s) {
  if (o.tipo === 'conversion') return leerVariable(o.expr.nombre, s);
  return evaluar(o, s);
}
function asignar(n, s) {
  let valor = valorSentencia(n.valor, s);
  const o = n.objetivo;
  if (n.op !== '=') valor = V.operar(n.op[0], leerObjetivo(o, s), valor, ctxOperar(s));
  if (o.tipo === 'variable') return ponerVariable(o.nombre, valor, s);
  if (o.tipo === 'conversion' && o.expr.tipo === 'variable') return ponerVariable(o.expr.nombre, V.convertir(o.a, valor), s);
  const destino = evaluar(o.objeto, s);
  if (o.tipo === 'indice') {
    const i = evaluar(o.indice, s);
    if (destino instanceof Tabla) return destino.poner(i, valor);
    if (Array.isArray(destino)) { destino[aNumero(i)] = valor; return; }
    throw new ErrorValor('indice_nulo');
  }
  const nombre = nombreMiembro(o.nombre, s);
  if (destino instanceof Tabla) return destino.poner(nombre, valor);
  if (destino instanceof Obj) {
    const clave = Object.keys(destino.props).find(k => k.toLowerCase() === nombre.toLowerCase());
    if (clave !== undefined) { destino.props[clave] = valor; return; }
  }
  throw new ErrorValor('propiedad', { n: nombre });
}
function ejecutarSentencias(sentencias, s) {
  const salida = [];
  for (const n of sentencias) salida.push(...ejecutarSentencia(n, s));
  return salida;
}
function ejecutarSentencia(n, s) {
  switch (n.tipo) {
    case 'asignar': asignar(n, s); return [];
    case 'tuberia': return ejecutarTuberia(n, s);
    case 'si': {
      for (const rama of n.ramas) if (aBool(valorSentencia(rama.condicion, s))) return ejecutarSentencias(rama.cuerpo, s);
      return n.otro ? ejecutarSentencias(n.otro, s) : [];
    }
    case 'paraCada': {
      const salida = [];
      for (const item of enumerar(valorSentencia(n.coleccion, s))) {
        ponerVariable(n.variable, item, s);
        if (bucle(() => salida.push(...ejecutarSentencias(n.cuerpo, s)))) break;
      }
      return salida;
    }
    case 'mientras': {
      const salida = [];
      while (aBool(valorSentencia(n.condicion, s))) {
        if (++s.pasos > LIMITE) throw new ErrorPS({ mensaje: s.T.limite(), id: 'Limite' });
        if (bucle(() => salida.push(...ejecutarSentencias(n.cuerpo, s)))) break;
      }
      return salida;
    }
    case 'salto': throw new Control(n.palabra, n.valor ? valorSentencia(n.valor, s) : undefined);
  }
  return [];
}
// Devuelve true si el bucle debe terminar (break).
function bucle(cuerpo) {
  try { cuerpo(); return false; } catch (e) {
    if (e instanceof Control && e.tipo === 'break') return true;
    if (e instanceof Control && e.tipo === 'continue') return false;
    throw e;
  }
}
function ejecutarTuberia(n, s) {
  const silencio = n.redirecciones.some(r => r.flujo === 2 && r.objetivo.tipo === 'variable' && r.objetivo.nombre.toLowerCase() === 'null');
  const previo = s.silencio;
  if (silencio) s.silencio = true;
  let datos;
  try {
    n.elementos.forEach((el, k) => {
      if (el.tipo === 'expresion') datos = enumerar(evaluar(el.expr, s));
      else datos = enumerar(invocar(el, k === 0 ? undefined : datos, s));
    });
  } finally { s.silencio = previo; }
  // > y >> guardan lo que se vería en pantalla, en UTF-16 como Out-File. «> $null» lo tira.
  for (const r of n.redirecciones.filter(x => x.flujo === 1)) {
    if (r.objetivo.tipo === 'variable' && r.objetivo.nombre.toLowerCase() === 'null') { datos = []; continue; }
    // Si no se puede escribir, el error es de Out-File, que es quien hace la redirección.
    try { PS.Disco.escribirTexto(s, aTexto(evaluarArgumento(r.objetivo, s)), PS.Formato.formatear(datos, s), { anexar: r.anexar, codificacion: 'utf16' }); } catch (e) {
      if (!(e instanceof ErrorPS)) throw e;
      throw new ErrorPS({ ...e.registro, comando: 'out-file', actividad: 'Out-File', clase: 'Microsoft.PowerShell.Commands.OutFileCommand',
        objetivo: '', pos: n.pos, fin: n.fin });
    }
    datos = [];
  }
  return datos;
}
function evaluarArgumento(a, s) {
  if (a.tipo === 'palabra') return valorPalabra(a.texto);
  return evaluar(a, s);
}
function invocar(el, entrada, s) {
  const nombre = el.nombre.tipo === 'palabra' ? el.nombre.texto : evaluar(el.nombre, s);
  if (nombre instanceof Bloque) return llamarBloque(nombre, s, entrada?.[0] ?? null);
  const texto = aTexto(nombre);
  const def = PS.Comandos.resolver(texto) ?? PS.Disco.programa(texto, s);
  if (!def) {
    throw new ErrorPS({ comando: texto, actividad: '', mensaje: s.T.comando_no_encontrado({ n: texto }), categoria: 'ObjectNotFound',
      objetivo: texto, excepcion: 'CommandNotFoundException', id: 'CommandNotFoundException', pos: el.pos,
      fin: el.pos + (el.nombre.texto ?? texto).length });
  }
  const args = el.args.map(a => a.tipo === 'parametro' ?
    { parametro: a.nombre, valor: a.valor === undefined ? undefined : evaluarArgumento(a.valor, s), nodo: a } :
    { valor: evaluarArgumento(a, s), nodo: a });
  if (def.nativo) {
    const textos = args.flatMap(a => a.parametro !== undefined ? ['-' + a.parametro + (a.valor === undefined ? '' : ':' + aTexto(a.valor))] :
      lista(a.valor).map(aTexto));
    return def.ejecutar(contexto(def, { args: textos }, entrada, s, el)) ?? [];
  }
  let p;
  try { p = PS.Comandos.ligar(def, args, el, Boolean(entrada?.length)); } catch (e) {
    if (!(e instanceof PS.Comandos.ErrorEnlace)) throw e;
    throw new ErrorPS({ comando: def.nombre, mensaje: s.T[e.clave](e.datos), categoria: e.categoria, excepcion: 'ParameterBindingException',
      id: e.id, clase: def.clase, pos: e.nodo?.pos ?? el.pos, fin: e.nodo?.fin ?? el.fin });
  }
  return def.ejecutar(contexto(def, p, entrada, s, el)) ?? [];
}
function contexto(def, p, entrada, s, el) {
  const accion = p.ErrorAction ?? aTexto(leerVariable('ErrorActionPreference', s) || 'Continue');
  const completar = r => ({ comando: def.nativo ? undefined : def.nombre, clase: def.clase, pos: el.pos, fin: el.fin, ...r });
  const c = {
    p, entrada, s, eq: s.eq, idioma: s.idioma, def, nodo: el,
    t: (es, en) => s.t(es, en),
    tiene: n => p[n] !== undefined,
    // Error que no para la orden (sigue con el siguiente elemento), salvo con -ErrorAction Stop.
    error(r) {
      const registro = completar(r);
      if (accion === 'Stop') throw new ErrorPS(registro);
      s.exito = false;
      if (accion !== 'Ignore') s.errores.push(registro);
      if (!['SilentlyContinue', 'Ignore'].includes(accion) && !s.silencio) s.escribirError(textoError(registro, s));
    },
    fallar(r) { throw new ErrorPS(completar(r)); },
    host(texto) { s.escribir(texto); },
    textoError(texto) { s.exito = false; if (!s.silencio) s.escribirError(texto); },
    // Read-Host y las confirmaciones: la respuesta se ve en la consola tras la pregunta, pero no es salida
    // del programa. Sin nadie que conteste (al corregir), la respuesta es vacía: la opción por defecto.
    leer(pregunta, oculta) {
      let respuesta = '';
      if (s.entradas.length) respuesta = s.entradas.shift();
      else if (s.interactiva) throw new Pendiente(pregunta, oculta);
      s.eco(pregunta + (oculta ? '*'.repeat(respuesta.length) : respuesta) + '\n');
      return respuesta;
    },
    // «¿Está seguro?» de PowerShell. Devuelve true si la respuesta es sí (o la opción por defecto es sí).
    confirmar(mensaje, porDefecto = true, titulo = s.t('Confirmar', 'Confirm')) {
      const opciones = s.t(`[S] Sí  [O] Sí a todo  [N] No  [T] No a todo  [U] Suspender  [?] Ayuda (el valor predeterminado es "${porDefecto ? 'S' : 'N'}"): `,
        `[Y] Yes  [A] Yes to All  [N] No  [L] No to All  [S] Suspend  [?] Help (default is "${porDefecto ? 'Y' : 'N'}"): `);
      const respuesta = c.leer('\n' + titulo + '\n' + mensaje + '\n' + opciones).trim().toLowerCase();
      if (!respuesta) return porDefecto;
      return s.idioma === 'en' ? ['y', 'a'].includes(respuesta) : ['s', 'o'].includes(respuesta);
    },
    siDebe(operacion, destino) {
      if (!p.WhatIf) return true;
      s.escribir(s.T.whatif(operacion, destino) + '\n');
      return false;
    },
    bloque: (bloque, item) => llamarBloque(bloque, s, item),
    formatear: objetos => PS.Formato.formatear(objetos, s),
    script: (codigo, archivo) => ejecutarScript(codigo, archivo, s)
  };
  return c;
}
// Un script .ps1: se lee entero y cada sentencia que falla enseña su error y deja seguir a la siguiente.
// Lo que saca va a la tubería de quien lo llamó.
function ejecutarScript(codigo, archivo, s) {
  const fuente = { codigo: codigo.replace(/\r\n?/g, '\n'), base: 0, archivo };
  let arbol;
  try { arbol = PS.Sintaxis.analizar(fuente.codigo); } catch (e) {
    if (!(e instanceof ErrorSintaxis)) throw e;
    s.exito = false;
    s.escribirError(textoErrorSintaxis(e, s, fuente));
    return [];
  }
  const previa = s.fuente, salida = [];
  s.fuente = fuente;
  try {
    for (const n of arbol.sentencias) {
      try { salida.push(...ejecutarSentencia(n, s)); } catch (e) {
        if (e instanceof Control) { if (e.tipo === 'return') salida.push(...enumerar(e.valor)); if (e.tipo !== 'continue') break; continue; }
        informar(e, s, n);
      }
    }
  } finally { s.fuente = previa; }
  return salida;
}
// Enseña un error que ha parado una sentencia. Lo que no es un error de PowerShell es un fallo del simulador.
function informar(e, s, n) {
  if (e instanceof Pendiente) throw e;
  const error = e instanceof ErrorPS ? e : e instanceof ErrorValor ? deValor(e, s, n) : null;
  if (!error) throw e;
  s.exito = false;
  s.errores.push(error.registro);
  s.escribirError(textoError({ fuente: s.fuente, ...error.registro }, s));
}
function llamarBloque(bloque, s, item) {
  s.items.push(item);
  try { return ejecutarSentencias(bloque.nodo.sentencias, s); } catch (e) {
    if (e instanceof Control && e.tipo === 'return') return enumerar(e.valor);
    throw e;
  } finally { s.items.pop(); }
}

// --- Ejecutar un programa entero, como si se tecleara línea a línea en la consola.
// Una entrada termina en la primera línea que la deja completa; si falta algo al final (una llave, una
// comilla, lo que va tras |), la consola pide más con «>> ». Un error de sintaxis en medio se enseña ahí.
// Para no castigar a quien escribe «else» en la línea de después de «}», esa línea sigue la misma entrada.
const INCOMPLETAS = new Set(['cadena_sin_cerrar', 'cadena_aqui', 'comentario']);
function entradas(codigo) {
  const lineas = codigo.split('\n'), trozos = [];
  let pendientes = [];
  lineas.forEach((linea, k) => {
    pendientes.push(linea);
    const texto = pendientes.join('\n');
    if (!texto.trim()) { pendientes = []; return; }
    const ultima = k === lineas.length - 1;
    let arbol = null, error = null;
    try { arbol = PS.Sintaxis.analizar(texto); } catch (e) {
      if (!(e instanceof ErrorSintaxis)) throw e;
      const alFinal = INCOMPLETAS.has(e.clave) || e.pos >= texto.replace(/\s+$/, '').length;
      if (alFinal && !ultima) return;
      error = e;
    }
    const siguiente = lineas.slice(k + 1).find(l => l.trim());
    if (arbol && siguiente && /^\s*(else|elseif)\b/i.test(siguiente)) return;
    trozos.push({ texto, arbol, error });
    pendientes = [];
  });
  return trozos;
}
function correrEntrada(s, trozo) {
  const fuente = { codigo: trozo.texto, base: 0 };
  s.eco(s.prompt + trozo.texto.split('\n').join('\n>> ') + '\n');
  const antes = { salida: s.resultado.salida.length, error: s.resultado.error.length };
  s.fuente = fuente;
  let seguir = true;
  if (trozo.error) {
    s.exito = false;
    s.escribirError(textoErrorSintaxis(trozo.error, s, fuente));
  } else {
    for (const n of trozo.arbol.sentencias) {
      s.exito = true;
      try { s.escribir(PS.Formato.formatear(ejecutarSentencia(n, s), s)); } catch (e) {
        if (e instanceof Control) { if (e.tipo === 'exit') { seguir = false; break; } continue; }
        informar(e, s, n);
      }
    }
  }
  s.resultado.bloques.push({ codigo: trozo.texto, salida: s.resultado.salida.slice(antes.salida), error: s.resultado.error.slice(antes.error) });
  return seguir;
}
function correrEn(s, codigo) {
  s.codigo = codigo.replace(/\r\n?/g, '\n');
  for (const trozo of entradas(s.codigo)) if (!correrEntrada(s, trozo)) return;
  // El último prompt queda abierto, con el cursor detrás, como en la consola de verdad.
  s.eco(s.prompt);
}
function correr(codigo, opciones = {}) {
  const s = new Sesion({ ...opciones, interactiva: false });
  correrEn(s, codigo);
  return { ...s.resultado, stderr: s.resultado.error, sesion: s, fs: s.fs, eq: s.eq };
}
// Para la pantalla: si Read-Host necesita algo, se pregunta y se vuelve a ejecutar todo con esa respuesta.
function preparar(codigo, opciones = {}) {
  const ejecucion = { sesion: new Sesion(opciones) };
  ejecucion.resultado = ejecucion.sesion.resultado;
  ejecucion.iterador = (function* () {
    const entradas = [...(opciones.entradas || [])];
    for (;;) {
      const s = new Sesion({ ...opciones, entradas, interactiva: opciones.interactiva !== false });
      let pendiente = null;
      try { correrEn(s, codigo); } catch (e) {
        if (!(e instanceof Pendiente)) throw e;
        pendiente = e;
      }
      ejecucion.sesion = s;
      ejecucion.resultado = s.resultado;
      if (!pendiente) return;
      entradas.push((yield { pregunta: pendiente.pregunta, oculta: pendiente.oculta }) ?? '');
    }
  })();
  return ejecucion;
}

PS.Interprete = { Sesion, ErrorPS, Pendiente, correr, correrEn, preparar, evaluar, colapsar, enumerar, leerVariable, ponerVariable,
  textoError, llamarBloque };
if (typeof module !== 'undefined') module.exports = PS;
})(globalThis.CR = globalThis.CR || {});
