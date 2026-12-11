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
// El número de cada tema, en el orden en que se muestran. El progreso se guarda con él y de él
// sale el sitio de cada respuesta correcta. Los 13 temas de la 1.12.0 conservan el suyo; los
// nuevos (VPN y los equipos rojo, azul y morado) siguen la cuenta aunque se muestren antes.
const NUMEROS = [0, 1, 2, 3, 4, 5, 6, 7, 13, 8, 9, 10, 11, 14, 15, 16, 12];
function construir(idioma, datos) {
  const temas = datos.map(([titulo, frase, fichas], i) => ({
    id: NUMEROS[i], titulo, frase, proyecto: false, necesita: i ? conPunto(datos[i - 1][0]) : textos[idioma].inicio,
    pasos: fichas.map((datosFicha, j) => ficha(idioma, NUMEROS[i], j, datosFicha))
  }));
  CR.Idioma?.registrar?.(idioma, 'camino', temas);
  return temas;
}
CR.Camino = { construir, NUMEROS };
if (typeof module !== 'undefined') module.exports = CR.Camino;
})(globalThis.CR = globalThis.CR || {});
