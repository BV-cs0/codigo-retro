(function (S) {
'use strict';
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
if (typeof module !== 'undefined') {
  require('./bash-sintaxis');
  require('./bash-integradas');
  require('./bash-avanzadas');
}
const E = S.Ejecutor, I = S.BashIntegradas, A = S.BashAvanzadas;
const { argumentos, diagnostico } = A;
const expandir = S.Expansion.expandir;
// Dentro de (( )) Bash expande $x, ${...} y $(...) antes de calcular.
const calcular = (texto, s) => S.Aritmetica.calcular(S.Expansion.texto(texto, s), s.vars, 0, s.opciones?.nounset);
const lineasEntrada = texto => ({ filas: S.Base.filas(texto), parcial: Boolean(texto) && !texto.endsWith('\n') });
function control(tipo, codigo = 0) {
  throw Object.assign(new Error(tipo), { control: tipo, codigo });
}
function consejoAsignacion(c) {
  const [variable, igual, valor] = c.palabras.map(p => p.original);
  if (!/^[A-Za-z_]\w*$/.test(variable) || !igual?.startsWith('=')) return;
  const asignacion = igual === '=' ? igual + (valor ?? '') : igual;
  return traducir("shell.en_bash_no_puede_haber") + variable + asignacion + '.';
}
function* funcion(c, nodo, profundidad) {
  if (profundidad >= 100) control('limite', 2);
  const s = c.sesion, args = s.args, locales = s.locales;
  s.locales = new Map();
  argumentos(s, c.args);
  try {
    yield* E.ejecutarNodo(nodo.cuerpo, s, c.resultado, c.entrada, c.captura, profundidad + 1);
  } catch (e) {
    if (e.control !== 'return') throw e;
    c.codigo = e.codigo;
  } finally {
    for (const [k, v] of s.locales) {
      if (v === undefined) delete s.vars[k];
      else s.vars[k] = v;
    }
    s.locales = locales;
    argumentos(s, args);
  }
}
const sencillas = {
  printf: c => S.Printf.imprimir(c), local: A.declarar, declare: A.declarar, typeset: A.declarar,
  mapfile: A.mapear, readarray: A.mapear, getopts: A.opciones, set: A.ajustar, trap: A.atrapar
};
function* invocar(c, profundidad) {
  const s = c.sesion, nombre = c.nombre;
  if (s.funciones.has(nombre)) return yield* funcion(c, s.funciones.get(nombre), profundidad);
  if (nombre === 'read') return yield* A.leer(c);
  if (Object.hasOwn(sencillas, nombre)) return sencillas[nombre](c);
  if (nombre === ':' || nombre === 'true' || nombre === 'false') { c.codigo = +(nombre === 'false'); return; }
  if (nombre === 'shift') {
    const n = Number(c.args[0] ?? 1);
    if (!Number.isInteger(n) || n < 0 || n > s.args.length) c.codigo = 1;
    else argumentos(s, s.args.slice(n));
    return;
  }
  if (nombre === 'exit' || nombre === 'return') {
    if (nombre === 'exit' && s.local) return S.Base.comandos.exit(c);
    const valor = c.args[0] ?? String(s.codigo);
    if (nombre === 'return' && !s.locales) return diagnostico(c, traducir("shell.return_solo_se_admite_dentro"), 1);
    if (!/^[+-]?\d+$/.test(valor)) {
      diagnostico(c, nombre + ': ' + valor + ': numeric argument required', 2);
      control(nombre, 2);
    }
    if (c.args.length > 1) return diagnostico(c, nombre + ': too many arguments', 1);
    control(nombre, (Number(valor) % 256 + 256) % 256);
  }
  if (nombre === 'break' || nombre === 'continue') {
    if (s.bucles) control(nombre);
    return diagnostico(c, nombre + ': only meaningful in a loop', 0, traducir("shell.usa_esta_orden_dentro_de"));
  }
  if (nombre === '[' || nombre === 'test') {
    const args = c.args.slice();
    if (nombre === '[' && args.pop() !== ']') return diagnostico(c, "[: missing `]'", 2);
    try { c.codigo = I.prueba(args, s) ? 0 : 1; }
    catch (e) { diagnostico(c, nombre + ': ' + e.message, 2); }
    return;
  }
  const excluido = ['eval', 'select', 'readonly'].includes(nombre);
  if (excluido) return diagnostico(c, nombre + traducir("shell.no_esta_en_este_simulador_2"), 2);
  diagnostico(c, nombre + ': command not found', 127, consejoAsignacion(c));
}
const propias = new Set(['read', ...Object.keys(sencillas), ':', 'true', 'false', 'shift', 'exit', 'return', 'break', 'continue', '[', 'test']);
function integrada(c, _, profundidad) {
  if (!c.nombre || c.nombre.includes('/')) return;
  if (S.Ayuda.noDisponibles.has(c.nombre) && !c.sesion.funciones.has(c.nombre)) return;
  const conocido = S.Base.disponible(c.nombre, c.sesion) && S.Base.comandos[S.Ayuda.canonico(c.nombre, c.sesion.idioma)];
  if (c.sesion.funciones.has(c.nombre) || propias.has(c.nombre) || (!conocido && !S.Entorno.buscar(c.sesion, c.nombre)))
    return invocar(c, profundidad);
}
function* ejecutar(nodo, s, r, entrada, captura, profundidad) {
  yield* E.ejecutarNodo(nodo, s, r, entrada, captura, profundidad);
  s.codigo = r.codigo;
}
function* iterar(n, s, r, e, c, p) {
  const valores = n.modo === 'for' && !n.formulas ?
    (n.valores ? n.valores.flatMap(t => expandir(t, s)) : s.args.slice()) : null;
  const [inicio, condicion, paso] = n.formulas || [];
  if (inicio?.trim()) calcular(inicio, s);
  let ultimo = 0;
  for (let i = 0; ; i++) {
    antes(n, s);
    if (valores) {
      if (i === valores.length) break;
      s.vars[n.variable] = valores[i];
    } else if (n.formulas) {
      if (condicion.trim() && !calcular(condicion, s)) break;
    } else {
      yield* sinErrexit(s, () => ejecutar(n.condicion, s, r, e, c, p));
      if ((r.codigo === 0) === (n.modo === 'until')) break;
    }
    try { yield* ejecutar(n.cuerpo, s, r, e, c, p); ultimo = r.codigo; }
    catch (error) {
      if (error.control === 'break') { ultimo = 0; break; }
      if (error.control !== 'continue') throw error;
      ultimo = 0;
    }
    if (paso?.trim()) calcular(paso, s);
  }
  r.codigo = ultimo;
}
// Un bloque con redirecciones (done < datos, } > informe, } >&2): la entrada cambia para todo el bloque
// y su salida se reparte al terminar según los descriptores.
function* redirigido(n, s, r, e, c, cuerpo) {
  if (!n.redirecciones) return yield* cuerpo(r, e, c);
  const { flujo, entrada } = E.abrir(n.redirecciones, s);
  const previa = s.entradaBash;
  if (entrada !== undefined) { e = entrada; s.entradaBash = lineasEntrada(entrada); }
  const desviada = flujo.salida !== 'salida' || flujo.error !== 'error';
  const temporal = desviada ? E.salida() : r;
  try { yield* cuerpo(temporal, e, c || typeof flujo.salida === 'object'); }
  finally {
    s.entradaBash = previa;
    if (desviada) E.volcar(temporal, r, flujo, { fs: s.fs, nombre: 'bash' });
  }
}
const conRedirecciones = f => function* (n, s, r, e, c, p) {
  yield* redirigido(n, s, r, e, c, (r2, e2, c2) => f(n, s, r2, e2, c2, p));
};
// ( ... ): una copia de la sesión. Lo que cambie dentro (variables, cd, exit) no sale.
function* subshell(n, s, r, e, c, p) {
  const hijo = s.subsesion();
  hijo.funciones = new Map(s.funciones);
  hijo.trampaSalida = undefined;
  try { yield* ejecutar(n.cuerpo, hijo, r, e, c, p); }
  catch (error) {
    if (error.control !== 'exit') throw error;
    r.codigo = error.codigo;
  }
  if (hijo.trampaSalida) yield* trampa(hijo, r, e, c, p);
  if (hijo.aviso) s.aviso = hijo.aviso;
}
function* sinErrexit(s, cuerpo) {
  s.sinErrexit = (s.sinErrexit ?? 0) + 1;
  try { yield* cuerpo(); } finally { s.sinErrexit--; }
}
const ejecutores = {
  *negacion(n, s, r, e, c, p) {
    yield* sinErrexit(s, () => ejecutar(n.nodo, s, r, e, c, p));
    r.codigo = r.codigo ? 0 : 1;
  },
  grupo: conRedirecciones(function* (n, s, r, e, c, p) { yield* ejecutar(n.cuerpo, s, r, e, c, p); }),
  subshell: conRedirecciones(subshell),
  ramas: conRedirecciones(function* (n, s, r, e, c, p) {
    for (const { condicion, cuerpo } of n.ramas) {
      yield* sinErrexit(s, () => ejecutar(condicion, s, r, e, c, p));
      if (r.codigo === 0) return yield* ejecutar(cuerpo, s, r, e, c, p);
    }
    if (n.resto) yield* ejecutar(n.resto, s, r, e, c, p);
    else r.codigo = 0;
  }),
  bucle: conRedirecciones(function* (n, s, r, e, c, p) {
    s.bucles = (s.bucles ?? 0) + 1;
    try { yield* iterar(n, s, r, e, c, p); }
    finally { s.bucles--; }
  }),
  *funcion(n, s, r) { s.funciones.set(n.nombre, n); r.codigo = 0; },
  *aritmetica(n, s, r) { r.codigo = calcular(n.texto, s) ? 0 : 1; },
  *condicion(n, s, r) {
    try { r.codigo = I.condicion(n.texto, s) ? 0 : 1; }
    catch (error) {
      if (!error.codigoCondicion) throw error;
      r.codigo = error.codigoCondicion;
    }
  },
  casos: conRedirecciones(function* (n, s, r, e, c, p) {
    const [valor] = expandir(n.selector, s, true);
    for (const opcion of n.opciones) {
      const coincide = opcion.patrones.some(t => S.Expansion.patronPalabra(t, s).test(valor));
      if (coincide) return yield* ejecutar(opcion.cuerpo, s, r, e, c, p);
    }
    r.codigo = 0;
  })
};
function antes(n, s) {
  if (n.tipo !== 'lista' && ++s.limiteBash.ordenes > 20000) control('limite', 2);
  if (n.linea) s.lineaBash = n.linea + (s.desfaseLinea ?? 0);
}
function avisar(s, r, error) {
  const c = E.contexto(s, '', [], '', true, r);
  c.linea = s.lineaBash;
  diagnostico(c, error.message, error.codigo);
}
const dialecto = {
  ejecutores, analizar: texto => ({ ...S.BashSintaxis.analizar(texto), superior: true }), antes, invocar: integrada, avisar,
  tuberia(hijo, entrada, i) {
    hijo.funciones = new Map(hijo.funciones);
    if (i) hijo.entradaBash = lineasEntrada(entrada);
  }
};
function inicializar(s, archivo, { args = [], entradas, entrada = '', flujoEntrada, interactiva } = {}) {
  s.vars[0] = archivo;
  argumentos(s, args);
  s.funciones = new Map();
  s.locales = null;
  s.bucles = 0;
  s.opciones = {};
  s.sinErrexit = 0;
  s.trampaSalida = undefined;
  s.getopts = undefined;
  s.desfaseLinea = 0;
  s.entradaBash = flujoEntrada ?? (entradas ? { filas: entradas.slice() } :
    entrada ? lineasEntrada(entrada) : { filas: [], interactiva });
}
function sesionTerminal(opciones) {
  const s = new E.Sesion({ ...opciones, dialecto });
  s.terminalBash = true;
  inicializar(s, 'bash', { interactiva: true });
  return s;
}
function* programa(script, s, r, opciones = {}) {
  const { archivo = 'script.sh', entrada = '', profundidad = 0, heredar = false, terminal = false } = opciones;
  s.dialecto = dialecto;
  s.archivoBash = archivo;
  s.destinoBash = r;
  s.terminalBash = terminal;
  if (!heredar) inicializar(s, archivo, opciones);
  if (terminal) s.limiteBash = { ordenes: 0 };
  s.limiteBash ||= { ordenes: 0 };
  s.lineaBash = 1 + (s.desfaseLinea ?? 0);
  let analizado = false;
  try {
    const ast = dialecto.analizar(script);
    analizado = true;
    if (terminal && !ast.pasos.length) { r.codigo = s.codigo; return; }
    r.codigo = 0;
    yield* ejecutar(ast, s, r, entrada, terminal ? s.captura : true, profundidad);
  } catch (e) {
    // Una variable sin definir con set -u sale con 127, o con 1 si además está set -e.
    r.codigo = e.fatal && e.codigo === 127 && s.opciones?.errexit ? 1 : e.codigo ?? 2;
    if (!['exit', 'return'].includes(e.control)) {
      const c = E.contexto(s, '', [], entrada, true, r);
      c.linea = e.linea ?? (analizado ? s.lineaBash : script.split('\n').length);
      diagnostico(c, e.control === 'limite' ? 'execution limit exceeded' : e.message, r.codigo,
        e.control === 'limite' ? traducir("shell.tu_script_no_termina_el") : undefined);
    }
  } finally { s.codigo = r.codigo; }
  if (s.trampaSalida && !terminal && !heredar) yield* trampa(s, r, entrada, true, profundidad);
}
// trap '...' EXIT: se ejecuta al terminar. El código de salida no cambia, salvo que la trampa haga exit.
function* trampa(s, r, entrada, captura, profundidad) {
  const texto = s.trampaSalida, codigo = r.codigo;
  s.trampaSalida = undefined;
  try {
    yield* ejecutar(dialecto.analizar(texto), s, r, entrada, captura, profundidad);
    r.codigo = codigo;
  } catch (e) {
    r.codigo = e.codigo ?? 2;
    if (!e.control || e.control === 'limite') {
      const c = E.contexto(s, '', [], entrada, true, r);
      c.linea = s.lineaBash;
      diagnostico(c, e.control === 'limite' ? 'execution limit exceeded' : e.message, r.codigo);
    }
  } finally { s.codigo = r.codigo; }
}
function capturar(script, s) {
  const hijo = s.subsesion(), r = E.salida(5000);
  const heredar = s.dialecto === dialecto;
  if (heredar) { hijo.funciones = new Map(s.funciones); hijo.locales = s.locales && new Map(s.locales); }
  // $( ... ) no hereda set -e ni las trampas (como Bash sin inherit_errexit).
  hijo.opciones = { ...s.opciones, errexit: false };
  hijo.sinErrexit = 0;
  hijo.trampaSalida = undefined;
  // Los errores de dentro de $( ... ) citan la línea del script, no la del trozo.
  hijo.desfaseLinea = (s.lineaBash ?? 1) - 1;
  hijo.pasoBash = false;
  const iterador = programa(script, hijo, r, { heredar, archivo: s.archivoBash, entradas: [] });
  if (heredar) hijo.entradaBash = { filas: [] };
  const paso = iterador.next();
  if (!paso.done) throw new Error(traducir("shell.no_se_admite_entrada_interactiva"));
  s.codigoSustitucion = r.codigo;
  if (r.error && s.destinoBash) {
    for (const evento of r.eventos.filter(e => ['error', 'guia'].includes(e.estilo)))
      E.transferir(s.destinoBash, { eventos: [evento], codigo: s.destinoBash.codigo });
  } else if (r.error) throw new Error(r.error.trimEnd());
  return r.salida.replace(/\n+$/, '');
}
function preparar(script, opciones = {}) {
  const sesion = new E.Sesion(opciones);
  sesion.pasoBash = opciones.paso;
  if (opciones.vars) Object.assign(sesion.vars, opciones.vars);
  const resultado = E.salida(5000);
  const iterador = programa(script, sesion, resultado, { ...opciones, heredar: false });
  return { sesion, resultado, iterador };
}
function correr(script, opciones = {}) {
  const { sesion, resultado, iterador } = preparar(script, { entradas: [], ...opciones });
  iterador.next();
  return { ...resultado, stderr: resultado.error, fs: sesion.fs, variables: { ...sesion.vars }, sistema: sesion.sistema };
}
S.Bash = { programa, capturar, preparar, correr, lineasEntrada, dialecto, sesionTerminal };
if (typeof module !== 'undefined') module.exports = S.Bash;
})(globalThis.CR.Shell);
