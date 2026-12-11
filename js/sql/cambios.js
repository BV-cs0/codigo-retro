(function () {
  'use strict';
  const I = CR.sqlInterno;
  const { ascii, preparar, evaluar, nulo, afinidad, comparar, verdad, entero } = I;
  const textoDesde = (p, inicio) => p.sql.slice(inicio, p.anterior.fin);
  // CHECK (expr): guarda el texto de la condición, que SQLite repite en el mensaje de error.
  function comprobacion(p, nombre) {
    p.exige('CHECK');
    p.marcas.add('check');
    p.exige('(');
    const inicio = p.actual.inicio;
    const expr = p.expresion();
    const etiqueta = textoDesde(p, inicio);
    p.exige(')');
    return { expr, etiqueta: nombre || etiqueta };
  }
  const nombreRestriccion = p => p.acepta('CONSTRAINT') ? p.nombre() : null;
  function columna(p, checks) {
    const c = { nombre: p.nombre(), tipo: '', pk: false, notNull: false, unique: false };
    if (p.esNombre()) c.tipo = p.nombre().toUpperCase();
    while (true) {
      const nombre = nombreRestriccion(p);
      if (p.acepta('PRIMARY')) { p.exige('KEY'); c.pk = true; }
      else if (p.acepta('NOT')) { p.exige('NULL'); c.notNull = true; }
      else if (p.acepta('UNIQUE')) c.unique = true;
      else if (p.acepta('DEFAULT')) c.defecto = p.expresion(6);
      else if (p.es('CHECK')) checks.push(comprobacion(p, nombre));
      else if (['REFERENCES', 'COLLATE'].includes(p.actual.clave)) p.noSoportado(p.actual.clave);
      else if (nombre) p.sintaxis();
      else return c;
    }
  }
  function elementosTabla(p) {
    const columnas = [], checks = [];
    do {
      const nombre = nombreRestriccion(p);
      if (p.es('CHECK')) checks.push(comprobacion(p, nombre));
      else if (p.es('FOREIGN')) p.noSoportado('FOREIGN KEY');
      else if (['PRIMARY', 'UNIQUE'].includes(p.actual.clave)) p.noSoportado(p.actual.clave + ' (…)');
      else if (nombre) p.sintaxis();
      else columnas.push(columna(p, checks));
    } while (p.acepta(','));
    return { columnas, checks };
  }
  const asignaciones = p => p.lista(() => {
    const nombre = p.nombre();
    p.exige('=');
    return { nombre, expr: p.expresion() };
  });
  // ON CONFLICT [(columna)] DO NOTHING | DO UPDATE SET … [WHERE …]
  function alConflicto(p) {
    p.exige('ON');
    const token = p.toma();
    if (token.clave !== 'CONFLICT') p.sintaxis(token);
    p.marcas.add('conflicto');
    const r = { objetivo: null, token };
    if (p.acepta('(')) {
      r.objetivo = p.lista(() => p.nombre());
      p.exige(')');
      if (p.es('WHERE')) p.noSoportado('ON CONFLICT … WHERE');
    }
    if (p.toma().clave !== 'DO') p.sintaxis(p.anterior);
    const accion = p.toma();
    if (accion.clave === 'NOTHING') r.accion = 'NOTHING';
    else if (accion.clave === 'UPDATE') {
      p.exige('SET');
      r.accion = 'UPDATE';
      r.asignaciones = asignaciones(p);
      if (p.acepta('WHERE')) r.filtro = p.expresion();
    } else p.sintaxis(accion);
    if (p.es('ON')) p.noSoportado('ON CONFLICT … ON CONFLICT');
    return r;
  }
  function cabecera(p, t, s) {
    if (s.clase === 'create' || s.clase === 'drop') {
      if (['INDEX', 'TRIGGER', 'VIRTUAL', 'TEMP', 'TEMPORARY', 'UNIQUE'].includes(p.actual.clave))
        p.noSoportado(t.clave + ' ' + p.actual.clave);
      if (p.acepta('VIEW')) {
        s.vista = true;
        p.marcas.add('vista');
      } else p.exige('TABLE');
      if (p.acepta('IF')) {
        s.opcional = true;
        if (s.clase === 'create') p.exige('NOT');
        p.exige('EXISTS');
      }
    }
    if (s.clase === 'insert' && !s.conflicto && p.acepta('OR')) {
      const tipo = p.toma();
      if (['FAIL', 'ROLLBACK'].includes(tipo.clave)) p.noSoportado('OR ' + tipo.clave, tipo);
      if (!['IGNORE', 'REPLACE', 'ABORT'].includes(tipo.clave)) p.sintaxis(tipo);
      s.conflicto = tipo.clave;
      p.marcas.add('conflicto');
    }
    if (s.clase === 'insert') p.exige('INTO');
    if (s.clase === 'delete') p.exige('FROM');
  }
  function analizarCambio(p, t) {
    const s = { clase: t.clave.toLowerCase(), opcional: false };
    if (s.clase === 'replace') Object.assign(s, { clase: 'insert', conflicto: 'REPLACE' });
    cabecera(p, t, s);
    s.token = p.actual;
    s.tabla = p.nombre();
    if (s.clase === 'create' && s.vista) {
      if (p.acepta('(')) { s.columnas = p.lista(() => p.nombre()); p.exige(')'); }
      p.exige('AS');
      const inicio = p.actual.inicio;
      if (!p.empiezaSelect()) p.sintaxis();
      p.selectAnidado(false);
      s.sql = textoDesde(p, inicio);
    } else if (s.clase === 'create') {
      p.exige('(');
      Object.assign(s, elementosTabla(p));
      p.exige(')');
    } else if (s.clase === 'insert') {
      if (p.acepta('(')) { s.columnas = p.lista(() => p.nombre()); p.exige(')'); }
      if (p.empiezaSelect()) {
        p.marcas.add('insertSelect');
        s.consulta = p.selectAnidado(false);
      } else if (p.es('DEFAULT')) p.noSoportado('DEFAULT VALUES');
      else {
        p.exige('VALUES');
        s.valores = p.lista(() => {
          p.exige('(');
          const exprs = p.lista(() => p.expresion());
          p.exige(')');
          return exprs;
        });
      }
      if (p.es('ON')) s.alConflicto = alConflicto(p);
    } else if (s.clase === 'update') {
      p.exige('SET');
      s.asignaciones = asignaciones(p);
    }
    if (['update', 'delete'].includes(s.clase) && p.acepta('WHERE')) {
      p.marcas.add('where');
      s.filtro = p.expresion();
    }
    return s;
  }
  function existeTabla(ctx, tabla, token) {
    const t = ctx.tablas.get(ascii(tabla));
    if (!t) I.fallo('no such table: ' + tabla, token, 'tabla');
    return t;
  }
  function modificable(ctx, s) {
    const tabla = existeTabla(ctx, s.tabla, s.token);
    if (tabla.vista) I.fallo('cannot modify ' + s.tabla + ' because it is a view', s.token, 'vista');
    return tabla;
  }
  function indice(tabla, nombre, s, inserta = false) {
    const i = tabla.columnas.findIndex(c => ascii(c.nombre) === ascii(nombre));
    if (i < 0) I.fallo(inserta ? 'table ' + s.tabla + ' has no column named ' + nombre : 'no such column: ' + nombre, s.token, 'columna');
    return i;
  }
  const leerVista = sql => new I.Parser(sql).select();
  // Como SQLite, la vista guarda su consulta y no la comprueba hasta que alguien la usa.
  function crearVista(s, ctx) {
    ctx.tablas.set(ascii(s.tabla), { nombre: s.tabla, vista: { sql: s.sql, columnas: s.columnas }, columnas: [], filas: [] });
  }
  function crear(s, ctx) {
    const clave = ascii(s.tabla);
    const previa = ctx.tablas.get(clave);
    if (previa) {
      if (s.opcional) return;
      I.fallo((previa.vista ? 'view ' : 'table ') + s.tabla + ' already exists', s.token, 'existe');
    }
    if (s.vista) return crearVista(s, ctx);
    const nombres = new Set();
    let pks = 0;
    const columnas = s.columnas.map(c => {
      const nombre = ascii(c.nombre);
      if (nombres.has(nombre)) I.fallo('duplicate column name: ' + c.nombre, s.token, 'columna');
      nombres.add(nombre);
      if (c.pk && ++pks > 1) I.fallo('table "' + s.tabla + '" has more than one primary key', s.token, 'clave');
      preparar(c.defecto, { columnas: [] }, ctx, false);
      return { ...c, predeterminado: evaluar(c.defecto, ctx) };
    });
    const ambito = { columnas: columnas.map((c, i) => ({ ...c, tabla: s.tabla, indice: i })) };
    for (const ch of s.checks) preparar(ch.expr, ambito, ctx, false);
    ctx.tablas.set(clave, { nombre: s.tabla, columnas, filas: [], checks: s.checks });
  }
  function borrar(s, ctx) {
    const previa = ctx.tablas.get(ascii(s.tabla));
    if (!previa) {
      if (s.opcional) return;
      I.fallo((s.vista ? 'no such view: ' : 'no such table: ') + s.tabla, s.token, 'tabla');
    }
    if (Boolean(previa.vista) !== Boolean(s.vista))
      I.fallo(s.vista ? 'use DROP TABLE to delete table ' + s.tabla : 'use DROP VIEW to delete view ' + s.tabla, s.token, 'vista');
    ctx.tablas.delete(ascii(s.tabla));
  }
  function falloRestriccion(tabla, c, s, restriccion) {
    I.fallo(restriccion + ' constraint failed: ' + tabla.nombre + '.' + c.nombre, s.token, 'restriccion');
  }
  function ordenarPk(filas, pk) {
    return pk < 0 ? filas : filas.sort((a, b) => comparar(a[pk], b[pk]));
  }
  function validar(filas, tabla, s, pk) {
    if (filas.length > 10000) I.limite(s.token);
    for (let i = 0; i < tabla.columnas.length; i++) {
      const c = tabla.columnas[i], vistos = new Set();
      for (const fila of filas) {
        const x = fila[i];
        if (x === nulo && c.notNull) falloRestriccion(tabla, c, s, 'NOT NULL');
        if (i === pk && x.tipo !== 'integer') I.fallo('datatype mismatch', s.token, 'tipo');
        if (x === nulo || !(c.unique || c.pk)) continue;
        if (vistos.has(x.valor)) falloRestriccion(tabla, c, s, 'UNIQUE');
        vistos.add(x.valor);
      }
    }
  }
  // Lo que una fila no puede incumplir: NOT NULL, el tipo de la clave y los CHECK.
  // Devuelve el mensaje y si OR IGNORE puede saltarse la fila.
  function infraccion(tabla, ctx, fila, pk) {
    if (pk >= 0 && fila[pk].tipo !== 'integer') return { mensaje: 'datatype mismatch', clave: 'tipo' };
    for (const [i, c] of tabla.columnas.entries()) {
      if (fila[i] === nulo && c.notNull) return { mensaje: 'NOT NULL constraint failed: ' + tabla.nombre + '.' + c.nombre, saltable: true };
    }
    for (const ch of tabla.checks || []) {
      if (verdad(evaluar(ch.expr, { ...ctx, fila })) === false)
        return { mensaje: 'CHECK constraint failed: ' + ch.etiqueta, saltable: true };
    }
    return null;
  }
  const lanzar = (error, s) => I.fallo(error.mensaje, s.token, error.clave || 'restriccion');
  function choques(tabla, filas, fila, omitir) {
    const encontrados = [];
    tabla.columnas.forEach((c, j) => {
      if (!(c.unique || c.pk) || fila[j] === nulo) return;
      filas.forEach((otra, i) => {
        if (otra !== omitir && otra[j] !== nulo && otra[j].valor === fila[j].valor) encontrados.push({ i, columna: j });
      });
    });
    return encontrados;
  }
  function prepararConflicto(tabla, s, ctx) {
    const r = s.alConflicto;
    if (!r) return;
    for (const nombre of r.objetivo || []) {
      const c = tabla.columnas[indice(tabla, nombre, s)];
      if (!(c.unique || c.pk) || r.objetivo.length > 1)
        I.fallo('ON CONFLICT clause does not match any PRIMARY KEY or UNIQUE constraint', r.token, 'conflicto');
    }
    if (r.accion !== 'UPDATE') return;
    const n = tabla.columnas.length;
    // La fila que ya estaba responde a su nombre; la que se intentaba meter, a excluded.
    const ambito = { columnas: [
      ...tabla.columnas.map((c, i) => ({ ...c, tabla: s.tabla, indice: i })),
      ...tabla.columnas.map((c, i) => ({ ...c, tabla: 'excluded', indice: n + i, soloCalificada: true }))
    ] };
    preparar(r.filtro, ambito, ctx, false);
    r.cambios = r.asignaciones.map(({ nombre, expr }) => {
      preparar(expr, ambito, ctx, false);
      return { i: indice(tabla, nombre, s), expr };
    });
  }
  function actualizarExistente(tabla, s, ctx, pk, filas, fila, existente) {
    const r = s.alConflicto;
    const local = { ...ctx, fila: existente.concat(fila) };
    if (r.filtro && !verdad(evaluar(r.filtro, local))) return { filas, cambios: 0 };
    const copia = existente.slice();
    for (const { i, expr } of r.cambios) copia[i] = afinidad(evaluar(expr, local), tabla.columnas[i].tipo, true);
    const error = infraccion(tabla, ctx, copia, pk);
    if (error) lanzar(error, s);
    const otro = choques(tabla, filas, copia, existente)[0];
    if (otro) falloRestriccion(tabla, tabla.columnas[otro.columna], s, 'UNIQUE');
    I.identidadFila(copia, existente);
    return { filas: filas.map(f => f === existente ? copia : f), cambios: 1 };
  }
  // Mete una fila nueva respetando OR IGNORE, OR REPLACE y ON CONFLICT, como SQLite: fila a fila.
  function colocar(tabla, s, ctx, pk, filas, fila) {
    const nada = { filas, cambios: 0 };
    const ignorar = s.conflicto === 'IGNORE';
    const error = infraccion(tabla, ctx, fila, pk);
    if (error) {
      if (ignorar && error.saltable) return nada;
      lanzar(error, s);
    }
    const encontrados = choques(tabla, filas, fila);
    if (!encontrados.length) return { filas: [...filas, fila], cambios: 1 };
    if (ignorar) return nada;
    if (s.conflicto === 'REPLACE') {
      const quitar = new Set(encontrados.map(c => c.i));
      return { filas: [...filas.filter((_, i) => !quitar.has(i)), fila], cambios: 1 };
    }
    const r = s.alConflicto;
    const objetivo = r?.objetivo?.map(nombre => indice(tabla, nombre, s));
    const elegido = !r ? null : objetivo ? encontrados.find(c => objetivo.includes(c.columna)) : encontrados[0];
    if (!elegido) falloRestriccion(tabla, tabla.columnas[encontrados[0].columna], s, 'UNIQUE');
    if (r.accion === 'NOTHING') return nada;
    return actualizarExistente(tabla, s, ctx, pk, filas, fila, filas[elegido.i]);
  }
  function comprobarCantidad(cantidad, cols, s) {
    if (cantidad === cols.length) return;
    const mensaje = s.columnas ? cantidad + ' values for ' + cols.length + ' columns'
      : 'table ' + s.tabla + ' has ' + cols.length + ' columns but ' + cantidad + ' values were supplied';
    I.fallo(mensaje, s.token, 'valores');
  }
  function propuestas(s, ctx, cols) {
    if (s.consulta) {
      I.prepararConsulta(s.consulta, ctx);
      const r = I.consultar(s.consulta, ctx, false);
      comprobarCantidad(r.columnas.length, cols, s);
      return r.filas;
    }
    return s.valores.map(exprs => {
      comprobarCantidad(exprs.length, cols, s);
      return exprs.map(expr => {
        preparar(expr, { columnas: [] }, ctx, false);
        return evaluar(expr, ctx);
      });
    });
  }
  function maximoPk(filas, pk) {
    return filas.reduce((m, f) => f[pk].tipo === 'integer' && f[pk].valor > m ? f[pk].valor : m, 0);
  }
  function insertar(tabla, s, ctx, pk) {
    const cols = s.columnas ? s.columnas.map(n => indice(tabla, n, s, true)) : tabla.columnas.map((_, i) => i);
    prepararConflicto(tabla, s, ctx);
    const nuevas = propuestas(s, ctx, cols);
    let filas = tabla.filas.slice();
    let cambios = 0;
    let maximo = pk >= 0 ? maximoPk(filas, pk) : 0;
    for (const valores of nuevas) {
      const fila = tabla.columnas.map(c => afinidad(c.predeterminado ?? nulo, c.tipo, true));
      valores.forEach((v, j) => {
        const i = cols[j];
        if (cols.indexOf(i) === j) fila[i] = afinidad(v, tabla.columnas[i].tipo, true);
      });
      if (pk >= 0 && fila[pk] === nulo) fila[pk] = entero(maximo + 1);
      const r = colocar(tabla, s, ctx, pk, filas, fila);
      const anadida = r.filas.length === filas.length + 1 && r.filas.at(-1) === fila;
      if (pk >= 0) maximo = anadida ? Math.max(maximo, fila[pk].valor) : maximoPk(r.filas, pk);
      filas = r.filas;
      cambios += r.cambios;
      if (filas.length > 10000) I.limite(s.token);
    }
    tabla.filas = ordenarPk(filas, pk);
    return cambios;
  }
  function restriccionesUpdate(tabla, s, pk, ctx) {
    const ocupados = tabla.columnas.map((c, i) => c.unique || c.pk
      ? new Set(tabla.filas.filter(f => f[i] !== nulo).map(f => f[i].valor)) : null);
    return (anterior, nueva) => {
      tabla.columnas.forEach((c, i) => {
        if (nueva[i] === nulo && c.notNull) falloRestriccion(tabla, c, s, 'NOT NULL');
        if (i === pk && nueva[i].tipo !== 'integer') I.fallo('datatype mismatch', s.token, 'tipo');
      });
      for (const ch of tabla.checks || []) {
        if (verdad(evaluar(ch.expr, { ...ctx, fila: nueva })) === false)
          I.fallo('CHECK constraint failed: ' + ch.etiqueta, s.token, 'restriccion');
      }
      for (const [i, valores] of ocupados.entries()) {
        if (!valores) continue;
        const antes = anterior[i].valor, despues = nueva[i].valor;
        if (antes === despues) continue;
        if (despues !== null && valores.has(despues)) falloRestriccion(tabla, tabla.columnas[i], s, 'UNIQUE');
        valores.delete(antes);
        if (despues !== null) valores.add(despues);
      }
    };
  }
  function actualizarOBorrar(tabla, s, ctx, pk) {
    const ambito = { columnas: tabla.columnas.map((c, i) => ({ ...c, tabla: s.tabla, indice: i })) };
    preparar(s.filtro, ambito, ctx, false);
    const cambios = (s.asignaciones || []).map(({ nombre, expr }) => {
      preparar(expr, ambito, ctx, false);
      return { i: indice(tabla, nombre, s), expr };
    });
    if (!s.filtro) ctx.consejo('todas', s.token);
    let cantidad = 0;
    ctx.recorre(tabla.filas.length, s.token);
    const restricciones = s.clase === 'update' && restriccionesUpdate(tabla, s, pk, ctx);
    const filas = tabla.filas.flatMap(fila => {
      const local = { ...ctx, fila };
      if (s.filtro && !verdad(evaluar(s.filtro, local))) return [fila];
      cantidad++;
      if (s.clase === 'delete') return [];
      const copia = fila.slice();
      for (const { i, expr } of cambios) copia[i] = afinidad(evaluar(expr, local), tabla.columnas[i].tipo, true);
      restricciones(fila, copia);
      I.identidadFila(copia, fila);
      return [copia];
    });
    validar(filas, tabla, s, pk);
    tabla.filas = ordenarPk(filas, pk);
    return cantidad;
  }
  // BEGIN guarda una copia de las tablas; ROLLBACK la recupera y COMMIT la olvida.
  function transaccion(s, ctx) {
    const tablas = ctx.tablas;
    if (s.accion === 'BEGIN') {
      if (tablas.respaldo) I.fallo('cannot start a transaction within a transaction', s.token, 'transaccion');
      tablas.respaldo = new Map([...tablas].map(([k, t]) => [k, { ...t }]));
      return;
    }
    if (!tablas.respaldo)
      I.fallo('cannot ' + (s.accion === 'COMMIT' ? 'commit' : 'rollback') + ' - no transaction is active', s.token, 'transaccion');
    if (s.accion === 'ROLLBACK') {
      const copia = tablas.respaldo;
      tablas.clear();
      for (const [k, t] of copia) tablas.set(k, t);
    }
    delete tablas.respaldo;
  }
  function cambiar(s, ctx) {
    let cambios = 0;
    if (s.clase === 'transaccion') transaccion(s, ctx);
    else if (s.clase === 'create') crear(s, ctx);
    else if (s.clase === 'drop') borrar(s, ctx);
    else {
      const tabla = modificable(ctx, s);
      const pk = tabla.columnas.findIndex(c => c.pk && c.tipo === 'INTEGER');
      cambios = s.clase === 'insert' ? insertar(tabla, s, ctx, pk) : actualizarOBorrar(tabla, s, ctx, pk);
    }
    return { columnas: [], filas: [], cambios, ...(s.accion ? { accion: s.accion } : {}) };
  }
  Object.assign(I, { analizarCambio, existeTabla, cambiar, ordenarPk, leerVista });
})();
