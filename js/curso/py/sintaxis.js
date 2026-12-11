(function () {
  'use strict';
  const traducir = typeof module !== 'undefined' ? require('../../comun/idioma').t : globalThis.CR.t;
  const { fallo, palabra, numero, tokens, leer } = typeof module !== 'undefined' ? require('./lexico') : window.CR.PyLexico;
  const reservada = /^(if|elif|else|and|or|not|in|while|for|break|continue|return|def|pass|True|False|None|as|assert|async|await|class|del|except|finally|from|global|import|is|lambda|nonlocal|raise|try|with|yield)$/;

  // Las comparaciones valen 4. Por encima van |, ^, &, las sumas, los productos y las potencias.
  const precedencia = { or: 1, and: 2, '==': 4, '!=': 4, '<': 4, '>': 4, '<=': 4, '>=': 4, in: 4,
    'not in': 4, is: 4, 'is not': 4, '|': 5, '^': 6, '&': 7, '+': 8, '-': 8, '*': 9, '/': 9, '//': 9, '%': 9, '**': 11 };
  const dobles = { not: 'in', is: 'not' };
  const SIGNO = 10;
  const nodo = (tipo, partes = {}) => ({ tipo, ...partes });
  const decodificar = s => s.replace(/\\([nt\\'"])/g, (_, c) => ({ n: '\n', t: '\t' })[c] || c);
  class Expresiones {
    constructor(texto, linea, columna) {
      this.tokens = Array.isArray(texto) ? texto : tokens(texto, linea, columna);
      this.i = 0;
      this.linea = linea;
    }
    ver() { return this.tokens[this.i].valor; }
    tomar() { return this.tokens[this.i++]; }
    aceptar(s) { return this.ver() === s && Boolean(this.tomar()); }
    error(mensaje, original = 'invalid syntax') {
      fallo('SyntaxError', this.tokens[this.i]?.linea ?? this.linea, mensaje, original);
    }
    pedir(s) {
      if (!this.aceptar(s)) this.error(traducir("curso.se_esperaba") + s + '».', s === ':' ? "expected ':'" : 'invalid syntax');
    }
    nombre() {
      const s = this.ver();
      if (!palabra.test(s) || reservada.test(s)) this.error(traducir("curso.se_esperaba_un_nombre"));
      return this.tomar().valor;
    }
    items(fin, leer) {
      const items = [];
      while (this.ver() !== fin) {
        items.push(leer());
        if (!this.aceptar(',')) break;
      }
      this.pedir(fin);
      return items;
    }
    literal(token) {
      const { contenido, partes: fragmentos } = token.cita;
      if (!fragmentos) return nodo('texto', { valor: decodificar(contenido) });
      const partes = fragmentos.map(p => {
        if (typeof p === 'string') return decodificar(p);
        const parser = new Expresiones(p.expresion, token.linea);
        const expr = parser.expr();
        parser.pedir('');
        return expr;
      });
      return nodo('fstring', { partes });
    }
    inicial() {
      const t = this.tomar();
      const s = t.valor;
      if (t.cita) return this.literal(t);
      if (numero.test(s)) {
        const flotante = /[.eE]/.test(s);
        if (!flotante && /^0+[^0]/.test(s)) this.error(traducir("curso.los_enteros_decimales_no_empiezan"));
        return nodo(flotante ? 'float' : 'int', { valor: flotante ? Number(s) : s });
      }
      if (s === 'True' || s === 'False' || s === 'None') return nodo('constante', { valor: { True: true, False: false, None: null }[s] });
      if (s === '(') return this.parentesis();
      if (s === '[') return this.corchetes();
      if (s === '{') return this.llaves();
      if (s === 'lambda') {
        const params = this.parametros(':');
        return nodo('lambda', { params, cuerpo: this.expr() });
      }
      if (['+', '-', 'not'].includes(s)) return nodo('unario', { op: s, expr: this.expr(s === 'not' ? 4 : SIGNO) });
      if (palabra.test(s) && !reservada.test(s)) return nodo('nombre', { nombre: s });
      this.error(traducir("curso.se_esperaba_una_expresion"));
    }
    // Lo que sigue a un «for» dentro de (), [] o {}.
    comprension(clase, partes) {
      const clausulas = [];
      while (this.ver() === 'for' || clausulas.length && this.ver() === 'if') {
        if (this.tomar().valor === 'if') clausulas.push({ tipo: 'if', expr: this.expr(1) });
        else {
          const destino = this.secuencia(['in'], () => this.expr(5));
          if (!asignable(destino)) this.error(traducir("curso.no_puedes_asignar_un_valor"));
          this.pedir('in');
          clausulas.push({ tipo: 'for', destino, expr: this.expr(1) });
        }
      }
      return nodo('comprension', { clase, ...partes, clausulas });
    }
    cerrar(fin, expr) {
      this.pedir(fin);
      return expr;
    }
    parentesis() {
      if (this.aceptar(')')) return nodo('tupla', { items: [] });
      const primero = this.expr();
      if (this.ver() === 'for') return this.cerrar(')', this.comprension('generador', { elemento: primero }));
      let leido = false;
      return this.cerrar(')', this.secuencia([')'], () => {
        if (leido) return this.expr();
        leido = true;
        return primero;
      }));
    }
    resto(primero, fin, leer) {
      if (!this.aceptar(',')) return this.cerrar(fin, [primero]);
      return [primero, ...this.items(fin, leer)];
    }
    corchetes() {
      if (this.aceptar(']')) return nodo('lista', { items: [] });
      const primero = this.expr();
      if (this.ver() === 'for') return this.cerrar(']', this.comprension('lista', { elemento: primero }));
      return nodo('lista', { items: this.resto(primero, ']', () => this.expr()) });
    }
    llaves() {
      if (this.aceptar('}')) return nodo('dict', { items: [] });
      const primero = this.expr();
      if (!this.aceptar(':')) {
        if (this.ver() === 'for') return this.cerrar('}', this.comprension('conjunto', { elemento: primero }));
        return nodo('conjunto', { items: this.resto(primero, '}', () => this.expr()) });
      }
      const par = { clave: primero, valor: this.expr() };
      if (this.ver() === 'for') return this.cerrar('}', this.comprension('dict', par));
      return nodo('dict', { items: this.resto(par, '}', () => {
        const clave = this.expr();
        this.pedir(':');
        return { clave, valor: this.expr() };
      }) });
    }
    parametros(fin) {
      const params = this.items(fin, () => {
        const estrellas = this.aceptar('**') ? 'doble' : this.aceptar('*') ? 'estrella' : null;
        const nombre = this.nombre();
        if (estrellas) return { nombre, defecto: null, [estrellas]: true };
        return { nombre, defecto: this.aceptar('=') ? this.expr() : null };
      });
      const corte = params.findIndex(p => p.estrella || p.doble);
      const antes = corte < 0 ? params : params.slice(0, corte);
      if (new Set(params.map(p => p.nombre)).size !== params.length ||
          antes.some((p, i) => !p.defecto && antes.slice(0, i).some(previo => previo.defecto)) ||
          params.filter(p => p.estrella).length > 1 || params.some((p, i) => p.doble && i !== params.length - 1)) {
        this.error(traducir("curso.revisa_los_nombres_y_el"));
      }
      return params;
    }
    argumento() {
      if (this.aceptar('*')) return { estrella: true, valor: this.expr() };
      if (this.aceptar('**')) return { doble: true, valor: this.expr() };
      if (this.tokens[this.i + 1]?.valor !== '=') {
        const valor = this.expr();
        return { valor: this.ver() === 'for' ? this.comprension('generador', { elemento: valor }) : valor };
      }
      const nombre = this.nombre();
      this.pedir('=');
      return { nombre, valor: this.expr() };
    }
    postfijo(base) {
      if (this.aceptar('.')) return nodo('atributo', { base, nombre: this.nombre() });
      if (this.aceptar('(')) return nodo('llamada', { base, args: this.items(')', () => this.argumento()) });
      this.pedir('[');
      const inicio = this.ver() === ':' ? null : this.expr();
      const corte = this.aceptar(':');
      const fin = corte && ![']', ':'].includes(this.ver()) ? this.expr() : null;
      const paso = corte && this.aceptar(':') && this.ver() !== ']' ? this.expr() : null;
      this.pedir(']');
      return nodo(corte ? 'corte' : 'indice', { base, inicio, fin, paso });
    }
    secuencia(limites, leer = () => this.expr()) {
      const primero = leer();
      if (!this.aceptar(',')) return primero;
      const items = [primero];
      while (!limites.includes(this.ver())) {
        items.push(leer());
        if (!this.aceptar(',')) break;
      }
      return nodo('tupla', { items });
    }
    // Sin mínimo es una expresión completa y admite «a if condición else b».
    expr(minimo = 0) {
      const valor = this.operaciones(minimo || 1);
      if (minimo || !this.aceptar('if')) return valor;
      const condicion = this.expr(1);
      this.pedir('else');
      return nodo('ternario', { condicion, si: valor, no: this.expr() });
    }
    operaciones(minimo) {
      let izq = this.inicial();
      let comparacion = null;
      while (['.', '(', '['].includes(this.ver())) izq = this.postfijo(izq);
      for (;;) {
        const seguido = this.tokens[this.i + 1]?.valor;
        const doble = Object.hasOwn(dobles, this.ver()) && dobles[this.ver()] === seguido;
        const op = doble ? this.ver() + ' ' + seguido : this.ver();
        const nivel = Object.hasOwn(precedencia, op) ? precedencia[op] : 0;
        if (!nivel || nivel < minimo) return izq;
        this.tomar();
        if (doble) this.tomar();
        const der = this.expr(op === '**' ? nivel : nivel + 1);
        if (nivel === 4) {
          if (!comparacion) comparacion = izq = nodo('comparacion', { izq, pares: [] });
          comparacion.pares.push({ op, der });
        } else {
          comparacion = null;
          izq = nodo('binario', { izq, op, der });
        }
      }
    }
  }

  function sencilla(p, contexto) {
    const tipo = p.ver();
    if (['pass', 'return', 'break', 'continue'].includes(tipo)) {
      p.tomar();
      if (tipo === 'return' && !contexto.funcion) p.error(traducir("curso.return_debe_estar_dentro_de"));
      if (['break', 'continue'].includes(tipo) && !contexto.bucle) p.error(tipo + traducir("curso.debe_estar_dentro_de_un"));
      return nodo(tipo, { expr: tipo === 'return' && p.ver() ? p.secuencia(['']) : null });
    }
    if (tipo === 'import' || tipo === 'from') return importar(p);
    if (tipo === 'yield') {
      p.tomar();
      if (!contexto.funcion) p.error(traducir("curso.yield_debe_estar_dentro_de"), "'yield' outside function");
      return nodo('yield', { expr: p.ver() ? p.secuencia(['']) : null });
    }
    if (tipo === 'raise' || tipo === 'del') {
      p.tomar();
      return nodo(tipo, { expr: p.ver() ? p.expr() : null });
    }
    const destino = p.secuencia(['=', '']);
    const op = p.ver();
    if (!['=', '+=', '-=', '*=', '/='].includes(op)) return nodo('expr', { expr: destino });
    if (!asignable(destino) || (op !== '=' && destino.tipo === 'tupla')) p.error(traducir("curso.no_puedes_asignar_un_valor"));
    p.tomar();
    return nodo('asigna', { destino, op, expr: p.secuencia(['']) });
  }
  function asignable(n) {
    return ['nombre', 'indice', 'atributo'].includes(n.tipo) || (n.tipo === 'tupla' && n.items.every(asignable));
  }
  function importar(p) {
    const desde = p.tomar().valor === 'from' ? p.nombre() : null;
    if (desde) p.pedir('import');
    const nombres = p.items('', () => {
      const nombre = p.nombre();
      return { nombre, alias: p.aceptar('as') ? p.nombre() : nombre };
    });
    // El lector de líneas deja un único token de fin.
    p.i--;
    return nodo('import', { desde, nombres });
  }
  function cabecera(p, tipo) {
    if (tipo === 'for') {
      const destino = p.secuencia(['in'], () => p.expr(5));
      if (!asignable(destino)) p.error(traducir("curso.no_puedes_asignar_un_valor"));
      p.pedir('in');
      return { destino, expr: p.secuencia([':']) };
    }
    if (tipo === 'def') {
      const nombre = p.nombre();
      p.pedir('(');
      return { nombre, params: p.parametros(')') };
    }
    if (tipo === 'class') {
      const nombre = p.nombre();
      let base = null;
      if (p.aceptar('(')) {
        if (p.ver() !== ')') base = p.expr();
        p.pedir(')');
      }
      return { nombre, base };
    }
    if (tipo === 'except') {
      const expr = p.ver() === ':' ? null : p.expr();
      return { expr, nombre: p.aceptar('as') ? p.nombre() : null };
    }
    return ['else', 'try', 'finally'].includes(tipo) ? {} : { expr: p.expr() };
  }
  function analizar(codigo) {
    const lineas = leer(codigo);
    let i = 0;
    function instruccion(contexto) {
      const { partes: tokens, linea } = lineas[i++];
      const p = new Expresiones(tokens, linea);
      const tipo = p.ver();
      if (tipo === '@') return decorada(p, linea, contexto);
      if (!['if', 'elif', 'else', 'for', 'while', 'def', 'class', 'try', 'except', 'finally'].includes(tipo)) {
        const s = sencilla(p, contexto);
        p.pedir('');
        return { ...s, linea };
      }
      p.tomar();
      const partes = cabecera(p, tipo);
      p.pedir(':');
      const dentro = tipo === 'def' ? { funcion: true, bucle: false } : tipo === 'class' ? { funcion: false, bucle: false } :
        { ...contexto, bucle: contexto.bucle || tipo === 'for' || tipo === 'while' };
      let cuerpo;
      if (p.ver()) {
        cuerpo = [{ ...sencilla(p, dentro), linea }];
        p.pedir('');
      } else {
        if (lineas[i]?.tipo !== 'INDENT') fallo('IndentationError', lineas[i]?.linea ?? linea, traducir("curso.esperaba_una_linea_con_sangria"));
        i++;
        cuerpo = bloque(dentro);
        i++;
      }
      return nodo(tipo, { linea, cuerpo, ...partes });
    }
    // «@decorador» se guarda junto a la función o clase que viene debajo.
    function decorada(p, linea, contexto) {
      p.tomar();
      const decorador = p.expr();
      p.pedir('');
      const s = lineas[i] && !['INDENT', 'DEDENT'].includes(lineas[i].tipo) ? instruccion(contexto) : null;
      if (!['def', 'class'].includes(s?.tipo)) fallo('SyntaxError', s?.linea ?? linea, traducir("curso.despues_del_decorador_va"), 'invalid syntax');
      return { ...s, decoradores: [decorador, ...(s.decoradores || [])] };
    }
    function bloque(contexto) {
      const partes = [];
      while (lineas[i] && lineas[i].tipo !== 'DEDENT') {
        if (lineas[i].tipo === 'INDENT') fallo('IndentationError', lineas[i].linea, traducir("curso.esta_sangria_no_coincide_con"));
        const s = instruccion(contexto);
        if (['elif', 'else', 'except', 'finally'].includes(s.tipo)) {
          agregarRama(partes.at(-1), s);
        } else {
          if (['if', 'try'].includes(s.tipo)) s.ramas = [];
          partes.push(s);
        }
      }
      for (const s of partes) if (s.tipo === 'try' && !s.ramas.length) fallo('SyntaxError', s.linea, traducir("curso.falta_except_o_finally"));
      return partes;
    }
    return bloque({});
  }
  function agregarRama(previo, rama) {
    const ultima = previo?.ramas?.at(-1);
    const permitida = previo?.tipo === 'if' && ['elif', 'else'].includes(rama.tipo) && ultima?.tipo !== 'else' ||
      previo?.tipo === 'try' && ultima?.tipo !== 'finally' && (
        rama.tipo === 'finally' || rama.tipo === 'else' && ultima?.tipo === 'except' ||
        rama.tipo === 'except' && (!ultima || ultima.tipo === 'except' && ultima.expr));
    if (!permitida) fallo('SyntaxError', rama.linea, traducir("curso.esta_rama_no_corresponde_al"));
    previo.ramas.push(rama);
  }
  const Sintaxis = { analizar, fallo };
  if (typeof module !== 'undefined') module.exports = Sintaxis;
  else (window.CR ||= {}).PySintaxis = Sintaxis;
})();
