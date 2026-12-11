(function (CR) {
  'use strict';
  // Progreso de un juego de terminal con misiones «capítulo-misión»: El Faro y el Laboratorio de redes.
  function crear(clave, valida) {
    let estado = {};
    const hechas = new Set();
    function refrescar() {
      try {
        const guardado = JSON.parse(localStorage.getItem(clave) || '{}') || {};
        for (const id of Array.isArray(guardado.hechas) ? guardado.hechas : []) {
          if (valida.test(id)) hechas.add(id);
        }
        estado = { ...estado, ...guardado, hechas: [...hechas] };
      } catch {}
    }
    refrescar();
    function guardar(cambios) {
      estado = { ...estado, ...cambios };
      try { localStorage.setItem(clave, JSON.stringify(estado)); } catch {}
    }
    return {
      refrescar,
      total: () => hechas.size,
      hecha: id => hechas.has(id),
      completar(id) { hechas.add(id); guardar({ hechas: [...hechas] }); },
      ultima: () => estado.ultima,
      abrir(id) { guardar({ ultima: id }); },
      fosforo: () => ['verde', 'ambar', 'blanco'].includes(estado.fosforo) ? estado.fosforo : 'verde',
      cambiarFosforo(fosforo) { guardar({ fosforo }); }
    };
  }
  CR.ProgresoFaro = crear('cr-el-faro', /^(?:[1-9]|1[0-2])-[1-5]$/);
  CR.ProgresoRedes = crear('cr-redes', /^[1-3]-[1-5]$/);
})(globalThis.CR = globalThis.CR || {});
