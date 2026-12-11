(function (CR) {
'use strict';
// Pantalla de Defensa SOC. Otro curso con consola puede usarla definiendo antes CR.CursoPantalla;
// si trae su propio motor (Windows desde cero usa PowerShell), lo usa en lugar de Bash.
const curso = CR.CursoPantalla ?? { id: 'socciber', temas: CR.CursoSocCiber, progreso: CR.ProgresoSocCiber };
CR.Idioma.registrar('es', curso.id, curso.temas);
const temas = CR.Idioma.contenido(curso.id);
const { Sonido } = CR;
const P = curso.progreso;
const idioma = CR.Idioma.actual();
const traducir = CR.t;
// Un motor sabe ejecutar el código, comprobar los retos y enseñar los archivos de su sistema.
function motorBash() {
  const S = CR.Shell, identidad = S.SFA.identidad(idioma);
  return {
    lenguaje: 'bash', validar: CR.ValidarBash, casa: identidad.home, separador: '/', pasoAPaso: true,
    virtuales: new Set(['/', '/home', identidad.home, '/dev', '/dev/null']),
    ordenes: S.Ejecutor.comandos.concat('read', 'printf', 'test', 'exit', 'shift', 'export').map(nombre => ({ nombre })),
    archivo: ficha => ficha.archivo || 'script.sh',
    inicial: ficha => (ficha.sistema ? new S.Ejecutor.Sesion({ fs: ficha.fs, cwd: ficha.cwd, idioma, procesos: ficha.procesos,
      sistema: ficha.sistema }).fs : new S.SFA.SFA(ficha.fs, identidad)).nodos,
    preparar: (codigo, opciones) => S.Bash.preparar(codigo, opciones),
    nodos: sesion => sesion.fs.nodos,
    esCarpeta: nodo => Boolean(nodo.carpeta),
    variables: sesion => Object.entries(sesion.vars).filter(([, v]) => v !== undefined).map(([k, v]) => [k, JSON.stringify(v)]),
    fallo: resultado => resultado.error || resultado.codigo !== 0,
    cierre: resultado => traducir("curso.salio_con_codigo") + resultado.codigo + ']\n',
    eco: true
  };
}
const motor = curso.motor ?? motorBash();
const V = motor.validar;
const campoCodigo = idioma === 'en' ? 'codigoEn' : 'codigo';
const $ = id => document.getElementById(id);
const nodo = (tag, texto = '') => Object.assign(document.createElement(tag), { textContent: texto });
const boton = (texto, onclick) => Object.assign(nodo('button', texto), { type: 'button', onclick });
const totalPasos = temas.reduce((n, tema) => n + tema.pasos.length, 0);
let t, i, ficha, intento, pistas, ejecucion, reloj;
// Cada tema guarda su progreso con su número (tema.id), no con su posición: así se pueden
// añadir temas en medio sin mezclar lo que ya estaba hecho. Sin número, vale la posición.
const numero = j => temas[j].id ?? j;
const id = () => numero(t) + ':' + i;
const controles = ['ejecutar', 'paso', 'restaurar', 'comprobar'].filter(k => k !== 'paso' || motor.pasoAPaso);
const editor = CR.Editor.crear({ entrada: $('codigo'), espejo: $('espejo'), numeros: $('numeros'),
  contador: $('contador'), error: $('error') }, codigo => P.guardar(id(), { [campoCodigo]: codigo }));
const ajustar = texto => editor.configurar({ lenguaje: motor.lenguaje, ordenes: motor.ordenes }, texto);
const esReto = () => ['reto', 'arregla'].includes(ficha.tipo);
const original = () => ficha.codigo === 'anterior' ?
  P.estado(numero(t) + ':' + (i - 1))[campoCodigo] ?? ficha.anterior : ficha.codigo;
function barraTema(tema, hechos) {
  const barra = Object.assign(nodo('progress'), { max: tema.pasos.length, value: hechos });
  barra.setAttribute('aria-label', traducir("curso.progreso_de") + tema.titulo);
  return barra;
}
const cuenta = (tema, hechos) => hechos + ' / ' + tema.pasos.length + traducir("curso.pasos");
function indice(enfocar = true) {
  parar();
  $('indice').hidden = false;
  $('paso-curso').hidden = $('final-curso').hidden = $('temas').hidden = true;
  $('cartuchos').replaceChildren(...temas.map((tema, j) => {
    const b = boton('', () => abrir(j, 0));
    b.className = tema.proyecto ? 'cartucho dorado' : 'cartucho';
    const hechos = P.total(numero(j) + ':');
    b.append(nodo('strong', (j + 1) + ' · ' + tema.titulo), nodo('span', tema.frase),
      barraTema(tema, hechos), nodo('span', cuenta(tema, hechos)), nodo('small', traducir("curso.necesitas") + tema.necesita));
    return b;
  }));
  if (enfocar) $('continuar').focus();
}
const permitido = (tema, paso) => CR.Avance.permitido(paso, j => P.estado(numero(tema) + ':' + j).hecho);
function progreso() {
  $('siguiente').disabled = !P.estado(id()).hecho;
  $('puntos').replaceChildren(...temas[t].pasos.map((paso, j) => {
    const actual = i === j, hecho = P.estado(numero(t) + ':' + j).hecho;
    const b = boton(String(j + 1), () => abrir(t, j));
    b.disabled = permitido(t, j) !== j;
    if (hecho) b.className = 'completo';
    b.setAttribute('aria-label', traducir("curso.paso") + (j + 1) + ', ' + paso.titulo + (hecho ? traducir("curso.completado") : ''));
    if (actual) b.setAttribute('aria-current', 'step');
    return b;
  }));
}
function completar(acierto) {
  const nuevo = !P.estado(id()).hecho;
  P.guardar(id(), { hecho: true });
  progreso();
  if (nuevo && P.total(numero(t) + ':') === temas[t].pasos.length) Sonido.tocar('victoria');
  else if (acierto) Sonido.tocar(acierto);
  else if (nuevo) Sonido.tocar('paso');
}
function introducir(texto) {
  const p = nodo('p');
  texto.split('`').forEach((trozo, j) => p.append(j % 2 ? nodo('code', trozo) : trozo));
  return p;
}
function mostrarFicha() {
  const resumen = ficha.tipo === 'resumen', predice = ficha.tipo === 'predice';
  $('resumen').hidden = !resumen;
  $('zona-editor').hidden = $('resultado').hidden = resumen;
  $('prediccion').hidden = !predice;
  $('etiqueta').textContent = ficha.etiqueta || '';
  $('etiqueta').hidden = !ficha.etiqueta;
  $('reto').hidden = $('comprobar').hidden = !esReto();
  for (const k of controles.filter(k => k !== 'comprobar')) $(k).hidden = predice;
  $('codigo').readOnly = predice;
  $('argumentos').readOnly = predice;
  $('pregunta').textContent = ficha.pregunta || '';
  $('opciones').replaceChildren(...(ficha.opciones || []).map((texto, j) => {
    const b = boton(texto, () => predecir(j, b));
    return b;
  }));
  $('objetivo').textContent = ficha.objetivo || '';
  $('solucion').hidden = intento < 2;
  $('pista').disabled = false;
  $('anterior').disabled = !i;
  $('codigo-final').textContent = ficha.codigo;
  $('siguiente-tema').textContent = t + 1 === temas.length ? traducir("curso.terminar_curso") : traducir("curso.siguiente_tema");
}
function abrir(tema, paso) {
  Sonido.activar();
  parar();
  t = tema; i = permitido(tema, paso); ficha = temas[t].pasos[i];
  P.guardar('ultima', { t: numero(t), i });
  intento = P.estado(id()).intento || 0;
  pistas = 0;
  $('indice').hidden = $('final-curso').hidden = true;
  $('paso-curso').hidden = $('temas').hidden = false;
  $('posicion').textContent = temas[t].titulo + traducir("curso.paso_2") + (i + 1) + traducir("comun.de") + temas[t].pasos.length;
  $('titulo-paso').textContent = ficha.titulo;
  $('texto').replaceChildren(...ficha.texto.map(introducir));
  for (const k of ['respuesta', 'ayuda', 'estado', 'salida', 'variables']) $(k).replaceChildren();
  $('archivo').textContent = motor.archivo(ficha);
  $('argumentos').value = (ficha.args || []).map(a => /^[\w./-]+$/.test(a) ? a : "'" + a.replaceAll("'", "'\\''") + "'").join(' ');
  $('campo-argumentos').hidden = !ficha.args;
  ajustar(P.estado(id())[campoCodigo] ?? original());
  mostrarFicha();
  const inicial = motor.inicial(ficha);
  mostrarArchivos(inicial, inicial);
  if (ficha.tipo === 'resumen') completar();
  else progreso();
  $('titulo-paso').focus();
}
function siguiente() {
  if (i + 1 < temas[t].pasos.length) return abrir(t, i + 1);
  if (t + 1 < temas.length) return abrir(t + 1, 0);
  finalCurso();
}
function finalCurso() {
  parar();
  $('paso-curso').hidden = true;
  $('final-curso').hidden = false;
  $('progreso-final').textContent = P.total() + ' / ' + totalPasos + traducir("curso.pasos_completados");
  const bandera = { socciber: 'cibersoc', iniciociber: 'ciberinicio' }[curso.id];
  if (bandera) CR.Banderas?.mostrar(bandera, P.total() >= totalPasos);
  if (document.documentElement.lang === 'en') $('letras-final').width = 198;
  CR.Pixel.texto($('letras-final').getContext('2d'), traducir("curso.final_del_curso"), 3, 3, 2, '#ffe27f');
  $('progreso-temas').replaceChildren(...temas.map((tema, j) => {
    const hechos = P.total(numero(j) + ':');
    const li = nodo('li');
    li.append(nodo('strong', tema.titulo), barraTema(tema, hechos), nodo('span', cuenta(tema, hechos)));
    return li;
  }));
  $('titulo-final').focus();
}
// curso.archivos(ruta, cambio, nodo, nodos) elige qué se ve (Linux y Windows esconden el resto del sistema);
// lo que se ve fuera de la carpeta personal lleva su ruta completa.
function mostrarArchivos(antes, despues) {
  const { separador } = motor, base = motor.casa + separador;
  const cambio = ruta => {
    const a = antes.get(ruta), d = despues.get(ruta);
    return !a ? 'nuevo' : !d ? 'borrado' : JSON.stringify(a) !== JSON.stringify(d) ? 'modificado' : '';
  };
  const rutas = [...new Set([...antes.keys(), ...despues.keys()])].sort()
    .filter(r => !motor.virtuales.has(r) && (!curso.archivos || curso.archivos(r, cambio(r), despues.get(r) ?? antes.get(r), despues)));
  $('archivos').replaceChildren(...rutas.map(ruta => {
    const a = antes.get(ruta), d = despues.get(ruta);
    const propia = ruta.startsWith(base);
    const nombre = propia ? ruta.slice(base.length) : ruta.slice(1);
    const completa = curso.archivos && !propia;
    const li = nodo('li', (completa ? ruta : nombre.slice(nombre.lastIndexOf(separador) + 1)) + (motor.esCarpeta(d || a) ? separador : ''));
    li.style.paddingInlineStart = (completa ? 0 : nombre.split(separador).length - 1) + 'em';
    li.className = cambio(ruta);
    if (li.className) li.append(' · ' + (idioma === 'en' ? traducir('bash.archivo_' + li.className) : li.className));
    li.title = ruta;
    return li;
  }));
}
function salida(eventos) {
  for (const { texto, estilo } of eventos) {
    if (estilo === 'limpiar') $('salida').replaceChildren();
    else $('salida').append(Object.assign(nodo('span', texto), { className: estilo === 'guia' ? 'guia-error' : estilo }));
  }
  const terminal = $('salida').parentElement;
  terminal.scrollTop = terminal.scrollHeight;
}
function pintar() {
  const { sesion, resultado, offset, antes, paso } = ejecucion;
  salida(resultado.eventos.slice(offset));
  ejecucion.offset = resultado.eventos.length;
  mostrarArchivos(antes, motor.nodos(sesion));
  if (paso) $('variables').replaceChildren(...motor.variables(sesion).map(([k, v]) => {
    const tr = nodo('tr');
    tr.append(Object.assign(nodo('th', k), { scope: 'row' }), nodo('td', v));
    return tr;
  }));
}
function parar() {
  clearTimeout(reloj);
  ejecucion?.iterador.return();
  ejecucion = null;
  editor.bloquear(ficha?.tipo === 'predice');
  for (const k of controles) $(k).disabled = false;
  $('parar').disabled = true;
  $('entrada-terminal').hidden = true;
}
function avanzar(entrada) {
  let r;
  try { r = ejecucion.iterador.next(entrada); } catch (e) {
    parar();
    $('estado').textContent = e.message;
    Sonido.tocar('choque');
    return;
  }
  pintar();
  if (r.done) {
    const fallo = motor.fallo(ejecucion.resultado);
    if (motor.cierre) salida([{ texto: motor.cierre(ejecucion.resultado) }]);
    parar();
    if (ficha.tipo === 'explica') completar(fallo ? 'choque' : undefined);
    else if (fallo && ficha.tipo !== 'predice') Sonido.tocar('choque');
  } else if (r.value?.linea) {
    if (ejecucion.paso) editor.destacar(r.value.linea);
    reloj = setTimeout(avanzar, Number($('velocidad').value) || (ejecucion.paso ? 25 : 0));
  } else {
    $('entrada-terminal').hidden = false;
    // Las preguntas ocultas (contraseña de ssh) llegan como { pregunta, oculta }.
    $('prompt').textContent = r.value?.pregunta ?? r.value;
    $('entrada').type = r.value?.oculta ? 'password' : 'text';
    $('entrada').value = '';
    $('entrada').focus();
  }
}
function ejecutar(paso = false, predice = false) {
  Sonido.activar();
  parar();
  $('salida').replaceChildren();
  $('variables').replaceChildren();
  $('estado').textContent = '';
  try {
    const args = V.leerArgumentos($('argumentos').value);
    ejecucion = motor.preparar(editor.texto(), { ...ficha, archivo: $('archivo').textContent, args,
      entradas: predice ? ficha.entradas || [] : undefined, interactiva: !predice,
      paso: paso || (!predice && Number($('velocidad').value) > 0) });
  } catch (e) {
    $('estado').textContent = e.message;
    Sonido.tocar('choque');
    return;
  }
  Object.assign(ejecucion, { offset: 0, antes: new Map(ejecucion.sesion.fs.nodos), paso });
  editor.bloquear(true);
  for (const k of controles) $(k).disabled = true;
  $('parar').disabled = false;
  avanzar();
}
function predecir(j, boton) {
  ejecutar(false, true);
  for (const b of $('opciones').children) b.disabled = true;
  boton.classList.add(j === ficha.correcta ? 'acierto' : 'error');
  $('respuesta').textContent = (j === ficha.correcta ? traducir("curso.correcto") : traducir("curso.casi") + ficha.opciones[ficha.correcta] + '. ') + ficha.explicacion;
  completar(j === ficha.correcta ? 'recoger' : 'choque');
}
function comprobar() {
  Sonido.activar();
  const r = V.comprobar({ ...ficha, archivo: $('archivo').textContent }, editor.texto());
  $('estado').replaceChildren(...r.checks.map(c => nodo('p', (c.ok ? '✔ ' : '✘ ') + c.texto)));
  if (r.ok) completar('recoger');
  else {
    Sonido.tocar('choque');
    P.guardar(id(), { intento: ++intento });
    $('solucion').hidden = intento < 2;
  }
}
$('temas').onclick = indice;
$('volver-temas').onclick = indice;
$('continuar').onclick = () => {
  const ultima = P.estado('ultima'), tema = temas.findIndex((_, j) => numero(j) === ultima.t);
  abrir(Math.max(tema, 0), tema < 0 ? 0 : ultima.i ?? 0);
};
$('anterior').onclick = () => abrir(t, i - 1);
$('siguiente').onclick = $('siguiente-tema').onclick = siguiente;
$('ejecutar').onclick = () => ejecutar();
$('paso').onclick = () => ejecutar(true);
$('parar').onclick = parar;
$('restaurar').onclick = () => { ajustar(original()); P.guardar(id(), { [campoCodigo]: editor.texto() }); };
$('comprobar').onclick = comprobar;
$('solucion').onclick = () => { ajustar(ficha.solucion); P.guardar(id(), { [campoCodigo]: editor.texto() }); };
$('pista').onclick = () => {
  $('ayuda').textContent = ficha.pistas[pistas++];
  $('pista').disabled = pistas >= ficha.pistas.length;
};
$('entrada-terminal').onsubmit = e => {
  e.preventDefault();
  const valor = $('entrada').value;
  // PowerShell vuelve a ejecutar el script con la respuesta y ya escribe él la pregunta.
  if (motor.eco) salida([{ texto: $('prompt').textContent + ($('entrada').type === 'password' ? '' : valor) + '\n' }]);
  $('entrada-terminal').hidden = true;
  avanzar(valor);
};
function sonido() { $('sonido').textContent = CR.Progreso.silencio() ? traducir("comun.activar_sonido") : traducir("comun.silenciar"); }
$('sonido').onclick = () => {
  CR.Progreso.guardarSilencio(!CR.Progreso.silencio());
  CR.Sonido.activar();
  sonido();
};
if (curso.guia) curso.guia($('nix'), $('nix-final'));
else CR.Nix.animar($('nix'), $('nix-final'));
sonido();
indice(false);
})(globalThis.CR);
