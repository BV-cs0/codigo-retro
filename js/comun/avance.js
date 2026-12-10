// En los cursos se avanza en orden: para entrar en un paso hay que completar los anteriores.
(function (CR) {
  'use strict';
  // Devuelve el paso pedido si está abierto; si no, el primero que falta por completar.
  // hecho(i) dice si el paso i está completado. Lo ya completado siempre se puede repasar.
  function permitido(paso, hecho) {
    if (hecho(paso)) return paso;
    for (let i = 0; i < paso; i++) if (!hecho(i)) return i;
    return paso;
  }
  CR.Avance = { permitido };
})(globalThis.CR ||= {});
