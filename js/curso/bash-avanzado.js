(function (CR) {
'use strict';
// Bash avanzado se escribe con fichas compactas, como Bash básico:
// [tipo, título, texto, código, dato, salida, extra]. Este archivo las convierte en pasos.
const tipos = { e: 'explica', p: 'predice', a: 'arregla', r: 'reto', s: 'resumen' };
const textos = {
  es: {
    pregunta: '¿Qué ocurrirá al ejecutar el script?',
    arregla: 'Ejecuta el ejemplo y busca la primera línea que no hace lo que esperas.',
    reto: 'Prueba primero cada orden por separado.',
    inicio: 'Bash básico.', todos: 'Todos los temas anteriores.'
  },
  en: {
    pregunta: 'What happens when you run the script?',
    arregla: 'Run the example and find the first line that does not do what you expect.',
    reto: 'Try one command at a time first.',
    inicio: 'Basic Bash.', todos: 'All the previous topics.'
  }
};
function ficha(idioma, [tipo, titulo, texto, codigo, dato, salida, extra], anterior, posicion) {
  const t = textos[idioma];
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo, idioma };
  if (tipo === 'a' || tipo === 'r') {
    const { pistas, ...resto } = extra || {};
    Object.assign(paso, resto, { solucion: dato, salidaEsperada: salida, objetivo: texto,
      pistas: pistas || [tipo === 'a' ? t.arregla : t.reto] });
    // «anterior»: el reto sigue el código del paso previo; sin progreso guardado, parte de su solución.
    if (codigo === 'anterior') paso.anterior ??= anterior;
  } else if (tipo === 'p') {
    // La respuesta correcta va primera en los datos y aquí cambia de sitio (igual en los dos idiomas).
    const opciones = dato.slice();
    [opciones[0], opciones[posicion]] = [opciones[posicion], opciones[0]];
    Object.assign(paso, salida, { pregunta: t.pregunta, opciones, correcta: posicion, explicacion: texto });
  } else Object.assign(paso, dato);
  return paso;
}
function construir(idioma, datos) {
  const t = textos[idioma];
  const temas = datos.map(([titulo, frase, fichas], i) => {
    const proyecto = i === datos.length - 1;
    const pasos = [];
    for (const [j, datosFicha] of fichas.entries())
      pasos.push(ficha(idioma, datosFicha, pasos.at(-1)?.solucion ?? pasos.at(-1)?.codigo, (i + j) % 3));
    return { titulo, frase, proyecto, necesita: proyecto ? t.todos : i ? datos[i - 1][0] + '.' : t.inicio, pasos };
  });
  CR.Idioma?.registrar?.(idioma, 'bashAvanzado', temas);
  return temas;
}
CR.BashAvanzado = { construir };
if (typeof module !== 'undefined') module.exports = CR.BashAvanzado;
})(globalThis.CR = globalThis.CR || {});
