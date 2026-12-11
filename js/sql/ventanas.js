(function () {
  'use strict';
  // Funciones de ventana: OVER (PARTITION BY … ORDER BY … ROWS …), calculadas como en SQLite.
  const I = CR.sqlInterno;
  const { nulo, entero, real, evaluar, comparar, numero, esNumero, preparar } = I;

  // Las funciones de ventana de una expresión, sin entrar en subconsultas.
  function recoger(n, ctx, encontradas = []) {
    if (!n) return encontradas;
    if (n.clase === 'funcion' && n.ventana) {
      encontradas.push(n);
      for (const limite of [n.ventana.marco?.desde, n.ventana.marco?.hasta])
        preparar(limite?.n, { columnas: [] }, ctx, false);
    }
    for (const h of I.hijos(n)) recoger(h, ctx, encontradas);
    return encontradas;
  }
  function compararListas(a, b, orden) {
    for (let i = 0; i < a.length; i++) {
      const c = comparar(a[i], b[i]);
      if (c) return orden?.[i].desc ? -c : c;
    }
    return 0;
  }
  function desplazamiento(limite, ctx, lado) {
    const x = numero(evaluar(limite.n, ctx), true);
    if (!esNumero(x) || !Number.isInteger(x.valor) || x.valor < 0)
      I.fallo('frame ' + lado + ' offset must be a non-negative integer', limite.n.t, 'ventana');
    return x.valor;
  }
  // Primera y última fila del marco de la fila i (pueden quedar fuera: marco vacío).
  function marco(ventana, i, total, pares, ctx) {
    const m = ventana.marco;
    if (!m) return ventana.orden.length ? [0, pares.fin[i]] : [0, total - 1];
    const posicion = (limite, final) => {
      switch (limite.tipo) {
        case 'inicio': return 0;
        case 'fin': return total - 1;
        case 'actual': return m.tipo === 'RANGE' ? (final ? pares.fin[i] : pares.inicio[i]) : i;
        case 'antes': return i - desplazamiento(limite, ctx, final ? 'ending' : 'starting');
        default: return i + desplazamiento(limite, ctx, final ? 'ending' : 'starting');
      }
    };
    return [Math.max(0, posicion(m.desde, false)), Math.min(total - 1, posicion(m.hasta, true))];
  }
  // Filas «pares»: las que empatan en el ORDER BY de la ventana.
  function grupoDePares(filas, orden) {
    const inicio = [], fin = [];
    const empatan = (a, b) => compararListas(a.orden, b.orden) === 0;
    filas.forEach((f, i) => { inicio[i] = i && empatan(filas[i - 1], f) ? inicio[i - 1] : i; });
    for (let i = filas.length - 1; i >= 0; i--)
      fin[i] = i < filas.length - 1 && empatan(filas[i], filas[i + 1]) ? fin[i + 1] : i;
    return { inicio, fin, orden };
  }
  function ntile(nodo, filas, i) {
    const x = evaluar(nodo.args[0], filas[0].g);
    const partes = x === nulo ? 0 : Math.trunc(numero(x).valor);
    if (partes <= 0) I.fallo('argument of ntile must be a positive integer', nodo.t, 'ventana');
    const total = filas.length, tamano = Math.floor(total / partes);
    if (tamano === 0) return i + 1;
    const grandes = total - partes * tamano, filasGrandes = grandes * (tamano + 1);
    return i < filasGrandes ? 1 + Math.floor(i / (tamano + 1)) : 1 + grandes + Math.floor((i - filasGrandes) / tamano);
  }
  function desfase(nodo, filas, i, valores) {
    const g = filas[i].g;
    const defecto = nodo.args[2] ? evaluar(nodo.args[2], g) : nulo;
    const paso = nodo.args[1] ? numero(evaluar(nodo.args[1], g)) : entero(1);
    if (paso === nulo || !Number.isInteger(paso.valor)) return defecto;
    const destino = nodo.nombre === 'LAG' ? i - paso.valor : i + paso.valor;
    return destino >= 0 && destino < filas.length ? valores()[destino] : defecto;
  }
  function enMarco(nodo, filas, i, pares, ctx, valores) {
    const [desde, hasta] = marco(nodo.ventana, i, filas.length, pares, ctx);
    const vacio = desde > hasta;
    switch (nodo.nombre) {
      case 'FIRST_VALUE': return vacio ? nulo : valores()[desde];
      case 'LAST_VALUE': return vacio ? nulo : valores()[hasta];
      case 'NTH_VALUE': {
        const x = numero(evaluar(nodo.args[1], filas[i].g), true);
        if (!esNumero(x) || !Number.isInteger(x.valor) || x.valor <= 0)
          I.fallo('second argument to nth_value must be a positive integer', nodo.t, 'ventana');
        return !vacio && desde + x.valor - 1 <= hasta ? valores()[desde + x.valor - 1] : nulo;
      }
    }
    const contextos = vacio ? [] : filas.slice(desde, hasta + 1).map(f => f.g);
    const { valores: xs, separadores } = I.valoresDe(nodo, contextos);
    return I.resumir(nodo, contextos.length, xs, separadores);
  }
  function particion(nodo, filas, ctx) {
    const pares = grupoDePares(filas, nodo.ventana.orden);
    let cache;
    const valores = () => (cache ||= filas.map(f => evaluar(nodo.args[0], f.g)));
    const total = filas.length;
    let denso = 0;
    filas.forEach((f, i) => {
      if (pares.inicio[i] === i) denso++;
      let v;
      switch (nodo.nombre) {
        case 'ROW_NUMBER': v = entero(i + 1); break;
        case 'RANK': v = entero(pares.inicio[i] + 1); break;
        case 'DENSE_RANK': v = entero(denso); break;
        case 'PERCENT_RANK': v = real(total > 1 ? pares.inicio[i] / (total - 1) : 0); break;
        case 'CUME_DIST': v = real((pares.fin[i] + 1) / total); break;
        case 'NTILE': v = entero(ntile(nodo, filas, i)); break;
        case 'LAG': case 'LEAD': v = desfase(nodo, filas, i, valores); break;
        default: v = enMarco(nodo, filas, i, pares, ctx, valores);
      }
      f.g.ventanas.set(nodo, v);
    });
  }
  // SQLite resuelve las ventanas de la última a la primera, ordenando cada vez de forma estable:
  // sin ORDER BY en la consulta, las filas salen en el orden de la primera ventana.
  function calcularVentanas(grupos, nodos, ctx) {
    let filas = grupos.map(g => ({ ...g, ventanas: new Map() }));
    for (const nodo of [...nodos].reverse()) {
      const { particion: claves, orden } = nodo.ventana;
      const datos = filas.map(g => ({ g, particion: claves.map(e => evaluar(e, g)), orden: orden.map(o => evaluar(o.expr, g)) }));
      datos.sort((a, b) => compararListas(a.particion, b.particion) || compararListas(a.orden, b.orden, orden));
      filas = datos.map(d => d.g);
      ctx.recorre(datos.length, nodo.t);
      for (let inicio = 0; inicio < datos.length;) {
        let fin = inicio + 1;
        while (fin < datos.length && compararListas(datos[inicio].particion, datos[fin].particion) === 0) fin++;
        particion(nodo, datos.slice(inicio, fin), ctx);
        inicio = fin;
      }
    }
    return filas;
  }
  Object.assign(I, { recogerVentanas: recoger, calcularVentanas });
})();
