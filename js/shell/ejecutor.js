(function (CR) {
'use strict';
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
const Shell = CR.Shell = CR.Shell || {};
if (typeof module !== 'undefined') {
  require('./sfa');
  require('./analizador');
  require('./expansion');
  for (const nombre of ['rutas', 'listado', 'texto', 'archivar', 'buscar', 'diff', 'sesion', 'entorno', 'procesos', 'espacio', 'red'])
    require('./comandos/' + nombre);
  require('./hashes');
  require('./comandos/atalaya');
  require('./comandos/sistema');
  require('./comandos/sistema-servicios');
  require('./comandos/laboratorio');
  require('./ayuda');
}
const { SFA, identidad, rutaAbsoluta } = Shell.SFA;
const { comandos } = Shell.Base;
const { analizar } = Shell.Analizador;
const { expandir } = Shell.Expansion;
function salida(limite = Infinity) {
  return { salida: '', error: '', guia: [], segmentos: [], eventos: [], codigo: 0, limite };
}
function agregar(destino, clave, texto, estilo = '') {
  if (!texto) return;
  let cuenta = destino[clave + 'Lineas'] || 0;
  if (cuenta >= destino.limite) return;
  let fin = 0;
  while ((fin = texto.indexOf('\n', fin)) >= 0) {
    fin++;
    if (++cuenta === destino.limite) { texto = texto.slice(0, fin); break; }
  }
  destino[clave + 'Lineas'] = cuenta;
  destino[clave] += texto;
  if (clave === 'salida') destino.segmentos.push({ texto, estilo });
  destino.eventos.push({ texto, estilo: clave === 'error' ? 'error' : estilo });
}
function transferir(destino, origen, omitirSalida = false) {
  for (const elemento of origen.eventos) {
    const { texto, estilo } = elemento;
    if (estilo === 'limpiar') destino.eventos.push(elemento);
    else if (estilo === 'guia') {
      destino.guia.push(texto.trimEnd());
      destino.eventos.push(elemento);
    } else if (estilo === 'error') agregar(destino, 'error', texto);
    else if (!omitirSalida) agregar(destino, 'salida', texto, estilo);
  }
  destino.codigo = origen.codigo;
}
function contexto(sesion, nombre, args, entrada, captura, resultado) {
  return {
    sesion, fs: sesion.fs, nombre, args, entrada, captura,
    ruta: ruta => sesion.ruta(ruta, false),
    get codigo() { return resultado.codigo; },
    set codigo(valor) { resultado.codigo = valor; },
    out: (texto, estilo) => agregar(resultado, 'salida', texto, estilo),
    error: (texto, codigo = 1, explicacion) => {
      agregar(resultado, 'error', texto + '\n');
      if (explicacion !== false) {
        const guia = explicacion || Shell.Ayuda.explicar(texto, sesion.idioma, sesion);
        resultado.guia.push(guia);
        resultado.eventos.push({ texto: guia + '\n', estilo: 'guia' });
      }
      resultado.codigo = codigo;
    },
    invalido: argumento => {
      const nombreCompleto = argumento === nombre ? nombre : nombre + ' ' + argumento;
      const ejemplo = nombre === 'ls' ? "ls -l" : Shell.Ayuda.ficha(nombre, sesion.idioma)?.ejemplos[0] || 'help';
      throw new Error(nombreCompleto + traducir[sesion.idioma]("shell.no_esta_en_este_simulador_prueba") + ejemplo + '.');
    },
    preguntar: (texto, continuar, oculta = false) => { resultado.pendiente = { texto, continuar, oculta }; }
  };
}
// Abre las redirecciones en orden. flujo.salida y flujo.error dicen adónde va cada descriptor:
// 'salida' o 'error' de la terminal, o { ruta } de un archivo. Así > f 2>&1 y 2>&1 > f no son lo mismo.
function abrir(redirecciones, sesion) {
  const flujo = { salida: 'salida', error: 'error' };
  let entrada;
  for (const { operador, destino, documento, literal } of redirecciones) {
    if (operador === '>&2' || operador === '1>&2') { flujo.salida = flujo.error; continue; }
    if (operador === '2>&1') { flujo.error = flujo.salida; continue; }
    if (operador === '<<') { entrada = literal ? documento : Shell.Expansion.expandirDocumento(documento, sesion); continue; }
    if (operador === '<<<') { entrada = expandir(destino, sesion, true)[0] + '\n'; continue; }
    const rutas = expandir(destino, sesion);
    if (rutas.length !== 1) throw new Error('bash: ambiguous redirect');
    const nombre = rutas[0];
    const ruta = sesion.ruta(nombre, false);
    try {
      if (operador === '<') entrada = sesion.fs.leer(ruta);
      else {
        sesion.fs.escribir(ruta, '', operador.endsWith('>>'));
        flujo[operador.startsWith('2') ? 'error' : 'salida'] = { ruta };
      }
    } catch (e) { throw new Error('bash: ' + nombre + ': ' + e.message); }
  }
  return { flujo, entrada };
}
function redirigir(nodo, sesion, c, flujo) {
  const abierto = abrir(nodo.redirecciones, sesion);
  Object.assign(flujo, abierto.flujo);
  if (abierto.entrada !== undefined) { c.entrada = abierto.entrada; c.entradaRedirigida = true; }
  c.captura = typeof flujo.salida === 'object' || c.captura;
}
function vaciar(resultado) {
  for (const clave of ['salida', 'error']) {
    resultado[clave] = '';
    resultado[clave + 'Lineas'] = 0;
  }
  for (const clave of ['segmentos', 'guia', 'eventos']) resultado[clave] = [];
}
function volcar(resultado, destino, flujo, c) {
  const archivos = new Map();
  const salidaDe = estilo => (estilo === 'error' ? flujo.error : flujo.salida) ?? (estilo === 'error' ? 'error' : 'salida');
  for (const { texto, estilo } of resultado.eventos) {
    const fd = estilo === 'limpiar' || estilo === 'guia' ? null : salidaDe(estilo);
    if (typeof fd === 'object' && fd) archivos.set(fd.ruta, (archivos.get(fd.ruta) ?? '') + texto);
  }
  for (const [ruta, texto] of archivos) {
    try { c.fs.escribir(ruta, texto, true); }
    catch (e) { agregar(destino, 'error', (c.nombre || 'bash') + ': write error: ' + e.message + '\n'); }
  }
  for (const evento of resultado.eventos) {
    const { texto, estilo } = evento;
    if (estilo === 'limpiar') { destino.eventos.push(evento); continue; }
    if (estilo === 'guia') {
      if (typeof salidaDe('error') === 'string') transferir(destino, { eventos: [evento], codigo: resultado.codigo });
      continue;
    }
    const fd = salidaDe(estilo);
    if (fd === 'salida') agregar(destino, 'salida', texto, estilo === 'error' ? '' : estilo);
    else if (fd === 'error') agregar(destino, 'error', texto);
  }
  destino.codigo = resultado.codigo;
  vaciar(resultado);
}
function invocar(c) {
  const nombre = c.nombre;
  if (!nombre) return;
  // En el curso de Linux, un programa sin instalar (tree, cowsay) avisa como Ubuntu.
  if (c.sesion.sistema && Shell.Sistema.falta(c)) return;
  const sudoAntiguo = nombre === 'sudo' && !c.sesion.reto && !c.sesion.sistema &&
    (!c.sesion.terminalBash || !c.args.length);
  const comando = sudoAntiguo || !Shell.Base.disponible(nombre, c.sesion) ? undefined :
    comandos[Shell.Ayuda.canonico(nombre, c.sesion.idioma)];
  const encontrado = !nombre.includes('/') ? Shell.Entorno?.buscar(c.sesion, nombre) : null;
  if (encontrado && !encontrado.virtual && !Shell.Entorno.integradas.has(nombre))
    c.script = { archivo: encontrado.ruta, args: c.args, directo: true };
  else if (comando && (encontrado || !Shell.Entorno.binarios.has(nombre))) comando(c);
  else if (nombre.includes('/')) c.script = { archivo: nombre, args: c.args, directo: true };
  else if (nombre === 'sudo' && c.sesion.idioma === 'es' && !c.sesion.dialecto) { c.out(traducir("shell.aqui_no_hay_sudo_ni")); c.codigo = 127; }
  else if (Shell.Ayuda.noDisponibles.has(nombre))
    c.error(nombre + traducir[c.sesion.idioma]("shell.no_esta_en_este_simulador_2") + '.', 127, false);
  else c.error('bash: ' + nombre + ': command not found', 127);
}
function* ejecutarBash(c, texto, archivo, args, profundidad) {
  const hijo = c.sesion.subsesion();
  const resultado = salida(5000);
  const interactiva = !c.entradaRedirigida && !c.captura &&
    (c.sesion.dialecto !== Shell.Bash.dialecto || c.sesion.entradaBash?.interactiva);
  const opciones = { archivo, args, entrada: c.entrada, profundidad, interactiva };
  if (!c.entradaRedirigida && c.sesion.entradaBash) opciones.flujoEntrada = c.sesion.entradaBash;
  const programa = Shell.Bash.programa(texto, hijo, resultado, opciones);
  let indice = 0, respuesta;
  for (;;) {
    const paso = programa.next(respuesta);
    transferir(c.resultado, { eventos: resultado.eventos.slice(indice), codigo: resultado.codigo });
    indice = resultado.eventos.length;
    if (paso.done) return;
    c.volcar();
    respuesta = yield paso.value;
  }
}
// sudo de Atalaya: el script autorizado corre como root y al terminar se vuelve al usuario.
function* comoRoot(c, programa) {
  const sesion = c.sesion, fs = sesion.fs;
  const antes = { usuario: fs.usuario, identidad: sesion.identidad, USER: sesion.vars.USER, HOME: sesion.vars.HOME };
  fs.usuario = 'root';
  sesion.identidad = { ...antes.identidad, usuario: 'root', home: '/root' };
  Object.assign(sesion.vars, { USER: 'root', HOME: '/root' });
  try { return yield* programa(); }
  finally {
    fs.usuario = antes.usuario;
    sesion.identidad = antes.identidad;
    Object.assign(sesion.vars, { USER: antes.USER, HOME: antes.HOME });
  }
}
function* ejecutarScript(c, profundidad) {
  if (c.script.comoRoot) return yield* comoRoot(c, () => leerYEjecutarScript(c, profundidad));
  return yield* leerYEjecutarScript(c, profundidad);
}
function* leerYEjecutarScript(c, profundidad) {
  if (profundidad >= 100) return c.error(traducir("shell.bash_demasiados_scripts_anidados"), 2);
  const { archivo, args, directo } = c.script;
  const ruta = c.ruta(archivo);
  let texto;
  try {
    const nodo = c.fs.obtener(ruta);
    if (directo && !c.fs.permite(nodo, 'x')) throw new Error('Permission denied');
    texto = c.fs.leer(ruta);
  } catch (e) { return c.error('bash: ' + archivo + ': ' + e.message, e.message === 'No such file or directory' ? 127 : 126); }
  if (Shell.Bash && !c.sesion.dialecto?.reglas) return yield* ejecutarBash(c, texto, archivo, args, profundidad + 1);
  const sesion = c.sesion.subsesion();
  sesion.vars[0] = archivo;
  args.forEach((arg, i) => { sesion.vars[i + 1] = arg; });
  const resultado = salida();
  for (const linea of texto.split('\n')) {
    try {
      yield* ejecutarNodo(sesion.analizar(linea), sesion, resultado, c.entrada, c.captura, profundidad + 1);
    } catch (e) { c.error('bash: ' + e.message, 2); return; }
    for (const { texto, estilo } of resultado.eventos) {
      if (estilo === 'error') agregar(c.resultado, 'error', texto);
      else if (estilo === 'guia' || estilo === 'limpiar') c.resultado.eventos.push({ texto, estilo });
      else c.out(texto, estilo);
    }
    vaciar(resultado);
  }
  c.codigo = sesion.codigo;
  if (sesion.aviso) c.sesion.aviso = sesion.aviso;
}
function* ejecutarIntegrada(integrada, volcar) {
  let paso = integrada.next();
  try {
    while (!paso.done) {
      volcar();
      paso = integrada.next(yield paso.value);
    }
  } finally { if (!paso.done) integrada.return(); }
}
// VAR=valor orden: la asignación solo dura lo que dura la orden. Lo demás que cambie (read, cd...) se queda.
function restaurarVariables(sesion, previas) {
  for (const [nombre, valor] of previas) {
    if (valor === undefined) delete sesion.vars[nombre];
    else sesion.vars[nombre] = valor;
  }
}
function expandirAlias(nodo, sesion) {
  const vistos = new Set();
  let palabras = nodo.palabras;
  while (palabras[0]?.partes.length === 1 && palabras[0].partes[0].modo === 'libre') {
    const nombre = palabras[0].partes[0].texto;
    if (vistos.has(nombre) || !sesion.aliases.has(nombre)) break;
    vistos.add(nombre);
    const { pasos } = sesion.analizar(sesion.aliases.get(nombre));
    const reemplazo = pasos[0]?.nodo;
    if (pasos.length !== 1 || reemplazo.tipo !== 'simple' || !reemplazo.palabras.length ||
        reemplazo.asignaciones.length || reemplazo.redirecciones.length)
      throw new Error(traducir[sesion.idioma]('faro2.aliasSimple'));
    palabras = [...reemplazo.palabras, ...palabras.slice(1)];
  }
  return { palabras, alias: vistos.values().next().value };
}
const declaraciones = new Set(['local', 'export', 'declare', 'typeset', 'readonly']);
function expandirArgumento(palabra, sesion, declaracion) {
  const [primera, ...resto] = palabra.partes;
  const asignacion = declaracion && primera.modo === 'libre' && /^[A-Za-z_]\w*(?:\[[^\]]*\])?\+?=/.exec(primera.texto);
  if (!asignacion) return expandir(palabra, sesion);
  const prefijo = asignacion[0];
  const partes = [{ ...primera, texto: primera.texto.slice(prefijo.length) }, ...resto];
  return [prefijo + expandir({ partes }, sesion, true)[0]];
}
function* continuarPreguntas(resultado, volcar) {
  while (resultado.pendiente) {
    const { texto, continuar, oculta } = resultado.pendiente;
    delete resultado.pendiente;
    volcar();
    // Una pregunta oculta (contraseña) viaja como objeto para que la terminal no muestre lo escrito.
    continuar(yield oculta ? { pregunta: texto, oculta: true } : texto);
  }
}
function* simple(nodo, sesion, destino, entrada, captura, profundidad) {
  const resultado = salida(5000);
  const cwd = sesion.cwd;
  sesion.codigoSustitucion = undefined;
  const { palabras, alias } = expandirAlias(nodo, sesion);
  const declaracion = declaraciones.has(palabras[0]?.partes[0]?.texto);
  // declare m=( ... ): el array viaja aparte, junto a la posición de su argumento.
  const compuestos = new Map();
  const argumentos = [];
  // Algunos errores al expandir (set -u con un array vacío) solo hacen fallar esta orden.
  let fallo;
  for (const [i, p] of palabras.entries()) {
    try {
      if (p.arreglo && declaracion && i > 0) {
        compuestos.set(argumentos.length - 1, p.arreglo);
        argumentos.push(p.partes[0].texto);
      } else argumentos.push(...expandirArgumento(p, sesion, declaracion && i > 0));
    } catch (e) {
      if (!e.orden) throw e;
      fallo = e;
      break;
    }
  }
  const nombre = argumentos.shift();
  const c = contexto(sesion, nombre, argumentos, entrada, captura, resultado);
  c.resultado = resultado;
  c.linea = nodo.linea && nodo.linea + (sesion.desfaseLinea ?? 0);
  c.palabras = palabras;
  c.compuestos = compuestos;
  const flujo = {};
  c.volcar = () => volcar(resultado, destino, flujo, c);
  const temporal = nombre && nodo.asignaciones.length;
  const exportadas = sesion.exportadas;
  const previas = temporal ? nodo.asignaciones.map(a => [a.nombre, sesion.vars[a.nombre]]) : [];
  if (temporal) sesion.exportadas = new Set([...exportadas, ...nodo.asignaciones.map(a => a.nombre)]);
  try {
    if (fallo) throw fallo;
    redirigir(nodo, sesion, c, flujo);
    for (const asignacion of nodo.asignaciones) Shell.Variables.asignar(asignacion, sesion);
    const integrado = sesion.dialecto?.invocar?.(c, destino, profundidad);
    if (integrado) yield* ejecutarIntegrada(integrado, c.volcar);
    else invocar(c);
    if (!nombre) c.codigo = sesion.codigoSustitucion ?? 0;
    if (c.script) yield* ejecutarScript(c, profundidad);
    yield* continuarPreguntas(resultado, c.volcar);
  } catch (e) {
    if (e.control || e.fatal || e.descartar) {
      c.volcar();
      throw e;
    }
    // En un script, Bash pone delante el archivo y la línea: script.sh: line 4: datos.txt: No such file...
    const enScript = sesion.archivoBash && !sesion.terminalBash && e.message.startsWith('bash: ');
    c.error(enScript ? sesion.archivoBash + ': line ' + (c.linea || 1) + ': ' + e.message.slice(6) : e.message,
      e.codigo ?? (e.message.startsWith('bash: ') ? 1 : 2));
  } finally {
    if (temporal) {
      restaurarVariables(sesion, previas);
      sesion.exportadas = exportadas;
    }
  }
  c.volcar();
  if (nombre && resultado.codigo === 0) {
    sesion.usados.add(alias ?? nombre);
    sesion.invocaciones.push({ nombre: alias ?? nombre, args: argumentos.slice(), cwd, archivo: c.script?.archivo });
  }
}
const ejecutores = {
  simple,
  *lista(nodo, sesion, destino, entrada, captura, profundidad) {
    let descartada;
    for (const [i, { enlace, nodo: paso }] of nodo.pasos.entries()) {
      if ((enlace === '&&' && sesion.codigo) || (enlace === '||' && !sesion.codigo)) continue;
      // Con set -e, una orden que falla corta el script, salvo si va antes de && o ||.
      const vigilada = !['&&', '||'].includes(nodo.pasos[i + 1]?.enlace) && paso.tipo !== 'negacion';
      if (!vigilada) sesion.sinErrexit = (sesion.sinErrexit ?? 0) + 1;
      if (nodo.superior && paso.linea && paso.linea === descartada) continue;
      let ahora = false;
      try { yield* ejecutarNodo(paso, sesion, destino, entrada, captura, profundidad); }
      catch (e) {
        // Un error de cálculo descarta la orden de primer nivel y lo que siga en su misma línea.
        if (!nodo.superior || !e.descartar) throw e;
        sesion.dialecto?.avisar?.(sesion, destino, e);
        destino.codigo = e.codigo;
        descartada = paso.linea;
        ahora = true;
      }
      finally { if (!vigilada) sesion.sinErrexit--; }
      sesion.codigo = destino.codigo;
      // Una orden descartada por un error de cálculo no activa set -e.
      if (vigilada && !ahora && destino.codigo && sesion.opciones?.errexit && !sesion.sinErrexit)
        throw Object.assign(new Error('exit'), { control: 'exit', codigo: destino.codigo });
    }
  },
  *tuberia(nodo, sesion, destino, entrada, captura, profundidad) {
    let fallo = 0;
    for (const [i, etapa] of nodo.etapas.entries()) {
      const ultimo = i === nodo.etapas.length - 1;
      const hijo = sesion.subsesion();
      sesion.dialecto?.tuberia?.(hijo, entrada, i);
      const temporal = salida();
      // Cada etapa es una subshell: un exit dentro solo termina esa etapa.
      try { yield* ejecutarNodo(etapa, hijo, temporal, entrada, !ultimo || captura, profundidad); }
      catch (e) {
        if (e.control !== 'exit') throw e;
        temporal.codigo = e.codigo;
      }
      transferir(destino, temporal, !ultimo);
      if (temporal.codigo) fallo = temporal.codigo;
      if (hijo.aviso) sesion.aviso = hijo.aviso;
      entrada = temporal.salida;
    }
    if (sesion.opciones?.pipefail) destino.codigo = fallo;
  }
};
function* ejecutarNodo(nodo, sesion, destino, entrada, captura, profundidad) {
  sesion.dialecto?.antes?.(nodo, sesion);
  if (sesion.pasoBash && nodo.linea && nodo.tipo !== 'lista') yield { linea: nodo.linea };
  const ejecutar = sesion.dialecto?.ejecutores?.[nodo.tipo] ?? ejecutores[nodo.tipo];
  if (!ejecutar) throw new Error(traducir("shell.estructura_no_soportada") + nodo.tipo);
  yield* ejecutar(nodo, sesion, destino, entrada, captura, profundidad);
}
class Sesion {
  constructor({ fs = {}, cwd, idioma, mision = null, captura = false, dialecto = null,
    entorno = {}, procesos = [], remoto, red = mision?.red, reto, cuenta, sistema, lab = mision?.lab } = {}) {
    this.idioma = idioma ?? CR.Idioma.actual();
    this.identidad = cuenta ?? identidad(this.idioma);
    this.reto = reto;
    this.entrega = { correcta: false };
    // Curso de Linux: un Ubuntu simulado con usuarios, paquetes, servicios y registros.
    const ubuntu = sistema && Shell.Sistema;
    if (ubuntu) {
      this.identidad = { ...this.identidad, grupos: Shell.Sistema.gruposIniciales(this.identidad) };
      fs = { ...Shell.Sistema.archivos(this.identidad, this.idioma), ...fs };
      procesos = Shell.Sistema.procesos(this.identidad, procesos, sistema);
    }
    // Laboratorio de redes: una red local simulada (js/shell/comandos/laboratorio.js).
    if (lab) {
      this.lab = lab;
      fs = { ...Shell.Laboratorio.archivos(lab, this.identidad), ...fs };
    }
    const { home, usuario, maquina } = this.identidad;
    this.fs = new SFA(red ? { '/etc/hosts': Shell.Red.red(this.idioma).archivo, ...fs } : fs,
      this.identidad);
    this.cwd = rutaAbsoluta(cwd ?? home, home, home);
    this.vars = Object.assign(Object.create(null), { HOME: home, USER: usuario, PWD: this.cwd });
    if (idioma === 'en' || cuenta) this.vars.HOSTNAME = maquina;
    if (Shell.Entorno) this.vars.PATH = ubuntu ? Shell.Sistema.PATH : Shell.Entorno.PATH;
    Object.assign(this.vars, entorno);
    this.exportadas = new Set([...Object.keys(this.vars), 'OLDPWD']);
    this.aliases = new Map();
    this.procesos = new Map(procesos.map(p => [p.pid, { ...p }]));
    if (ubuntu) this.sistema = Shell.Sistema.crear(sistema, this);
    this.configRemota = remoto;
    this.leidosRemotos = new Set();
    this.historial = [];
    this.visitadas = new Set(['/']);
    let ruta = this.cwd;
    while (ruta !== '/') { this.visitadas.add(ruta); ruta = Shell.SFA.padre(ruta); }
    this.usados = new Set();
    this.invocaciones = [];
    this.leidos = new Set();
    this.respuestas = new Set();
    this.mision = mision;
    this.codigo = 0;
    this.columnas = 80;
    this.captura = captura;
    this.dialecto = dialecto;
    this.pendiente = null;
  }
  ruta(ruta, expandirCasa = true) { return rutaAbsoluta(ruta, this.cwd, expandirCasa ? this.vars.HOME : null); }
  analizar(linea) {
    if (this.dialecto?.analizar) return this.dialecto.analizar(linea);
    return analizar(linea, this.dialecto?.reglas, this.dialecto?.tokenizar);
  }
  subsesion() {
    return Object.assign(Object.create(Sesion.prototype), this, {
      vars: Object.assign(Object.create(null), this.vars), visitadas: new Set(this.visitadas),
      exportadas: new Set(this.exportadas), aliases: new Map(this.aliases)
    });
  }
  ejecutar(linea) {
    this.aviso = '';
    if (this.pendiente) return this.avanzar(this.pendiente, linea);
    if (!linea.trim()) return { ...salida(), codigo: this.codigo };
    this.historial.push(linea);
    const resultado = salida();
    if (this.terminalBash) {
      this.estado = { destino: resultado, indice: 0 };
      return this.avanzar(Shell.Bash.programa(linea, this, resultado, { archivo: 'bash', heredar: true, terminal: true }));
    }
    try {
      const ast = this.analizar(linea);
      if (!ast.pasos.length) return { ...resultado, codigo: this.codigo };
      this.estado = { destino: resultado, indice: 0 };
      return this.avanzar(ejecutarNodo(ast, this, resultado, '', this.captura, 0));
    } catch (e) {
      contexto(this, '', [], '', false, resultado).error('bash: ' + e.message, 2);
      this.codigo = resultado.codigo;
      return resultado;
    }
  }
  avanzar(iterador, respuesta) {
    const resultado = salida();
    // Cada reanudación entrega solo los eventos nuevos de la misma ejecución.
    const estado = this.estado || { destino: null, indice: 0 };
    this.estado = estado;
    const paso = iterador.next(respuesta);
    const fuente = estado.destino;
    if (fuente) {
      transferir(resultado, { eventos: fuente.eventos.slice(estado.indice), codigo: fuente.codigo });
      estado.indice = fuente.eventos.length;
    }
    this.pendiente = paso.done ? null : iterador;
    if (paso.done) this.estado = null;
    else if (paso.value?.oculta) Object.assign(resultado, { pregunta: paso.value.pregunta, oculta: true });
    else resultado.pregunta = paso.value;
    return { ...resultado, aviso: this.aviso };
  }
  cancelar() {
    this.pendiente?.return();
    this.pendiente = this.estado = null;
    this.codigo = 130;
  }
}
Shell.Ejecutor = { Sesion, comandos: Object.keys(comandos).sort(), ejecutarNodo, salida, agregar, transferir, contexto,
  abrir, volcar, invocar };
if (typeof module !== 'undefined') require('./bash');
if (typeof module !== 'undefined') module.exports = CR.Shell.Ejecutor;
})(globalThis.CR = globalThis.CR || {});

