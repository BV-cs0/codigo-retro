(function (CR) {
'use strict';
// «El camino a la ciberseguridad» es un curso para leer y contestar, sin consola. Sus fichas son:
//   ['l', título, texto, esquema]                                 lección
//   ['q', título, pregunta, opciones, explicación, esquema]      pregunta (la correcta va primera)
//   ['s', título, texto, esquema]                                 resumen
// El esquema es opcional: una lista de líneas que se muestran en letra de máquina.
const tipos = { l: 'lee', q: 'pregunta', s: 'resumen' };
const textos = {
  es: { inicio: 'Nada: empieza aquí.' },
  en: { inicio: 'Nothing: start here.' }
};
// Dónde va la respuesta correcta: cambia de una pregunta a otra, igual en los dos idiomas.
const posicion = (tema, paso, cuantas) => (Math.imul(tema * 31 + paso + 7, 2654435761) >>> 0) % cuantas;
function ficha(idioma, tema, paso, [tipo, titulo, texto, ...resto]) {
  const base = { tipo: tipos[tipo], titulo, idioma };
  if (tipo !== 'q') {
    const [esquema] = resto;
    return { ...base, texto: [texto], ...(esquema && { esquema: esquema.join('\n') }) };
  }
  const [datos, explicacion, esquema] = resto;
  const correcta = posicion(tema, paso, datos.length);
  const opciones = datos.slice();
  [opciones[0], opciones[correcta]] = [opciones[correcta], opciones[0]];
  return { ...base, texto: [texto], opciones, correcta, explicacion, ...(esquema && { esquema: esquema.join('\n') }) };
}
// «Necesitas: …» repite el título del tema anterior, con su punto si no acaba en «?».
const conPunto = titulo => /[?.]$/.test(titulo) ? titulo : titulo + '.';
function construir(idioma, datos) {
  const temas = datos.map(([titulo, frase, fichas], i) => ({
    titulo, frase, proyecto: false, necesita: i ? conPunto(datos[i - 1][0]) : textos[idioma].inicio,
    pasos: fichas.map((datosFicha, j) => ficha(idioma, i, j, datosFicha))
  }));
  CR.Idioma?.registrar?.(idioma, 'camino', temas);
  return temas;
}
CR.Camino = { construir };
if (typeof module !== 'undefined') module.exports = CR.Camino;
})(globalThis.CR = globalThis.CR || {});
