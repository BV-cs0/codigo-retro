(function (Shell) {
'use strict';
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
if (typeof module !== 'undefined') require('./variables');
// De menos a más prioridad, como en Bash. ?: y las asignaciones van aparte.
const niveles = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '<=', '>', '>='], ['<<', '>>'],
  ['+', '-'], ['*', '/', '%']];
const entero = n => BigInt.asIntN(64, n);
const operaciones = {
  '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b,
  '/': (a, b) => a / b, '%': (a, b) => a % b,
  '<<': (a, b) => a << (b & 63n), '>>': (a, b) => a >> (b & 63n),
  '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b,
  '==': (a, b) => BigInt(a === b), '!=': (a, b) => BigInt(a !== b),
  '<': (a, b) => BigInt(a < b), '<=': (a, b) => BigInt(a <= b),
  '>': (a, b) => BigInt(a > b), '>=': (a, b) => BigInt(a >= b),
  '&&': (a, b) => BigInt(Boolean(a) && Boolean(b)), '||': (a, b) => BigInt(Boolean(a) || Boolean(b))
};
const asignaciones = ['=', '+=', '-=', '*=', '/=', '%=', '<<=', '>>=', '&=', '|=', '^='];
const patronTokens = /\$?[a-zA-Z_]\w*|\$[0-9]|\d+#[0-9a-zA-Z@_]+|0[xX][0-9a-fA-F]+|\d+|\+\+|--|\*\*|<<=|>>=|<<|>>|&&|\|\||[=!<>+*/%&|^-]=|[^\s]/g;
function tokenizar(texto) {
  const tokens = [], posiciones = [];
  for (const m of texto.matchAll(patronTokens)) { tokens.push(m[0]); posiciones.push(m.index); }
  return { tokens, posiciones };
}
function potencia(base, exponente) {
  if (exponente < 0n) throw new Error(traducir("shell.exponente_negativo_en_la_expresion"));
  let n = 1n;
  for (; exponente; exponente >>= 1n) {
    if (exponente & 1n) n = entero(n * base);
    base = entero(base * base);
  }
  return n;
}
// Un error de cálculo descarta la orden en curso (y lo que quede en su línea), como en Bash.
const descartar = mensaje => Object.assign(new Error(mensaje), { descartar: true, codigo: 1 });
const demasiado = t => descartar(t + ': value too great for base (error token is "' + t + '")');
const cifras = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ@_';
// 10#08, 2#1010, 16#ff: un número escrito en otra base.
function enBase(t) {
  const [base, digitos] = t.split('#');
  const b = Number(base);
  if (b < 2 || b > 64) throw descartar(t + ': invalid arithmetic base (error token is "' + t + '")');
  let n = 0n;
  for (const c of digitos) {
    const valor = b <= 36 ? cifras.indexOf(c.toLowerCase()) : cifras.indexOf(c);
    if (valor < 0 || valor >= b) throw demasiado(t);
    n = n * BigInt(b) + BigInt(valor);
  }
  return entero(n);
}
function literal(t) {
  if (t.includes('#')) return enBase(t);
  if (/^0[xX]/.test(t)) return entero(BigInt(t));
  if (/^0\d*[89]/.test(t)) throw demasiado(t);
  return entero(BigInt(/^0\d/.test(t) ? '0o' + t : t));
}
function calcular(texto, vars, profundidad = 0, estricto = false) {
  if (profundidad >= 100) throw new Error(traducir("shell.referencia_aritmetica_circular"));
  const V = Shell.Variables;
  const { tokens, posiciones } = tokenizar(texto);
  let i = 0;
  // Fuera de la rama elegida (0 && x++, a ? b : c) se analiza sin cambiar nada.
  let activo = true;
  // Una variable o un elemento: nombre o nombre[subíndice].
  function referencia(nombre) {
    if (tokens[i] !== '[') return { nombre };
    i++;
    const inicio = i;
    for (let nivel = 1; i < tokens.length; i++) {
      if (tokens[i] === '[') nivel++;
      else if (tokens[i] === ']' && !--nivel) break;
    }
    if (tokens[i] !== ']') throw new Error(traducir("shell.expresion_aritmetica_incorrecta"));
    const sub = tokens.slice(inicio, i++).join(' ');
    const actual = vars[nombre];
    if (V.esArreglo(actual) && actual.asociativo) return { nombre, clave: sub.replace(/ /g, '') };
    if (!activo) return { nombre, clave: 0 };
    const n = Number(calcular(sub, vars, profundidad + 1, estricto));
    const clave = n < 0 && V.esArreglo(actual) ? V.siguiente(actual) + n : n;
    if (clave < 0) throw V.errorClave(String(n));
    return { nombre, clave };
  }
  function leer({ nombre, clave }) {
    const actual = vars[nombre];
    const texto = clave === undefined ? V.escalar(actual) : V.esArreglo(actual) ? actual.mapa.get(clave) :
      clave === 0 ? actual : undefined;
    // Con set -u, Bash no deja leer una variable (o una clave asociativa) sin valor.
    const asociativa = V.esArreglo(actual) && actual.asociativo;
    if (estricto && activo && texto === undefined && (clave === undefined || asociativa || actual === undefined))
      throw Object.assign(new Error(nombre + ': unbound variable'), { fatal: true, codigo: 127 });
    return calcular(texto || '0', vars, profundidad + 1, estricto);
  }
  function guardar({ nombre, clave }, n) {
    if (!activo) return n;
    const actual = vars[nombre];
    if (clave === undefined && !V.esArreglo(actual)) vars[nombre] = String(n);
    else {
      const arreglo = V.deTexto(actual);
      vars[nombre] = V.con(arreglo, clave ?? (arreglo.asociativo ? '0' : 0), String(n));
    }
    return n;
  }
  // Dividir entre 0 detiene el script, como en Bash: el mensaje señala desde dónde falla.
  function operar(op, a, b, lugar) {
    if (!activo) return 0n;
    if ((op === '/' || op === '%') && b === 0n)
      throw descartar(texto.trimStart() + ': division by 0 (error token is "' + texto.slice(posiciones[lugar] ?? texto.length) + '")');
    return entero(operaciones[op](a, b));
  }
  function numero() {
    const t = tokens[i++];
    if (t === '++' || t === '--') {
      const ref = referencia(tokens[i++]?.replace(/^\$/, '') ?? '');
      if (!/^[a-zA-Z_]\w*$/.test(ref.nombre)) throw new Error(traducir("shell.expresion_aritmetica_incorrecta"));
      return guardar(ref, entero(leer(ref) + (t === '++' ? 1n : -1n)));
    }
    if (t === '+' || t === '-' || t === '!' || t === '~') {
      const n = numero();
      return t === '-' ? entero(-n) : t === '!' ? BigInt(!n) : t === '~' ? ~n : n;
    }
    if (t === '(') {
      const n = coma();
      if (tokens[i++] !== ')') throw new Error(traducir("shell.falta_un_parentesis_en_la"));
      return n;
    }
    if (/^\d/.test(t ?? '')) return literal(t);
    if (!/^\$?(?:[a-zA-Z_]\w*|\d)$/.test(t ?? '')) throw new Error(traducir("shell.expresion_aritmetica_incorrecta"));
    const ref = referencia(t.replace(/^\$/, ''));
    const n = leer(ref);
    if (['++', '--'].includes(tokens[i])) guardar(ref, entero(n + (tokens[i++] === '++' ? 1n : -1n)));
    return n;
  }
  function potencias() {
    const base = numero();
    if (tokens[i] !== '**') return base;
    i++;
    return activo ? potencia(base, potencias()) : (potencias(), 0n);
  }
  function expresion(nivel) {
    if (nivel === niveles.length) return potencias();
    let n = expresion(nivel + 1);
    while (niveles[nivel].includes(tokens[i])) {
      const op = tokens[i++];
      const corto = (op === '&&' && !n) || (op === '||' && n);
      const antes = activo, lugar = i;
      if (corto) activo = false;
      const derecho = expresion(nivel + 1);
      activo = antes;
      n = corto ? BigInt(op === '||') : operar(op, n, derecho, lugar);
    }
    return n;
  }
  function condicional() {
    const n = expresion(0);
    if (tokens[i] !== '?') return n;
    i++;
    const antes = activo;
    activo = antes && Boolean(n);
    const si = asignacion();
    if (tokens[i++] !== ':') throw new Error(traducir("shell.expresion_aritmetica_incorrecta"));
    activo = antes && !n;
    const no = condicional();
    activo = antes;
    return n ? si : no;
  }
  function asignacion() {
    const inicio = i;
    const t = tokens[i];
    if (!/^[a-zA-Z_]\w*$/.test(t ?? '')) return condicional();
    i++;
    const ref = referencia(t);
    const op = tokens[i];
    if (!asignaciones.includes(op)) { i = inicio; return condicional(); }
    i++;
    // En n += expr, Bash lee n antes de calcular expr.
    const izquierda = op === '=' ? 0n : leer(ref);
    const lugar = i;
    const derecha = asignacion();
    if (op === '=') return guardar(ref, derecha);
    return guardar(ref, operar(op.slice(0, -1), izquierda, derecha, lugar));
  }
  function coma() {
    let n = asignacion();
    while (tokens[i] === ',') { i++; n = asignacion(); }
    return n;
  }
  const n = coma();
  if (i !== tokens.length) throw new Error(traducir("shell.expresion_aritmetica_fuera_del_subconjunto"));
  return n;
}
Shell.Aritmetica = { calcular };
})( (globalThis.CR = globalThis.CR || {}).Shell ||= {} );
