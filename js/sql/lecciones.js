(function (CR) {
  'use strict';
  // Ayudas para escribir un curso de SQL. El básico usa los valores por defecto; SQL avanzado
  // cambia el prefijo de los pasos, dónde se registra y la granja con la que trabaja.
  function crear(idioma, opciones = {}) {
    const { prefijo = 'sql-', clave = 'sqlTemas', granja = 'sqlGranja' } = opciones;
    const temas = [];
    const tema = (titulo, pasos) => {
      const id = prefijo + (temas.length + 1);
      temas.push({ id, titulo, pasos: pasos.map((paso, i) => ({ ...paso, id: id + ':' + (i + 1) })) });
    };
    const ficha = (tipo, titulo, texto, codigo) => ({ tipo, titulo, texto: [texto], codigo });
    const explica = (titulo, texto, codigo, error) => ({ ...ficha('explica', titulo, texto, codigo), ...(error ? { error } : {}) });
    const resumen = (...datos) => ficha('resumen', ...datos);
    function predice(titulo, texto, codigo, pregunta, opciones, correcta, prediccion) {
      return { ...ficha('predice', titulo, texto, codigo), pregunta, opciones, correcta, prediccion };
    }
    function ejercicio(tipo, titulo, texto, codigo, objetivo, pistas, solucion, requiere, casos, error) {
      return { ...ficha(tipo, titulo, texto, codigo), objetivo, pistas, solucion, requiere, casos, ...(error ? { error } : {}) };
    }
    const reto = (...datos) => ejercicio('reto', ...datos);
    const arregla = (...datos) => ejercicio('arregla', ...datos);
    const resultado = (filas, columnas, orden = false) => ({ resultado: { filas, columnas, orden } });
    const base = () => CR.Contenido[idioma][granja];
    const filas = nombre => base().tablas[nombre].filas;
    // Lo que devuelve una consulta en el simulador. pruebas/comparar-sql.py comprueba que SQLite da lo mismo.
    function ejecutar(sql, bd = base()) {
      const motor = CR.SQL.crear(bd);
      const r = motor.ejecutar(sql);
      if (r.error) throw new Error(sql + ' → ' + r.error.mensaje);
      return { r, motor };
    }
    function calcular(sql, orden = false, bd) {
      const { r } = ejecutar(sql, bd);
      const ultimo = r.resultados.filter(x => x.columnas.length).at(-1);
      return resultado(ultimo.filas, ultimo.columnas, orden);
    }
    // Un caso de un reto a partir de su solución: el resultado final y, si se piden, las tablas que cambia.
    function caso(sql, { orden = false, tablas = [], bd } = {}) {
      const { r, motor } = ejecutar(sql, bd);
      const ultimo = r.resultados.filter(x => x.columnas.length).at(-1);
      const finales = motor.tablas();
      return {
        ...(ultimo ? resultado(ultimo.filas, ultimo.columnas, orden) : {}),
        ...(tablas.length ? { tablas: Object.fromEntries(tablas.map(t => [t, { filas: finales[t].filas }])) } : {}),
        ...(bd ? { bd } : {})
      };
    }
    const publicar = () => CR.Idioma.registrar(idioma, clave, temas);
    return { tema, explica, resumen, predice, reto, arregla, resultado, filas, calcular, caso, publicar };
  }
  CR.LeccionesSQL = { crear };
})(globalThis.CR);
