(function () {
  'use strict';
  const I = CR.sqlInterno;
  const { ascii, nulo, evaluar, preparar, comparar, claveFila, verdad, contieneAgregado } = I;
  // Columnas de una consulta usada como tabla: subconsulta en FROM, WITH o vista.
  function columnasDe(consulta, nombres) {
    return consulta.ramas[0].proyeccion.map((c, i) => ({ nombre: nombres?.[i] ?? c.nombre, tipo: c.expr.ref?.tipo || '' }));
  }
  function origen(fuente, ctx, bloque, ctes) {
    if (fuente.consulta) {
      I.prepararConsulta(fuente.consulta, ctx, bloque, ctes);
      return columnasDe(fuente.consulta);
    }
    const cte = ctes?.get(ascii(fuente.tabla));
    if (cte) {
      fuente.cte = cte;
      prepararCte(cte, ctx);
      if (!cte.consulta.ramas[0].proyeccion) I.fallo('circular reference: ' + cte.nombre, fuente.t, 'circular');
      if (cte.preparando) cte.recursiva = true;
      return columnasDe(cte.consulta, cte.columnas);
    }
    const tabla = I.existeTabla(ctx, fuente.tabla, fuente.t);
    return tabla.vista ? vista(fuente, tabla, ctx) : tabla.columnas;
  }
  // Una vista se comprueba al usarla, como en SQLite. Sus errores se señalan donde se nombra.
  function vista(fuente, tabla, ctx) {
    try {
      fuente.vista = I.leerVista(tabla.vista.sql);
      I.prepararConsulta(fuente.vista, ctx);
      const total = fuente.vista.ramas[0].proyeccion.length, nombres = tabla.vista.columnas;
      if (nombres && nombres.length !== total)
        I.fallo('expected ' + nombres.length + ' columns for \'' + tabla.nombre + '\' but got ' + total, null, 'columna');
      return columnasDe(fuente.vista, nombres);
    } catch (err) {
      if (err.clave) err.token = fuente.t;
      throw err;
    }
  }
  function fuentes(q, ctx, exterior, ctes) {
    const columnas = [];
    // Una subconsulta en FROM no ve las otras tablas del FROM, pero sí la consulta de fuera.
    const bloque = { columnas: [], exterior, ctes };
    for (const fuente of q.fuentes || []) {
      const alias = fuente.alias || fuente.tabla || '';
      const esquema = origen(fuente, ctx, bloque, ctes).map((c, i) => ({ ...c, tabla: alias, indice: columnas.length + i }));
      columnas.push(...esquema);
      preparar(fuente.on, { columnas, exterior, ctes }, ctx, false);
      fuente.esquema = esquema;
    }
    return { columnas, exterior, ctes };
  }
  function proyectar(q, ambito, ctx) {
    return q.campos.flatMap(c => {
      if (!c.todo) {
        preparar(c.expr, ambito, ctx);
        if (c.alias && !c.alias.explicito && c.expr.clase === 'columna')
          ctx.consejo('coma', c.expr.t, [c.alias.nombre, c.expr.nombre]);
        return [{ expr: c.expr, etiqueta: c.etiqueta, nombre: c.alias?.nombre || c.expr.ref?.nombre || c.etiqueta }];
      }
      const disponibles = ambito.columnas.filter(col => !c.tabla || ascii(col.tabla) === ascii(c.tabla));
      if (!disponibles.length) I.fallo(c.tabla ? 'no such table: ' + c.tabla : 'no tables specified', null, 'tabla');
      return disponibles.map(col => ({ nombre: col.nombre, expr: { clase: 'columna', ref: { ...col, nivel: 0 } } }));
    });
  }
  function ordinal(i) {
    const n = i + 1;
    return n + ([11, 12, 13].includes(n % 100) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'));
  }
  function columnaPosicional(expr, proyeccion, clausula, aliasPrimero, i) {
    if (expr.clase === 'literal' && expr.tipo === 'integer') {
      const destino = proyeccion[expr.valor - 1];
      if (!destino) I.fallo(ordinal(i) + ' ' + clausula + ' term out of range - should be between 1 and ' + proyeccion.length, expr.t, 'columna');
      return destino.expr;
    }
    if (aliasPrimero && expr.clase === 'columna' && !expr.tabla) {
      const destino = proyeccion.find(c => ascii(c.nombre) === ascii(expr.nombre));
      if (destino) return destino.expr;
    }
    return expr;
  }
  function prepararBloque(q, ctx, exterior, ctes) {
    const ambito = fuentes(q, ctx, exterior, ctes);
    q.proyeccion = proyectar(q, ambito, ctx);
    ambito.alias = new Map(q.proyeccion.map(c => [ascii(c.nombre), c.expr]));
    preparar(q.filtro, ambito, ctx, false);
    q.grupos = q.grupos?.map((e, i) => columnaPosicional(e, q.proyeccion, 'GROUP BY', false, i));
    for (const e of q.grupos || []) {
      preparar(e, ambito, ctx, true);
      if (contieneAgregado(e) || contieneAgregado(e.ref?.alias))
        I.fallo('aggregate functions are not allowed in the GROUP BY clause', e.t, 'agregado');
    }
    preparar(q.having, ambito, ctx);
    // Las funciones de ventana solo pueden ir en SELECT y ORDER BY.
    for (const expr of [q.filtro, ...(q.grupos || []), q.having]) {
      const v = I.ventanaEn(expr);
      if (v) I.fallo(v.alias ? 'misuse of aliased window function ' + v.nodo.nombre
        : 'misuse of window function ' + v.nodo.t.valor + '()', v.nodo.t, 'ventana');
    }
    q.ventanas = q.proyeccion.flatMap(c => I.recogerVentanas(c.expr, ctx));
    q.agregada = q.proyeccion.some(c => contieneAgregado(c.expr));
    if (q.having && !q.grupos && !q.agregada)
      I.fallo('HAVING clause on a non-aggregate query', q.having.t, 'agregado');
    return ambito;
  }
  // Todas las tablas de un WITH se ven entre sí. Si una se nombra en su propia unión, es recursiva.
  function prepararCtes(q, ctx, heredadas) {
    if (!q.ctes) return heredadas;
    const ctes = new Map(heredadas || []);
    const propias = new Set();
    for (const cte of q.ctes) {
      const clave = ascii(cte.nombre);
      if (propias.has(clave)) I.fallo('duplicate WITH table name: ' + cte.nombre, cte.t, 'circular');
      propias.add(clave);
      ctes.set(clave, cte);
      cte.visibles = ctes;
    }
    for (const cte of q.ctes) prepararCte(cte, ctx);
    return ctes;
  }
  function prepararCte(cte, ctx) {
    if (cte.preparada || cte.preparando) return;
    cte.preparando = true;
    I.prepararConsulta(cte.consulta, ctx, undefined, cte.visibles);
    cte.preparando = false;
    cte.preparada = true;
    const total = cte.consulta.ramas[0].proyeccion.length;
    if (cte.columnas && cte.columnas.length !== total)
      I.fallo('table ' + cte.nombre + ' has ' + total + ' values for ' + cte.columnas.length + ' columns', cte.t, 'columna');
    if (cte.recursiva && cte.consulta.orden) I.fallo('ORDER BY', cte.t, 'noSoportado', ['ORDER BY … WITH RECURSIVE']);
    const otro = cte.consulta.operadores.find(op => !op.startsWith('UNION'));
    if (cte.recursiva && otro) I.fallo(otro, cte.t, 'noSoportado', ['WITH RECURSIVE … ' + otro]);
  }
  function prepararConsulta(q, ctx, exterior, heredadas = exterior?.ctes) {
    const ctes = prepararCtes(q, ctx, heredadas);
    const ambitos = q.ramas.map(b => prepararBloque(b, ctx, exterior, ctes));
    const p = q.ramas[0].proyeccion;
    q.ramas.slice(1).forEach((b, i) => {
      if (p.length !== b.proyeccion.length)
        I.fallo('SELECTs to the left and right of ' + q.operadores[i] + ' do not have the same number of result columns', null, 'union');
    });
    prepararOrden(q, p, ambitos[0], ctx);
    const bloque = q.ramas[0];
    for (const orden of q.orden || []) if (orden.indice < 0) I.recogerVentanas(orden.expr, ctx, bloque.ventanas);
    const examinadas = [...p.map(c => c.expr), bloque.having, ...(q.orden || []).map(o => o.expr)];
    bloque.agregada ||= examinadas.some(contieneAgregado);
    if (bloque.agregada && !bloque.grupos && p.some(c => c.expr.clase === 'columna' && !c.expr.comoTexto))
      ctx.consejo('grupo', p[0].expr.t);
    for (const expr of Object.values(q.limite || {}))
      preparar(expr, { columnas: [], exterior }, ctx, false);
  }
  function prepararOrden(q, proyeccion, ambito, ctx) {
    for (const [i, orden] of (q.orden || []).entries()) {
      orden.expr = columnaPosicional(orden.expr, proyeccion, 'ORDER BY', true, i);
      orden.indice = proyeccion.findIndex(c => c.expr === orden.expr);
      if (q.ramas.length > 1 && orden.indice < 0) {
        orden.indice = indiceOrdenCompuesto(q.ramas, orden);
        if (orden.indice < 0)
          I.fallo(ordinal(i) + ' ORDER BY term does not match any column in the result set', orden.expr.t, 'columna');
      }
      if (orden.indice < 0) preparar(orden.expr, ambito, ctx);
    }
  }
  function indiceOrdenCompuesto(ramas, orden) {
    const firma = sql => I.tokenizar(sql).map(t =>
      t.tipo === 'id' ? ascii(t.valor) : t.tipo === 'text' ? JSON.stringify(t.valor) : t.bruto).join(' ');
    const forma = firma(orden.etiqueta);
    for (const rama of ramas) {
      const indice = rama.proyeccion.findIndex(c =>
        orden.expr.clase === 'columna' && !orden.expr.tabla && ascii(c.nombre) === ascii(orden.expr.nombre) ||
        c.etiqueta && firma(c.etiqueta) === forma);
      if (indice >= 0) return indice;
    }
    return -1;
  }
  const MAXIMO_RECURSION = 10000;
  // Una consulta recursiva funciona como una cola: se saca una fila, sale en el resultado
  // y se usa para buscar las siguientes. Se genera poco a poco para que un LIMIT la pueda parar.
  function* recursiva(cte, previo) {
    const q = cte.consulta;
    const ctx = { ...previo, padre: previo, fila: [] };
    const propia = rama => (rama.fuentes || []).some(f => f.cte === cte);
    const distinta = q.operadores.includes('UNION');
    const vistas = new Set(), cola = [];
    const meter = fila => {
      if (distinta) {
        const clave = claveFila(fila);
        if (vistas.has(clave)) return;
        vistas.add(clave);
      }
      cola.push(fila);
    };
    for (const rama of q.ramas.filter(r => !propia(r))) bloque(rama, ctx, false).forEach(r => meter(r.fila));
    const { cantidad, inicio } = q.limite ? limites(q, ctx) : { cantidad: -1, inicio: 0 };
    const tope = cantidad < 0 ? Infinity : inicio + cantidad;
    const recursivas = q.ramas.filter(propia);
    for (let i = 0; i < cola.length && i < tope; i++) {
      if (i >= MAXIMO_RECURSION) I.fallo('recursion', cte.t, 'recursion');
      if (i >= inicio) yield cola[i];
      const local = { ...ctx, trabajo: new Map(ctx.trabajo || []).set(cte, [cola[i]]) };
      for (const rama of recursivas) bloque(rama, local, false).forEach(r => meter(r.fila));
    }
  }
  function materializar(cte, ctx) {
    const trabajo = ctx.trabajo?.get(cte);
    if (trabajo) return trabajo;
    if (ctx.materializadas?.has(cte)) return ctx.materializadas.get(cte);
    const filas = cte.recursiva ? [...recursiva(cte, ctx)] : consultar(cte.consulta, ctx, false).filas;
    ctx.materializadas?.set(cte, filas);
    return filas;
  }
  // SELECT … FROM recursiva [WHERE …] LIMIT n: basta con sacar filas hasta tener n, como hace SQLite.
  function enFlujo(q, ctx, necesarias) {
    const fuente = q.fuentes?.length === 1 && q.fuentes[0];
    if (!Number.isFinite(necesarias) || !fuente?.cte?.recursiva || ctx.trabajo?.has(fuente.cte) ||
      q.grupos || q.agregada || q.distinto || q.ventanas.length) return null;
    const filas = [];
    if (necesarias <= 0) return filas;
    for (const fila of recursiva(fuente.cte, ctx)) {
      if (q.filtro && !verdad(evaluar(q.filtro, { ...ctx, fila }))) continue;
      filas.push(fila);
      if (filas.length >= necesarias) break;
    }
    return filas;
  }
  function filasFuente(fuente, ctx) {
    if (fuente.cte) return materializar(fuente.cte, ctx);
    const consulta = fuente.consulta || fuente.vista;
    if (consulta) return consultar(consulta, ctx, false).filas;
    return I.existeTabla(ctx, fuente.tabla, fuente.t).filas;
  }
  function unir(filas, fuente, ctx, primera) {
    const datos = filasFuente(fuente, ctx);
    if (primera) {
      ctx.recorre(datos.length, fuente.t);
      return datos;
    }
    if (!fuente.on && filas.length * datos.length > 25) ctx.consejo('unionSinOn', fuente.t);
    const unidas = [];
    for (const fila of filas) {
      let alguna = false;
      ctx.recorre(datos.length || 1, fuente.t);
      for (const derecha of datos) {
        const unida = fila.concat(derecha);
        if (!fuente.on || verdad(evaluar(fuente.on, { ...ctx, fila: unida }))) {
          unidas.push(unida);
          alguna = true;
        }
      }
      if (!alguna && fuente.izquierda) unidas.push(fila.concat(fuente.esquema.map(() => nulo)));
    }
    return unidas;
  }
  function agrupar(filas, q, ctx) {
    if (!q.grupos) return q.agregada ? [filas] : filas.map(f => [f]);
    const grupos = new Map();
    for (const fila of filas) {
      const valores = q.grupos.map(e => evaluar(e, { ...ctx, fila }));
      const clave = claveFila(valores);
      if (!grupos.has(clave)) grupos.set(clave, { valores, filas: [] });
      grupos.get(clave).filas.push(fila);
    }
    return [...grupos.values()].sort((a, b) => compararFilas(a.valores, b.valores)).map(g => g.filas);
  }
  function compararFilas(a, b) {
    for (let i = 0; i < a.length; i++) {
      const c = comparar(a[i], b[i]);
      if (c) return c;
    }
    return 0;
  }
  function representativa(grupo, extremo, ctx) {
    if (!extremo) return grupo[0] || [];
    let mejor = nulo, fila = grupo.at(-1) || [];
    for (const candidata of grupo) {
      const x = evaluar(extremo.args[0], { ...ctx, fila: candidata });
      if (x !== nulo && (mejor === nulo || comparar(x, mejor) * (extremo.nombre === 'MIN' ? -1 : 1) > 0)) {
        mejor = x;
        fila = candidata;
      }
    }
    return fila;
  }
  function extremos(n, encontrados) {
    if (!n) return;
    if (n.clase === 'funcion' && ['MIN', 'MAX'].includes(n.nombre) && I.agregado(n))
      encontrados.push(n);
    for (const h of I.hijos(n)) extremos(h, encontrados);
  }
  function traza(ctx, q, activa, etapa, columnas, filas) {
    if (activa && q.rangos[etapa]) ctx.pasos.push({
      etapa, ...q.rangos[etapa], columnas,
      filas: filas.map(f => f.map(x => x.valor)), total: filas.length
    });
  }
  function trazaGrupos(ctx, q, activa, etapa, grupos) {
    if (!activa || !q.rangos[etapa]) return;
    const total = CR.t ? CR.t('sql.filasGrupo') : 'filas';
    const columnas = [...(q.etiquetasGrupo || []), total];
    const filas = grupos.map(g => [...(q.grupos || []).map(e => evaluar(e, g)), I.entero(g.grupo.length)]);
    traza(ctx, q, activa, etapa, columnas, filas);
  }
  function bloque(q, ctx, activa, necesarias = Infinity) {
    const fuentes = q.fuentes || [];
    const nombres = fuentes.flatMap(f => f.esquema.map(c => c.nombre));
    let filas = enFlujo(q, ctx, necesarias);
    if (filas) traza(ctx, q, activa, 'FROM', nombres, filas);
    else {
      filas = [[]];
      fuentes.forEach((f, i) => { filas = unir(filas, f, ctx, i === 0); });
      traza(ctx, q, activa, 'FROM', nombres, filas);
      if (q.filtro) filas = filas.filter(fila => verdad(evaluar(q.filtro, { ...ctx, fila })));
    }
    traza(ctx, q, activa, 'WHERE', nombres, filas);
    const encontrados = [];
    for (const c of q.proyeccion) extremos(c.expr, encontrados);
    extremos(q.having, encontrados);
    const extremo = encontrados.at(-1);
    let grupos = agrupar(filas, q, ctx).map(grupo => ({
      ...ctx, grupo, fila: representativa(grupo, extremo, ctx)
    }));
    trazaGrupos(ctx, q, activa, 'GROUP BY', grupos);
    if (q.having) grupos = grupos.filter(g => verdad(evaluar(q.having, g)));
    trazaGrupos(ctx, q, activa, 'HAVING', grupos);
    if (q.ventanas.length) grupos = I.calcularVentanas(grupos, q.ventanas, ctx);
    const columnas = q.proyeccion.map(c => c.nombre);
    let registros = grupos.map(g => ({ grupo: g, fila: q.proyeccion.map(c => evaluar(c.expr, g)) }));
    traza(ctx, q, activa, 'SELECT', columnas, registros.map(r => r.fila));
    if (q.distinto) {
      const vistas = new Set();
      registros = registros.filter(r => {
        const clave = claveFila(r.fila);
        if (vistas.has(clave)) return false;
        vistas.add(clave);
        return true;
      });
      traza(ctx, q, activa, 'DISTINCT', columnas, registros.map(r => r.fila));
    }
    return registros;
  }
  function ordenar(registros, orden) {
    const claves = r => orden.map(o => o.indice >= 0 ? r.fila[o.indice] : evaluar(o.expr, r.grupo));
    return registros.map(r => ({ ...r, claves: claves(r) })).sort((a, b) => {
      for (let i = 0; i < orden.length; i++) {
        const c = comparar(a.claves[i], b.claves[i]);
        if (c) return orden[i].desc ? -c : c;
      }
      return 0;
    });
  }
  function limites(q, ctx) {
    const enteroLimite = expr => {
      const x = I.numero(evaluar(expr, ctx), true);
      if (!I.esNumero(x) || !Number.isInteger(x.valor)) I.fallo('datatype mismatch', expr.t, 'tipo');
      return x.valor;
    };
    const { cantidad, offset } = q.limite;
    return { cantidad: enteroLimite(cantidad), inicio: offset ? Math.max(0, enteroLimite(offset)) : 0 };
  }
  function acotar(registros, q, ctx) {
    const { cantidad, inicio } = limites(q, ctx);
    return registros.slice(inicio, cantidad < 0 ? undefined : inicio + cantidad);
  }
  // UNION, INTERSECT y EXCEPT quitan duplicados y ordenan; UNION ALL solo junta. Van de izquierda a derecha.
  function combinar(izquierda, derecha, operador) {
    if (operador === 'UNION ALL') return izquierda.concat(derecha);
    const distintas = registros => [...new Map(registros.map(r => [claveFila(r.fila), r.fila])).entries()];
    const otras = new Set(distintas(derecha).map(([clave]) => clave));
    const filas = operador === 'UNION' ? distintas(izquierda.concat(derecha))
      : distintas(izquierda).filter(([clave]) => otras.has(clave) === (operador === 'INTERSECT'));
    return filas.map(([, fila]) => fila).sort(compararFilas).map(fila => ({ fila }));
  }
  function consultar(q, previo, activa = true) {
    const ctx = { ...previo, padre: previo, fila: [] };
    const columnas = q.ramas[0].proyeccion.map(c => c.nombre);
    let necesarias = Infinity;
    if (q.ramas.length === 1 && q.limite && !q.orden) {
      const { cantidad, inicio } = limites(q, ctx);
      if (cantidad >= 0) necesarias = inicio + cantidad;
    }
    let registros = bloque(q.ramas[0], ctx, activa, necesarias);
    for (let i = 1; i < q.ramas.length; i++)
      registros = combinar(registros, bloque(q.ramas[i], ctx, activa), q.operadores[i - 1]);
    if (q.orden) {
      registros = ordenar(registros, q.orden);
      traza(ctx, q, activa, 'ORDER BY', columnas, registros.map(r => r.fila));
    }
    if (q.limite) {
      registros = acotar(registros, q, ctx);
      traza(ctx, q, activa, 'LIMIT', columnas, registros.map(r => r.fila));
    }
    return { columnas, filas: registros.map(r => r.fila), cambios: 0 };
  }
  Object.assign(I, { prepararConsulta, consultar });
})();
