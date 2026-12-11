// Clases y objetos. Son métodos del intérprete: interprete.js los añade a su clase.
(function () {
  'use strict';
  const traducir = typeof module !== 'undefined' ? require('../../comun/idioma').t : globalThis.CR.t;
  const [V, I] = typeof module !== 'undefined' ? [require('./valores'), require('./integradas')] :
    [window.CR.PyValores, window.CR.PyIntegradas];
  const tiposBasicos = ['int', 'float', 'str', 'bool', 'list', 'dict', 'tuple', 'set'];

  function buscar(clase, nombre) {
    for (let c = clase; c; c = c.base) if (c.attrs.has(nombre)) return { valor: c.attrs.get(nombre) };
    return null;
  }
  const miembros = clase => clase ? [...clase.attrs.keys(), ...miembros(clase.base)] : [];
  // Una función guardada en la clase recibe el objeto como primer argumento.
  const ligar = (valor, sujeto) => valor?.tipo === 'funcion' ? { tipo: 'metodo', funcion: valor, sujeto } : valor;

  function sinAtributo(quien, nombre, conocidos, e) {
    return e('AttributeError', traducir("curso.este_objeto_no_tiene") + nombre + '».' + I.cercana(nombre, new Set(conocidos)),
      quien + " has no attribute '" + nombre + "'");
  }

  function esInstancia(x, tipo, e) {
    if (tipo?.tipo === 'tuple') return tipo.items.some(t => esInstancia(x, t, e));
    if (tipo?.propia) {
      for (let c = x?.tipo === 'objeto' ? x.clase : null; c; c = c.base) if (c === tipo) return true;
      return false;
    }
    if (!tiposBasicos.includes(tipo?.nombre)) {
      e('TypeError', traducir("curso.isinstance_necesita_un_tipo"), 'isinstance() arg 2 must be a type, a tuple of types, or a union');
    }
    return V.tipo(x) === tipo.nombre || tipo.nombre === 'int' && V.tipo(x) === 'bool';
  }

  const Objetos = {
    // El ámbito que recuerda una función: las clases no cuentan, igual que en Python.
    ambito() {
      let marco = this.marco;
      while (marco.esClase) marco = marco.exterior;
      return marco === this.pila[0] ? null : marco;
    },
    *definirClase(s, e) {
      const base = s.base ? yield* this.expr(s.base, e) : null;
      if (base && !base.propia) e('TypeError', traducir("curso.solo_puedes_heredar_de"));
      const marco = { valores: new Map(), locales: new Set(), etiqueta: s.nombre, esClase: true,
        exterior: this.marco, padre: this.ambito() };
      this.pila.push(marco);
      try { yield* this.bloque(s.cuerpo); }
      finally { this.pila.pop(); }
      const clase = { tipo: 'clase', propia: true, nombre: s.nombre, base, attrs: marco.valores };
      for (const valor of clase.attrs.values()) {
        if (valor?.tipo === 'funcion') Object.assign(valor, { clase, cualificado: s.nombre + '.' + valor.nombre });
      }
      return clase;
    },
    *instanciar(clase, args, kw, e) {
      const objeto = { tipo: 'objeto', clase, attrs: new Map(), numero: ++this.objetos };
      objeto.representar = modo => this.textoDe(objeto, modo);
      const inicio = buscar(clase, '__init__');
      if (inicio) {
        const devuelto = yield* this.invocar(ligar(inicio.valor, objeto), args, kw, e);
        if (devuelto !== null) e('TypeError', traducir("curso.init_no_devuelve_nada"), '__init__() should return None');
      } else if (args.length || Object.keys(kw).length) {
        e('TypeError', clase.nombre + traducir("curso.no_recibe_argumentos"), clase.nombre + '() takes no arguments');
      }
      return objeto;
    },
    miembro(base, nombre, e) {
      if (base?.tipo === 'objeto') {
        if (base.attrs.has(nombre)) return base.attrs.get(nombre);
        const hallado = buscar(base.clase, nombre);
        if (hallado) return ligar(hallado.valor, base);
        return sinAtributo("'" + base.clase.nombre + "' object", nombre, [...base.attrs.keys(), ...miembros(base.clase)], e);
      }
      if (base?.propia) {
        const hallado = buscar(base, nombre);
        if (hallado) return hallado.valor;
        if (nombre === '__name__') return base.nombre;
        return sinAtributo("type object '" + base.nombre + "'", nombre, miembros(base), e);
      }
      if (base?.tipo === 'super') {
        const hallado = buscar(base.clase, nombre);
        if (hallado) return ligar(hallado.valor, base.sujeto);
        if (nombre === '__init__') return { tipo: 'integrada', nombre, fn: () => null };
        return sinAtributo("'super' object", nombre, miembros(base.clase), e);
      }
      if (nombre === '__name__' && ['clase', 'funcion', 'integrada'].includes(base?.tipo)) return base.nombre;
      return I.metodo(base, nombre, e);
    },
    // Para escribir en «objeto.nombre».
    *atributoDe(n, e) {
      const base = yield* this.expr(n.base, e);
      if (base?.tipo !== 'objeto' && !base?.propia) e('AttributeError', traducir("curso.solo_los_objetos_guardan"));
      return { leer: () => this.miembro(base, n.nombre, e), poner: v => { base.attrs.set(n.nombre, v); } };
    },
    textoDe(objeto, modo) {
      const e = (tipo, mensaje, original) => this.error(tipo, this.linea, mensaje, original);
      // El panel de variables enseña los datos sin ejecutar código del jugador.
      if (this.mirando) {
        return objeto.clase.nombre + '(' + [...objeto.attrs].map(([k, v]) => k + '=' + V.repr(v)).join(', ') + ')';
      }
      for (const nombre of modo === 'str' ? ['__str__', '__repr__'] : ['__repr__']) {
        const hallado = buscar(objeto.clase, nombre);
        if (!hallado) continue;
        const texto = this.inmediato(this.invocar(ligar(hallado.valor, objeto), [], {}, e), e);
        if (typeof texto !== 'string') {
          e('TypeError', nombre + traducir("curso.debe_devolver_un_texto"), nombre + ' returned non-string (type ' + V.nombreTipo(texto) + ')');
        }
        return texto;
      }
      return '<__main__.' + objeto.clase.nombre + ' object at 0x' + objeto.numero.toString(16).padStart(8, '0') + '>';
    },
    *comprobarTipo([x, tipo], _, e) {
      return esInstancia(x, tipo, e);
    },
    *superior(_, __, e) {
      let marco = this.marco;
      while (marco.comprension) marco = marco.padre;
      const { metodo } = marco;
      if (!metodo) e('RuntimeError', traducir("curso.super_solo_dentro_de_un"), 'super(): no arguments');
      return { tipo: 'super', clase: metodo.clase.base, sujeto: metodo.sujeto };
    }
  };
  if (typeof module !== 'undefined') module.exports = Objetos;
  else (window.CR ||= {}).PyObjetos = Objetos;
})();
