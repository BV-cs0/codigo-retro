// Copia de seguridad del progreso: todo lo que el juego guarda en el navegador.
(function (CR) {
  'use strict';
  const JUEGO = 'codigo-retro';
  // Solo las claves del juego. En la misma dirección puede haber datos de otras páginas.
  const PROPIA = /^(?:codigo-retro[-/:]|cr-)/;
  const LIMITE = 2_000_000;

  const claves = almacen => Array.from({ length: almacen.length }, (_, i) => almacen.key(i)).filter(k => PROPIA.test(k));
  const leerTodo = almacen => Object.fromEntries(claves(almacen).map(k => [k, almacen.getItem(k)]));

  function exportar(almacen, fecha) {
    return JSON.stringify({ juego: JUEGO, fecha, datos: leerTodo(almacen) }, null, 2);
  }

  // Devuelve los datos de un archivo de copia, o null si no es una copia válida del juego.
  function leer(texto) {
    if (texto.length > LIMITE) return null;
    let copia;
    try { copia = JSON.parse(texto); } catch { return null; }
    const datos = copia?.juego === JUEGO ? copia.datos : null;
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return null;
    const entradas = Object.entries(datos);
    const validas = entradas.every(([k, v]) => PROPIA.test(k) && typeof v === 'string');
    return entradas.length && validas ? datos : null;
  }

  function reemplazar(almacen, datos) {
    for (const k of claves(almacen)) almacen.removeItem(k);
    for (const [k, v] of Object.entries(datos)) almacen.setItem(k, v);
  }

  // Si algo falla a medias (por ejemplo, no queda espacio), vuelve a dejar lo que había.
  function restaurar(almacen, datos) {
    const anterior = leerTodo(almacen);
    try {
      reemplazar(almacen, datos);
    } catch (error) {
      reemplazar(almacen, anterior);
      throw error;
    }
  }

  CR.Copia = { exportar, leer, restaurar };
})(globalThis.CR ||= {});
