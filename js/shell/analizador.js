(function (CR) {
'use strict';
const traducir = typeof module !== 'undefined' ? require('../comun/idioma').t : globalThis.CR.t;
const Shell = CR.Shell = CR.Shell || {};
const Lexico = typeof module !== 'undefined' ? require('./lexico') : Shell.Lexico;
const redirecciones = ['<', '>', '>>', '2>', '2>>', '<<', '<<<'];
// >&2 y 2>&1 no llevan destino: copian un descriptor en otro.
const copias = ['>&2', '1>&2', '2>&1'];
const separadores = [';', '&&', '||'];
// Parte una palabra con forma nombre=valor, nombre+=valor o nombre[clave]=valor.
// Con prefijo vacío sirve para los elementos [clave]=valor de un array.
function asignacion(partes, nombreObligatorio = true) {
  const [inicio] = partes;
  if (inicio?.modo !== 'libre') return null;
  const simple = nombreObligatorio && inicio.texto.match(/^([A-Za-z_]\w*)(\+?)=/);
  if (simple) return { nombre: simple[1], suma: Boolean(simple[2]),
    partes: [{ ...inicio, texto: inicio.texto.slice(simple[0].length) }, ...partes.slice(1)] };
  const abre = inicio.texto.match(nombreObligatorio ? /^([A-Za-z_]\w*)\[/ : /^\[/);
  if (!abre) return null;
  const clave = [];
  for (let i = 0; i < partes.length; i++) {
    const parte = i ? partes[i] : { ...inicio, texto: inicio.texto.slice(abre[0].length) };
    const cierre = parte.modo === 'libre' && parte.texto.match(/\](\+?)=/);
    if (!cierre) { clave.push(parte); continue; }
    clave.push({ ...parte, texto: parte.texto.slice(0, cierre.index) });
    return { nombre: abre[1], clave: clave.filter(p => p.texto || p.modo !== 'libre'), suma: Boolean(cierre[1]),
      partes: [{ ...parte, texto: parte.texto.slice(cierre.index + cierre[0].length) }, ...partes.slice(i + 1)] };
  }
  return null;
}
class Analizador {
  constructor(tokens, reglas) {
    this.tokens = tokens;
    this.reglas = reglas;
    this.indice = 0;
  }
  mirar() { return this.tokens[this.indice]; }
  tomar() { return this.tokens[this.indice++]; }
  // nombre=( ... ): reúne los elementos del array en la misma palabra.
  arreglo(token) {
    const texto = token.partes.length === 1 && token.partes[0].modo === 'libre' ? token.partes[0].texto : '';
    if (this.tokens[this.indice + 1]?.valor !== '(' || !/^[A-Za-z_]\w*\+?=$/.test(texto)) return token;
    this.indice += 2;
    const elementos = [];
    for (;;) {
      const t = this.tomar();
      if (!t) throw new Error('syntax error: unexpected end of file');
      if (t.valor === ')') return { ...token, arreglo: elementos };
      if (t.valor === ';') continue;
      if (t.tipo !== 'palabra') throw new Error("syntax error near unexpected token `" + t.valor + "'");
      const par = asignacion(t.partes, false);
      elementos.push(par ? { clave: par.clave, suma: par.suma, partes: par.partes } : { palabra: t });
    }
  }
  simple() {
    const linea = this.mirar()?.linea;
    const palabras = [];
    const redirs = [];
    const asignaciones = [];
    while (this.mirar()) {
      const token = this.mirar();
      if (copias.includes(token.valor)) {
        this.tomar();
        redirs.push({ operador: token.valor });
      } else if (redirecciones.includes(token.valor)) {
        this.tomar();
        const destino = this.tomar();
        if (destino?.tipo !== 'palabra') throw new Error(traducir("shell.falta_el_destino_de_la"));
        redirs.push({ operador: token.valor, destino, documento: token.documento, literal: token.literal });
      } else if (token.tipo === 'palabra') {
        const palabra = this.arreglo(token);
        const dato = !palabras.length && asignacion(palabra.partes);
        if (dato) asignaciones.push({ ...dato, arreglo: palabra.arreglo });
        else palabras.push(palabra);
        if (palabra === token) this.tomar();
      } else break;
    }
    if (!palabras.length && !redirs.length && !asignaciones.length) throw new Error(traducir("shell.falta_un_comando"));
    return { tipo: 'simple', palabras, redirecciones: redirs, asignaciones, linea };
  }
  comando() {
    // Una regla compuesta consume su cabecera y puede analizar listas hasta una palabra reservada.
    for (const regla of this.reglas) {
      const nodo = regla(this);
      if (nodo) return nodo;
    }
    return this.simple();
  }
  tuberia() {
    const etapas = [this.comando()];
    while (this.mirar()?.valor === '|') {
      this.tomar();
      if (etapas.length >= 10) throw new Error(traducir("shell.una_tuberia_admite_hasta_10"));
      etapas.push(this.comando());
    }
    return etapas.length === 1 ? etapas[0] : { tipo: 'tuberia', etapas };
  }
  lista(termina = () => false) {
    const pasos = [];
    let enlace = ';';
    while (this.mirar() && !termina(this.mirar())) {
      pasos.push({ enlace, nodo: this.tuberia() });
      const token = this.mirar();
      if (!token || termina(token)) break;
      enlace = token.valor;
      if (enlace === '&') throw new Error(traducir("shell.no_esta_en_este_simulador"));
      if (!separadores.includes(enlace)) throw new Error(traducir("shell.separador_inesperado"));
      this.tomar();
      if (enlace !== ';' && (!this.mirar() || termina(this.mirar()))) throw new Error(traducir("shell.falta_un_comando"));
    }
    return { tipo: 'lista', pasos };
  }
}
function analizar(linea, reglas = [], tokenizar = Lexico.tokenizar) {
  return new Analizador(tokenizar(linea), reglas).lista();
}
Shell.Analizador = { analizar, Analizador, asignacion };
if (typeof module !== 'undefined') module.exports = CR.Shell.Analizador;
})(globalThis.CR = globalThis.CR || {});

