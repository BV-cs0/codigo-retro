(function (CR) {
'use strict';
// Progreso guardado en el navegador. Bash básico y Bash avanzado usan claves distintas.
function crear(clave) {
  let memoria = {}, persistente = true;
  function leer() {
    if (!persistente) return memoria;
    try { return JSON.parse(localStorage.getItem(clave)) || memoria; }
    catch { return memoria; }
  }
  function guardar(id, datos) {
    const actual = leer();
    actual[id] = { ...actual[id], ...datos };
    memoria = actual;
    try { localStorage.setItem(clave, JSON.stringify(actual)); }
    catch { persistente = false; }
  }
  return {
    guardar, estado: id => leer()[id] || {},
    total: (tema = '') => Object.entries(leer()).filter(([k, v]) => k.startsWith(tema) && v.hecho).length
  };
}
CR.ProgresoBash = crear('codigo-retro-bash');
// cantidad: pasos de Bash avanzado, para la tarjeta de Bash básico (esa página no carga el temario).
CR.ProgresoBashAvanzado = { ...crear('codigo-retro-bash-avanzado'), cantidad: 100 };
})(globalThis.CR = globalThis.CR || {});
