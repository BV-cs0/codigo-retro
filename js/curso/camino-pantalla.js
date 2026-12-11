(function (CR) {
'use strict';
// Pantalla de «El camino a la ciberseguridad»: lecciones para leer y preguntas con su respuesta.
const temas = CR.Idioma.contenido('camino');
const { ProgresoCamino: P, Sonido } = CR;
const traducir = CR.t;
const $ = id => document.getElementById(id);
const nodo = (tag, texto = '') => Object.assign(document.createElement(tag), { textContent: texto });
const boton = (texto, onclick) => Object.assign(nodo('button', texto), { type: 'button', onclick });
const totalPasos = temas.reduce((n, tema) => n + tema.pasos.length, 0);
const preguntas = tema => tema.pasos.filter(p => p.tipo === 'pregunta').length;
const etiquetas = { lee: "camino.leccion", pregunta: "camino.pregunta", resumen: "camino.resumen" };
let t, i, ficha;
// Cada tema guarda su progreso con su número (tema.id), no con su posición (ver camino.js).
const numero = j => temas[j].id;
const id = () => numero(t) + ':' + i;

function barraTema(tema, hechos) {
  const barra = Object.assign(nodo('progress'), { max: tema.pasos.length, value: hechos });
  barra.setAttribute('aria-label', traducir("curso.progreso_de") + tema.titulo);
  return barra;
}
const cuenta = (tema, hechos) => hechos + ' / ' + tema.pasos.length + traducir("curso.pasos");
function indice(enfocar = true) {
  $('indice').hidden = false;
  $('paso-curso').hidden = $('final-curso').hidden = $('temas').hidden = true;
  $('cartuchos').replaceChildren(...temas.map((tema, j) => {
    const b = boton('', () => abrir(j, 0));
    b.className = j === temas.length - 1 ? 'cartucho dorado' : 'cartucho';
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
    const hecho = P.estado(numero(t) + ':' + j).hecho;
    const b = boton(String(j + 1), () => abrir(t, j));
    b.disabled = permitido(t, j) !== j;
    if (hecho) b.className = 'completo';
    b.setAttribute('aria-label', traducir("curso.paso") + (j + 1) + ', ' + paso.titulo + (hecho ? traducir("curso.completado") : ''));
    if (i === j) b.setAttribute('aria-current', 'step');
    return b;
  }));
}
function completar(datos = {}, sonido) {
  const nuevo = !P.estado(id()).hecho;
  P.guardar(id(), { hecho: true, ...datos });
  progreso();
  if (nuevo && P.total(numero(t) + ':') === temas[t].pasos.length) Sonido.tocar('victoria');
  else if (sonido) Sonido.tocar(sonido);
  else if (nuevo) Sonido.tocar('paso');
}
// Las palabras entre acentos graves (`así`) salen con letra de código.
function parrafo(texto) {
  const p = nodo('p');
  texto.split('`').forEach((trozo, j) => p.append(j % 2 ? nodo('code', trozo) : trozo));
  return p;
}
function mostrarRespuesta(elegida) {
  const acierto = elegida === ficha.correcta;
  [...$('opciones').children].forEach((b, j) => {
    b.disabled = true;
    if (j === ficha.correcta) b.classList.add('acierto');
    else if (j === elegida) b.classList.add('error');
  });
  $('respuesta').textContent = (acierto ? traducir("curso.correcto") :
    traducir("curso.casi") + traducir("camino.era") + ficha.opciones[ficha.correcta] + '. ') + ficha.explicacion;
  $('repetir').hidden = false;
}
function responder(j) {
  Sonido.activar();
  mostrarRespuesta(j);
  completar({ respuesta: j, acierto: j === ficha.correcta }, j === ficha.correcta ? 'recoger' : 'choque');
}
function preguntar() {
  $('opciones').replaceChildren(...ficha.opciones.map((texto, j) => boton(texto, () => responder(j))));
  $('respuesta').textContent = '';
  $('repetir').hidden = true;
}
function abrir(tema, paso) {
  Sonido.activar();
  t = tema; i = permitido(tema, paso); ficha = temas[t].pasos[i];
  P.guardar('ultima', { t: numero(t), i });
  $('indice').hidden = $('final-curso').hidden = true;
  $('paso-curso').hidden = $('temas').hidden = false;
  $('posicion').textContent = temas[t].titulo + traducir("curso.paso_2") + (i + 1) + traducir("comun.de") + temas[t].pasos.length;
  $('etiqueta').textContent = traducir(etiquetas[ficha.tipo]);
  $('titulo-paso').textContent = ficha.titulo;
  $('texto').replaceChildren(...ficha.texto.map(parrafo));
  $('esquema').textContent = ficha.esquema || '';
  $('esquema').hidden = !ficha.esquema;
  $('prueba').hidden = ficha.tipo !== 'pregunta';
  $('anterior').disabled = !i;
  const ultimo = i + 1 === temas[t].pasos.length;
  $('siguiente').textContent = !ultimo ? traducir("bash.siguiente") :
    t + 1 === temas.length ? traducir("curso.terminar_curso") : traducir("curso.siguiente_tema");
  if (ficha.tipo === 'pregunta') {
    preguntar();
    // Una pregunta ya contestada se ve con su respuesta; «Responder otra vez» la deja en blanco.
    const { respuesta } = P.estado(id());
    if (respuesta !== undefined) mostrarRespuesta(respuesta);
    progreso();
  } else completar();
  $('titulo-paso').focus();
}
function siguiente() {
  if (i + 1 < temas[t].pasos.length) return abrir(t, i + 1);
  if (t + 1 < temas.length) return abrir(t + 1, 0);
  finalCurso();
}
function finalCurso() {
  $('paso-curso').hidden = true;
  $('final-curso').hidden = false;
  const total = temas.reduce((n, tema) => n + preguntas(tema), 0);
  $('progreso-final').textContent = P.total() + ' / ' + totalPasos + traducir("curso.pasos_completados");
  $('aciertos-final').textContent = traducir("camino.aciertos", { n: P.aciertos(), total });
  if (document.documentElement.lang === 'en') $('letras-final').width = 198;
  CR.Pixel.texto($('letras-final').getContext('2d'), traducir("curso.final_del_curso"), 3, 3, 2, '#ffe27f');
  $('progreso-temas').replaceChildren(...temas.map((tema, j) => {
    const hechos = P.total(numero(j) + ':');
    const li = nodo('li');
    li.append(nodo('strong', tema.titulo), barraTema(tema, hechos), nodo('span', cuenta(tema, hechos)),
      nodo('small', traducir("camino.aciertos", { n: P.aciertos(numero(j) + ':'), total: preguntas(tema) })));
    return li;
  }));
  $('titulo-final').focus();
}
$('temas').onclick = indice;
$('volver-temas').onclick = indice;
$('continuar').onclick = () => {
  const ultima = P.estado('ultima'), tema = temas.findIndex((_, j) => numero(j) === ultima.t);
  abrir(Math.max(tema, 0), tema < 0 ? 0 : ultima.i ?? 0);
};
$('anterior').onclick = () => abrir(t, i - 1);
$('siguiente').onclick = siguiente;
$('repetir').onclick = () => { preguntar(); $('opciones').firstElementChild?.focus(); };
function sonido() { $('sonido').textContent = CR.Progreso.silencio() ? traducir("comun.activar_sonido") : traducir("comun.silenciar"); }
$('sonido').onclick = () => {
  CR.Progreso.guardarSilencio(!CR.Progreso.silencio());
  Sonido.activar();
  sonido();
};
CR.Nix.animar($('nix'), $('nix-final'));
sonido();
indice(false);
})(globalThis.CR);
