(function (CR) {
'use strict';
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
const Shell = CR.Shell = CR.Shell || {};
const { patron, nombre } = typeof module !== 'undefined' ? require('./sfa') : Shell.SFA;
const Lexico = typeof module !== 'undefined' ? require('./lexico') : Shell.Lexico;
if (typeof module !== 'undefined') require('./aritmetica');
const V = typeof module !== 'undefined' ? require('./variables') : Shell.Variables;
// Un error de expansión detiene el script, como en Bash cuando no es interactivo.
const fatal = (mensaje, codigo = 1) => Object.assign(new Error(mensaje), { fatal: true, codigo });
const fuera = clave => new Error(traducir("shell.expansion_de_parametro_fuera_del") + clave);
const texto = (t, sesion) => trozos(t, sesion).map(p => p.texto).join('');
const calcular = (t, sesion) => Shell.Aritmetica.calcular(texto(t, sesion), sesion.vars, 0, sesion.opciones?.nounset);
const separador = sesion => sesion.vars.IFS === undefined ? ' ' : V.escalar(sesion.vars.IFS).slice(0, 1);
// Una palabra dentro de ${...}: las comillas agrupan y las partes sin comillas también se expanden.
// Devuelve el texto y qué letras pueden actuar como comodín en un patrón.
function interior(t, sesion) {
  let salida = '';
  const activos = [];
  const poner = (trozo, activo) => { for (const c of trozo) { activos[salida.length] = activo; salida += c; } };
  for (let i = 0; i < t.length;) {
    if (t[i] === "'") {
      const fin = t.indexOf("'", i + 1);
      poner(t.slice(i + 1, fin < 0 ? t.length : fin), false);
      i = fin < 0 ? t.length : fin + 1;
    } else if (t[i] === '"') {
      let fin = i + 1;
      while (fin < t.length && t[fin] !== '"') fin += t[fin] === '\\' ? 2 : 1;
      poner(texto(t.slice(i + 1, fin), sesion), false);
      i = fin + 1;
    } else if (t[i] === '\\' && i + 1 < t.length) {
      poner(t[i + 1], false);
      i += 2;
    } else {
      let fin = i;
      while (fin < t.length && !`'"\\`.includes(t[fin])) fin = Math.max(fin + 1, Lexico.sustitucion(t, fin));
      poner(texto(t.slice(i, fin), sesion), true);
      i = fin;
    }
  }
  return { texto: salida, activos };
}
const palabra = (t, sesion) => interior(t, sesion).texto;
function patronInterior(t, sesion) {
  const { texto: p, activos } = interior(t, sesion);
  return { vacio: !p, regex: patron(p, i => activos[i], false) };
}
function subindice(valor, t, sesion) {
  if (V.esArreglo(valor) && valor.asociativo) return palabra(t, sesion);
  const n = Number(calcular(t, sesion));
  if (n >= 0 || !V.esArreglo(valor)) return n;
  return V.siguiente(valor) + n;
}
// El valor de un parámetro: un texto, undefined si no existe o { lista } si son varias palabras.
function leer(nombre, indice, sesion) {
  if (nombre === '@' || nombre === '*') return { lista: sesion.args || [], todos: nombre, posicional: true };
  if (nombre === '?') return String(sesion.codigo);
  if (nombre === '#') return String(sesion.args?.length ?? 0);
  if (/^\d{2,}$/.test(nombre)) return (Number(nombre) === 0 ? sesion.vars[0] : sesion.args?.[Number(nombre) - 1]);
  let valor = sesion.vars[nombre];
  if (valor === undefined && nombre === 'LINENO' && sesion.lineaBash) valor = String(sesion.lineaBash);
  if (indice === undefined) return V.escalar(valor);
  if (indice === '@' || indice === '*')
    return { lista: valor === undefined ? [] : V.esArreglo(valor) ? V.valores(valor) : [valor], todos: indice, valor };
  const clave = subindice(valor, indice, sesion);
  if (!V.esArreglo(valor)) return clave === 0 ? valor : undefined;
  return valor.mapa.get(clave);
}
function quitar(v, op, re) {
  const n = v.length;
  const corte = op[0] === '#' ? i => re.test(v.slice(0, i)) && v.slice(i) : i => re.test(v.slice(i)) && v.slice(0, i);
  const orden = (op === '#' || op === '%%') ? [...Array(n + 1).keys()] : [...Array(n + 1).keys()].reverse();
  for (const i of orden) {
    const resto = corte(i);
    if (resto !== false) return resto;
  }
  return v;
}
function reemplazar(v, modo, re, nuevo) {
  if (modo === '#') return quitar(v, '##', re) === v && !re.test('') ? v : nuevo + quitar(v, '##', re);
  if (modo === '%') return quitar(v, '%%', re) === v && !re.test('') ? v : quitar(v, '%%', re) + nuevo;
  let salida = '';
  for (let i = 0; i < v.length;) {
    let fin = -1;
    for (let j = v.length; j > i; j--) if (re.test(v.slice(i, j))) { fin = j; break; }
    if (fin < 0) { salida += v[i++]; continue; }
    salida += nuevo;
    if (modo !== '/') return salida + v.slice(fin);
    i = fin;
  }
  return salida;
}
function mayusculas(v, op, re, vacio) {
  const cambiar = op[0] === '^' ? c => c.replace(/[a-z]/, l => l.toUpperCase()) : c => c.replace(/[A-Z]/, l => l.toLowerCase());
  return [...v].map((c, i) => (op.length === 2 || i === 0) && (vacio || re.test(c)) ? cambiar(c) : c).join('');
}
function recortar(r, inicio, largo, sesion) {
  const desde = Number(calcular(inicio, sesion));
  const cuanto = largo === undefined ? undefined : Number(calcular(largo, sesion));
  if (typeof r === 'object') {
    const lista = r.posicional ? [sesion.vars[0] ?? '', ...r.lista] : r.lista;
    const claves = r.posicional || !V.esArreglo(r.valor) ? lista.map((_, i) => i) : V.claves(r.valor);
    const base = desde < 0 ? (r.posicional ? lista.length : V.esArreglo(r.valor) ? V.siguiente(r.valor) : lista.length) + desde : desde;
    const elegidos = lista.filter((_, i) => claves[i] >= base);
    if (cuanto < 0) throw fatal(largo + ': substring expression < 0');
    return { ...r, lista: cuanto === undefined ? elegidos : elegidos.slice(0, cuanto) };
  }
  const v = r ?? '';
  const base = desde < 0 ? Math.max(v.length + desde, desde < -v.length ? v.length + 1 : 0) : desde;
  if (base > v.length) return '';
  if (cuanto === undefined) return v.slice(base);
  const fin = cuanto < 0 ? v.length + cuanto : base + cuanto;
  if (fin < base) throw fatal(largo + ': substring expression < 0');
  return v.slice(base, fin);
}
// Con set -u, ${#x} de una variable sin definir detiene el script. ${#a[@]} solo hace fallar la orden
// si el array nunca recibió valores (declare -a sin =()), si no existe o si es una variable normal.
function sinValor(nombre, indice, r) {
  if (indice === undefined && r === undefined)
    throw fatal((/^\d+$/.test(nombre) ? '$' + nombre : nombre) + ': unbound variable', 127);
  if ((indice === '@' || indice === '*') && typeof r === 'object' && !r.posicional &&
    !(V.esArreglo(r.valor) && !(r.valor.declarada && !r.valor.mapa.size)))
    throw Object.assign(new Error('bash: ' + nombre + ': unbound variable'), { codigo: 1, orden: true });
}
const cadaUno = (r, f) => typeof r === 'object' ? { ...r, lista: r.lista.map(f) } : f(r ?? '');
function porDefecto(r, nombre, indice, dosPuntos, op, resto, sesion) {
  const presente = typeof r === 'object' ? r.lista.length > 0 && (!dosPuntos || r.lista.join('') !== '') :
    r !== undefined && (!dosPuntos || r !== '');
  if (op === '+') return presente ? palabra(resto, sesion) : '';
  if (presente) return r;
  if (op === '-') return palabra(resto, sesion);
  if (op === '?') {
    const quien = /^\d+$/.test(nombre) ? nombre : nombre + (indice === undefined ? '' : '[' + indice + ']');
    throw fatal(quien + ': ' + (palabra(resto, sesion) || 'parameter null or not set'), 127);
  }
  const valor = palabra(resto, sesion);
  if (!/^[A-Za-z_]\w*$/.test(nombre)) throw fatal('$' + nombre + ': cannot assign in this way');
  const actual = sesion.vars[nombre];
  sesion.vars[nombre] = indice === undefined || !V.esArreglo(actual) ? valor : V.con(actual, subindice(actual, indice, sesion), valor);
  return valor;
}
function operar(r, nombre, indice, resto, sesion, clave) {
  const defecto = resto.match(/^(:?)([-=?+])([\s\S]*)$/);
  if (defecto) return porDefecto(r, nombre, indice, defecto[1] === ':', defecto[2], defecto[3], sesion);
  const quita = resto.match(/^(##?|%%?)([\s\S]*)$/);
  if (quita) {
    const { regex } = patronInterior(quita[2], sesion);
    return cadaUno(r, v => quitar(v, quita[1], regex));
  }
  const cambia = resto.match(/^\/([/#%]?)((?:\\.|[^/])*)(?:\/([\s\S]*))?$/);
  if (cambia) {
    const { regex, vacio } = patronInterior(cambia[2], sesion);
    const nuevo = palabra(cambia[3] ?? '', sesion);
    return cadaUno(r, v => vacio ? v : reemplazar(v, cambia[1], regex, nuevo));
  }
  const corta = resto.match(/^:([^:]*)(?::([\s\S]*))?$/);
  if (corta && corta[1].trim()) return recortar(r, corta[1], corta[2], sesion);
  const letras = resto.match(/^(\^\^?|,,?)([\s\S]*)$/);
  if (letras) {
    const { regex, vacio } = patronInterior(letras[2], sesion);
    return cadaUno(r, v => mayusculas(v, letras[1], regex, vacio));
  }
  throw fuera(clave);
}
function parametro(clave, sesion) {
  const forma = clave.match(/^([#!]?)([A-Za-z_]\w*|\d+|[@*#?])(?:\[([^\]]*)\])?([\s\S]*)$/);
  if (!forma || (forma[1] === '#' && clave === '#')) {
    if (clave === '#') return String(sesion.args?.length ?? 0);
    throw fuera(clave);
  }
  const [, prefijo, nombre, indice, resto] = forma;
  if (prefijo === '!' && indice === undefined && /^(?:[A-Za-z_]\w*|\d+)$/.test(nombre)) {
    // ${!ref} o ${!1}: el valor de la variable cuyo nombre guarda ref (o el primer argumento).
    const destino = leer(nombre, undefined, sesion);
    if (destino === undefined) return parametro(nombre + resto, sesion) && '';
    if (!/^(?:[A-Za-z_]\w*(?:\[[^\]]*\])?|\d+|[@*#?])$/.test(destino)) throw fatal(destino + ': invalid indirect expansion');
    return parametro(destino + resto, sesion);
  }
  if (prefijo === '!') {
    if (resto || (indice !== '@' && indice !== '*')) throw fuera(clave);
    const valor = sesion.vars[nombre];
    const lista = valor === undefined ? [] : V.esArreglo(valor) ? V.claves(valor).map(String) : ['0'];
    return indice === '@' ? { lista } : lista.join(separador(sesion));
  }
  const r = leer(nombre, indice, sesion);
  if (prefijo === '#') {
    if (resto) throw fuera(clave);
    if (sesion.opciones?.nounset) sinValor(nombre, indice, r);
    if (typeof r === 'object') return String(r.lista.length);
    return String(new TextEncoder().encode(r ?? '').length);
  }
  if (!resto && r === undefined && sesion.opciones?.nounset)
    throw fatal((/^\d+$/.test(nombre) ? '$' + nombre : nombre + (indice === undefined ? '' : '[' + indice + ']')) + ': unbound variable', 127);
  const valor = resto ? operar(r, nombre, indice, resto, sesion, clave) : r;
  if (typeof valor !== 'object') return valor ?? '';
  return valor.todos === '*' ? valor.lista.join(separador(sesion)) : { lista: valor.lista };
}
function trozos(texto, sesion, documento = false) {
  const valores = [];
  let literal = '';
  for (let i = 0; i < texto.length;) {
    if (documento && texto[i] === '\\' && /[\$`\\\n]/.test(texto[i + 1] || '')) {
      if (texto[i + 1] !== '\n') literal += texto[i + 1];
      i += 2;
      continue;
    }
    const fin = Lexico.sustitucion(texto, i);
    const token = fin > i ? texto.slice(i, fin) : texto.slice(i).match(/^\$(?:[a-zA-Z_]\w*|[?0-9#@*])/)?.[0];
    if (!token) { literal += texto[i++]; continue; }
    if (literal) valores.push({ texto: literal, expansion: false });
    literal = '';
    let valor;
    if (token.startsWith('$((')) valor = String(calcular(token.slice(3, -2), sesion));
    else if (token.startsWith('$(') || token.startsWith('`')) {
      if (!Shell.Bash) throw new Error(traducir("shell.sustitucion_de_comandos_no_disponible"));
      valor = Shell.Bash.capturar(token.startsWith('`') ? token.slice(1, -1) : token.slice(2, -1), sesion);
    } else valor = parametro(token.startsWith('${') ? token.slice(2, -1) : token.slice(1), sesion);
    if (typeof valor === 'object') valores.push({ texto: valor.lista.join(' '), expansion: true, varios: true, lista: valor.lista });
    else valores.push({ texto: valor, expansion: true });
    i += token.length;
  }
  if (literal) valores.push({ texto: literal, expansion: false });
  return valores;
}
// Separadores de IFS: los blancos se agrupan; cualquier otro (una coma) corta siempre, aunque quede vacío.
function separadores(sesion) {
  const ifs = sesion.vars.IFS === undefined ? ' \t\n' : V.escalar(sesion.vars.IFS);
  if (!ifs) return null;
  const escapar = t => t.replace(/[\\\]^-]/g, '\\$&');
  const blancos = [...ifs].filter(c => ' \t\n'.includes(c)).join(''), otros = [...ifs].filter(c => !' \t\n'.includes(c)).join('');
  const b = blancos ? '[' + escapar(blancos) + ']*' : '';
  const corte = otros ? b + '[' + escapar(otros) + ']' + b + (blancos ? '|[' + escapar(blancos) + ']+' : '') : '[' + escapar(blancos) + ']+';
  return new RegExp('(' + corte + ')');
}
function campos(partes, sesion, literal, comodines = !literal) {
  const valores = [{ texto: '', activos: [] }];
  const corte = literal ? null : separadores(sesion);
  let presente = literal;
  const insertar = (texto, activo) => {
    const actual = valores[valores.length - 1];
    const inicio = actual.texto.length;
    actual.texto += texto;
    if (activo) for (let i = inicio; i < actual.texto.length; i++) actual.activos[i] = true;
    presente ||= Boolean(texto);
  };
  for (const [i, parte] of partes.entries()) {
    const libre = parte.modo === 'libre';
    let texto = parte.texto;
    if (i === 0 && libre && /^~(?:\/|$)/.test(texto)) texto = (sesion.vars.HOME ?? sesion.identidad.home) + texto.slice(1);
    const piezas = parte.modo === 'literal' ? [{ texto }] : trozos(texto, sesion);
    if (!libre && !(piezas.length === 1 && piezas[0].varios && !literal)) presente = true;
    for (const pieza of piezas) {
      const valor = pieza.texto;
      if (pieza.varios && !libre && !literal) {
        for (const [j, arg] of pieza.lista.entries()) {
          if (j) valores.push({ texto: '', activos: [] });
          insertar(arg, false);
          presente = true;
        }
      } else if (pieza.expansion && libre && !literal && corte) {
        valor.split(corte).forEach((trozo, k) => {
          if (k % 2 === 0) { insertar(trozo, true); return; }
          // Un separador que no es blanco cierra el campo aunque esté vacío.
          if (presente || !/^[ \t\n]+$/.test(trozo)) valores.push({ texto: '', activos: [] });
          presente = false;
        });
      } else insertar(valor, libre && comodines);
    }
  }
  if (!presente) valores.pop();
  return valores;
}
function glob(campo, sesion) {
  const { texto, activos } = campo;
  if (![...texto].some((c, i) => activos[i] && '*?['.includes(c))) return [texto];
  let rutas = [texto.startsWith('/') ? '/' : ''];
  let inicio = 0;
  for (const parte of texto.split('/')) {
    const base = inicio;
    inicio += parte.length + 1;
    if (!parte) continue;
    const regex = patron(parte, i => activos[base + i]);
    const magica = parte.split('').some((c, i) => activos[base + i] && '*?['.includes(c));
    rutas = rutas.flatMap(ruta => {
      const prefijo = ruta && !ruta.endsWith('/') ? ruta + '/' : ruta;
      if (!magica) return [prefijo + parte];
      let hijos;
      try { hijos = sesion.fs.listar(sesion.ruta(ruta || '.', false)); }
      catch { return []; }
      return hijos.map(nombre).filter(n => (parte.startsWith('.') || !n.startsWith('.')) && regex.test(n))
        .map(n => prefijo + n);
    });
  }
  rutas = rutas.filter(ruta => {
    try {
      const nodo = sesion.fs.obtener(sesion.ruta(ruta, false), texto.endsWith('/'));
      return !texto.endsWith('/') || nodo.carpeta;
    } catch { return false; }
  }).sort(Shell.Base?.cmp);
  return rutas.length ? rutas.map(r => r + (texto.endsWith('/') ? '/' : '')) : [texto];
}
function rangoLlaves(texto) {
  const numeros = texto.match(/^([+-]?\d+)\.\.([+-]?\d+)(?:\.\.([+-]?\d+))?$/);
  const letras = numeros ? null : texto.match(/^([a-zA-Z])\.\.([a-zA-Z])(?:\.\.([+-]?\d+))?$/);
  if (!numeros && !letras) return null;
  const [, a, b, paso = '1'] = numeros || letras;
  const [inicio, fin] = numeros ? [Number(a), Number(b)] : [a.charCodeAt(0), b.charCodeAt(0)];
  const salto = Math.abs(Number(paso)) || 1;
  const diferencia = fin - inicio;
  const cantidad = Math.floor(Math.abs(diferencia) / salto) + 1;
  if (![inicio, fin, salto, diferencia].every(Number.isSafeInteger) || cantidad > 20001)
    throw new Error(traducir("shell.rango_de_llaves_demasiado_grande"));
  const ancho = /^-?0\d/.test(a) || /^-?0\d/.test(b) ? Math.max(a.length, b.length) : 0;
  return Array.from({ length: cantidad }, (_, i) => {
    const n = inicio + i * salto * Math.sign(diferencia);
    if (letras) return n === 92 ? '' : String.fromCharCode(n);
    return (n < 0 ? '-' : '') + String(Math.abs(n)).padStart(ancho - +(n < 0), '0');
  });
}
function sustituirLlave(partes, i, m, valor) {
  const parte = partes[i];
  const antes = parte.texto.slice(0, m.index), despues = parte.texto.slice(m.index + m[0].length);
  const reemplazo = valor === '`' || valor === '' ?
    [{ ...parte, texto: antes }, { modo: 'literal', texto: valor }, { ...parte, texto: despues }] :
    [{ ...parte, texto: antes + valor + despues }];
  return [...partes.slice(0, i), ...reemplazo, ...partes.slice(i + 1)];
}
function llaves(partes) {
  for (const [i, parte] of partes.entries()) {
    if (parte.modo !== 'libre') continue;
    const tramos = [];
    for (let j = 0; j < parte.texto.length;) {
      const fin = Lexico.sustitucion(parte.texto, j);
      if (fin > j) tramos.push([j, fin]);
      j = Math.max(fin, j + 1);
    }
    for (const m of parte.texto.matchAll(/\{([^{}]+)\}/g)) {
      if (tramos.some(([inicio, fin]) => inicio <= m.index && m.index < fin)) continue;
      const opciones = m[1].includes(',') ? m[1].split(',') : rangoLlaves(m[1]);
      if (opciones) return opciones.flatMap(o => llaves(sustituirLlave(partes, i, m, o)));
    }
  }
  return [partes];
}
function expandir(palabra, sesion, literal = false) {
  if (sesion.dialecto?.expandir) {
    const especial = sesion.dialecto.expandir(palabra, sesion, literal);
    if (especial !== undefined) return especial;
  }
  return (literal ? [palabra.partes] : llaves(palabra.partes))
    .flatMap(partes => campos(partes, sesion, literal)).flatMap(c => literal ? [c.texto] : glob(c, sesion));
}
function camposCondicion(palabra, sesion) {
  return campos(palabra.partes, sesion, true, true)[0] ?? { texto: '', activos: [] };
}
function patronPalabra(palabra, sesion) {
  const [{ texto, activos }] = campos(palabra.partes, sesion, true, true);
  return patron(texto, i => activos[i], false);
}
function expandirDocumento(texto, sesion) {
  return trozos(texto, sesion, true).map(p => p.texto).join('');
}
Shell.Expansion = { expandir, expandirDocumento, patronPalabra, camposCondicion, texto, fatal };
if (typeof module !== 'undefined') module.exports = CR.Shell.Expansion;
})(globalThis.CR = globalThis.CR || {});

