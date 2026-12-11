// Perfil del jugador: cómo va en cada curso, su rango y sus logros.
// Los logros no se guardan aparte: salen del progreso de cada curso. Así la copia del menú
// también los lleva y nunca dicen algo distinto de lo que se ve en los cursos.
(function (CR) {
  'use strict';
  // total: lo que tiene cada curso (pasos, misiones, retos…). Una prueba lo compara con el contenido.
  // leer: cuánto lleva hecho, con el módulo de progreso de ese curso.
  const CURSOS = [
    { id: 'linux', grupo: 'aprende', pagina: 'linux.html', nombre: 'linux.titulo', unidad: 'pasos', total: 116, leer: C => C.ProgresoLinux.total() },
    { id: 'windows', grupo: 'aprende', pagina: 'windows.html', nombre: 'windows.titulo', unidad: 'pasos', total: 133, leer: C => C.ProgresoWindows.total() },
    { id: 'faro', grupo: 'aprende', pagina: 'terminal.html', nombre: 'menu.terminal_linux', unidad: 'misiones', total: 60, leer: C => C.ProgresoFaro.total() },
    { id: 'python', grupo: 'aprende', pagina: 'curso.html', nombre: 'perfil.python', unidad: 'pasos', total: 114, leer: C => C.ProgresoCurso.total() },
    { id: 'pythonav', grupo: 'aprende', pagina: 'avanzado.html', nombre: 'avanzado.titulo', unidad: 'pasos', total: 76, leer: C => C.ProgresoAvanzado.total() },
    { id: 'sql', grupo: 'aprende', pagina: 'sql.html', nombre: 'perfil.sql', unidad: 'pasos', total: 66, leer: C => C.ProgresoSQL.total() },
    { id: 'sqlav', grupo: 'aprende', pagina: 'sqlavanzado.html', nombre: 'sqlav.titulo', unidad: 'pasos', total: 88, leer: C => C.ProgresoSQLAvanzado.total() },
    { id: 'bash', grupo: 'aprende', pagina: 'bash.html', nombre: 'perfil.bash', unidad: 'pasos', total: 66, leer: C => C.ProgresoBash.total() },
    { id: 'bashav', grupo: 'aprende', pagina: 'bashavanzado.html', nombre: 'bashav.titulo', unidad: 'pasos', total: 100, leer: C => C.ProgresoBashAvanzado.total() },
    { id: 'taller', grupo: 'practica', pagina: 'ejercicios.html', nombre: 'ejercicios.taller_de_ejercicios', unidad: 'resueltos', total: 130, leer: C => C.ProgresoTaller.total() },
    { id: 'robot', grupo: 'practica', pagina: 'robot.html', nombre: 'menu.pico_en_la_mina', unidad: 'estrellas', total: 15, leer: C => C.Progreso.total('robot') },
    { id: 'mago', grupo: 'practica', pagina: 'mago.html', nombre: 'menu.el_hechizo_de_brasa', unidad: 'estrellas', total: 15, leer: C => C.Progreso.total('mago') },
    { id: 'granja', grupo: 'practica', pagina: 'granja.html', nombre: 'granja.granja_de_bina', unidad: 'estrellas', total: 15, leer: C => C.Progreso.total('granja') },
    { id: 'camino', grupo: 'ciber', pagina: 'camino.html', nombre: 'camino.titulo', unidad: 'pasos', total: 179, leer: C => C.ProgresoCamino.total() },
    { id: 'ciberinicio', grupo: 'ciber', pagina: 'ciberinicio.html', nombre: 'ciberinicio.titulo', unidad: 'pasos', total: 44, leer: C => C.ProgresoInicioCiber.total() },
    { id: 'redes', grupo: 'ciber', pagina: 'redes.html', nombre: 'redes.titulo', unidad: 'misiones', total: 15, leer: C => C.ProgresoRedes.total() },
    { id: 'atalaya', grupo: 'ciber', pagina: 'retos.html', nombre: 'atalaya.title', unidad: 'retos', total: 32, leer: C => C.ProgresoAtalaya.navegador().resumen().hechas },
    { id: 'ciberbash', grupo: 'ciber', pagina: 'ciberbash.html', nombre: 'ciberbash.bash_ofensivo', unidad: 'pasos', total: 31, leer: C => C.ProgresoBashCiber.total() },
    { id: 'pyciber', grupo: 'ciber', pagina: 'ciberpython.html', nombre: 'pyciber.python_ofensivo', unidad: 'pasos', total: 31, leer: C => C.ProgresoPyCiber.total() },
    { id: 'ciberred', grupo: 'ciber', pagina: 'ciberred.html', nombre: 'ciberred.red_ofensiva', unidad: 'pasos', total: 24, leer: C => C.ProgresoRedCiber.total() },
    { id: 'ciberweb', grupo: 'ciber', pagina: 'ciberweb.html', nombre: 'ciberweb.web_ofensivo', unidad: 'pasos', total: 24, leer: C => C.ProgresoWebCiber.total() },
    { id: 'cibersoc', grupo: 'ciber', pagina: 'cibersoc.html', nombre: 'cibersoc.defensa_soc', unidad: 'pasos', total: 24, leer: C => C.ProgresoSocCiber.total() }
  ];
  // Preguntas de El camino, para el logro de acertarlas todas.
  const PREGUNTAS_CAMINO = 60;
  // Banderas de los cursos de ciber (js/comun/banderas.js), para el logro de entregarlas todas.
  const BANDERAS = 6;

  const terminado = (...ids) => p => ids.every(id => p[id].hechos >= p[id].total);
  // Pasos, misiones, retos y ejercicios; las estrellas de los minijuegos no cuentan como pasos.
  const pasos = p => Object.values(p).filter(c => c.unidad !== 'estrellas').reduce((suma, c) => suma + c.hechos, 0);
  const rojo = terminado('ciberbash', 'pyciber', 'ciberred', 'ciberweb');
  const azul = terminado('cibersoc', 'linux', 'windows');
  // color: el de la medalla. El texto de cada logro está en los idiomas, como perfil.logro_<id>.
  const LOGROS = [
    { id: 'primer_paso', color: 'hito', cumple: p => pasos(p) >= 1 },
    { id: 'constancia', color: 'hito', cumple: p => pasos(p) >= 100 },
    { id: 'incansable', color: 'hito', cumple: p => pasos(p) >= 500 },
    { id: 'explorador', color: 'hito', cumple: p => Object.values(p).every(c => c.hechos > 0) },
    { id: 'pinguino', color: 'aprende', cumple: terminado('linux') },
    { id: 'ventanas', color: 'aprende', cumple: terminado('windows') },
    { id: 'farero', color: 'aprende', cumple: terminado('faro') },
    { id: 'pythonista', color: 'aprende', cumple: terminado('python', 'pythonav') },
    { id: 'datos', color: 'aprende', cumple: terminado('sql', 'sqlav') },
    { id: 'automatiza', color: 'aprende', cumple: terminado('bash', 'bashav') },
    { id: 'manos', color: 'practica', cumple: p => p.taller.hechos >= 10 },
    { id: 'taller', color: 'practica', cumple: terminado('taller') },
    { id: 'estrellas', color: 'practica', cumple: terminado('robot', 'mago', 'granja') },
    { id: 'buen_pie', color: 'ciber', cumple: terminado('ciberinicio') },
    { id: 'camino', color: 'ciber', cumple: terminado('camino') },
    { id: 'enredado', color: 'ciber', cumple: terminado('redes') },
    { id: 'buen_ojo', color: 'ciber', cumple: p => p.camino.aciertos >= PREGUNTAS_CAMINO },
    { id: 'bandera', color: 'ciber', cumple: p => p.atalaya.hechos >= 1 },
    { id: 'vigia', color: 'ciber', cumple: terminado('atalaya') },
    { id: 'cazabanderas', color: 'ciber', cumple: (p, extra) => extra.banderas >= BANDERAS },
    { id: 'rojo', color: 'rojo', cumple: rojo },
    { id: 'azul', color: 'azul', cumple: azul },
    { id: 'morado', color: 'morado', cumple: p => rojo(p) && azul(p) },
    { id: 'leyenda', color: 'hito', cumple: p => Object.values(p).every(c => c.hechos >= c.total) }
  ];
  // Rangos según el avance en todo el juego, en tanto por ciento. El primero es el de partida.
  const RANGOS = [
    { id: 'aprendiz', desde: 0 }, { id: 'iniciado', desde: 15 }, { id: 'experto', desde: 40 },
    { id: 'veterano', desde: 70 }, { id: 'leyenda', desde: 100 }
  ];

  // Lo que lleva hecho en cada curso, sin pasar del total ni bajar de cero.
  function leer(C) {
    const progreso = {};
    for (const { leer: contar, ...curso } of CURSOS) {
      const hechos = Math.min(Math.max(Number(contar(C)) || 0, 0), curso.total);
      progreso[curso.id] = { ...curso, hechos };
    }
    progreso.camino.aciertos = Math.min(Number(C.ProgresoCamino.aciertos()) || 0, PREGUNTAS_CAMINO);
    return progreso;
  }

  function resumen(C = CR) {
    const progreso = leer(C);
    const cursos = Object.values(progreso);
    const hechos = cursos.reduce((suma, c) => suma + c.hechos, 0);
    const total = cursos.reduce((suma, c) => suma + c.total, 0);
    // Se compara sin redondear: el 100 % solo llega con todo hecho.
    const extra = { banderas: Math.min(C.Banderas?.capturadas().size ?? 0, BANDERAS) };
    const alcanzado = rango => hechos * 100 >= rango.desde * total;
    const indice = RANGOS.findLastIndex(alcanzado);
    return {
      cursos, hechos, total,
      porcentaje: Math.floor(hechos * 100 / total),
      terminados: cursos.filter(c => c.hechos >= c.total).length,
      rango: RANGOS[indice].id,
      siguiente: RANGOS[indice + 1] ?? null,
      banderas: extra.banderas,
      logros: LOGROS.map(({ id, color, cumple }) => ({ id, color, conseguido: cumple(progreso, extra) }))
    };
  }

  CR.Perfil = { CURSOS, LOGROS, RANGOS, PREGUNTAS_CAMINO, BANDERAS, resumen };
  if (typeof module !== 'undefined') module.exports = CR.Perfil;
})(globalThis.CR ||= {});
