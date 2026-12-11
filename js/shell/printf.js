(function (S) {
'use strict';
// printf de Bash. Los decimales se redondean como lo hace Bash: el texto se convierte en un
// long double (64 bits de mantisa) y ese valor exacto se redondea a la mitad par.
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
const ANCHO_MAXIMO = 100000;
const bits = n => n.toString(2).length;
function dividir(a, b) {
  const q = a / b, doble = 2n * (a % b);
  return doble > b || (doble === b && (q & 1n)) ? q + 1n : q;
}
// Un número escrito en decimal, redondeado a long double: { negativo, m, e } con valor m · 2^e.
function largo(texto) {
  const p = texto.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);
  const decimales = p[3] ?? '';
  let num = BigInt((p[2] + decimales) || '0'), den = 1n;
  const exp = Number(p[4] ?? 0) - decimales.length;
  if (exp >= 0) num *= 10n ** BigInt(exp); else den = 10n ** BigInt(-exp);
  const negativo = p[1] === '-';
  if (num === 0n) return { negativo, m: 0n, e: 0 };
  let e = bits(num) - bits(den) - 64;
  for (;;) {
    const m = e >= 0 ? dividir(num, den << BigInt(e)) : dividir(num << BigInt(-e), den);
    if (m >= 1n << 64n) e++;
    else if (m < 1n << 63n) e--;
    else return { negativo, m, e };
  }
}
// round(valor · 10^k) como entero.
function escalar({ m, e }, k) {
  let num = m, den = 1n;
  if (e >= 0) num <<= BigInt(e); else den <<= BigInt(-e);
  if (k >= 0) num *= 10n ** BigInt(k); else den *= 10n ** BigInt(-k);
  return dividir(num, den);
}
function fijo(v, precision, punto) {
  const digitos = escalar(v, precision).toString().padStart(precision + 1, '0');
  const entera = digitos.slice(0, digitos.length - precision);
  return precision || punto ? entera + '.' + digitos.slice(entera.length) : entera;
}
function exponente(v, precision) {
  if (v.m === 0n) return { x: 0, digitos: '0'.repeat(precision + 1) };
  let x = Math.floor((bits(v.m) - 1 + v.e) * Math.log10(2));
  for (;;) {
    const n = escalar(v, precision - x);
    if (n >= 10n ** BigInt(precision + 1)) x++;
    else if (n < 10n ** BigInt(precision)) x--;
    else return { x, digitos: n.toString() };
  }
}
function cientifico(v, precision, punto) {
  const { x, digitos } = exponente(v, precision);
  const mantisa = digitos[0] + (precision || punto ? '.' + digitos.slice(1) : '');
  return mantisa + 'e' + (x < 0 ? '-' : '+') + String(Math.abs(x)).padStart(2, '0');
}
function general(v, precision, alternativa) {
  const p = precision === 0 ? 1 : precision;
  const { x } = exponente(v, p - 1);
  const texto = p > x && x >= -4 ? fijo(v, p - 1 - x, alternativa) : cientifico(v, p - 1, alternativa);
  if (alternativa) return texto;
  return texto.replace(/(\.\d*?)0+(?=e|$)/, '$1').replace(/\.(?=e|$)/, '');
}
const escapes = { a: '\x07', b: '\b', e: '\x1b', E: '\x1b', f: '\f', n: '\n', r: '\r', t: '\t', v: '\v',
  '\\': '\\', '"': '"', "'": "'" };
// Escapes del formato y de %b. Devuelve el texto y si apareció \c (corta toda la salida).
function desescapar(texto, deB) {
  let salida = '';
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (c !== '\\' || i + 1 === texto.length) { salida += c; continue; }
    const resto = texto.slice(i + 1);
    if (resto[0] === 'c') return { texto: salida, corte: true };
    const octal = resto.match(deB ? /^0([0-7]{0,3})/ : /^([0-7]{1,3})/);
    const hexa = resto.match(/^x([0-9a-fA-F]{1,2})/);
    const unicode = resto.match(/^u([0-9a-fA-F]{1,4})/);
    if (octal) { salida += String.fromCharCode(parseInt(octal[1] || '0', 8) & 255); i += octal[0].length; }
    else if (hexa) { salida += String.fromCharCode(parseInt(hexa[1], 16)); i += hexa[0].length; }
    else if (unicode) { salida += String.fromCodePoint(parseInt(unicode[1], 16)); i += unicode[0].length; }
    else if (Object.hasOwn(escapes, resto[0]) && (resto[0] !== "'" && resto[0] !== '"' || !deB)) { salida += escapes[resto[0]]; i++; }
    else salida += c;
  }
  return { texto: salida, corte: false };
}
// Lee un argumento numérico como hace Bash: 'A es el código de la letra; 0x1F y 017 valen.
function entero(arg, avisar) {
  if (/^['"]/.test(arg)) return BigInt(arg.codePointAt(1) ?? 0);
  const m = arg.match(/^\s*([+-]?)(0[xX][0-9a-fA-F]+|0[0-7]*|[1-9]\d*)/);
  if (!m || m[0].length !== arg.length) avisar(/^\s*[+-]?0\d*[89]/.test(arg) ? 'invalid octal number' : 'invalid number');
  if (!m) return 0n;
  const n = BigInt(/^0[0-7]+$/.test(m[2]) ? '0o' + m[2].slice(1) : m[2]);
  return m[1] === '-' ? -n : n;
}
function decimal(arg, avisar) {
  if (/^['"]/.test(arg)) return largo(String(arg.codePointAt(1) ?? 0));
  const m = arg.match(/^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/);
  if (!m || m[0].length !== arg.length) avisar('invalid number');
  return largo(m ? m[1] : '0');
}
function rellenar(texto, signo, banderas, ancho, ceros) {
  const cuerpo = signo + texto;
  if (cuerpo.length >= ancho) return cuerpo;
  if (banderas.includes('-')) return cuerpo.padEnd(ancho);
  if (ceros) return signo + texto.padStart(ancho - signo.length, '0');
  return cuerpo.padStart(ancho);
}
function signoDe(negativo, banderas) {
  return negativo ? '-' : banderas.includes('+') ? '+' : banderas.includes(' ') ? ' ' : '';
}
function convertir(conversion, arg, banderas, ancho, precision, avisar) {
  const ceros = banderas.includes('0') && !banderas.includes('-');
  if (conversion === 's' || conversion === 'b' || conversion === 'c') {
    let texto = conversion === 'c' ? [...arg][0] ?? '' : arg;
    if (precision !== undefined && conversion !== 'c') texto = texto.slice(0, precision);
    return rellenar(texto, '', banderas, ancho, false);
  }
  if ('diouxX'.includes(conversion)) {
    let n = entero(arg, avisar);
    if (conversion !== 'd' && conversion !== 'i') n = BigInt.asUintN(64, n);
    else n = BigInt.asIntN(64, n);
    const base = { o: 8, x: 16, X: 16 }[conversion] ?? 10;
    let texto = (n < 0n ? -n : n).toString(base);
    if (conversion === 'X') texto = texto.toUpperCase();
    if (precision !== undefined) texto = precision === 0 && n === 0n ? '' : texto.padStart(precision, '0');
    if (banderas.includes('#') && n !== 0n) texto = conversion === 'o' ? '0' + texto : conversion === 'x' ? '0x' + texto : conversion === 'X' ? '0X' + texto : texto;
    const signo = conversion === 'd' || conversion === 'i' ? signoDe(n < 0n, banderas) : '';
    return rellenar(texto, signo, banderas, ancho, ceros && precision === undefined);
  }
  const v = decimal(arg, avisar);
  const p = precision ?? 6, alternativa = banderas.includes('#');
  let texto = 'fF'.includes(conversion) ? fijo(v, p, alternativa) :
    'eE'.includes(conversion) ? cientifico(v, p, alternativa) : general(v, p, alternativa);
  if (conversion === conversion.toUpperCase()) texto = texto.toUpperCase();
  return rellenar(texto, signoDe(v.negativo, banderas), banderas, ancho, ceros);
}
// %q: el texto escrito de forma que Bash lo lea igual.
function citar(texto) {
  if (!texto) return "''";
  if (/[\x00-\x1f\x7f]/.test(texto)) return S.Variables.describir('x', texto).replace(/^declare -- x=/, '');
  return texto.replace(/[ \t'"\\|&;()<>!{}*[\]?^$`,]|^[~#]/g, '\\$&');
}
const especificacion = /%([-+ 0#]*)(\*|\d+)?(?:\.(\*|\d*))?([hlLjzt]*)([\s\S]?)/y;
// Una pasada por el formato. Devuelve el texto, cuántos argumentos usó y si hay que parar.
function pasada(formato, args, desde, avisar, fallar) {
  let salida = '', i = desde, literal = '';
  const tomar = () => args[i++];
  const soltar = () => {
    const { texto, corte } = desescapar(literal, false);
    salida += texto;
    literal = '';
    return corte;
  };
  for (let j = 0; j < formato.length;) {
    if (formato[j] !== '%') {
      literal += formato[j] === '\\' ? formato.slice(j, j + 2) : formato[j];
      j += formato[j] === '\\' ? 2 : 1;
      continue;
    }
    if (formato[j + 1] === '%') { literal += '%'; j += 2; continue; }
    if (soltar()) return { salida, usados: i - desde, corte: true };
    especificacion.lastIndex = j;
    const [todo, banderas, anchoTexto, precisionTexto, , conversion] = especificacion.exec(formato);
    j += todo.length;
    if (!conversion) { fallar("`%': missing format character"); return { salida, usados: i - desde, corte: true }; }
    if (!'diouxXfFeEgGcsbq'.includes(conversion)) {
      fallar("`" + conversion + "': invalid format character");
      return { salida, usados: i - desde, corte: true };
    }
    let ancho = anchoTexto === '*' ? Number(entero(tomar() ?? '0', avisar)) : Number(anchoTexto ?? 0);
    let mas = banderas;
    if (ancho < 0) { mas += '-'; ancho = -ancho; }
    let precision = precisionTexto === undefined ? undefined :
      precisionTexto === '*' ? Number(entero(tomar() ?? '0', avisar)) : Number(precisionTexto || 0);
    if (precision < 0) precision = undefined;
    if (ancho > ANCHO_MAXIMO || precision > ANCHO_MAXIMO) return { salida, usados: i - desde, corte: true, falta: 'ancho' };
    const arg = tomar();
    if (conversion === 'q') { salida += convertir('s', citar(arg ?? ''), mas, ancho, precision, avisar); continue; }
    if (conversion === 'b') {
      const { texto, corte } = desescapar(arg ?? '', true);
      salida += convertir('s', texto, mas, ancho, precision, avisar);
      if (corte) return { salida, usados: i - desde, corte: true };
      continue;
    }
    const vacio = arg === undefined;
    salida += convertir(conversion, vacio ? ('sc'.includes(conversion) ? '' : '0') : arg, mas, ancho, precision, vacio ? () => {} : m => avisar(m, arg));
  }
  const corte = soltar();
  return { salida, usados: i - desde, corte };
}
function imprimir(c) {
  const A = S.BashAvanzadas;
  const args = c.args.slice();
  let destino;
  if (args[0] === '-v') {
    args.shift();
    destino = args.shift();
    if (destino === undefined) return A.diagnostico(c, 'printf: -v: option requires an argument', 2);
  }
  if (args[0] === '--') args.shift();
  const [formato, ...valores] = args;
  if (formato === undefined) return c.error(traducir("shell.printf_falta_el_formato"), 2);
  let fallo = 0, salida = '';
  const avisar = (mensaje, arg) => { fallo = 1; A.diagnostico(c, 'printf: ' + arg + ': ' + mensaje, 1); };
  const fallar = mensaje => { fallo = 1; A.diagnostico(c, 'printf: ' + mensaje, 1); };
  let desde = 0;
  for (;;) {
    const r = pasada(formato, valores, desde, avisar, fallar);
    if (r.falta === 'ancho') return c.invalido(traducir("shell.ancho_de_formato"));
    if (r.falta) return c.invalido(r.falta);
    salida += r.salida;
    desde += r.usados;
    if (r.corte || desde >= valores.length || !r.usados) break;
  }
  if (destino !== undefined) {
    if (!A.guardar(c.sesion, destino, salida)) return A.diagnostico(c, "printf: `" + destino + "': not a valid identifier", 2);
  } else c.out(salida);
  c.codigo = fallo;
}
S.Printf = { imprimir, largo, fijo };
if (typeof module !== 'undefined') module.exports = S.Printf;
})(globalThis.CR.Shell);
