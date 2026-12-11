'use strict';
// Python avanzado: el intérprete con lo nuevo (clases, generadores…) y el temario en los dos idiomas.
const assert = require('node:assert/strict');
const Py = require('../js/curso/py/interprete');
const V = require('../js/curso/validar');
const fragmentos = require('./fragmentos-avanzado');
const temas = { es: require('../js/curso/avanzado-temas'), en: require('../js/curso/avanzado-temas-en') };
const PASOS = [8, 9, 8, 7, 7, 9, 8, 7, 7, 6];

const ejecutar = (codigo, opciones = {}) => V.terminar(Py.ejecutar(codigo, { entradas: [], ...opciones }));

function probarIntérprete(prueba) {
  for (const f of fragmentos) prueba('Python avanzado · igual que CPython · ' + f.id, () => {
    const r = ejecutar(f.codigo);
    assert.equal(r.salida, f.salida);
    assert.equal(r.error?.tipo ?? null, f.error);
  });
  prueba('Python avanzado · el panel enseña los datos de un objeto sin ejecutar su código', () => {
    const r = ejecutar('class Gato:\n    def __init__(self):\n        self.vidas = 7\n    def __str__(self):\n        print("no")\n        return "gato"\n\nmisu = Gato()');
    assert.equal(r.salida, '');
    assert.equal(r.variables.misu, 'Gato(vidas=7)');
  });
  prueba('Python avanzado · un método aparece en la lista de llamadas', () => {
    const programa = Py.ejecutar('class A:\n    def __repr__(self):\n        print("no")\n        return "a"\n\n' +
      '    def hola(self, n):\n        return n\n\nA().hola(5)');
    let estado = programa.preparar();
    while (!estado.hecho && !estado.llamadas[0].startsWith('hola(')) estado = programa.paso();
    assert.match(estado.llamadas[0], /^hola\(self=A\(\), n=5\)$/);
    let salida = estado.salida;
    while (!estado.hecho) salida += (estado = programa.paso()).salida;
    assert.equal(salida, '');
  });
  prueba('Python avanzado · un generador se puede seguir paso a paso', () => {
    const programa = Py.ejecutar('def g():\n    yield 1\n    yield 2\n\nfor x in g():\n    print(x)');
    const lineas = [programa.preparar().linea];
    for (let estado = programa.paso(); !estado.hecho; estado = programa.paso()) lineas.push(estado.linea);
    assert.ok(lineas.includes(2) && lineas.includes(3), lineas.join(','));
  });
  prueba('Python avanzado · un generador infinito no cuelga el navegador', () => {
    const r = ejecutar('def siempre():\n    while True:\n        yield 1\n\nprint(sum(siempre()))');
    assert.equal(r.error?.tipo, 'RuntimeError');
  });
  prueba('Python avanzado · errores de sintaxis nuevos', () => {
    for (const codigo of ['yield 1', '@decorador\nx = 1', 'def f(a, *b, *c):\n    pass', 'def f(**a, b):\n    pass']) {
      assert.equal(ejecutar(codigo).error?.tipo, 'SyntaxError', codigo);
    }
  });
  prueba('Python avanzado · los requisitos nuevos se explican con palabras', () => {
    const paso = { requiere: ['comprension', 'class', 'decorador'] };
    const programa = Py.ejecutar('x = 1');
    const estado = V.terminar(programa);
    assert.equal(V.evaluar(paso, programa, estado), 'Este paso pide usar una comprensión.');
  });
}

function salidaPredicha(r, idioma) {
  return r.error?.tipo || V.normal(r.salida) || (idioma === 'en' ? 'Nothing' : 'Nada');
}
function probarPaso(p, i, t, idioma) {
  if (p.tipo === 'resumen') {
    assert.equal(i, t.pasos.length - 1);
    assert.ok(p.chuleta.length >= 5 && p.chuleta.length <= 8);
    return;
  }
  if (p.solucion === undefined) {
    const r = ejecutar(p.codigo);
    assert.equal(r.error?.tipo, p.error);
    if (p.tipo === 'predice') {
      assert.equal(p.opciones.length, 3);
      assert.equal(p.opciones[p.correcta], salidaPredicha(r, idioma));
    }
    return;
  }
  const comprobar = codigo => {
    const programa = Py.ejecutar(codigo);
    return V.evaluar(p, programa, V.terminar(programa));
  };
  assert.equal(comprobar(p.solucion), '');
  const inicial = p.codigo === 'anterior' ? t.pasos[i - 1].solucion : p.codigo;
  assert.ok(comprobar(inicial), 'El código inicial no debe aprobar el reto');
}
function probarTemario(prueba, idioma) {
  const lista = temas[idioma];
  prueba('Python avanzado · 76 pasos en diez temas · ' + idioma, () => {
    assert.deepEqual(lista.map(t => t.pasos.length), PASOS);
    assert.equal(require('../js/curso/progreso').avanzado.cantidad, 76);
  });
  for (const t of lista) t.pasos.forEach((p, i) => prueba('Python avanzado · ' + idioma + ' · ' + t.nombre + ' · ' + (i + 1) + ' · ' + p.titulo,
    () => probarPaso(p, i, t, idioma)));
  prueba('Python avanzado · las respuestas correctas no están siempre en el mismo sitio · ' + idioma, () => {
    const posiciones = new Set(lista.flatMap(t => t.pasos.filter(p => p.tipo === 'predice').map(p => p.correcta)));
    assert.deepEqual([...posiciones].sort(), [0, 1, 2]);
  });
}

const traducidos = new Set(['nombre', 'frase', 'necesita', 'titulo', 'texto', 'objetivo', 'pistas', 'pregunta', 'opciones',
  'explicacion', 'chuleta', 'codigo', 'solucion', 'salida', 'salidaEsperada']);
function estructura(valor, traducido = false) {
  if (Array.isArray(valor)) return valor.map(v => estructura(v, traducido));
  if (valor && typeof valor === 'object') {
    return Object.fromEntries(Object.entries(valor).map(([k, v]) => [k, estructura(v, traducidos.has(k))]));
  }
  if (traducido && typeof valor === 'string' && valor !== 'anterior') return valor ? 'texto' : '';
  return valor;
}
function textos(valor, traducido = false) {
  if (Array.isArray(valor)) return valor.flatMap(v => textos(v, traducido));
  if (valor && typeof valor === 'object') return Object.entries(valor).flatMap(([k, v]) => textos(v, traducidos.has(k)));
  return traducido && typeof valor === 'string' ? [valor] : [];
}
function probarTraduccion(prueba) {
  prueba('Python avanzado · misma estructura en inglés', () => {
    assert.deepEqual(estructura(temas.en), estructura(temas.es));
  });
  prueba('Python avanzado · textos en inglés', () => {
    for (const texto of textos(temas.en)) {
      assert.doesNotMatch(texto, /[áéíóúüñ¿¡]|\b(?:que|el|los|las|hola|pista|salida|numero|libro|perro)\b/iu, texto);
    }
  });
}

module.exports = prueba => {
  probarIntérprete(prueba);
  probarTemario(prueba, 'es');
  probarTemario(prueba, 'en');
  probarTraduccion(prueba);
};
