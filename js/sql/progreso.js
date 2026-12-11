(function (CR) {
  'use strict';
  // Progreso de un curso de SQL guardado en el navegador bajo «clave».
  function crear(clave, temas, cantidad) {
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
    const hechos = pasos => pasos.filter(paso => leer()[paso.id]?.hecho).length;
    const pasos = () => temas().flatMap(t => t.pasos);
    // Pasos hechos sin cargar los temas: la tarjeta de SQL avanzado sale en la página del básico.
    const total = () => Object.entries(leer()).filter(([id, datos]) => id !== 'ultima' && datos?.hecho).length;
    return { guardar, temas, hechos, pasos, total, cantidad, estado: id => leer()[id] || {} };
  }
  const contenido = nombre => CR.Idioma.contenido(nombre);
  CR.ProgresoSQL = crear('cr-sql', () => [...(contenido('sqlTemas') || []), contenido('sqlSeguridad')].filter(Boolean));
  // Pasos de SQL avanzado; una prueba comprueba que coincide con el contenido.
  CR.ProgresoSQLAvanzado = crear('cr-sql-avanzado', () => contenido('sqlAvanzado') || [], 88);
})(globalThis.CR);
