(function (S) {
'use strict';
// Órdenes integradas de Bash avanzado: declare, read con IFS, mapfile, getopts, set, trap y printf -v.
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
if (typeof module !== 'undefined') require('./printf');
const V = S.Variables;
function argumentos(s, args) {
  s.args = args;
  for (let i = 1; i <= 9; i++) s.vars[i] = args[i - 1];
}
// Los errores de un script llevan delante el archivo y la línea, como en Bash.
function diagnostico(c, texto, codigo, guia) {
  const prefijo = c.sesion.terminalBash ? 'bash: ' : c.sesion.archivoBash + ': line ' + (c.linea || 1) + ': ';
  c.error(prefijo + texto, codigo, guia);
}
const noDisponible = (c, que) => diagnostico(c, que + traducir("shell.no_esta_en_este_simulador_2"), 2);
// Guarda en nombre o nombre[clave] un valor ya expandido (read, printf -v, mapfile...).
function guardar(s, destino, valor) {
  const m = destino.match(/^([A-Za-z_]\w*)(?:\[(.+)\])?$/s);
  if (!m) return false;
  const [, nombre, sub] = m;
  if (sub === undefined && !V.esArreglo(s.vars[nombre])) { s.vars[nombre] = valor; return true; }
  const arreglo = V.deTexto(s.vars[nombre]);
  const clave = sub === undefined ? (arreglo.asociativo ? '0' : 0) : V.clave(arreglo, [{ modo: 'literal', texto: sub }], s);
  s.vars[nombre] = V.con(arreglo, clave, valor);
  return true;
}
// --- read y mapfile ---
const ifsDe = s => s.vars.IFS === undefined ? ' \t\n' : V.escalar(s.vars.IFS);
function unidades(linea, crudo, ifs) {
  const lista = [];
  for (let i = 0; i < linea.length; i++) {
    const letra = linea[i];
    if (!crudo && letra === '\\') {
      if (i + 1 < linea.length) lista.push({ letra: linea[++i], corte: false, blanco: false });
    } else lista.push({ letra, corte: ifs.includes(letra), blanco: ifs.includes(letra) && ' \t\n'.includes(letra) });
  }
  return lista;
}
// Reparte una línea entre variables con las reglas de read: la última se queda con el resto.
function repartir(linea, cuantas, crudo, ifs, todas = false) {
  const u = unidades(linea, crudo, ifs);
  const texto = (a, b) => u.slice(a, b).map(x => x.letra).join('');
  let i = 0, fin = u.length;
  while (i < fin && u[i].blanco) i++;
  while (fin > i && u[fin - 1].blanco) fin--;
  const palabra = () => {
    const inicio = i;
    while (i < fin && !u[i].corte) i++;
    const valor = texto(inicio, i);
    while (i < fin && u[i].blanco) i++;
    if (i < fin && u[i].corte) i++;
    while (i < fin && u[i].blanco) i++;
    return valor;
  };
  const valores = [];
  if (todas) { while (i < fin) valores.push(palabra()); return valores; }
  for (let n = 0; n < cuantas - 1; n++) valores.push(palabra());
  const resto = i;
  const unica = palabra();
  valores.push(i >= fin ? unica : texto(resto, fin));
  return valores;
}
function* leer(c) {
  const args = c.args.slice();
  let prompt = '', crudo = false, arreglo;
  while (args[0]?.startsWith('-') && args[0] !== '-') {
    const opcion = args.shift();
    if (opcion === '--') break;
    for (let j = 1; j < opcion.length; j++) {
      const letra = opcion[j];
      if (letra === 'r') crudo = true;
      else if (letra === 'p' || letra === 'a') {
        const valor = opcion.slice(j + 1) || args.shift();
        if (valor === undefined) return diagnostico(c, 'read: -' + letra + ': option requires an argument', 2);
        if (letra === 'p') prompt = valor; else arreglo = valor;
        break;
      } else return c.invalido(opcion);
    }
  }
  const s = c.sesion;
  const entrada = c.entradaRedirigida ? S.Bash.lineasEntrada(c.entrada) : s.entradaBash;
  let linea = entrada.filas.length ? entrada.filas.shift() : entrada.interactiva ? yield prompt : undefined;
  while (!crudo && linea?.endsWith('\\') && /(?:^|[^\\])(?:\\\\)*\\$/.test(linea) && entrada.filas.length)
    linea = linea.slice(0, -1) + entrada.filas.shift();
  const ifs = ifsDe(s);
  for (const nombre of [arreglo, ...args].filter(n => n !== undefined))
    if (!/^[A-Za-z_]\w*$/.test(nombre)) return diagnostico(c, "read: `" + nombre + "': not a valid identifier", 1);
  if (arreglo !== undefined) {
    const valores = linea === undefined ? [] : repartir(linea, 0, crudo, ifs, true);
    s.vars[arreglo] = V.crear(false, valores.map((v, i) => [i, v]));
  } else if (!args.length) s.vars.REPLY = linea === undefined ? '' : unidades(linea, crudo, '').map(u => u.letra).join('');
  else {
    const valores = repartir(linea ?? '', args.length, crudo, ifs);
    args.forEach((nombre, i) => { s.vars[nombre] = valores[i] ?? ''; });
  }
  c.codigo = linea === undefined || (entrada.parcial && !entrada.filas.length) ? 1 : 0;
}
function mapear(c) {
  const args = c.args.slice();
  let quitar = false;
  while (args[0]?.startsWith('-')) {
    const opcion = args.shift();
    if (opcion === '-t') quitar = true;
    else return noDisponible(c, c.nombre + ' ' + opcion);
  }
  const nombre = args[0] ?? 'MAPFILE';
  if (!/^[A-Za-z_]\w*$/.test(nombre)) return diagnostico(c, c.nombre + ": `" + nombre + "': not a valid array name", 1);
  const s = c.sesion;
  let texto;
  if (c.entradaRedirigida) texto = c.entrada;
  else {
    const { filas, parcial } = s.entradaBash;
    texto = filas.splice(0).map((f, i, todas) => f + (parcial && i === todas.length - 1 ? '' : '\n')).join('');
  }
  const lineas = texto.match(/[^\n]*\n|[^\n]+$/g) || [];
  s.vars[nombre] = V.crear(false, lineas.map((l, i) => [i, quitar ? l.replace(/\n$/, '') : l]));
}
// --- declare, local y typeset ---
function convertir(c, nombre, tipo) {
  const s = c.sesion, actual = s.vars[nombre];
  if (!tipo) return true;
  const asociativo = tipo === 'A';
  if (V.esArreglo(actual)) {
    if (actual.asociativo === asociativo) return true;
    diagnostico(c, c.nombre + ': ' + nombre + ': cannot convert ' + (asociativo ? 'indexed to associative' : 'associative to indexed') + ' array', 1);
    return false;
  }
  s.vars[nombre] = actual === undefined ? V.crear(asociativo, [], true) : V.deTexto(actual, asociativo);
  return true;
}
function mostrarDeclaradas(c, nombres) {
  const s = c.sesion;
  if (!nombres.length) return noDisponible(c, c.nombre + ' -p');
  for (const nombre of nombres) {
    if (s.vars[nombre] === undefined) diagnostico(c, c.nombre + ': ' + nombre + ': not found', 1);
    else c.out(V.describir(nombre, s.vars[nombre], s.exportadas.has(nombre)) + '\n');
  }
}
function declarar(c) {
  const s = c.sesion, local = c.nombre === 'local';
  const letras = new Set();
  let i = 0;
  while (/^-[a-zA-Z]+$/.test(c.args[i] ?? '')) [...c.args[i++].slice(1)].forEach(l => letras.add(l));
  if (c.args[i] === '--') i++;
  const rara = [...letras].find(l => !'aAgp'.includes(l) || (local && 'gp'.includes(l)));
  if (rara) return noDisponible(c, c.nombre + ' -' + rara);
  if (local && !s.locales) return diagnostico(c, 'local: can only be used in a function', 1);
  if (letras.has('p')) return mostrarDeclaradas(c, c.args.slice(i));
  const tipo = letras.has('A') ? 'A' : letras.has('a') ? 'a' : '';
  const enFuncion = s.locales && !letras.has('g');
  for (let j = i; j < c.args.length; j++) {
    const arg = c.args[j];
    const m = arg.match(/^([A-Za-z_]\w*)(?:\[(.*)\])?(?:(\+?)=(.*))?$/s);
    if (!m) { diagnostico(c, c.nombre + ": `" + arg + "': not a valid identifier", 1); continue; }
    const [, nombre, sub, suma, valor] = m;
    if (enFuncion && !s.locales.has(nombre)) {
      s.locales.set(nombre, s.vars[nombre]);
      delete s.vars[nombre];
    }
    if (!convertir(c, nombre, tipo)) continue;
    if (c.compuestos.has(j)) V.asignar({ nombre, suma: Boolean(suma), arreglo: c.compuestos.get(j) }, s);
    else if (valor !== undefined) {
      const destino = sub === undefined ? nombre : nombre + '[' + sub + ']';
      const previo = sub === undefined ? V.escalar(s.vars[nombre]) : undefined;
      guardar(s, destino, suma ? (previo ?? '') + valor : valor);
    }
  }
}
// --- getopts ---
function opciones(c) {
  const s = c.sesion;
  const [cadena, nombre, ...resto] = c.args;
  if (nombre === undefined) return diagnostico(c, 'getopts: usage: getopts optstring name [arg ...]', 2);
  const args = resto.length ? resto : s.args;
  const silencio = cadena.startsWith(':');
  let indice = Number(V.escalar(s.vars.OPTIND) ?? 1) || 1;
  let pos = s.getopts?.indice === indice ? s.getopts.pos : 1;
  const terminar = codigo => {
    s.vars.OPTIND = String(indice);
    s.getopts = { indice, pos };
    c.codigo = codigo;
  };
  const palabra = args[indice - 1];
  if (pos === 1 && (palabra === undefined || palabra[0] !== '-' || palabra === '-' || palabra === '--')) {
    if (palabra === '--') indice++;
    s.vars[nombre] = '?';
    return terminar(1);
  }
  const letra = palabra[pos++];
  const lugar = letra === ':' ? -1 : cadena.indexOf(letra);
  const pegado = palabra.slice(pos);
  if (pos >= palabra.length) { indice++; pos = 1; }
  delete s.vars.OPTARG;
  if (lugar < 0) {
    s.vars[nombre] = '?';
    if (silencio) s.vars.OPTARG = letra;
    else c.error(s.vars[0] + ': illegal option -- ' + letra, 0, false);
    return terminar(0);
  }
  if (cadena[lugar + 1] === ':') {
    if (pegado) { s.vars.OPTARG = pegado; indice++; pos = 1; }
    else if (args[indice - 1] !== undefined) { s.vars.OPTARG = args[indice - 1]; indice++; }
    else {
      s.vars[nombre] = silencio ? ':' : '?';
      if (silencio) s.vars.OPTARG = letra;
      else c.error(s.vars[0] + ': option requires an argument -- ' + letra, 0, false);
      return terminar(0);
    }
  }
  s.vars[nombre] = letra;
  return terminar(0);
}
// --- set y trap ---
const largas = { errexit: 'errexit', nounset: 'nounset', pipefail: 'pipefail' };
const cortas = { e: 'errexit', u: 'nounset' };
function ajustar(c) {
  const s = c.sesion, args = c.args.slice();
  if (!args.length) return diagnostico(c, traducir("shell.set_esta_forma_no_esta"), 2);
  let nuevas = { ...s.opciones };
  while (args.length) {
    const arg = args.shift();
    if (arg === '--') { argumentos(s, args); break; }
    const m = arg.match(/^([-+])([a-zA-Z]+)$/);
    if (!m && /^[-+]/.test(arg)) return diagnostico(c, traducir("shell.set_esta_forma_no_esta"), 2);
    if (!m) { args.unshift(arg); argumentos(s, args); break; }
    for (const letra of m[2]) {
      const nombre = letra === 'o' ? largas[args.shift()] : cortas[letra];
      if (!nombre) return diagnostico(c, traducir("shell.set_esta_forma_no_esta"), 2);
      nuevas = { ...nuevas, [nombre]: m[1] === '-' };
    }
  }
  s.opciones = nuevas;
}
const ignoradas = new Set(['INT', 'TERM', 'HUP', 'QUIT']);
function atrapar(c) {
  const s = c.sesion;
  const [accion, ...senales] = c.args;
  if (accion === undefined || accion.startsWith('-') && accion !== '-' || !senales.length) return noDisponible(c, 'trap ' + c.args.join(' '));
  for (const senal of senales.map(x => x.toUpperCase().replace(/^SIG/, ''))) {
    if (senal === 'EXIT' || senal === '0') s.trampaSalida = accion === '-' ? undefined : accion;
    else if (!ignoradas.has(senal)) return noDisponible(c, 'trap ' + senal);
  }
}
S.BashAvanzadas = { argumentos, diagnostico, guardar, leer, mapear, declarar, opciones, ajustar, atrapar, repartir };
if (typeof module !== 'undefined') module.exports = S.BashAvanzadas;
})(globalThis.CR.Shell);
