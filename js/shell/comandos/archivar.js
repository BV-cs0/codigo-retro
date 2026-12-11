(function (CR) {
'use strict';
// sed (editar texto en flujo) y tar (empaquetar carpetas) para la terminal simulada.
const traducir = typeof module !== 'undefined' ? require('../../comun/idioma').t : globalThis.CR.t;
const Shell = CR.Shell = CR.Shell || {};
const B = typeof module !== 'undefined' ? require('./base') : Shell.Base;
const { S, registrar: R, lineas } = B;

// ---------- sed ----------
class ErrorSed extends Error {}
// BRE de sed a RegExp de JavaScript: en BRE, \( \) \{ \} \+ \? \| son especiales y sin barra son literales.
function expresion(fuente, extendida, banderas) {
  let js = '';
  for (let i = 0; i < fuente.length; i++) {
    const c = fuente[i];
    if (c === '\\' && i + 1 < fuente.length) {
      const d = fuente[++i];
      if (!extendida && '(){}+?|'.includes(d)) js += d;
      else if (/[0-9]/.test(d)) js += '\\' + d;
      else if (d === 'n') js += '\\n';
      else if (d === 't') js += '\\t';
      else js += '\\' + d;
    } else if (!extendida && '(){}+?|'.includes(c)) js += '\\' + c;
    else js += c;
  }
  try { return new RegExp(js, banderas); }
  catch { throw new ErrorSed('-e expression #1: invalid regular expression'); }
}
// Lee un trozo delimitado (s/a/b/), con el delimitador escapado dentro.
function trozo(texto, i, delim) {
  let valor = '';
  for (; i < texto.length; i++) {
    if (texto[i] === '\\' && texto[i + 1] === delim) { valor += delim; i++; continue; }
    if (texto[i] === '\\' && i + 1 < texto.length) { valor += texto[i] + texto[++i]; continue; }
    if (texto[i] === delim) return [valor, i + 1];
    valor += texto[i];
  }
  throw new ErrorSed("-e expression #1, char " + i + ": unterminated `s' command");
}
function direccion(texto, i, extendida) {
  if (texto[i] === '$') return [{ tipo: 'ultima' }, i + 1];
  const numero = /^\d+/.exec(texto.slice(i));
  if (numero) return [{ tipo: 'linea', n: Number(numero[0]) }, i + numero[0].length];
  if (texto[i] === '/') {
    const [fuente, fin] = trozo(texto, i + 1, '/');
    return [{ tipo: 'patron', re: expresion(fuente, extendida, '') }, fin];
  }
  return [null, i];
}
// Un guion de sed: órdenes separadas por ';' o saltos de línea, cada una con 0, 1 o 2 direcciones.
function compilar(guion, extendida) {
  const ordenes = [];
  let i = 0;
  while (i < guion.length) {
    while (/[\s;]/.test(guion[i] ?? '')) i++;
    if (i >= guion.length) break;
    let desde, hasta, negar = false;
    [desde, i] = direccion(guion, i, extendida);
    if (desde && guion[i] === ',') [hasta, i] = direccion(guion, i + 1, extendida);
    while (guion[i] === ' ') i++;
    if (guion[i] === '!') { negar = true; i++; }
    const letra = guion[i++];
    const orden = { desde, hasta, negar, letra, activo: false };
    if (letra === 's') {
      const delim = guion[i];
      if (!delim || /[\s\\]/.test(delim)) throw new ErrorSed("-e expression #1, char " + i + ": unterminated `s' command");
      const [patron, a] = trozo(guion, i + 1, delim);
      const [reemplazo, b] = trozo(guion, a, delim);
      const banderas = /^[gpiI0-9]*/.exec(guion.slice(b))[0];
      i = b + banderas.length;
      orden.re = expresion(patron, extendida, /i/i.test(banderas) ? 'gi' : 'g');
      Object.assign(orden, { reemplazo, global: banderas.includes('g'), imprimir: banderas.includes('p'),
        n: Number(/\d+/.exec(banderas)?.[0] ?? 1) });
    } else if (!letra || !'pdq='.includes(letra)) {
      throw new ErrorSed('-e expression #1, char ' + i + ': unknown command: `' + (letra ?? '') + "'");
    }
    ordenes.push(orden);
  }
  return ordenes;
}
function sustituir(orden, linea) {
  let vez = 0, hecho = false;
  const nueva = linea.replace(orden.re, (...m) => {
    vez++;
    if (hecho || (orden.global ? vez < orden.n : vez !== orden.n)) return m[0];
    if (!orden.global) hecho = true;
    const grupos = m.slice(0, -2).filter(g => typeof g !== 'object');
    return orden.reemplazo.replace(/\\(.)|&/g, (todo, letra) => {
      if (todo === '&') return m[0];
      if (/\d/.test(letra)) return grupos[Number(letra)] ?? '';
      return letra === 'n' ? '\n' : letra === 't' ? '\t' : letra;
    });
  });
  return [nueva, nueva !== linea || vez >= orden.n && (orden.global || hecho)];
}
function coincide(orden, linea, numero, ultima) {
  const es = d => d.tipo === 'ultima' ? ultima : d.tipo === 'linea' ? numero === d.n : d.re.test(linea);
  let dentro;
  if (!orden.desde) dentro = true;
  else if (!orden.hasta) dentro = es(orden.desde);
  else if (orden.activo) {
    dentro = true;
    if (orden.hasta.tipo === 'linea' ? numero >= orden.hasta.n : es(orden.hasta)) orden.activo = false;
  } else if (es(orden.desde)) {
    dentro = true;
    orden.activo = !(orden.hasta.tipo === 'linea' && numero >= orden.hasta.n);
  } else dentro = false;
  return dentro !== orden.negar;
}
// Aplica el guion a un texto y devuelve la salida.
function editar(ordenes, texto, silencio) {
  const todas = lineas(texto);
  let salida = '';
  for (const o of ordenes) o.activo = false;
  for (const [indice, entera] of todas.entries()) {
    const salto = entera.endsWith('\n') ? '\n' : '';
    let linea = salto ? entera.slice(0, -1) : entera;
    const ultima = indice === todas.length - 1;
    let borrada = false, salir = false;
    for (const o of ordenes) {
      if (!coincide(o, linea, indice + 1, ultima)) continue;
      if (o.letra === 'd') { borrada = true; break; }
      if (o.letra === 'p') salida += linea + '\n';
      if (o.letra === '=') salida += (indice + 1) + '\n';
      if (o.letra === 'q') { salir = true; break; }
      if (o.letra === 's') {
        const [nueva, cambio] = sustituir(o, linea);
        linea = nueva;
        if (cambio && o.imprimir) salida += linea + '\n';
      }
    }
    if (!borrada && !silencio) salida += linea + salto;
    if (salir) break;
  }
  return salida;
}
R('sed', traducir('shell.sed'), ["sed 's/hola/adiós/' nota.txt", "sed -n '2,4p' nota.txt", "sed -i 's/viejo/nuevo/g' nota.txt"], c => {
  const guiones = [], archivos = [];
  let silencio = false, enSitio = false, extendida = false;
  for (let i = 0; i < c.args.length; i++) {
    const a = c.args[i];
    if (a === '-e') { if (c.args[i + 1] === undefined) return c.invalido(a); guiones.push(c.args[++i]); }
    else if (/^-[niEr]+$/.test(a)) {
      silencio ||= a.includes('n'); enSitio ||= a.includes('i'); extendida ||= /[Er]/.test(a);
    } else if (a.startsWith('-') && a !== '-') return c.invalido(a);
    else archivos.push(a);
  }
  if (!guiones.length) {
    if (!archivos.length) return c.error('Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...', 1);
    guiones.push(archivos.shift());
  }
  let ordenes;
  try { ordenes = compilar(guiones.join('\n'), extendida); }
  catch (e) { if (e instanceof ErrorSed) return c.error('sed: ' + e.message, 1); throw e; }
  if (enSitio) {
    if (!archivos.length) return c.error('sed: no input files', 1);
    for (const nombre of archivos) {
      try {
        const ruta = c.ruta(nombre);
        c.fs.escribir(ruta, editar(ordenes, c.fs.leer(ruta), silencio));
      } catch (e) { c.error("sed: can't read " + nombre + ': ' + e.message, 2); }
    }
    return;
  }
  // Sin -i, todos los archivos son un único flujo, como en GNU sed.
  let texto = '';
  for (const nombre of archivos.length ? archivos : ['-']) {
    try {
      const parte = nombre === '-' ? c.entrada : c.fs.leer(c.ruta(nombre));
      texto += texto && !texto.endsWith('\n') ? '\n' + parte : parte;
    } catch (e) { c.error("sed: can't read " + nombre + ': ' + e.message, 2); }
  }
  c.out(editar(ordenes, texto, silencio));
}, { '-n': traducir('shell.sed_n'), '-i': traducir('shell.sed_i'), '-e': traducir('shell.sed_e'), '-E': traducir('shell.sed_E') });

// ---------- tar ----------
// Un .tar del simulador es texto: una cabecera y, por cada entrada, su ruta, tipo, permisos y contenido.
const CABECERA = 'TAR-SIMULADO 1\n';
function empaquetar(c, nombre, entradas, verboso) {
  let raiz;
  try { raiz = c.ruta(nombre); c.fs.obtener(raiz); }
  catch (e) { c.error('tar: ' + nombre + ': Cannot stat: ' + e.message, 2); return; }
  let visible = nombre.replace(/\/+$/, '') || '/';
  if (visible.startsWith('/')) {
    c.error("tar: Removing leading `/' from member names", 0, false);
    visible = visible.replace(/^\/+/, '') || '.';
  }
  const ramas = c.fs.rama(raiz).sort();
  for (const ruta of ramas) {
    const nodo = c.fs.obtener(ruta, false);
    const miembro = visible + ruta.slice(raiz.length) + (nodo.carpeta ? '/' : '');
    if (!nodo.carpeta && !c.fs.permite(nodo, 'r')) { c.error('tar: ' + miembro + ': Cannot open: Permission denied', 2); continue; }
    entradas.push({ ruta: miembro, carpeta: nodo.carpeta, permisos: nodo.permisos, contenido: nodo.carpeta ? '' : nodo.contenido });
    if (verboso) c.out(miembro + '\n');
  }
}
function leerTar(c, archivo) {
  const texto = archivo === '-' ? c.entrada : c.fs.leer(c.ruta(archivo));
  if (!texto.startsWith(CABECERA)) throw new Error('This does not look like a tar archive');
  return JSON.parse(texto.slice(CABECERA.length));
}
function sacar(c, entradas, destino, verboso) {
  for (const e of entradas) {
    const ruta = c.ruta(destino + '/' + e.ruta.replace(/\/$/, ''));
    try {
      if (e.carpeta) c.fs.crear(ruta, true);
      else {
        c.fs.crear(S.padre(ruta), true);
        c.fs.escribir(ruta, e.contenido);
        const nodo = c.fs.obtener(ruta);
        if (/^[r-][w-][x-]{1}[r-][w-][x-][r-][w-][x-]$/.test(e.permisos)) c.fs.poner(ruta, { ...nodo, permisos: e.permisos });
      }
      if (verboso) c.out(e.ruta + '\n');
    } catch (err) { c.error('tar: ' + e.ruta + ': Cannot open: ' + err.message, 2); }
  }
}
function largo(e) {
  const tam = String(e.carpeta ? 0 : S.bytes(e.contenido)).padStart(6);
  return (e.carpeta ? 'd' : '-') + e.permisos + ' ' + tam + ' 2026-11-16 03:14 ' + e.ruta + '\n';
}
R('tar', traducir('shell.tar'), ['tar -czf copia.tar.gz notas', 'tar -tvf copia.tar.gz', 'tar -xzf copia.tar.gz -C /tmp'], c => {
  const args = [...c.args];
  // tar acepta las letras sin guion delante: tar czf copia.tar notas.
  if (args[0] && !args[0].startsWith('-') && /^[cxtvzfC]+$/.test(args[0])) args[0] = '-' + args[0];
  const letras = new Set(), resto = [];
  let archivo, destino = '.';
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-C' || a === '--directory') { destino = args[++i]; continue; }
    if (/^-[cxtvzfj]+$/.test(a)) {
      for (const l of a.slice(1)) letras.add(l);
      if (a.includes('f')) {
        if (args[i + 1] === undefined) return c.error("tar: option requires an argument -- 'f'", 2);
        archivo = args[++i];
      }
    } else if (a.startsWith('-')) return c.invalido(a);
    else resto.push(a);
  }
  const modos = ['c', 'x', 't'].filter(l => letras.has(l));
  if (modos.length !== 1) {
    return c.error("tar: You must specify one of the '-ctx' options\nTry 'tar --help' for more information.", 2);
  }
  if (!archivo) return c.error('tar: Refusing to read archive contents from terminal (missing -f option?)', 2);
  const verboso = letras.has('v');
  try {
    if (modos[0] === 'c') {
      if (!resto.length) return c.error('tar: Cowardly refusing to create an empty archive', 2);
      const entradas = [];
      for (const nombre of resto) empaquetar(c, nombre, entradas, verboso);
      c.fs.escribir(c.ruta(archivo), CABECERA + JSON.stringify(entradas));
    } else if (modos[0] === 't') {
      for (const e of leerTar(c, archivo)) c.out(verboso ? largo(e) : e.ruta + '\n');
    } else sacar(c, leerTar(c, archivo), destino, verboso);
  } catch (e) {
    c.error('tar: ' + archivo + ': ' + (e instanceof SyntaxError ? 'This does not look like a tar archive' : e.message), 2);
  }
}, { '-c': traducir('shell.tar_c'), '-x': traducir('shell.tar_x'), '-t': traducir('shell.tar_t'), '-v': traducir('shell.tar_v'),
  '-z': traducir('shell.tar_z'), '-f FILE': traducir('shell.tar_f'), '-C DIR': traducir('shell.tar_C') });
if (typeof module !== 'undefined') module.exports = { compilar, editar };
})(globalThis.CR = globalThis.CR || {});
