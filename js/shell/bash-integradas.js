(function (S) {
'use strict';
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
const numeros = { '-eq': '==', '-ne': '!=', '-lt': '<', '-le': '<=', '-gt': '>', '-ge': '>=' };
function archivo(op, ruta, sesion) {
  let nodo;
  try { nodo = sesion.fs.obtener(sesion.ruta(ruta, false)); }
  catch { return false; }
  if (op === '-e') return true;
  if (op === '-d') return nodo.carpeta;
  if (op === '-f') return !nodo.carpeta;
  if (op === '-s') return nodo.carpeta || Boolean(nodo.contenido);
  return sesion.fs.permite(nodo, op[1]);
}
// -v nombre o -v nombre[clave]: ¿existe la variable o el elemento?
function definida(texto, sesion) {
  const V = S.Variables;
  const m = texto.match(/^([A-Za-z_]\w*)(?:\[(.+)\])?$/s);
  if (!m) return false;
  const valor = sesion.vars[m[1]];
  if (m[2] === undefined) return V.escalar(valor) !== undefined;
  if (m[2] === '@' || m[2] === '*') return V.esArreglo(valor) ? valor.mapa.size > 0 : valor !== undefined;
  const arreglo = V.deTexto(valor);
  return arreglo.mapa.has(V.clave(arreglo, [{ modo: 'literal', texto: m[2] }], sesion));
}
function prueba(args, sesion, doble = false, patron) {
  const [a, op, b] = args;
  if (!args.length) return false;
  if (args.length === 1) return Boolean(a);
  if (args.length === 2 && a === '-v') return definida(op, sesion);
  if (a === '!' && (args.length === 2 || args.length === 4 ||
    args.length === 3 && /^-[fderwxszn]$/.test(op)))
    return !prueba(args.slice(1), sesion, doble, patron);
  if (args.length === 2 && /^-[fderwxs]$/.test(a)) return archivo(a, op, sesion);
  if (args.length === 2 && ['-z', '-n'].includes(a)) return a === '-z' ? !op : Boolean(op);
  if (args.length !== 3) throw new Error('too many arguments');
  if (['=', '==', '!='].includes(op)) {
    const igual = doble ? patron.test(a) : a === b;
    return op === '!=' ? !igual : igual;
  }
  if (op === '<' || op === '>') return op === '<' ? S.Base.cmp(a, b) < 0 : S.Base.cmp(a, b) > 0;
  if (doble && op === '=~') return patron.test(a);
  if (!Object.hasOwn(numeros, op)) throw new Error('binary operator expected');
  if (!/^[+-]?\d+$/.test(a) || !/^[+-]?\d+$/.test(b))
    throw new Error((/^[+-]?\d+$/.test(a) ? b : a) + ': integer expression expected');
  const decimal = v => String(BigInt(v));
  return Boolean(S.Aritmetica.calcular(decimal(a) + numeros[op] + decimal(b), sesion.vars));
}
const clases = { digit: '0-9', alpha: 'a-zA-Z', alnum: 'a-zA-Z0-9', upper: 'A-Z', lower: 'a-z', space: ' \\t\\n\\r\\f\\v',
  blank: ' \\t', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9A-Fa-f', cntrl: '\\x00-\\x1f\\x7f', print: ' -~', graph: '!-~' };
// Expresión regular extendida de POSIX (la de =~) a JavaScript. Lo que iba entre comillas es literal.
function regexPosix(texto, activos) {
  let fuente = '';
  for (let i = 0; i < texto.length;) {
    const c = texto[i];
    if (!activos[i]) { fuente += c.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'); i++; continue; }
    if (c === '\\') { fuente += texto.slice(i, i + 2); i += 2; continue; }
    if (c !== '[') { fuente += c; i++; continue; }
    let j = i + 1, cuerpo = '';
    if (texto[j] === '^') { cuerpo += '^'; j++; }
    if (texto[j] === ']') { cuerpo += '\\]'; j++; }
    while (j < texto.length && texto[j] !== ']') {
      const clase = texto.slice(j).match(/^\[:(\w+):\]/);
      if (clase && clases[clase[1]]) { cuerpo += clases[clase[1]]; j += clase[0].length; continue; }
      cuerpo += '\\['.includes(texto[j]) ? '\\' + texto[j] : texto[j];
      j++;
    }
    if (j >= texto.length) { fuente += '\\['; i++; continue; }
    fuente += '[' + cuerpo + ']';
    i = j + 1;
  }
  return new RegExp(fuente);
}
// [[ texto =~ regex ]]: guarda el resultado en BASH_REMATCH (vacío si no coincide).
function coincide(texto, palabra, sesion) {
  const { texto: fuente, activos } = S.Expansion.camposCondicion(palabra, sesion);
  let regex;
  try { regex = regexPosix(fuente, activos); }
  catch { throw Object.assign(new Error('syntax error in regular expression'), { codigoCondicion: 2 }); }
  const m = regex.exec(texto);
  sesion.vars.BASH_REMATCH = S.Variables.crear(false, (m ? [...m] : []).map((v, i) => [i, v ?? '']));
  return Boolean(m);
}
function condicion(texto, sesion) {
  const grupos = [[]];
  for (const t of S.Lexico.tokenizar(texto)) {
    if (['&&', '||'].includes(t.valor)) grupos.push(t.valor, []);
    else grupos.at(-1).push(t);
  }
  function grupo(g) {
    const regla = g.findIndex(t => t.partes?.length === 1 && t.partes[0].modo === 'libre' && t.partes[0].texto === '=~');
    if (regla === 1) {
      // Lo que sigue a =~ es una sola expresión, aunque lleve | o paréntesis.
      const partes = g.slice(2).flatMap(t => t.partes ?? [{ modo: 'libre', texto: t.valor }]);
      const izquierda = S.Expansion.expandir(g[0], sesion, true)[0] ?? '';
      return coincide(izquierda, { partes }, sesion);
    }
    const args = g.map(t => t.valor ?? S.Expansion.expandir(t, sesion, true)[0] ?? '');
    const derecho = args.at(-1);
    const regex = g.at(-1)?.partes ? S.Expansion.patronPalabra(g.at(-1), sesion) : S.SFA.patron(derecho ?? '');
    return prueba(args, sesion, true, regex);
  }
  let todos = true;
  for (let i = 0; i < grupos.length; i += 2) {
    todos = todos && grupo(grupos[i]);
    if (grupos[i + 1] === '||') {
      if (todos) return true;
      todos = true;
    }
  }
  return todos;
}
S.BashIntegradas = { prueba, condicion, regexPosix };
})(globalThis.CR.Shell);
