(function (CR) {
'use strict';
// Comprueba los retos del curso «Windows desde cero».
// paso = { solucion, idioma, equipo (opciones del equipo simulado), entradas, salidaEsperada,
//          comparar: 'todo' | 'final' | 'nada', casos: [{ ...otro equipo, salida }],
//          verificar: [órdenes que se ejecutan después, como administrador], requiere: [cmdlets o marcas],
//          permitirErrores }
// Si no hay salidaEsperada, la salida buena es la de la solución en el mismo equipo. Al comparar se
// quitan las líneas en blanco y se juntan los espacios: así da igual el ancho de las columnas.
if (typeof module !== 'undefined') for (const m of ['cmd-archivos', 'cmd-objetos', 'cmd-cuentas', 'cmd-sistema', 'cmd-red']) require('./' + m);
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : CR.t;
const PS = CR.PS;

const normal = texto => texto.split('\n').map(l => l.trim().replace(/\s+/g, ' ')).filter(Boolean);
const corta = linea => linea === undefined ? '' : linea.length > 70 ? linea.slice(0, 67) + '...' : linea;

// Marcas que no son un cmdlet concreto.
const MARCAS = {
  tuberia: n => n.tipo === 'tuberia' && n.elementos.length > 1,
  variable: n => n.tipo === 'asignar',
  if: n => n.tipo === 'si',
  foreach: (n, orden) => n.tipo === 'paraCada' || orden === 'foreach-object'
};
function usadas(codigo) {
  const encontradas = new Set();
  function visitar(n) {
    if (!n || typeof n !== 'object') return;
    const orden = n.tipo === 'comando' && n.nombre?.tipo === 'palabra' ?
      (PS.Comandos.resolver(n.nombre.texto)?.nombre ?? n.nombre.texto).toLowerCase().replace(/\.exe$/, '') : null;
    if (orden) encontradas.add(orden);
    for (const [marca, cumple] of Object.entries(MARCAS)) if (cumple(n, orden)) encontradas.add(marca);
    for (const valor of Object.values(n)) visitar(valor);
  }
  try { visitar(PS.Sintaxis.analizar(codigo.replace(/\r\n?/g, '\n'))); } catch { /* La consola ya enseña el error de sintaxis. */ }
  return encontradas;
}

function casos(paso) {
  const base = { ...(paso.equipo || {}), idioma: paso.idioma, entradas: paso.entradas || [] };
  return [{ ...base, salida: paso.salidaEsperada }, ...(paso.casos || []).map(caso => ({ ...base, ...caso }))];
}
// Las comprobaciones se hacen desde la carpeta de inicio y con permisos de administrador,
// para ver cómo ha quedado el equipo aunque el script no los tuviera.
function ejecutar(codigo, caso, ordenes) {
  const r = PS.Interprete.correr(codigo, caso);
  const s = r.sesion;
  s.eq.elevado = true;
  const comprobaciones = ordenes.map(orden => {
    s.cwd = s.eq.inicio;
    const antes = { salida: s.resultado.salida.length, error: s.resultado.error.length };
    PS.Interprete.correrEn(s, orden);
    return s.resultado.salida.slice(antes.salida) + s.resultado.error.slice(antes.error);
  });
  return { salida: r.salida, error: r.error, comprobaciones };
}
function diferencia(obtenida, esperada) {
  const k = esperada.findIndex((linea, j) => linea !== obtenida[j]);
  const j = k < 0 ? esperada.length : k;
  return traducir('windows.diferencia', { linea: j + 1, esperaba: corta(esperada[j]) || traducir('windows.nada'),
    obtuviste: corta(obtenida[j]) || traducir('windows.nada') });
}
function compararSalida(paso, obtenida, esperada) {
  const a = normal(obtenida), b = normal(esperada);
  if (a.join('\n') === b.join('\n')) return null;
  if (paso.comparar === 'final' && a.slice(-b.length).join('\n') === b.join('\n')) return null;
  return diferencia(paso.comparar === 'final' ? a.slice(-b.length) : a, b);
}

function consejo(codigo, error) {
  if (/^\s*sudo\b/m.test(codigo)) return traducir('windows.consejo_sudo');
  if (/CommandNotFoundException/.test(error)) return traducir('windows.consejo_orden');
  if (/NamedParameterNotFound|AmbiguousParameter|PositionalParameterNotFound|MissingArgument|ParameterArgumentValidationError/.test(error))
    return traducir('windows.consejo_parametro');
  if (/PermissionDenied|UnauthorizedAccess/.test(error)) return traducir('windows.consejo_permiso');
}

function comprobar(paso, codigo) {
  const checks = [], ordenes = paso.verificar || [], lista = casos(paso);
  let errores = '';
  for (const [i, caso] of lista.entries()) {
    const r = ejecutar(codigo, caso, ordenes);
    const ref = caso.salida === undefined || ordenes.length ? ejecutar(paso.solucion, caso, ordenes) : null;
    errores ||= r.error;
    const prefijo = traducir('curso.caso') + (i + 1);
    if (paso.comparar !== 'nada') {
      const fallo = compararSalida(paso, r.salida, caso.salida ?? ref.salida);
      checks.push({ ok: !fallo, texto: fallo ? prefijo + ': ' + fallo : prefijo + traducir('curso.correcto_2') });
    }
    ordenes.forEach((orden, k) => checks.push({ ok: normal(r.comprobaciones[k]).join('\n') === normal(ref.comprobaciones[k]).join('\n'),
      texto: (lista.length > 1 ? prefijo + ' · ' : '') + traducir('windows.comprueba_orden', { orden }) }));
  }
  if (!paso.permitirErrores) checks.push({ ok: !errores, texto: traducir('windows.sin_errores') });
  const presentes = usadas(codigo);
  for (const requisito of paso.requiere || []) {
    const clave = requisito.toLowerCase();
    checks.push({ ok: presentes.has(clave), texto: MARCAS[clave] ? traducir('windows.usa_' + clave) : traducir('windows.usa_orden', { orden: requisito }) });
  }
  const ok = checks.every(c => c.ok);
  const ayuda = !ok && consejo(codigo, errores);
  if (ayuda) checks.push({ ok: false, texto: ayuda });
  return { ok, checks };
}
// La pantalla del curso pide los argumentos del script; en este curso no se usan.
const leerArgumentos = texto => texto.trim() ? texto.trim().split(/\s+/) : [];

CR.ValidarPS = { casos, comprobar, usadas, normal, leerArgumentos };
if (typeof module !== 'undefined') module.exports = CR.ValidarPS;
})(globalThis.CR ||= {});
