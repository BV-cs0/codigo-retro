// Generadores, comprensiones y las funciones que recorren valores (map, zip, any…).
// Son métodos del intérprete: interprete.js los añade a su clase.
(function () {
  'use strict';
  const traducir = typeof module !== 'undefined' ? require('../../comun/idioma').t : globalThis.CR.t;
  const [V, I] = typeof module !== 'undefined' ? [require('./valores'), require('./integradas')] :
    [window.CR.PyValores, window.CR.PyIntegradas];
  const nombresDe = d => d.tipo === 'nombre' ? [d.nombre] : d.tipo === 'tupla' ? d.items.flatMap(nombresDe) : [];
  const producir = valor => ({ producido: true, valor });

  // Nombre en Python: [mínimo y máximo de argumentos, método, argumentos con nombre].
  const funciones = {
    map: [2, Infinity, 'mapear'],
    filter: [2, 2, 'filtrar'],
    zip: [0, Infinity, 'emparejar'],
    enumerate: [1, 2, 'numerar', ['start']],
    reversed: [1, 1, 'invertir'],
    next: [1, 2, 'pedirSiguiente'],
    any: [1, 1, 'alguno'],
    all: [1, 1, 'todos'],
    max: [1, Infinity, 'maximo', ['key']],
    min: [1, Infinity, 'minimo', ['key']],
    isinstance: [2, 2, 'comprobarTipo'],
    super: [0, 0, 'superior']
  };

  // Un elemento de cada fuente, o null en cuanto una se acaba.
  function* unoDeCada(cursores) {
    const valores = [];
    for (const siguiente of cursores) {
      const r = yield* siguiente();
      if (r.hecho) return null;
      valores.push(r.valor);
    }
    return valores;
  }

  const Iteradores = {
    instalarFunciones() {
      this.sinClave = new Map(['max', 'min'].map(n => [n, this.integradas.get(n)]));
      for (const [nombre, [min, max, metodo, claves = []]] of Object.entries(funciones)) {
        this.integradas.set(nombre, { tipo: 'integrada', nombre, especial: (args, kw, e) => {
          if (args.length < min || args.length > max || Object.keys(kw).some(k => !claves.includes(k))) {
            e('TypeError', traducir("curso.revisa_los_argumentos_de") + nombre + '().');
          }
          return this[metodo](args, kw, e);
        } });
      }
    },
    crearGenerador(nombre, motor, { marco = null, clase = 'generator' } = {}) {
      const g = { tipo: 'generador', nombre, clase, marco, motor, terminado: false, activo: false };
      g.sacar = e => this.inmediato(this.siguiente(g, e), e);
      return g;
    },
    // Ejecuta de golpe algo que normalmente avanza paso a paso (por ejemplo, dentro de list()).
    inmediato(motor, e) {
      let paso = motor.next();
      while (!paso.done) {
        if (paso.value?.esperandoEntrada) e('RuntimeError', traducir("curso.input_no_se_puede_usar_aqui"));
        paso = motor.next();
      }
      return paso.value;
    },
    // Avanza un generador hasta su próximo yield.
    *siguiente(g, e) {
      if (g.terminado) return { hecho: true };
      if (g.activo) e('ValueError', traducir("curso.el_generador_ya_esta_en_marcha"), 'generator already executing');
      g.activo = true;
      if (g.marco) this.pila.push(g.marco);
      try {
        let entrada;
        for (;;) {
          const paso = g.motor.next(entrada);
          if (paso.done) {
            g.terminado = true;
            return { hecho: true };
          }
          if (paso.value?.producido) return { hecho: false, valor: paso.value.valor };
          entrada = yield paso.value;
        }
      } catch (error) {
        g.terminado = true;
        throw error;
      } finally {
        g.activo = false;
        if (g.marco) this.pila.pop();
      }
    },
    // Devuelve una función que entrega los elementos de uno en uno.
    cursor(valor, e) {
      if (valor?.tipo === 'generador') return () => this.siguiente(valor, e);
      const iterador = V.iterable(valor, e);
      return function* () {
        const { done, value } = iterador.next();
        return { hecho: Boolean(done), valor: value };
      };
    },
    *comprender(n, e) {
      // La primera secuencia se calcula fuera; las variables del for no salen de la comprensión.
      const primera = yield* this.expr(n.clausulas[0].expr, e);
      const locales = new Set(n.clausulas.flatMap(c => c.destino ? nombresDe(c.destino) : []));
      const marco = { valores: new Map(), locales, padre: this.marco, comprension: true };
      const programa = this;
      if (n.clase === 'generador') {
        const motor = this.recorrer(n, 0, primera, function* () {
          yield producir(yield* programa.expr(n.elemento, e));
        }, e);
        return this.crearGenerador('<genexpr>', motor, { marco });
      }
      const salida = n.clase === 'lista' ? [] : n.clase === 'dict' ? V.dict() : V.conjunto([], e);
      this.pila.push(marco);
      try {
        yield* this.recorrer(n, 0, primera, function* () {
          if (n.clase === 'dict') {
            const clave = yield* programa.expr(n.clave, e);
            V.poner(salida, clave, yield* programa.expr(n.valor, e), e);
            return;
          }
          const valor = yield* programa.expr(n.elemento, e);
          if (n.clase === 'conjunto') salida.pares.set(V.clave(valor, e), valor);
          else {
            salida.push(valor);
            V.limite(salida, e);
          }
        }, e);
      } finally { this.pila.pop(); }
      return salida;
    },
    *recorrer(n, k, primera, emitir, e) {
      const clausula = n.clausulas[k];
      if (!clausula) return yield* emitir();
      if (clausula.tipo === 'if') {
        if (V.verdad(yield* this.expr(clausula.expr, e))) yield* this.recorrer(n, k + 1, primera, emitir, e);
        return;
      }
      const siguiente = this.cursor(k ? yield* this.expr(clausula.expr, e) : primera, e);
      for (let r = yield* siguiente(); !r.hecho; r = yield* siguiente()) {
        this.contar(this.linea);
        yield* this.guardar(clausula.destino, r.valor, e);
        yield* this.recorrer(n, k + 1, primera, emitir, e);
      }
    },
    *mapear([f, ...fuentes], _, e) {
      const cursores = fuentes.map(x => this.cursor(x, e));
      const programa = this;
      return this.crearGenerador('map', (function* () {
        for (let v = yield* unoDeCada(cursores); v; v = yield* unoDeCada(cursores)) {
          programa.contar(programa.linea);
          yield producir(yield* programa.invocar(f, v, {}, e));
        }
      })(), { clase: 'map' });
    },
    *filtrar([f, fuente], _, e) {
      const siguiente = this.cursor(fuente, e);
      const programa = this;
      return this.crearGenerador('filter', (function* () {
        for (let r = yield* siguiente(); !r.hecho; r = yield* siguiente()) {
          programa.contar(programa.linea);
          const pasa = f === null ? r.valor : yield* programa.invocar(f, [r.valor], {}, e);
          if (V.verdad(pasa)) yield producir(r.valor);
        }
      })(), { clase: 'filter' });
    },
    *emparejar(fuentes, _, e) {
      const cursores = fuentes.map(x => this.cursor(x, e));
      return this.crearGenerador('zip', (function* () {
        if (!cursores.length) return;
        for (let v = yield* unoDeCada(cursores); v; v = yield* unoDeCada(cursores)) yield producir(V.tupla(v));
      })(), { clase: 'zip' });
    },
    *numerar([fuente, inicio = 0], kw, e) {
      let n = V.entero(kw.start ?? inicio, e);
      const siguiente = this.cursor(fuente, e);
      return this.crearGenerador('enumerate', (function* () {
        for (let r = yield* siguiente(); !r.hecho; r = yield* siguiente()) yield producir(V.tupla([n++, r.valor]));
      })(), { clase: 'enumerate' });
    },
    *invertir([x], _, e) {
      if (!(typeof x === 'string' || Array.isArray(x) || x?.tipo === 'tuple' || x?.tipo === 'range')) {
        e('TypeError', traducir("curso.este_valor_no_se_puede"), "'" + V.nombreTipo(x) + "' object is not reversible");
      }
      const items = I.lista(x, e).reverse();
      return this.crearGenerador('reversed', (function* () {
        for (const item of items) yield producir(item);
      })(), { clase: 'reversed' });
    },
    *pedirSiguiente(args, _, e) {
      const [g] = args;
      if (g?.tipo !== 'generador') {
        e('TypeError', traducir("curso.next_necesita_un_generador"), "'" + V.nombreTipo(g) + "' object is not an iterator");
      }
      const r = yield* this.siguiente(g, e);
      if (!r.hecho) return r.valor;
      if (args.length > 1) return args[1];
      e('StopIteration', traducir("curso.el_generador_no_tiene_mas"), '');
    },
    *hallar(fuente, buscado, e) {
      const siguiente = this.cursor(fuente, e);
      for (let r = yield* siguiente(); !r.hecho; r = yield* siguiente()) {
        this.contar(this.linea);
        if (V.verdad(r.valor) === buscado) return true;
      }
      return false;
    },
    *alguno([fuente], _, e) {
      return yield* this.hallar(fuente, true, e);
    },
    *todos([fuente], _, e) {
      return !(yield* this.hallar(fuente, false, e));
    },
    *elegir(nombre, sentido, args, kw, e) {
      if (kw.key === undefined || kw.key === null) return this.sinClave.get(nombre).fn(args, {}, e);
      const items = I.lista(args.length === 1 ? args[0] : V.tupla(args), e);
      if (!items.length) e('ValueError', traducir("curso.la_secuencia_esta_vacia"), nombre + '() iterable argument is empty');
      let elegido, mejor;
      for (const [i, item] of items.entries()) {
        const clave = yield* this.invocar(kw.key, [item], {}, e);
        if (!i || V.ordenar(clave, mejor, e) * sentido > 0) [elegido, mejor] = [item, clave];
      }
      return elegido;
    },
    *maximo(args, kw, e) {
      return yield* this.elegir('max', 1, args, kw, e);
    },
    *minimo(args, kw, e) {
      return yield* this.elegir('min', -1, args, kw, e);
    }
  };
  if (typeof module !== 'undefined') module.exports = Iteradores;
  else (window.CR ||= {}).PyIteradores = Iteradores;
})();
