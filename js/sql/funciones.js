(function () {
  'use strict';
  const I = CR.sqlInterno;
  const { nulo, valor, real, entero, texto, numero, comoTexto, comparar, verdad } = I;
  const agregados = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'GROUP_CONCAT']);
  // Funciones que solo existen con OVER (…).
  const deVentana = new Set(['ROW_NUMBER', 'RANK', 'DENSE_RANK', 'PERCENT_RANK', 'CUME_DIST', 'NTILE',
    'LAG', 'LEAD', 'FIRST_VALUE', 'LAST_VALUE', 'NTH_VALUE']);
  const fechas = ['DATE', 'TIME', 'DATETIME', 'JULIANDAY', 'UNIXEPOCH'];
  const aridades = { COUNT: [1, 1], SUM: [1, 1], AVG: [1, 1], MIN: [1, Infinity], MAX: [1, Infinity],
    GROUP_CONCAT: [1, 2], UPPER: [1, 1], LOWER: [1, 1], LENGTH: [1, 1], ROUND: [1, 2], ABS: [1, 1],
    COALESCE: [2, Infinity], IFNULL: [2, 2], SUBSTR: [2, 3], TRIM: [1, 2], REPLACE: [3, 3],
    NULLIF: [2, 2], IIF: [3, 3], INSTR: [2, 2], TYPEOF: [1, 1],
    ROW_NUMBER: [0, 0], RANK: [0, 0], DENSE_RANK: [0, 0], PERCENT_RANK: [0, 0], CUME_DIST: [0, 0],
    NTILE: [1, 1], LAG: [1, 3], LEAD: [1, 3], FIRST_VALUE: [1, 1], LAST_VALUE: [1, 1], NTH_VALUE: [2, 2],
    STRFTIME: [1, Infinity], ...Object.fromEntries(fechas.map(f => [f, [0, Infinity]])) };
  // Puede resumir varias filas: con OVER lo hace sobre la ventana, sin OVER sobre el grupo.
  const resume = n => agregados.has(n.nombre) && (!['MIN', 'MAX'].includes(n.nombre) || n.args.length === 1);
  const agregado = n => resume(n) && !n.ventana;
  function validarFuncion(n, permiteAgregado) {
    if (!Object.hasOwn(aridades, n.nombre))
      I.fallo('no such function: ' + n.t.valor, n.t, 'funcion');
    const [min, max] = aridades[n.nombre];
    if ((n.estrella && n.nombre !== 'COUNT') || (!n.estrella && (n.args.length < min || n.args.length > max))) {
      I.fallo('wrong number of arguments to function ' + n.t.valor + '()', n.t, 'argumentos');
    }
    if (n.distinto && n.args.length > 1 && resume(n))
      I.fallo('DISTINCT aggregates must have exactly one argument', n.t, 'argumentos');
    if (deVentana.has(n.nombre) && !n.ventana)
      I.fallo('misuse of window function ' + n.t.valor + '()', n.t, 'ventana');
    if (n.ventana && !deVentana.has(n.nombre) && !resume(n))
      I.fallo(n.t.valor + '() may not be used as a window function', n.t, 'ventana');
    if (n.ventana && n.distinto) I.fallo('DISTINCT is not supported for window functions', n.t, 'ventana');
    if (!permiteAgregado && agregado(n))
      I.fallo('misuse of aggregate: ' + n.t.valor + '()', n.t, 'agregado');
  }
  function extremo(xs, signo) {
    return xs.reduce((a, b) => a === nulo || signo * comparar(b, a) > 0 ? b : a, nulo);
  }
  // Resume los valores de un grupo o de un marco de ventana. separadores acompaña a GROUP_CONCAT.
  function resumir(n, filas, valores, separadores) {
    if (n.estrella) return entero(filas);
    const pares = valores.map((x, i) => [x, separadores?.[i]]).filter(([x]) => x !== nulo);
    let xs = pares.map(([x]) => x);
    if (n.distinto) {
      const vistos = new Set();
      xs = xs.filter(x => !vistos.has(I.claveFila([x])) && vistos.add(I.claveFila([x])));
    }
    if (n.nombre === 'COUNT') return entero(xs.length);
    if (n.nombre === 'MIN') return extremo(xs, -1);
    if (n.nombre === 'MAX') return extremo(xs, 1);
    if (!xs.length) return nulo;
    if (n.nombre === 'GROUP_CONCAT') {
      const partes = n.distinto ? xs.map(x => [x, null]) : pares;
      return texto(partes.map(([x, sep], i) => (i ? sep ?? ',' : '') + comoTexto(x)).join(''));
    }
    const nums = xs.map(x => {
      if (x.tipo !== 'text') return x;
      const n = numero(x, true);
      return n.tipo === 'text' ? real(numero(x).valor) : n;
    });
    const suma = nums.reduce((a, b) => a + b.valor, 0);
    if (n.nombre === 'AVG') return real(suma / nums.length);
    return nums.every(x => x.tipo === 'integer') ? entero(suma) : real(suma);
  }
  // Valores de una función de grupo para cada fila: el argumento y, en GROUP_CONCAT, el separador.
  function valoresDe(n, contextos) {
    if (n.estrella) return { valores: [], separadores: null };
    const valores = contextos.map(c => I.evaluar(n.args[0], c));
    const separadores = n.args[1] ? contextos.map(c => {
      const sep = I.evaluar(n.args[1], c);
      return sep === nulo ? '' : comoTexto(sep);
    }) : null;
    return { valores, separadores };
  }
  function acumular(n, contexto) {
    const grupo = contexto.grupo || [];
    const { valores, separadores } = valoresDe(n, grupo.map(fila => ({ ...contexto, fila })));
    return resumir(n, grupo.length, valores, separadores);
  }
  function subcadena(s, inicio, largo) {
    const chars = Array.from(s);
    let i = Math.trunc(inicio);
    let n = Math.trunc(largo);
    if (i < 0) i += chars.length;
    else if (i > 0) i--;
    else if (n > 0) n--;
    if (n < 0) { i += n; n = -n; }
    return chars.slice(Math.max(0, i), Math.max(0, i + n)).join('');
  }
  function redondear(x, decimales) {
    const d = Math.max(0, Math.min(30, Math.trunc(decimales)));
    if (d === 0) return real(Math.sign(x) * Math.floor(Math.abs(x) + 0.5));
    if (Math.abs(x) >= 1e21) return real(x);
    return real(Number(x.toFixed(d)));
  }
  function recortar(s, caracteres) {
    const xs = Array.from(s);
    let a = 0, b = xs.length;
    while (a < b && caracteres.includes(xs[a])) a++;
    while (b > a && caracteres.includes(xs[b - 1])) b--;
    return xs.slice(a, b).join('');
  }
  // Las que deciden qué hacer con NULL antes de la regla general (NULL dentro, NULL fuera).
  function conNulos(n, contexto) {
    const arg = i => I.evaluar(n.args[i], contexto);
    switch (n.nombre) {
      case 'COALESCE': case 'IFNULL':
        for (const a of n.args) {
          const x = I.evaluar(a, contexto);
          if (x !== nulo) return x;
        }
        return nulo;
      case 'IIF': return verdad(arg(0)) ? arg(1) : arg(2);
      case 'TYPEOF': return texto(arg(0).tipo);
      case 'NULLIF': {
        const a = arg(0), b = arg(1);
        return a !== nulo && b !== nulo && comparar(a, b) === 0 ? nulo : a;
      }
    }
    return undefined;
  }
  function aplicar(n, contexto) {
    if (n.ventana) return contexto.ventanas?.get(n) ?? nulo;
    if (agregado(n)) return acumular(n, contexto);
    if (n.nombre === 'STRFTIME' || fechas.includes(n.nombre)) return I.fecha(n, contexto);
    const especial = conNulos(n, contexto);
    if (especial !== undefined) return especial;
    const xs = n.args.map(a => I.evaluar(a, contexto));
    if (xs.includes(nulo)) return nulo;
    const a = comoTexto(xs[0]);
    switch (n.nombre) {
      case 'MIN': return extremo(xs, -1);
      case 'MAX': return extremo(xs, 1);
      case 'UPPER': return texto(a.replace(/[a-z]/g, c => c.toUpperCase()));
      case 'LOWER': return texto(I.ascii(a));
      case 'LENGTH': return entero(Array.from(a.split('\0')[0]).length);
      case 'ROUND': return redondear(numero(xs[0]).valor, xs[1] ? numero(xs[1]).valor : 0);
      case 'ABS': {
        const num = numero(xs[0]);
        return valor(Math.abs(num.valor), xs[0].tipo === 'text' ? 'real' : num.tipo);
      }
      case 'SUBSTR': return texto(subcadena(a, numero(xs[1]).valor, xs[2] ? numero(xs[2]).valor : Infinity));
      case 'TRIM': return texto(recortar(a, xs[1] ? comoTexto(xs[1]) : ' '));
      case 'REPLACE': return texto(xs[1].valor === '' ? a : a.replaceAll(comoTexto(xs[1]), () => comoTexto(xs[2])));
      case 'INSTR': {
        const posicion = a.indexOf(comoTexto(xs[1]));
        return entero(posicion < 0 ? 0 : Array.from(a.slice(0, posicion)).length + 1);
      }
    }
  }
  Object.assign(I, { agregado, resume, deVentana, validarFuncion, aplicar, resumir, valoresDe });
})();
