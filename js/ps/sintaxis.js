(function (CR) {
'use strict';
// PowerShell simulado: lee el texto y lo convierte en un árbol. Como en PowerShell, hay dos modos:
// el de órdenes (Get-ChildItem -Path C:\Users, con palabras sueltas) y el de expresiones ($a -gt 5).
const PS = CR.PS = CR.PS || {};

class ErrorSintaxis extends Error {
  constructor(clave, pos, datos = {}) { super(clave); this.clave = clave; this.pos = pos; this.datos = datos; }
}
const COMPARACION = /^[ci]?(eq|ne|gt|ge|lt|le|like|notlike|match|notmatch|contains|notcontains|in|notin|replace|split)$|^(join|f|is|isnot|as)$/i;
const LOGICOS = /^(and|or|xor)$/i;
const NO_ADMITIDAS = /^(function|filter|switch|try|trap|do|until|class|workflow|param)$/i;
const FIN_ARGUMENTO = /[\s|;,)}>]/;

class Analizador {
  constructor(texto) { this.t = texto.replace(/\r\n?/g, '\n'); this.i = 0; this.sinComa = 0; }
  get c() { return this.t[this.i]; }
  ver(k) { return this.t[this.i + k]; }
  get final() { return this.i >= this.t.length; }
  error(clave, datos, pos = this.i) { throw new ErrorSintaxis(clave, pos, datos); }
  espacios(saltos = false) {
    for (;;) {
      const c = this.c;
      if (c === ' ' || c === '\t' || (saltos && c === '\n')) this.i++;
      else if (c === '`' && this.ver(1) === '\n') this.i += 2;
      else if (c === '<' && this.ver(1) === '#') {
        const fin = this.t.indexOf('#>', this.i + 2);
        if (fin < 0) this.error('comentario');
        this.i = fin + 2;
      } else if (c === '#') while (!this.final && this.c !== '\n') this.i++;
      else return;
    }
  }
  siguiente() {
    const m = this.t.slice(this.i).match(/^(\S+?)(?=[\s;|)}]|$)/);
    return m ? m[1] : this.c ?? '';
  }
  palabraClave() {
    const m = this.t.slice(this.i).match(/^([A-Za-z]+)(?![\w\-.:\\])/);
    return m ? m[1].toLowerCase() : '';
  }
  esperar(c, clave) {
    if (this.c !== c) this.error(clave, { token: this.siguiente() });
    this.i++;
  }
  programa() { return { tipo: 'bloque', sentencias: this.lista(null), texto: this.t }; }
  lista(cierre) {
    const sentencias = [];
    for (;;) {
      this.espacios(true);
      if (this.c === ';') { this.i++; continue; }
      if (this.final) {
        if (cierre) this.error(cierre === '}' ? 'falta_llave' : 'falta_parentesis');
        return sentencias;
      }
      if (this.c === cierre) return sentencias;
      if (this.c === '}' || this.c === ')') this.error('token_inesperado', { token: this.c });
      sentencias.push(this.sentencia());
      this.espacios();
      if (!this.final && this.c !== ';' && this.c !== '\n' && this.c !== cierre)
        this.error('token_inesperado', { token: this.siguiente() });
    }
  }
  sentencia() {
    const pos = this.i, palabra = this.palabraClave();
    let nodo;
    if (palabra === 'if') nodo = this.si();
    else if (palabra === 'foreach' && /^foreach\s*\(/i.test(this.t.slice(this.i))) nodo = this.paraCada();
    else if (palabra === 'while') nodo = this.mientras();
    else if (['break', 'continue', 'return', 'exit'].includes(palabra)) {
      this.i += palabra.length;
      this.espacios();
      const valor = palabra === 'return' && !this.final && !';\n}'.includes(this.c) ? this.asignacionOTuberia() : null;
      nodo = { tipo: 'salto', palabra, valor };
    } else if (NO_ADMITIDAS.test(palabra)) this.error('no_admitida', { palabra });
    else nodo = this.asignacionOTuberia();
    return Object.assign(nodo, { pos, fin: this.i });
  }
  si() {
    const ramas = [];
    let otro = null;
    this.i += 2;
    ramas.push(this.condicionYBloque('if'));
    for (;;) {
      const guardado = this.i;
      this.espacios(true);
      const p = this.palabraClave();
      if (p === 'elseif') { this.i += 6; ramas.push(this.condicionYBloque('elseif')); }
      else if (p === 'else') { this.i += 4; this.espacios(true); otro = this.bloqueLlaves('else'); return { tipo: 'si', ramas, otro }; }
      else { this.i = guardado; return { tipo: 'si', ramas, otro }; }
    }
  }
  condicionYBloque(palabra) {
    this.espacios(true);
    if (this.c !== '(') this.error('falta_condicion', { palabra });
    this.i++;
    this.espacios(true);
    if (this.c === ')') this.error('falta_expresion_tras', { token: '(' });
    const condicion = this.asignacionOTuberia();
    this.espacios(true);
    this.esperar(')', 'falta_cierre_condicion');
    this.espacios(true);
    return { condicion, cuerpo: this.bloqueLlaves(palabra) };
  }
  bloqueLlaves(palabra) {
    if (this.c !== '{') this.error('falta_bloque', { palabra });
    this.i++;
    const sentencias = this.lista('}');
    this.i++;
    return sentencias;
  }
  paraCada() {
    this.i += 7;
    this.espacios();
    this.i++;
    this.espacios(true);
    if (this.c !== '$') this.error('falta_variable_foreach');
    const variable = this.variable();
    this.espacios(true);
    if (this.palabraClave() !== 'in') this.error('falta_in');
    this.i += 2;
    this.espacios(true);
    const coleccion = this.asignacionOTuberia();
    this.espacios(true);
    this.esperar(')', 'falta_cierre_condicion');
    this.espacios(true);
    return { tipo: 'paraCada', variable: variable.nombre, coleccion, cuerpo: this.bloqueLlaves('foreach') };
  }
  mientras() {
    this.i += 5;
    const { condicion, cuerpo } = this.condicionYBloque('while');
    return { tipo: 'mientras', condicion, cuerpo };
  }
  asignacionOTuberia() {
    const pos = this.i;
    if (this.c === '$' || this.c === '[') {
      try {
        const objetivo = this.unario();
        this.espacios();
        const op = this.t.slice(this.i).match(/^([+\-*/]?=)(?!=)/);
        if (op && ['variable', 'miembro', 'indice', 'conversion'].includes(objetivo.tipo)) {
          this.i += op[1].length;
          this.espacios(true);
          if (this.final || ';\n)}'.includes(this.c)) this.error('falta_valor_asignacion', { op: op[1] });
          return { tipo: 'asignar', objetivo, op: op[1], valor: this.asignacionOTuberia(), pos, fin: this.i };
        }
      } catch (e) {
        if (!(e instanceof ErrorSintaxis) || e.clave === 'falta_valor_asignacion') throw e;
      }
      this.i = pos;
    }
    return this.tuberia();
  }
  tuberia() {
    const pos = this.i, elementos = [this.elemento(true)], redirecciones = [];
    for (;;) {
      this.espacios();
      const r = this.redireccion();
      if (r) { redirecciones.push(r); continue; }
      if (this.c !== '|') break;
      this.i++;
      this.espacios(true);
      if (this.final || ';)}'.includes(this.c)) this.error('falta_elemento_tuberia');
      elementos.push(this.elemento(false));
    }
    return { tipo: 'tuberia', elementos, redirecciones, pos, fin: this.i };
  }
  redireccion() {
    const m = this.t.slice(this.i).match(/^(2>&1|\*?[12]?>>?)/);
    if (!m) return null;
    const pos = this.i;
    this.i += m[1].length;
    if (m[1] === '2>&1') return { flujo: 'unir' };
    this.espacios();
    if (this.final || '|;\n)}'.includes(this.c)) this.error('falta_archivo_redireccion');
    return { flujo: m[1].startsWith('2') ? 2 : 1, anexar: m[1].endsWith('>>'), objetivo: this.argumento(), pos };
  }
  elemento(primero) {
    const c = this.c, pos = this.i;
    const expresion = /[$'"(@0-9[{!]/.test(c) || (c === '-' && /[\d.$(]/.test(this.ver(1) ?? '')) ||
      (c === '.' && /\d/.test(this.ver(1) ?? '')) || (c === '-' && /^-(not|split|join)\b/i.test(this.t.slice(this.i)));
    if (!expresion) return this.comando();
    if (!primero) this.error('expresion_no_primera', {}, pos);
    return { tipo: 'expresion', expr: this.expresion(), pos, fin: this.i };
  }
  comando() {
    const pos = this.i;
    let nombre;
    if (this.c === '&') { this.i++; this.espacios(); nombre = this.argumento(); }
    else nombre = { tipo: 'palabra', texto: this.palabra() };
    const args = [];
    for (;;) {
      this.espacios();
      if (this.final || '|;\n)}'.includes(this.c) || /^(2>&1|\*?[12]?>)/.test(this.t.slice(this.i))) break;
      if (this.c === '-' && /[A-Za-z_?]/.test(this.ver(1) ?? '')) {
        const ini = this.i, n = this.t.slice(this.i + 1).match(/^[\w?]+/)[0];
        this.i += 1 + n.length;
        let valor;
        if (this.c === ':') { this.i++; valor = this.argumento(); }
        args.push({ tipo: 'parametro', nombre: n, valor, pos: ini, fin: this.i });
      } else args.push(this.argumentoConComas());
    }
    return { tipo: 'comando', nombre, args, pos, fin: this.i };
  }
  palabra() {
    const ini = this.i;
    while (!this.final && !/[\s|;)}(]/.test(this.c)) this.i++;
    if (ini === this.i) this.error('token_inesperado', { token: this.c });
    return this.t.slice(ini, this.i);
  }
  argumentoConComas() {
    const pos = this.i, primero = this.argumento(), elementos = [primero];
    for (;;) {
      const guardado = this.i;
      this.espacios();
      if (this.c !== ',') { this.i = guardado; break; }
      this.i++;
      this.espacios(true);
      elementos.push(this.argumento());
    }
    return elementos.length > 1 ? { tipo: 'lista', elementos, pos, fin: this.i } : primero;
  }
  // Un argumento de una orden: una expresión sencilla ($x.Name, "texto", (…)) o una palabra (C:\Users, *.txt).
  argumento() {
    const pos = this.i, c = this.c;
    if ('(@{\'"'.includes(c)) {
      const nodo = this.postfijo();
      return this.final || FIN_ARGUMENTO.test(this.c) ? nodo : this.palabraArgumento(pos, [nodo]);
    }
    return this.palabraArgumento(pos, []);
  }
  palabraArgumento(pos, partes) {
    let texto = '';
    const cerrar = () => { if (texto) partes.push({ texto }); texto = ''; };
    while (!this.final && !FIN_ARGUMENTO.test(this.c) && !(this.c === '(' && !texto && !partes.length)) {
      if (this.c === '$' && /[\w{:(?_]/.test(this.ver(1) ?? '')) {
        cerrar();
        partes.push(this.ver(1) === '(' ? this.subexpresion() : this.postfijoVariable());
      } else if (this.c === '`' && !this.final) { this.i++; texto += this.c ?? ''; this.i++; }
      else if (this.c === '"' || this.c === "'") { cerrar(); partes.push(this.c === '"' ? this.cadenaDoble() : this.cadenaSimple()); }
      else if (this.c === '(' || this.c === '{') break;
      else texto += this.t[this.i++];
    }
    cerrar();
    if (!partes.length) this.error('token_inesperado', { token: this.c });
    if (partes.length === 1 && partes[0].texto !== undefined) return { tipo: 'palabra', texto: partes[0].texto, pos, fin: this.i };
    if (partes.length === 1) return partes[0];
    return { tipo: 'expandible', partes: partes.map(p => p.texto !== undefined ? p : { expr: p }), pos, fin: this.i };
  }
  postfijoVariable() {
    let nodo = this.variable();
    while (this.c === '.' && /[A-Za-z_]/.test(this.ver(1) ?? '')) nodo = this.miembro(nodo);
    return nodo;
  }
  // --- Expresiones, de menos a más precedencia.
  expresion() { return this.logico(); }
  operadorNombre(re) {
    const guardado = this.i;
    this.espacios();
    const m = this.c === '-' && this.t.slice(this.i + 1).match(/^[A-Za-z]+/);
    if (m && re.test(m[0]) && !/\w/.test(this.t[this.i + 1 + m[0].length] ?? '')) {
      this.i += 1 + m[0].length;
      return m[0].toLowerCase();
    }
    this.i = guardado;
    return null;
  }
  logico() {
    let izq = this.comparacion();
    for (let op; (op = this.operadorNombre(LOGICOS));) {
      this.espacios(true);
      izq = { tipo: 'logico', op, izq, der: this.comparacion() };
    }
    return izq;
  }
  comparacion() {
    let izq = this.aditivo();
    for (let op; (op = this.operadorNombre(COMPARACION));) {
      this.espacios(true);
      izq = { tipo: 'binario', op, izq, der: this.aditivo(), pos: izq.pos };
    }
    return izq;
  }
  aditivo() {
    let izq = this.multiplicativo();
    for (;;) {
      const guardado = this.i;
      this.espacios();
      const c = this.c;
      if (c === '+' || (c === '-' && !/[A-Za-z]/.test(this.ver(1) ?? ''))) {
        this.i++;
        this.espacios(true);
        izq = { tipo: 'binario', op: c, izq, der: this.multiplicativo() };
      } else { this.i = guardado; return izq; }
    }
  }
  multiplicativo() {
    let izq = this.coma();
    for (;;) {
      const guardado = this.i;
      this.espacios();
      const c = this.c;
      if ('*/%'.includes(c) && c && this.ver(1) !== '=') {
        this.i++;
        this.espacios(true);
        izq = { tipo: 'binario', op: c, izq, der: this.coma() };
      } else { this.i = guardado; return izq; }
    }
  }
  coma() {
    const primero = this.rango();
    if (this.sinComa) return primero;
    const elementos = [primero];
    for (;;) {
      const guardado = this.i;
      this.espacios();
      if (this.c !== ',') { this.i = guardado; break; }
      this.i++;
      this.espacios(true);
      elementos.push(this.rango());
    }
    return elementos.length > 1 ? { tipo: 'listaValores', elementos } : primero;
  }
  rango() {
    const izq = this.unario();
    if (this.t.startsWith('..', this.i)) {
      this.i += 2;
      return { tipo: 'rango', izq, der: this.unario() };
    }
    return izq;
  }
  unario() {
    this.espacios();
    const c = this.c, pos = this.i;
    if (c === '!') { this.i++; return { tipo: 'no', expr: this.unario() }; }
    if (c === '-' || c === '+') {
      const m = this.t.slice(this.i + 1).match(/^[A-Za-z]+/);
      if (c === '-' && m && /^not$/i.test(m[0])) { this.i += 4; return { tipo: 'no', expr: this.unario() }; }
      if (c === '-' && m && /^(split|join)$/i.test(m[0])) {
        this.i += 1 + m[0].length;
        return { tipo: 'binario', op: m[0].toLowerCase(), izq: this.unario(), der: m[0].toLowerCase() === 'join' ? '' : '\\s+', unarioTexto: true };
      }
      if (!m) { this.i++; const expr = this.unario(); return c === '-' ? { tipo: 'negativo', expr, pos } : expr; }
    }
    if (c === '[') {
      const nombre = this.literalTipo();
      if (this.t.startsWith('::', this.i)) return this.cadenaPostfija({ tipo: 'tipo', nombre, pos });
      const guardado = this.i;
      this.espacios();
      if (!this.final && /[$'"(@0-9[\-]/.test(this.c)) return { tipo: 'conversion', a: nombre, expr: this.unario(), pos };
      this.i = guardado;
      return { tipo: 'tipo', nombre, pos };
    }
    return this.postfijo();
  }
  literalTipo() {
    const m = this.t.slice(this.i).match(/^\[\s*([\w.]+(?:\[\])?)\s*\]/);
    if (!m) this.error('tipo_mal_escrito');
    this.i += m[0].length;
    return m[1];
  }
  postfijo() { return this.cadenaPostfija(this.primario()); }
  cadenaPostfija(nodo) {
    for (;;) {
      if (this.c === '.' && this.ver(1) !== '.' && /[A-Za-z_'"$]/.test(this.ver(1) ?? '')) nodo = this.miembro(nodo);
      else if (this.t.startsWith('::', this.i)) { this.i++; nodo = { ...this.miembro(nodo), estatico: true }; }
      else if (this.c === '[') {
        this.i++;
        this.espacios(true);
        const indice = this.expresion();
        this.espacios(true);
        this.esperar(']', 'falta_corchete');
        nodo = { tipo: 'indice', objeto: nodo, indice };
      } else return nodo;
    }
  }
  miembro(objeto) {
    this.i++;
    let nombre;
    if (this.c === '"' || this.c === "'") nombre = this.c === '"' ? this.cadenaDoble() : this.cadenaSimple();
    else if (this.c === '$') nombre = this.variable();
    else nombre = { tipo: 'palabra', texto: this.t.slice(this.i).match(/^\w+/)[0] };
    if (nombre.tipo === 'palabra') this.i += nombre.texto.length;
    if (this.c !== '(') return { tipo: 'miembro', objeto, nombre };
    this.i++;
    const args = [];
    this.sinComa++;
    this.espacios(true);
    while (this.c !== ')') {
      if (this.final) this.error('falta_parentesis');
      args.push(this.expresion());
      this.espacios(true);
      if (this.c === ',') { this.i++; this.espacios(true); }
      else if (this.c !== ')') this.error('token_inesperado', { token: this.siguiente() });
    }
    this.sinComa--;
    this.i++;
    return { tipo: 'metodo', objeto, nombre, args };
  }
  primario() {
    this.espacios();
    const c = this.c, pos = this.i;
    if (c === '$') return this.ver(1) === '(' ? this.subexpresion() : this.variable();
    if (c === '@') {
      if (this.ver(1) === '(') {
        this.i += 2;
        const sentencias = this.conComas(() => this.lista(')'));
        this.i++;
        return { tipo: 'arreglo', sentencias, pos };
      }
      if (this.ver(1) === '{') return this.tablaLiteral();
      if (this.ver(1) === '"' || this.ver(1) === "'") return this.cadenaAqui();
      this.error('token_inesperado', { token: '@' });
    }
    if (c === '(') {
      this.i++;
      this.espacios(true);
      if (this.c === ')') this.error('falta_expresion_tras', { token: '(' });
      const tuberia = this.conComas(() => this.asignacionOTuberia());
      this.espacios(true);
      this.esperar(')', 'falta_parentesis');
      return { tipo: 'parentesis', tuberia, pos };
    }
    if (c === '{') return this.bloqueScript();
    if (c === '"') return this.cadenaDoble();
    if (c === "'") return this.cadenaSimple();
    const n = this.t.slice(this.i).match(/^(0x[0-9a-f]+|(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(kb|mb|gb|tb)?(?![\w.]|\.\d)/i);
    if (n && !(n[0].endsWith('.') && this.t[this.i + n[0].length] === '.')) {
      this.i += n[0].length;
      return { tipo: 'numero', valor: PS.Valores.intentaNumero(n[0]), pos };
    }
    if (/^\d+\.\.|^\d+(?=\.\.)/.test(this.t.slice(this.i))) {
      const d = this.t.slice(this.i).match(/^\d+/)[0];
      this.i += d.length;
      return { tipo: 'numero', valor: Number(d), pos };
    }
    if (this.final) this.error('falta_expresion');
    this.error('token_inesperado', { token: this.siguiente() });
  }
  conComas(leer) {
    const previo = this.sinComa;
    this.sinComa = 0;
    try { return leer(); } finally { this.sinComa = previo; }
  }
  subexpresion() {
    const pos = this.i;
    this.i += 2;
    const sentencias = this.conComas(() => this.lista(')'));
    this.i++;
    return { tipo: 'subexpresion', sentencias, pos };
  }
  variable() {
    const pos = this.i;
    this.i++;
    let nombre;
    if (this.c === '{') {
      const fin = this.t.indexOf('}', this.i);
      if (fin < 0) this.error('falta_llave');
      nombre = this.t.slice(this.i + 1, fin);
      this.i = fin + 1;
    } else {
      const m = this.t.slice(this.i).match(/^(?:[A-Za-z]+:(?=[\w]))?(?:\w+|[_?^$])/);
      if (!m) return { tipo: 'expandible', partes: [{ texto: '$' }], pos };
      nombre = m[0];
      this.i += m[0].length;
    }
    return { tipo: 'variable', nombre, pos, fin: this.i };
  }
  tablaLiteral() {
    const pos = this.i;
    this.i += 2;
    const entradas = [];
    this.conComas(() => {
      for (;;) {
        this.espacios(true);
        while (this.c === ';') { this.i++; this.espacios(true); }
        if (this.c === '}') { this.i++; return; }
        if (this.final) this.error('falta_llave_tabla');
        const clave = this.c === '"' || this.c === "'" ? (this.c === '"' ? this.cadenaDoble() : this.cadenaSimple()) :
          { tipo: 'palabra', texto: this.claveTabla() };
        this.espacios();
        this.esperar('=', 'falta_igual_tabla');
        this.espacios(true);
        entradas.push({ clave, valor: this.sentencia() });
        this.espacios();
        if (!this.final && !';\n}'.includes(this.c)) this.error('falta_separador_tabla');
      }
    });
    return { tipo: 'tabla', entradas, pos };
  }
  claveTabla() {
    const m = this.t.slice(this.i).match(/^[\w-]+/);
    if (!m) this.error('falta_clave_tabla');
    this.i += m[0].length;
    return m[0];
  }
  bloqueScript() {
    const pos = this.i;
    this.i++;
    const sentencias = this.conComas(() => this.lista('}'));
    this.i++;
    return { tipo: 'bloqueScript', sentencias, texto: this.t.slice(pos + 1, this.i - 1), pos };
  }
  cadenaSimple() {
    const pos = this.i;
    let texto = '';
    this.i++;
    for (;;) {
      if (this.final) this.error('cadena_sin_cerrar', { comilla: "'" }, pos);
      if (this.c === "'") {
        if (this.ver(1) === "'") { texto += "'"; this.i += 2; continue; }
        this.i++;
        return { tipo: 'cadena', valor: texto, pos };
      }
      texto += this.t[this.i++];
    }
  }
  cadenaDoble() {
    const pos = this.i, partes = [];
    let texto = '';
    this.i++;
    for (;;) {
      if (this.final) this.error('cadena_sin_cerrar', { comilla: '"' }, pos);
      const c = this.c;
      if (c === '"') {
        if (this.ver(1) === '"') { texto += '"'; this.i += 2; continue; }
        this.i++;
        break;
      }
      if (c === '`') { texto += escapeTilde(this.ver(1)); this.i += 2; continue; }
      if (c === '$' && /[\w{:(?_]/.test(this.ver(1) ?? '')) {
        if (texto) partes.push({ texto });
        texto = '';
        partes.push({ expr: this.ver(1) === '(' ? this.subexpresion() : this.variable() });
        continue;
      }
      texto += c;
      this.i++;
    }
    if (texto || !partes.length) partes.push({ texto });
    return partes.every(p => p.texto !== undefined) ? { tipo: 'cadena', valor: partes.map(p => p.texto).join(''), pos } :
      { tipo: 'expandible', partes, pos };
  }
  cadenaAqui() {
    const pos = this.i, comilla = this.ver(1);
    const fin = this.t.indexOf('\n' + comilla + '@', this.i);
    if (!/^@["']\s*\n/.test(this.t.slice(this.i)) || fin < 0) this.error('cadena_aqui', {}, pos);
    const cuerpo = this.t.slice(this.t.indexOf('\n', this.i) + 1, fin);
    this.i = fin + 3;
    if (comilla === "'") return { tipo: 'cadena', valor: cuerpo, pos };
    const interior = new Analizador('"' + cuerpo.replace(/"/g, '""') + '"');
    return interior.cadenaDoble();
  }
}
function escapeTilde(c) {
  return { n: '\n', t: '\t', r: '', 0: '\0', a: '\x07', e: '\x1b' }[c] ?? c ?? '';
}
function analizar(texto) { return new Analizador(texto).programa(); }

PS.Sintaxis = { analizar, ErrorSintaxis };
if (typeof module !== 'undefined') { require('./valores'); module.exports = PS.Sintaxis; }
})(globalThis.CR = globalThis.CR || {});
