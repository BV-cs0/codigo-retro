(function (CR) {
'use strict';
// Arrays de Bash. Un array guarda sus elementos en un Map y nunca se cambia: cada asignación crea uno
// nuevo, así una subshell o una tubería no tocan los arrays de quien la lanzó.
const Shell = CR.Shell = CR.Shell || {};
const CUBOS = 1024;
// Bash recorre un array asociativo por cubos de su tabla hash (FNV-1) y, dentro de cada cubo,
// de la clave más nueva a la más antigua. Repetirlo hace que ${!m[@]} salga en el mismo orden.
function hash(clave) {
  let h = 2166136261;
  for (const byte of new TextEncoder().encode(clave)) h = (Math.imul(h, 16777619) ^ byte) >>> 0;
  return h & (CUBOS - 1);
}
// declarada: creado con declare -a/-A sin valor; declare -p lo muestra sin =().
const crear = (asociativo, entradas = [], declarada = false) =>
  Object.freeze({ arreglo: true, asociativo, mapa: new Map(entradas), declarada });
const esArreglo = v => Boolean(v?.arreglo);
function claves(arreglo) {
  const lista = [...arreglo.mapa.keys()];
  if (!arreglo.asociativo) return lista.sort((a, b) => a - b);
  const orden = new Map(lista.map((k, i) => [k, i]));
  return lista.sort((a, b) => hash(a) - hash(b) || orden.get(b) - orden.get(a));
}
const valores = arreglo => claves(arreglo).map(k => arreglo.mapa.get(k));
function con(arreglo, clave, valor) {
  const mapa = new Map(arreglo.mapa);
  if (valor === undefined) mapa.delete(clave);
  else mapa.set(clave, valor);
  return crear(arreglo.asociativo, mapa);
}
const siguiente = arreglo => arreglo.mapa.size ? Math.max(...arreglo.mapa.keys()) + 1 : 0;
function anadir(arreglo, lista) {
  let i = siguiente(arreglo);
  const mapa = new Map(arreglo.mapa);
  for (const v of lista) mapa.set(i++, v);
  return crear(false, mapa);
}
// El valor de $nombre: en un array es el elemento 0.
function escalar(valor) {
  if (!esArreglo(valor)) return valor;
  return valor.mapa.get(valor.asociativo ? '0' : 0);
}
const escapes = { '\n': '\\n', '\t': '\\t', '\r': '\\r', '\x1b': '\\E', "'": "\\'", '\\': '\\\\' };
// Como declare -p: entre comillas dobles, o $'...' si el valor lleva saltos de línea o tabuladores.
const citar = v => /[\x00-\x1f\x7f]/.test(v) ?
  "$'" + v.replace(/[\x00-\x1f\x7f'\\]/g, c => escapes[c] ?? '\\' + c.charCodeAt(0).toString(8).padStart(3, '0')) + "'" :
  '"' + v.replace(/(["\\$`])/g, '\\$1') + '"';
// Lo que escribe declare -p, también para el panel de variables del curso.
function describir(nombre, valor, exportada = false) {
  if (!esArreglo(valor)) return 'declare -' + (exportada ? 'x' : '-') + ' ' + nombre + '=' + citar(valor);
  if (valor.declarada && !valor.mapa.size) return 'declare -' + (valor.asociativo ? 'A' : 'a') + ' ' + nombre;
  const elementos = claves(valor).map(k => '[' + k + ']=' + citar(valor.mapa.get(k)));
  return 'declare -' + (valor.asociativo ? 'A' : 'a') + ' ' + nombre + '=(' + elementos.join(' ') + (valor.asociativo && elementos.length ? ' ' : '') + ')';
}
function mostrar(valor) {
  if (!esArreglo(valor)) return JSON.stringify(valor);
  const elementos = claves(valor).map(k => '[' + k + ']=' + JSON.stringify(valor.mapa.get(k)));
  return '(' + elementos.join(' ') + ')';
}
const errorClave = clave => Object.assign(new Error(clave + ': bad array subscript'), { codigo: 1 });
// La clave de un elemento: texto en un array asociativo, número (aritmética) en uno indexado.
function clave(arreglo, partes, sesion) {
  const texto = Shell.Expansion.expandir({ partes }, sesion, true)[0] ?? '';
  if (arreglo.asociativo) {
    if (!texto) throw errorClave('[' + texto + ']');
    return texto;
  }
  const n = Number(Shell.Aritmetica.calcular(texto, sesion.vars));
  const indice = n < 0 ? siguiente(arreglo) + n : n;
  if (indice < 0) throw errorClave(String(n));
  return indice;
}
function deTexto(valor, asociativo = false) {
  if (esArreglo(valor)) return valor;
  return crear(asociativo, valor === undefined ? [] : [[asociativo ? '0' : 0, valor]]);
}
// nombre=( ... ): los elementos sueltos se expanden como argumentos; [clave]=valor fija su posición.
function elementos(lista, base, sesion) {
  const { expandir } = Shell.Expansion;
  let arreglo = base;
  let i = siguiente(base);
  const sueltos = [];
  for (const el of lista) {
    if (!el.clave) {
      const valores = expandir(el.palabra, sesion);
      if (arreglo.asociativo) sueltos.push(...valores);
      else for (const v of valores) arreglo = con(arreglo, i++, v);
      continue;
    }
    const k = clave(arreglo, el.clave, sesion);
    const v = expandir({ partes: el.partes }, sesion, true)[0] ?? '';
    arreglo = con(arreglo, k, el.suma ? (arreglo.mapa.get(k) ?? '') + v : v);
    if (!arreglo.asociativo) i = k + 1;
  }
  // declare -A m=(clave valor clave valor): pares, como en Bash 5.1.
  for (let j = 0; j < sueltos.length; j += 2) arreglo = con(arreglo, sueltos[j], sueltos[j + 1] ?? '');
  return arreglo;
}
// Asigna nombre=valor, nombre+=valor, nombre[clave]=valor o nombre=( ... ) sin cambiar el valor anterior.
function asignar({ nombre, partes, clave: partesClave, suma, arreglo: lista }, sesion) {
  const actual = sesion.vars[nombre];
  if (lista) {
    const asociativo = esArreglo(actual) && actual.asociativo;
    const base = suma ? deTexto(actual, asociativo) : crear(asociativo);
    sesion.vars[nombre] = elementos(lista, base, sesion);
    return;
  }
  const valor = Shell.Expansion.expandir({ partes }, sesion, true)[0] ?? '';
  if (!partesClave && !esArreglo(actual)) {
    sesion.vars[nombre] = suma ? (actual ?? '') + valor : valor;
    return;
  }
  const arreglo = deTexto(actual);
  const k = partesClave ? clave(arreglo, partesClave, sesion) : arreglo.asociativo ? '0' : 0;
  sesion.vars[nombre] = con(arreglo, k, suma ? (arreglo.mapa.get(k) ?? '') + valor : valor);
}
Shell.Variables = { crear, esArreglo, claves, valores, con, anadir, escalar, describir, mostrar, siguiente,
  asignar, clave, deTexto, errorClave };
if (typeof module !== 'undefined') module.exports = Shell.Variables;
})(globalThis.CR = globalThis.CR || {});
