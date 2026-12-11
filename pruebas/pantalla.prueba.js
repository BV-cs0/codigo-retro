'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

class Nodo {
  constructor(tagName) {
    this.tagName = tagName?.toUpperCase();
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.eventos = {};
    this.value = '';
    this.textContent = '';
    this.classList = { add() {}, toggle() {} };
    this.selectionStart = this.selectionEnd = 0;
  }
  get firstElementChild() { return this.children[0]; }
  get childNodes() { return this.children; }
  append(...hijos) { this.children.push(...hijos); }
  appendChild(hijo) { this.append(hijo); return hijo; }
  replaceChildren(...hijos) { this.children = hijos; }
  addEventListener(tipo, evento) { this.eventos[tipo] = evento; }
  emitir(tipo, datos) { this.eventos[tipo]?.(datos); }
  click() {
    if (this.disabled) return;
    this.onclick?.();
    this.emitir('click');
  }
  focus() {}
  scrollIntoView() { this.visto = true; }
  setSelectionRange(inicio, fin) { this.selectionStart = inicio; this.selectionEnd = fin; }
  setRangeText(texto, inicio, fin, modo) {
    this.value = this.value.slice(0, inicio) + texto + this.value.slice(fin);
    if (modo === 'end') this.setSelectionRange(inicio + texto.length, inicio + texto.length);
  }
  removeAttribute() {}
  setAttribute(nombre, valor) { (this.atributos ||= {})[nombre] = valor; }
  getAttribute(nombre) { return this.atributos?.[nombre]; }
  getContext() { return { fillRect() {}, clearRect() {} }; }
  showModal() { this.open = true; }
  close() { this.open = false; this.emitir('close'); }
}

// Para probar otras cosas saltando de un paso a otro. El bloqueo de pasos tiene sus propias pruebas.
const LIBRE = { 'js/comun/avance.js': 'CR.Avance = { permitido: paso => paso };' };

// Por defecto la pantalla es estrecha, como un móvil. Con ancha = true, como un ordenador.
function cargar(archivo, storage, datos = {}, idioma = 'es', ancha = false) {
  const raiz = join(__dirname, '..');
  const html = readFileSync(join(raiz, archivo), 'utf8');
  const ids = Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(([, id]) => [id, new Nodo()]));
  if (ids.salida) ids.salida.parentElement = new Nodo();
  const retratos = ['robot', 'mago', 'granja'].map(demo => Object.assign(new Nodo(), { dataset: { demo, total: demo } }));
  const pendientes = new Map();
  let contador = 0;
  const ubicacion = { hash: '', href: 'file:///codigo-retro/' + archivo };
  const eventos = {};
  const crt = new Nodo();
  const contexto = vm.createContext({
    document: {
      documentElement: {},
      getElementById: id => ids[id],
      createElement: tag => new Nodo(tag),
      createTextNode: texto => Object.assign(new Nodo(), { textContent: texto }),
      createDocumentFragment: () => new Nodo(),
      querySelectorAll: selector => /^\[data-(?:t(?:-|\])|idioma)/.test(selector) ? [] : retratos,
      querySelector: () => crt
    },
    localStorage: storage, matchMedia: consulta => ({ matches: !(ancha && consulta.includes('max-width')) }),
    addEventListener(tipo, evento) { eventos[tipo] = evento; },
    URL, TextEncoder, TextDecoder, btoa, atob, location: ubicacion, getSelection: () => '', getComputedStyle: () => ({ fontSize: '16px' }),
    setTimeout(funcion) { pendientes.set(++contador, funcion); return contador; },
    clearTimeout: id => pendientes.delete(id)
  });
  contexto.window = contexto;
  contexto.navigator = { languages: [idioma] };
  contexto.confirm = () => true;
  for (const [, recurso] of html.matchAll(/<script src="([^"]+)"/g)) {
    const ruta = recurso.split(/[?#]/)[0];
    vm.runInContext(datos[ruta] ?? readFileSync(join(raiz, ruta), 'utf8'), contexto, { filename: ruta });
  }
  function animar() {
    const siguiente = pendientes.entries().next().value;
    if (!siguiente) return false;
    pendientes.delete(siguiente[0]);
    siguiente[1]();
    return true;
  }
  return { ids, retratos, animar, crt, navegador: contexto.navigator, navegar(hash) { ubicacion.hash = hash; eventos.hashchange(); } };
}

function abrirNivel(ids, indice) {
  ids.niveles.children[indice].click();
  assert.equal(ids.dialogo.open, true);
  ids['dialogo-acciones'].firstElementChild.click();
  assert.equal(ids.dialogo.open, false);
}

function escribir(ids, codigo) {
  ids.codigo.value = codigo;
  ids.codigo.emitir('input');
}

function ganar(pantalla, nivel) {
  const { ids, animar } = pantalla;
  abrirNivel(ids, nivel.id - 1);
  escribir(ids, nivel.solucion);
  ids.ejecutar.click();
  assert.equal(ids.codigo.readOnly, true);
  for (let i = 0; i < 100 && animar(); i++) {}
  assert.equal(ids.codigo.readOnly, false);
  assert.equal(ids.dialogo.open, true);
  assert.equal(ids['dialogo-titulo'].textContent, nivel.id === 5 ? 'Final de la demo' : 'Nivel superado');
  assert.equal(ids['dialogo-texto'].firstElementChild.textContent, '★★★');
  assert.ok(ids['dialogo-texto'].children.some(nodo => nodo.textContent.startsWith('En Python de verdad…')));
  if (nivel.id === 5) assert.ok(ids['dialogo-texto'].children.some(nodo => nodo.textContent.endsWith('15 / 15.')));
  ids.dialogo.close();
  ids['volver-niveles'].click();
}

function probarDemos(prueba) {
  prueba('Pantalla simulada · carga de los HTML, ejecución de 15 niveles y progreso', () => {
    const memoria = new Map();
    const storage = { getItem: id => memoria.get(id), setItem: (id, valor) => memoria.set(id, valor) };
    for (const demo of ['robot', 'mago', 'granja']) {
      const pantalla = cargar(demo + '.html', storage);
      assert.equal(pantalla.ids.niveles.children.length, 5);
      for (const nivel of require('../js/' + demo + '/niveles')) ganar(pantalla, nivel);
      const recarga = cargar(demo + '.html', storage);
      abrirNivel(recarga.ids, 0);
      assert.equal(recarga.ids.estrellas.textContent, '★★★');
      assert.equal(recarga.ids.codigo.value, require('../js/' + demo + '/niveles')[0].solucion);
    }
    assert.deepEqual(cargar('index.html', storage).retratos.map(n => n.textContent), Array(3).fill('★ 15 / 15'));
  });
  prueba('Pantalla simulada · editor, pasos, reinicio y almacenamiento bloqueado', () => {
    const bloquear = () => { throw new Error('Almacenamiento bloqueado.'); };
    const { ids } = cargar('robot.html', { getItem: bloquear, setItem: bloquear });
    abrirNivel(ids, 1);
    const tecla = (key, shiftKey = false) => ids.codigo.emitir('keydown', { key, shiftKey, preventDefault() {} });
    escribir(ids, 'for i in range(2):');
    ids.codigo.setSelectionRange(18, 18);
    tecla('Enter');
    assert.equal(ids.codigo.value, 'for i in range(2):\n    ');
    tecla('Tab', true);
    assert.equal(ids.codigo.value, 'for i in range(2):\n');
    escribir(ids, 'avansar()');
    ids.ejecutar.click();
    assert.match(ids.error.textContent, /Línea 1:.*avanzar/);
    escribir(ids, 'avanzar()');
    ids.paso.click();
    assert.equal(ids.codigo.readOnly, true);
    ids.parar.click();
    assert.equal(ids.codigo.readOnly, false);
    ids.reiniciar.click();
    assert.equal(ids.error.textContent, '');
    assert.equal(ids.codigo.value, 'avanzar()');
  });
}
function probarCurso(prueba) {
  prueba('Pantalla del curso · input, eco, predicción y parada', () => {
    const { ids, animar } = cargar('curso.html');
    assert.equal(ids.cartuchos.children.length, 12);
    assert.match(ids.cartuchos.children[10].className, /dorado/);
    const avanzado = ids.cartuchos.children[11];
    assert.equal(avanzado.tagName, 'A');
    assert.equal(avanzado.href, 'avanzado.html');
    assert.match(avanzado.className, /siguiente-curso/);
    assert.equal(avanzado.children[0].textContent, 'Continúa estudiando → Python avanzado');
    assert.equal(avanzado.children[3].textContent, '0 / 76 pasos');
    ids.cartuchos.children[9].click();
    ids.ejecutar.click();
    assert.equal(ids['entrada-terminal'].hidden, false);
    ids.entrada.value = '<Ana>';
    ids['entrada-terminal'].onsubmit({ preventDefault() {} });
    while (animar()) {}
    assert.equal(ids.salida.children.map(n => n.textContent).join(''), '¿Cómo te llamas? <Ana>\nHola, <Ana>\n');
    assert.equal(ids.salida.children[1].className, 'eco-terminal');
    ids.ejecutar.click();
    ids.parar.click();
    assert.equal(ids['entrada-terminal'].hidden, true);
    assert.equal(ids.codigo.readOnly, false);
    ids.puntos.children[1].click();
    ids.opciones.firstElementChild.click();
    while (animar()) {}
    assert.equal(ids.salida.children.map(n => n.textContent).join(''), 'Edad: 30\n');
    assert.match(ids['error-original'].textContent, /^TypeError: can only concatenate str/);
  });
}
function probarProyecto(prueba) {
  prueba('Pantalla del curso · comprobar, arrastrar código y final', () => {
    const { ids, animar } = cargar('curso.html', undefined, LIBRE);
    const proyecto = require('../js/curso/temas/proyecto').pasos;
    ids.cartuchos.children[10].click();
    ids.puntos.children[1].click();
    ids.comprobar.click();
    assert.equal(ids['filas-casos'].children[0].firstElementChild.textContent, '✗');
    const codigo = proyecto[1].solucion + '\n# Mi código';
    escribir(ids, codigo);
    ids.ejecutar.click();
    ids.entrada.value = '42';
    ids['entrada-terminal'].onsubmit({ preventDefault() {} });
    while (animar()) {}
    assert.equal(ids.siguiente.disabled, true);
    ids.comprobar.click();
    assert.equal(ids.siguiente.disabled, false);
    escribir(ids, 'pass');
    ids.siguiente.click();
    assert.equal(ids.codigo.value, codigo);
    escribir(ids, 'pass');
    ids.restaurar.click();
    assert.equal(ids.codigo.value, codigo);
    ids.puntos.children[3].click();
    assert.equal(ids.codigo.value, proyecto[2].solucion);
    ids.puntos.children[9].click();
    assert.match(ids['codigo-final'].textContent, /def jugar\(\)/);
    ids['siguiente-tema'].click();
    assert.equal(ids['final-curso'].hidden, false);
    assert.equal(ids['progreso-final'].textContent, '2 / 114 pasos completados.');
    assert.equal(ids['progreso-temas'].children.length, 11);
    ids['volver-temas'].click();
    assert.equal(ids.indice.hidden, false);
  });
}
function probarCursoEnIngles(prueba) {
  prueba('Pantalla del curso · progreso común y código del proyecto por idioma', () => {
    const memoria = new Map();
    const storage = { getItem: id => memoria.get(id), setItem: (id, valor) => memoria.set(id, valor) };
    const es = cargar('curso.html', storage, LIBRE).ids;
    const proyectoEs = require('../js/curso/temas/proyecto').pasos;
    es.cartuchos.children[10].click();
    es.puntos.children[1].click();
    escribir(es, proyectoEs[1].solucion + '\n# Mi partida');
    es.comprobar.click();
    es.siguiente.click();

    const en = cargar('curso.html', storage, LIBRE, 'en').ids;
    const proyectoEn = require('../js/curso/temas/proyecto-en').pasos;
    assert.match(en.cartuchos.children[10].firstElementChild.textContent, /Guess the Number/);
    en.continuar.click();
    assert.equal(en['titulo-paso'].textContent, proyectoEn[2].titulo);
    assert.equal(en.puntos.children[1].className, 'completo');
    assert.equal(en.codigo.value, proyectoEn[1].solucion);
    escribir(en, proyectoEn[2].solucion);
    en.comprobar.click();
    assert.equal(en.siguiente.disabled, false);
    en.puntos.children[9].click();
    assert.match(en['codigo-final'].textContent, /def play\(\)/);

    const recarga = cargar('curso.html', storage, LIBRE).ids;
    recarga.cartuchos.children[10].click();
    recarga.puntos.children[2].click();
    assert.equal(recarga.codigo.value, proyectoEs[1].solucion + '\n# Mi partida');
    assert.equal(recarga.puntos.children[2].className, 'completo');
  });
  prueba('Pantalla del curso · Pico ejecuta sus órdenes en inglés', () => {
    const { ids, animar } = cargar('curso.html', undefined, {}, 'en');
    const mundo = require('../js/curso/temas/condiciones-en').pasos[8];
    ids.cartuchos.children[2].click();
    ids.puntos.children[8].click();
    escribir(ids, mundo.solucion);
    ids.ejecutar.click();
    while (animar()) {}
    assert.equal(ids.siguiente.disabled, false);
  });
}
function probarTaller(prueba) {
  prueba('Taller en pantalla · SQL: filtro, tablas, ejecutar y comprobar', () => {
    const { ids } = cargar('ejercicios.html');
    ids['filtro-lenguaje'].value = 'sql';
    ids['filtro-lenguaje'].onchange();
    assert.equal(ids['fichas-taller'].children.length, 16);
    ids['fichas-taller'].children[0].click();
    assert.equal(ids['titulo-ejercicio'].textContent, 'Todos los juegos');
    assert.match(ids.ejemplo.textContent, /^Tablas juegos \(id, titulo, genero, lanzamiento, precio\) · partidas/);
    escribir(ids, 'SELECT titulo FROM juegos LIMIT 2;');
    ids.ejecutar.click();
    assert.equal(ids.salida.textContent, 'titulo\n-------\nPac-Man\nTetris\n');
    ids.comprobar.click();
    assert.equal(ids['titular-veredicto'].textContent, '✘ Todavía no');
    escribir(ids, 'SELECT titulo, precio FROM juegos;');
    ids.comprobar.click();
    assert.equal(ids['titular-veredicto'].textContent, '✔ ¡Correcto!');
    escribir(ids, "UPDATE juegos SET precio = 1 WHERE id = 99; SELECT nada FROM juegos;");
    ids.ejecutar.click();
    assert.equal(ids.salida.textContent, 'Filas cambiadas: 0\n');
    assert.equal(ids['error-consola'].textContent, 'no such column: nada');
  });
  prueba('Taller en pantalla · Ciberseguridad mezcla lenguajes y muestra los parámetros SQL', () => {
    const { ids } = cargar('ejercicios.html');
    ids['filtro-tema'].value = 'ciber';
    ids['filtro-tema'].onchange();
    assert.equal(ids['fichas-taller'].children.length, 20);
    ids['filtro-lenguaje'].value = 'sql';
    ids['filtro-lenguaje'].onchange();
    assert.equal(ids['fichas-taller'].children.length, 6);
    ids['fichas-taller'].children[5].click();
    assert.equal(ids['titulo-ejercicio'].textContent, 'Un parámetro en lugar del texto');
    assert.match(ids.ejemplo.textContent, /\nParámetros \["ana"\]$/);
    escribir(ids, 'SELECT nombre FROM usuarios WHERE nombre = ?;');
    ids.ejecutar.click();
    assert.equal(ids.salida.textContent, 'nombre\n------\nana\n');
    escribir(ids, 'SELECT nombre, rol FROM usuarios WHERE nombre = ?;');
    ids.comprobar.click();
    assert.equal(ids['titular-veredicto'].textContent, '✔ ¡Correcto!');
  });
  prueba('Taller en pantalla · fichas, filtros y progreso compartido en inglés', () => {
    const memoria = new Map();
    const storage = { getItem: id => memoria.get(id), setItem: (id, valor) => memoria.set(id, valor) };
    const en = cargar('ejercicios.html', storage, {}, 'en').ids;
    assert.equal(en['fichas-taller'].children.length, 130);
    assert.ok(en['filtro-tema'].children.some(n => n.value === 'bash' && n.textContent === 'Bash Scripting'));
    assert.ok(en['filtro-dificultad'].children.some(n => n.value === 1 && n.textContent === '★ Easy'));
    en['filtro-lenguaje'].value = 'bash';
    en['filtro-lenguaje'].onchange();
    assert.equal(en['fichas-taller'].children.length, 31);
    en['filtro-lenguaje'].value = 'python';
    en['filtro-lenguaje'].onchange();
    assert.equal(en['fichas-taller'].children.length, 83);
    en['fichas-taller'].children[0].click();
    assert.equal(en['titulo-ejercicio'].textContent, 'A text frame');
    en.pista.click();
    assert.equal(en.ayuda.textContent, 'Use one print call per line.');
    escribir(en, require('./datos-ejercicios').en[0].solucion);
    en.comprobar.click();
    assert.equal(en['titular-veredicto'].textContent, '✔ Correct!');
    const es = cargar('ejercicios.html', storage).ids;
    assert.match(es['fichas-taller'].children[0].className, /autonomo/);
    es['fichas-taller'].children[0].click();
    assert.equal(es['titulo-ejercicio'].textContent, 'Un marco de texto');
    assert.equal(es.codigo.value, '');
    assert.equal(cargar('index.html', storage).ids['resueltos-menu'].textContent, '1 / 130 resueltos');
  });
  prueba('Taller en pantalla · filtros, pistas, solución asistida y persistencia', () => {
    const memoria = new Map();
    const storage = { getItem: id => memoria.get(id), setItem: (id, valor) => memoria.set(id, valor) };
    const { ids } = cargar('ejercicios.html', storage);
    assert.equal(ids['fichas-taller'].children.length, 130);
    ids['filtro-lenguaje'].value = 'bash';
    ids['filtro-lenguaje'].onchange();
    assert.equal(ids['fichas-taller'].children.length, 31);
    ids['filtro-lenguaje'].value = 'python';
    ids['filtro-lenguaje'].onchange();
    assert.equal(ids['fichas-taller'].children.length, 83);
    ids['filtro-tema'].value = 'primeros';
    ids['filtro-tema'].onchange();
    assert.equal(ids['fichas-taller'].children.length, 6);
    ids['fichas-taller'].children[0].click();
    ids.pista.click();
    const primera = ids.ayuda.textContent;
    ids.pista.click();
    assert.notEqual(ids.ayuda.textContent, primera);
    for (let i = 0; i < 2; i++) ids.comprobar.click();
    assert.equal(ids.solucion.hidden, true);
    ids.comprobar.click();
    assert.equal(ids.solucion.hidden, false);
    assert.equal(ids['titular-veredicto'].textContent, '✘ Todavía no');
    ids.solucion.click();
    ids.comprobar.click();
    assert.equal(ids['titular-veredicto'].textContent, '✔ ¡Correcto!');
    assert.equal(ids.alternativa.hidden, false);
    assert.equal(ids['siguiente-ejercicio'].hidden, false);
    ids.volver.click();
    assert.match(ids['fichas-taller'].children[0].className, /ayudado/);
    assert.equal(cargar('index.html', storage).ids['resueltos-menu'].textContent, '1 / 130 resueltos');
  });
  prueba('Taller en pantalla · ordenar con teclado y sin editor de texto', () => {
    const { ids } = cargar('ejercicios.html');
    ids['filtro-tema'].value = 'funciones';
    ids['filtro-tema'].onchange();
    ids['fichas-taller'].children.at(-1).click();
    assert.equal(ids['zona-texto'].hidden, true);
    assert.equal(ids['zona-orden'].hidden, false);
    const lista = ids['lineas-orden'];
    lista.querySelector = selector => {
      const id = Number(selector.match(/"(\d+)"/)[1]);
      return lista.children.find(l => l.dataset.id === id).firstElementChild;
    };
    const enviar = (fila, key, shiftKey = false) => {
      fila.firstElementChild.onkeydown({ key, shiftKey, preventDefault() {} });
    };
    const id = lista.firstElementChild.dataset.id;
    enviar(lista.firstElementChild, 'ArrowDown');
    assert.equal(lista.children[1].dataset.id, id);
    enviar(lista.children[1], 'ArrowDown', true);
    assert.equal(lista.children[1].firstElementChild.style.paddingInlineStart, '1.25ch');
  });
}
function probarBash(prueba) {
  prueba('Bash en pantalla · temas, argumentos, entrada, variables y proyecto', () => {
    const { ids, animar } = cargar('bash.html', undefined, LIBRE);
    const salida = () => ids.salida.children.map(n => n.textContent).join('');
    assert.equal(ids.cartuchos.children.length, 9);
    ids.cartuchos.children[2].click();
    ids.argumentos.value = '"parte de guardia" 3';
    ids.ejecutar.click();
    assert.match(salida(), /Primero: parte de guardia/);
    assert.equal(ids.siguiente.disabled, false);
    ids.puntos.children[3].click();
    ids.paso.click();
    while (animar() && ids['entrada-terminal'].hidden) {}
    assert.equal(ids['entrada-terminal'].hidden, false);
    assert.equal(ids.prompt.textContent, '¿Tu nombre? ');
    ids.entrada.value = 'Iris';
    ids['entrada-terminal'].onsubmit({ preventDefault() {} });
    while (animar()) {}
    assert.match(salida(), /Hola, Iris/);
    assert.ok(ids.variables.children.some(fila => fila.firstElementChild.textContent === 'nombre'));
    ids.temas.click();
    ids.cartuchos.children[7].click();
    ids.puntos.children[7].click();
    ids['siguiente-tema'].click();
    assert.equal(ids['final-curso'].hidden, false);
  });
  prueba('Bash en pantalla · el campo Argumentos solo sale en los pasos con argumentos', () => {
    const { ids } = cargar('bash.html', undefined, LIBRE);
    ids.cartuchos.children[0].click();
    assert.equal(ids['campo-argumentos'].hidden, true);
    ids.temas.click();
    ids.cartuchos.children[2].click();
    assert.equal(ids['campo-argumentos'].hidden, false);
    assert.equal(ids.argumentos.value, 'informe.txt 3');
    ids.puntos.children[3].click();
    assert.equal(ids['campo-argumentos'].hidden, true);
    ids.puntos.children[7].click();
    assert.equal(ids['titulo-paso'].textContent, 'Chuleta de argumentos');
    assert.equal(ids['campo-argumentos'].hidden, false);
    for (const pagina of ['ciberbash.html', 'ciberred.html', 'ciberweb.html', 'cibersoc.html']) {
      const otra = cargar(pagina).ids;
      otra.cartuchos.children[0].click();
      assert.equal(otra['campo-argumentos'].hidden, true, pagina);
    }
  });
  prueba('Bash en pantalla · mini terminal, permisos y cambios de archivos', () => {
    const { ids } = cargar('bash.html', undefined, LIBRE);
    ids.cartuchos.children[0].click();
    ids.puntos.children[2].click();
    for (const orden of ['./saludo.sh', 'chmod +x saludo.sh', './saludo.sh']) {
      ids.orden.value = orden;
      ids['mini-terminal'].onsubmit({ preventDefault() {} });
    }
    const salida = ids.salida.children.map(n => n.textContent).join('');
    assert.match(salida, /Permission denied/);
    assert.match(salida, /Luz encendida/);
    ids.temas.click();
    ids.cartuchos.children[1].click();
    ids.puntos.children[3].click();
    ids.opciones.children[0].click();
    assert.equal(ids.archivos.children.filter(n => n.className === 'nuevo').length, 2);
  });
}
function probarBashEnIngles(prueba) {
  prueba('Bash en pantalla · contenido inglés, borradores por idioma y avance compartido', () => {
    const datos = new Map();
    const storage = { getItem: clave => datos.get(clave), setItem: (clave, valor) => datos.set(clave, valor) };
    const { ids: es } = cargar('bash.html', storage, LIBRE);
    es.continuar.click();
    escribir(es, 'echo "Mi parte"');
    es.ejecutar.click();
    const { ids } = cargar('bash.html', storage, LIBRE, 'en');
    assert.equal(ids.cartuchos.children.length, 9);
    assert.equal(ids.cartuchos.children[8].children[0].textContent, 'Keep learning → Advanced Bash');
    assert.match(ids.cartuchos.children[0].firstElementChild.textContent, /Your first script/);
    ids.continuar.click();
    assert.equal(ids.siguiente.disabled, false);
    assert.match(ids.codigo.value, /Hello/);
    escribir(ids, 'echo "My report"');
    ids.puntos.children[2].click();
    assert.equal(ids.archivo.textContent, 'hello.sh');
    ids.orden.value = 'echo $USER@$HOSTNAME:$HOME; bash hello.sh';
    ids['mini-terminal'].onsubmit({ preventDefault() {} });
    const salida = ids.salida.children.map(n => n.textContent).join('');
    assert.match(salida, /apprentice@beacon7:\/home\/apprentice/);
    assert.match(salida, /Light on/);
    ids.temas.click();
    ids.cartuchos.children[7].click();
    ids.puntos.children[7].click();
    assert.match(ids['codigo-final'].textContent, /Lighthouse report/);
    assert.equal(ids['enlace-faro'].href, 'terminal.html?lang=en#mision-8-1');
    ids['siguiente-tema'].click();
    assert.equal(ids['final-curso'].hidden, false);
    assert.equal(ids['progreso-final'].textContent, '2 / 66 steps complete.');
    assert.equal(ids['progreso-temas'].children.length, 8);
    es.puntos.children[0].click();
    assert.equal(es.codigo.value, 'echo "Mi parte"');
  });
}
function probarAspectoBash(prueba) {
  prueba('Bash · frases y requisitos de los ocho cartuchos', () => {
    const { ids } = cargar('bash.html');
    const frases = [
      'Escribe órdenes en un archivo y ejecútalas de una vez.',
      'Guarda datos y aprende cuándo usar comillas.',
      'Recibe datos al lanzar el script o pregúntalos.',
      'Decide qué hacer según archivos, números y textos.',
      'Repite órdenes con for, while y until.',
      'Agrupa órdenes con un nombre y reutilízalas.',
      'Filtra y cuenta líneas dentro de un script.',
      'Junta todo en un script que escribe un informe.'
    ];
    const cartuchos = ids.cartuchos.children.slice(0, 8);
    assert.deepEqual(cartuchos.map(c => c.children[1].textContent), frases);
    cartuchos.forEach((c, j) => {
      const [titulo, , barra, cuenta, necesita] = c.children;
      assert.equal(titulo.tagName, 'STRONG');
      assert.ok(titulo.textContent.startsWith((j + 1) + ' · '));
      assert.equal(barra.tagName, 'PROGRESS');
      assert.equal(cuenta.textContent, '0 / ' + barra.max + ' pasos');
      const previo = j === 0 ? 'Ningún paso previo.' : j === 7 ? 'Todos los temas anteriores.' :
        cartuchos[j - 1].children[0].textContent.slice(4) + '.';
      assert.equal(necesita.textContent, 'Necesitas: ' + previo);
    });
  });
  prueba('Bash · cartucho dorado reservado al proyecto', () => {
    const { ids } = cargar('bash.html');
    assert.deepEqual(ids.cartuchos.children.map(c => c.className),
      [...Array(7).fill('cartucho'), 'cartucho dorado', 'boton cartucho siguiente-curso']);
  });
  prueba('Bash · puntos numerados con estado guardado y paso actual', () => {
    const storage = { getItem: () => '{"0:0":{"hecho":true},"ultima":{"t":0,"i":1}}', setItem() {} };
    const { ids } = cargar('bash.html', storage);
    ids.continuar.click();
    assert.deepEqual(ids.puntos.children.map(p => p.textContent), ['1', '2', '3', '4', '5', '6', '7']);
    assert.equal(ids.puntos.children[0].className, 'completo');
    assert.equal(ids.puntos.children[1].getAttribute('aria-current'), 'step');
    assert.equal(ids.puntos.children.filter(p => p.getAttribute('aria-current')).length, 1);
    ids.puntos.children[0].click();
    assert.equal(ids.puntos.children[0].getAttribute('aria-current'), 'step');
  });
}
function probarFinalBash(prueba) {
  prueba('Bash · final con progreso total, ocho temas y vuelta al índice', () => {
    const memoria = new Map([['codigo-retro-bash', '{"0:0":{"hecho":true},"7:0":{"hecho":true}}']]);
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('bash.html', storage, LIBRE);
    ids.cartuchos.children[7].click();
    ids.puntos.children.at(-1).click();
    ids['siguiente-tema'].click();
    assert.equal(ids['paso-curso'].hidden, true);
    assert.equal(ids['final-curso'].hidden, false);
    assert.equal(ids['progreso-final'].textContent, '3 / 66 pasos completados.');
    const filas = ids['progreso-temas'].children;
    assert.deepEqual(filas.map(f => f.children[1].value), [1, 0, 0, 0, 0, 0, 0, 2]);
    assert.equal(filas[7].children[2].textContent, '2 / 8 pasos');
    const html = readFileSync(join(__dirname, '../bash.html'), 'utf8');
    assert.match(html, /aria-label="Final del curso"/);
    assert.match(html, /href="ejercicios\.html#bash"[^>]*>Practicar en el Taller/);
    assert.match(html, /href="terminal\.html#mision-8-1"[^>]*>Ir al capítulo 8 de El Faro/);
    ids['volver-temas'].click();
    assert.equal(ids.indice.hidden, false);
    assert.equal(ids['final-curso'].hidden, true);
  });
  prueba('Bash básico · la última tarjeta lleva a Bash avanzado con su progreso', () => {
    const memoria = new Map([['codigo-retro-bash-avanzado', '{"0:0":{"hecho":true},"3:1":{"hecho":true}}']]);
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const tarjeta = cargar('bash.html', storage).ids.cartuchos.children.at(-1);
    assert.equal(tarjeta.tagName, 'A');
    assert.equal(tarjeta.href, 'bashavanzado.html');
    assert.equal(tarjeta.children[0].textContent, 'Continúa estudiando → Bash avanzado');
    assert.equal(tarjeta.children[2].value, 2);
    assert.equal(tarjeta.children[3].textContent, '2 / 100 pasos');
  });
  prueba('Bash avanzado en pantalla · su temario, su archivo y su progreso aparte', () => {
    const memoria = new Map();
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids, animar } = cargar('bashavanzado.html', storage, LIBRE);
    assert.equal(ids.cartuchos.children.length, 11);
    assert.ok(ids.cartuchos.children.every(c => c.tagName !== 'A'));
    assert.equal(ids.cartuchos.children[10].className, 'cartucho dorado');
    assert.match(ids.cartuchos.children[0].firstElementChild.textContent, /^1 · Expansiones de variables/);
    ids.cartuchos.children[0].click();
    assert.equal(ids.archivo.textContent, 'script.sh');
    assert.equal(ids['mini-terminal'].hidden, true);
    ids.ejecutar.click();
    assert.match(ids.salida.children.map(n => n.textContent).join(''), /^guardia\.log\n\/var\/log\/faro\nguardia\n/);
    ids.temas.click();
    ids.cartuchos.children[1].click();
    ids.paso.click();
    while (animar()) {}
    assert.ok(ids.variables.children.some(f => f.children[1].textContent === '([0]="Ana" [1]="Leo" [2]="Iris")'));
    assert.ok(JSON.parse(memoria.get('codigo-retro-bash-avanzado'))['0:0'].hecho);
    assert.equal(memoria.get('codigo-retro-bash'), undefined);
    ids.cartuchos.children[10].click();
    ids.puntos.children.at(-1).click();
    ids['siguiente-tema'].click();
    assert.equal(ids['progreso-final'].textContent, '3 / 100 pasos completados.');
    assert.equal(ids['progreso-temas'].children.length, 11);
    const html = readFileSync(join(__dirname, '../bashavanzado.html'), 'utf8');
    assert.doesNotMatch(html, /terminal\.html#mision-8-1/);
    const en = cargar('bashavanzado.html', storage, LIBRE, 'en').ids;
    assert.match(en.cartuchos.children[0].firstElementChild.textContent, /^1 · Variable expansions/);
  });
}
function probarPaginas(prueba) {
  prueba('Menú y páginas del creador · tarjeta de Bash y datos vacíos', () => {
    const { ids } = cargar('index.html');
    assert.match(readFileSync(join(__dirname, '../index.html'), 'utf8'), /id="tarjeta-bash" href="bash\.html"/);
    assert.equal(ids['total-bash'].textContent, '0 / 66 pasos');
    assert.match(readFileSync(join(__dirname, '../index.html'), 'utf8'), /href="terminal\.html"/);
    assert.equal(ids['total-faro'].textContent, '0 / 60 misiones');
    assert.equal(cargar('index.html', { getItem: () => JSON.stringify({ hechas: ['1-1'] }) }).ids['total-faro'].textContent, '1 / 60 misiones');
    const creador = cargar('creador.html', undefined, { 'js/datos-creador.js': 'window.CR = { DatosCreador: {} }' });
    const apoyo = cargar('apoya.html', undefined, { 'js/datos-apoyo.js': 'window.CR = { DatosApoyo: {} }' });
    assert.equal(creador.ids['enlaces-creador'].children.length, 0);
    assert.equal(apoyo.ids['formas-apoyo'].children.length, 0);
    assert.equal(cargar('creador.html').ids['enlaces-creador'].firstElementChild.rel, 'noopener noreferrer');
    assert.ok(cargar('apoya.html').ids['formas-apoyo'].children.every(t => t.tagName === 'ARTICLE'));
  });
}
function probarFaro(prueba) {
  prueba('El Faro en pantalla · función y lectura interactiva persistentes', () => {
    const { ids } = cargar('terminal.html');
    const enviar = texto => {
      ids.linea.value = texto;
      ids.orden.emitir('submit', { preventDefault() {} });
    };
    enviar('mostrar() { printf "<%s>\\n" "$nombre"; }');
    enviar('read -r nombre');
    assert.equal(ids.prompt.textContent, '');
    enviar('Lumen');
    enviar('if [ -d /home ]; then mostrar; fi');
    assert.equal(ids.salida.children.at(-1).firstElementChild.textContent, '<Lumen>\n');
  });
  prueba('El Faro en pantalla · 60 misiones, animación final y progreso', () => {
    const datos = new Map();
    const storage = { getItem: id => datos.get(id), setItem: (id, valor) => datos.set(id, valor) };
    const { ids, navegar } = cargar('terminal.html', storage);
    const { capitulos } = require('../js/terminal/misiones');
    for (const capitulo of capitulos) for (const mision of capitulo.misiones) {
      navegar('#mision-' + mision.id);
      for (const linea of mision.solucion) {
        ids.linea.value = linea;
        ids.orden.emitir('submit', { preventDefault() {} });
      }
      assert.equal(ids.victoria.open, true, mision.id);
      assert.ok(ids.objetivos.children.every(o => o.className === 'hecho'), mision.id);
    }
    assert.equal(ids['titulo-victoria'].textContent, 'Faro-7 encendido');
    assert.match(ids.aprendido.firstElementChild.textContent, /Has aprendido \d+ comandos/);
    navegar('#capitulos');
    assert.equal(ids['progreso-capitulos'].textContent, '60 / 60 misiones');
    assert.equal(ids['lista-capitulos'].children.length, 13);
    assert.equal(ids['lista-capitulos'].children[8].textContent, 'Temporada 2');
    const recarga = cargar('terminal.html', storage);
    recarga.navegar('#capitulos');
    assert.equal(recarga.ids['progreso-capitulos'].textContent, '60 / 60 misiones');
    assert.equal(cargar('index.html', storage).ids['total-faro'].textContent, '60 / 60 misiones');
    const ingles = cargar('terminal.html', storage, {}, 'en');
    ingles.navegar('#capitulos');
    assert.equal(ingles.ids['lista-capitulos'].children[8].textContent, 'Season 2');
    assert.equal(ingles.ids['progreso-capitulos'].textContent, '60 / 60 missions');
  });
  prueba('El Faro en pantalla · Tab, historial, fósforo y restablecimiento', () => {
    const datos = new Map();
    const storage = { getItem: id => datos.get(id), setItem: (id, valor) => datos.set(id, valor) };
    const { ids, crt, navegar } = cargar('terminal.html', storage);
    const tecla = (key, ctrlKey = false) => ids.linea.emitir('keydown', { key, ctrlKey, preventDefault() {} });
    const linea = texto => {
      ids.linea.value = texto;
      ids.linea.setSelectionRange(texto.length, texto.length);
      ids.linea.emitir('input');
    };
    navegar('#mision-1-4');
    linea('cd bi');
    tecla('Tab');
    tecla('Tab');
    assert.equal(ids.salida.firstElementChild.firstElementChild.textContent, 'bienvenida.txt  bitacora/\n');
    linea('cd bit');
    tecla('Tab');
    assert.equal(ids.linea.value, 'cd bitacora/');
    ids.orden.emitir('submit', { preventDefault() {} });
    tecla('ArrowUp');
    assert.equal(ids.linea.value, 'cd bitacora/');
    tecla('ArrowDown');
    assert.equal(ids.linea.value, '');
    tecla('l', true);
    assert.equal(ids.salida.children.length, 0);
    ids.fosforo.value = 'ambar';
    ids.fosforo.emitir('change');
    assert.equal(crt.dataset.fosforo, 'ambar');
    assert.equal(cargar('terminal.html', storage).crt.dataset.fosforo, 'ambar');
    ids.reiniciar.click();
    assert.ok(ids.objetivos.children.every(o => o.className !== 'hecho'));
  });
}
function probarAtalaya(prueba) {
  prueba('Atalaya en pantalla · ética, puntuación, final y cambio de idioma', () => {
    const datos = new Map();
    const storage = { getItem: id => datos.get(id), setItem: (id, valor) => datos.set(id, valor) };
    const { ids } = cargar('retos.html', storage);
    const enviar = linea => {
      ids.linea.value = linea;
      ids.orden.emitir('submit', { preventDefault() {} });
    };
    assert.equal(ids.etica.open, true);
    let obligatorio = false;
    ids.etica.emitir('cancel', { preventDefault() { obligatorio = true; } });
    assert.equal(obligatorio, true);
    ids['aceptar-etica'].click();
    require('./datos-atalaya-bash');
    const retos = globalThis.CR.Atalaya.lista('es');
    ids.pista.click();
    assert.equal(ids['puntos-reto'].textContent, '75 puntos');
    enviar('enviar FLAG{mal}');
    assert.equal(ids.cierre.open, undefined);
    for (const [i, reto] of retos.entries()) {
      if (i) {
        const botones = ids.categorias.children.flatMap(columna => columna.children.filter(n => n.tagName === 'BUTTON'));
        botones[i].click();
      }
      for (const linea of reto.solucion) enviar(linea);
      assert.equal(ids.cierre.open, true);
      ids['cerrar-reto'].click();
    }
    assert.equal(ids.final.open, true);
    assert.equal(ids['final-total'].textContent, '32 / 32 retos · 7875 puntos');
    // El último reto es de Windows: la consola es PowerShell y la chuleta, la suya.
    assert.match(ids.prompt.textContent, /^PS C:\\Users\\aprendiz>$/);
    assert.equal(ids.chuleta.children[0].children[0].textContent, 'Get-Process');
    const en = cargar('retos.html', storage, {}, 'en').ids;
    assert.equal(en.etica.open, undefined);
    assert.equal(en.total.textContent, '32 / 32 challenges · 7875 points');
    assert.match(en.prompt.textContent, /^PS C:\\Users\\apprentice>$/);
    en.categorias.children[0].children.find(n => n.tagName === 'BUTTON').click();
    assert.match(en.prompt.textContent, /^analyst@watchtower/);
    en['abrir-etica'].click();
    assert.equal(en.etica.open, true);
    assert.equal(cargar('index.html', storage, {}, 'en').ids['total-atalaya'].textContent, en.total.textContent);
  });
  prueba('Atalaya en pantalla · en el móvil la lista va plegada y no tapa el reto', () => {
    const datos = new Map();
    const storage = { getItem: id => datos.get(id), setItem: (id, valor) => datos.set(id, valor) };
    const movil = cargar('retos.html', storage).ids;
    assert.equal(movil['lista-retos'].open, false);
    movil['lista-retos'].open = true;
    movil.categorias.children.flatMap(columna => columna.children.filter(n => n.tagName === 'BUTTON'))[3].click();
    assert.match(movil['titulo-reto'].textContent, /^A4 · /);
    assert.equal(movil['lista-retos'].open, false);
    assert.equal(movil.guardia.visto, true);
    const ordenador = cargar('retos.html', storage, {}, 'es', true).ids;
    assert.equal(ordenador['lista-retos'].open, true);
  });
  prueba('Atalaya en pantalla · campo para pegar la bandera', () => {
    const datos = new Map();
    const storage = { getItem: id => datos.get(id), setItem: (id, valor) => datos.set(id, valor) };
    const { ids } = cargar('retos.html', storage);
    const pegar = valor => {
      ids.bandera.value = valor;
      ids.entrega.emitir('submit', { preventDefault() {} });
    };
    ids['aceptar-etica'].click();
    require('./datos-atalaya-bash');
    const [primero] = globalThis.CR.Atalaya.lista('es');
    pegar('FLAG{nota}');
    assert.equal(ids['resultado-bandera'].textContent, 'Bandera incorrecta.');
    assert.equal(ids.cierre.open, undefined);
    pegar('  ' + primero.bandera + ' ');
    assert.equal(ids['resultado-bandera'].textContent, 'Bandera correcta.');
    assert.equal(ids.cierre.open, true);
  });
  prueba('Atalaya en pantalla · la bandera de la terminal tiene botón para copiarla', () => {
    const datos = new Map();
    const storage = { getItem: id => datos.get(id), setItem: (id, valor) => datos.set(id, valor) };
    const { ids, navegador } = cargar('retos.html', storage);
    const enviar = linea => {
      ids.linea.value = linea;
      ids.orden.emitir('submit', { preventDefault() {} });
    };
    const botones = nodo => (nodo.children ?? []).flatMap(h => h.tagName === 'BUTTON' ? [h] : botones(h));
    ids['aceptar-etica'].click();
    require('./datos-atalaya-bash');
    const retos = globalThis.CR.Atalaya.lista('es');
    // Ni el ejemplo de la ayuda ni lo que escribe el jugador son una bandera encontrada.
    enviar('man enviar');
    enviar('enviar FLAG{mal}');
    assert.equal(botones(ids.salida).length, 0);
    // Todas las banderas tienen botón, también las que son una dirección IP.
    for (const reto of retos) {
      enviar('echo "' + reto.bandera + '"');
      assert.equal(botones(ids.salida).length, 1, reto.bandera);
      enviar('clear');
    }
    enviar('cat .nota');
    const [boton] = botones(ids.salida);
    assert.equal(boton.textContent, 'Copiar');
    // Sin portapapeles, la bandera va directa al campo de entrega.
    boton.click();
    assert.equal(ids.bandera.value, retos[0].bandera);
    assert.equal(boton.textContent, 'Puesta en el campo ✓');
    let copiado;
    navegador.clipboard = { writeText: valor => { copiado = valor; return Promise.resolve(); } };
    boton.click();
    assert.equal(copiado, retos[0].bandera);
  });
}
function probarAvance(prueba) {
  const cursos = ['curso', 'avanzado', 'bash', 'sql', 'ciberbash', 'ciberpython', 'ciberred', 'cibersoc', 'ciberweb', 'ciberinicio', 'linux', 'windows'];
  for (const curso of cursos) prueba('Cursos · ' + curso + ' no deja saltar pasos sin completar', () => {
    const { ids } = cargar(curso + '.html');
    ids.cartuchos.children[0].click();
    assert.equal(ids.saltar, undefined);
    assert.deepEqual(ids.puntos.children.map(p => Boolean(p.disabled)), ids.puntos.children.map((_, i) => i > 0));
  });
  prueba('Cursos · cada paso se abre al completar el anterior', () => {
    const { ids, animar } = cargar('bash.html');
    ids.cartuchos.children[0].click();
    ids.ejecutar.click();
    while (animar()) {}
    assert.deepEqual(ids.puntos.children.slice(0, 3).map(p => Boolean(p.disabled)), [false, false, true]);
    ids.siguiente.click();
    assert.equal(ids.puntos.children[1].getAttribute('aria-current'), 'step');
  });
  prueba('Cursos · si quedó guardado un paso cerrado, continuar lleva al primero pendiente', () => {
    // Quien saltó pasos antes: hizo el 1 y el 5, y se quedó en el 4.
    const storage = { getItem: () => '{"0:0":{"hecho":true},"0:4":{"hecho":true},"ultima":{"t":0,"i":3}}', setItem() {} };
    const { ids } = cargar('bash.html', storage);
    ids.continuar.click();
    assert.equal(ids.puntos.children[1].getAttribute('aria-current'), 'step');
    // Lo ya completado se puede repasar.
    ids.puntos.children[4].click();
    assert.equal(ids.puntos.children[4].getAttribute('aria-current'), 'step');
  });
}
function probarPrimerosPasos(prueba) {
  prueba('Primeros pasos en pantalla · usa su temario y guarda su progreso aparte', () => {
    const guardado = {};
    const storage = { getItem: clave => guardado[clave] ?? null, setItem: (clave, valor) => { guardado[clave] = valor; } };
    const { ids, animar } = cargar('ciberinicio.html', storage);
    assert.equal(ids.cartuchos.children.length, 6);
    ids.cartuchos.children[0].click();
    assert.equal(ids['titulo-paso'].textContent, 'Tu primera orden');
    ids.ejecutar.click();
    while (animar()) {}
    assert.equal(ids.siguiente.disabled, false);
    assert.match(guardado['codigo-retro-iniciociber'], /"0:0":\{[^}]*"hecho":true/);
    assert.equal(guardado['codigo-retro-socciber'], undefined);
  });
  prueba('El camino en pantalla · lecciones, preguntas con su respuesta y progreso aparte', () => {
    const memoria = new Map();
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('camino.html', storage);
    const guardado = () => JSON.parse(memoria.get('codigo-retro-camino'));
    assert.equal(ids.cartuchos.children.length, 17);
    assert.equal(ids.cartuchos.children.at(-1).className, 'cartucho dorado');
    ids.cartuchos.children[0].click();
    assert.equal(ids['titulo-paso'].textContent, 'Proteger la información');
    assert.equal(ids.etiqueta.textContent, 'Lección');
    assert.equal(ids.prueba.hidden, true);
    assert.equal(ids.siguiente.disabled, false);
    assert.equal(ids.puntos.children[2].disabled, true);
    ids.siguiente.click();
    assert.equal(ids.esquema.hidden, false);
    assert.match(ids.esquema.textContent, /CONFIDENCIALIDAD/);
    ids.siguiente.click();
    assert.equal(ids['titulo-paso'].textContent, 'La tienda caída');
    assert.equal(ids.etiqueta.textContent, 'Pregunta');
    assert.equal(ids.prueba.hidden, false);
    assert.equal(ids.siguiente.disabled, true);
    const paso = ids.opciones.children;
    const correcta = paso.findIndex(b => b.textContent === 'La disponibilidad');
    paso[(correcta + 1) % 3].click();
    assert.match(ids.respuesta.textContent, /^Casi\. La respuesta era: La disponibilidad\. Los datos siguen/);
    assert.ok(paso.every(b => b.disabled));
    assert.deepEqual(guardado()['0:2'], { hecho: true, respuesta: (correcta + 1) % 3, acierto: false });
    assert.equal(ids.siguiente.disabled, false);
    ids.repetir.click();
    assert.equal(ids.respuesta.textContent, '');
    ids.opciones.children[correcta].click();
    assert.match(ids.respuesta.textContent, /^¡Correcto! Los datos siguen/);
    assert.equal(guardado()['0:2'].acierto, true);
    // Al volver a una pregunta contestada se ve su respuesta.
    ids.anterior.click();
    ids.siguiente.click();
    assert.match(ids.respuesta.textContent, /^¡Correcto!/);
    assert.equal(ids.repetir.hidden, false);
    assert.equal(memoria.get('codigo-retro-iniciociber'), undefined);
    const menu = cargar('index.html', storage).ids;
    assert.equal(menu['total-camino'].textContent, '3 / 179 pasos');
  });
  prueba('El camino en pantalla · final con aciertos y versión inglesa', () => {
    const memoria = new Map([['codigo-retro-camino', '{"0:2":{"hecho":true,"acierto":true},"0:3":{"hecho":true,"acierto":false}}']]);
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('camino.html', storage, LIBRE);
    ids.cartuchos.children.at(-1).click();
    ids.puntos.children.at(-1).click();
    assert.equal(ids.siguiente.textContent, 'Terminar curso');
    ids.siguiente.click();
    assert.equal(ids['final-curso'].hidden, false);
    assert.equal(ids['progreso-final'].textContent, '4 / 179 pasos completados.');
    assert.equal(ids['aciertos-final'].textContent, 'Aciertos: 1 de 60 preguntas');
    assert.equal(ids['progreso-temas'].children[0].children[3].textContent, 'Aciertos: 1 de 4 preguntas');
    const en = cargar('camino.html', storage, LIBRE, 'en').ids;
    assert.equal(en.cartuchos.children[0].firstElementChild.textContent, '1 · What is cybersecurity?');
    en.cartuchos.children[3].click();
    assert.equal(en['titulo-paso'].textContent, 'The IP address');
    assert.equal(en.etiqueta.textContent, 'Lesson');
  });
  prueba('El camino en pantalla · los temas nuevos guardan con su número y lo de antes sigue en su sitio', () => {
    // Progreso de la 1.12.0: «Contraseñas y acceso» era el tema 8 y «Tu camino», el 12.
    const memoria = new Map([['codigo-retro-camino', '{"8:0":{"hecho":true},"12:0":{"hecho":true},"ultima":{"t":8,"i":1}}']]);
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('camino.html', storage);
    const cartucho = j => ids.cartuchos.children[j].children.map(n => n.textContent);
    assert.equal(cartucho(8)[0], '9 · VPN: túneles cifrados');
    assert.equal(cartucho(8)[3], '0 / 12 pasos');
    assert.equal(cartucho(9)[0], '10 · Contraseñas y acceso');
    assert.equal(cartucho(9)[3], '1 / 11 pasos');
    assert.equal(cartucho(16)[3], '1 / 10 pasos');
    ids.continuar.click();
    assert.equal(ids.posicion.textContent, 'Contraseñas y acceso · Paso 2 de 11');
    ids.temas.click();
    ids.cartuchos.children[8].click();
    assert.equal(ids['titulo-paso'].textContent, 'Un túnel por internet');
    const guardado = JSON.parse(memoria.get('codigo-retro-camino'));
    assert.deepEqual(guardado['13:0'], { hecho: true });
    assert.deepEqual(guardado.ultima, { t: 13, i: 0 });
  });
  prueba('Linux desde cero en pantalla · «Registros a fondo» guarda con su número y lo de antes sigue en su sitio', () => {
    // Progreso de la 1.12.0: «Red y cortafuegos» era el tema 10.
    const memoria = new Map([['codigo-retro-linux', '{"10:0":{"hecho":true},"ultima":{"t":10,"i":1}}']]);
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids, animar } = cargar('linux.html', storage);
    const cartucho = j => ids.cartuchos.children[j].children.map(n => n.textContent);
    assert.equal(ids.cartuchos.children.length, 13);
    assert.equal(cartucho(10)[0], '11 · Registros a fondo');
    assert.equal(cartucho(11)[0], '12 · Red y cortafuegos');
    assert.equal(cartucho(11)[3], '1 / 9 pasos');
    assert.equal(ids.cartuchos.children.at(-1).className, 'cartucho dorado');
    ids.continuar.click();
    assert.equal(ids['titulo-paso'].textContent, 'Nombres y direcciones');
    ids.temas.click();
    ids.cartuchos.children[10].click();
    assert.equal(ids['titulo-paso'].textContent, 'Los registros de nginx');
    ids.ejecutar.click();
    while (animar()) {}
    assert.match(ids.salida.children.map(n => n.textContent).join(''), /www-data adm .* access\.log/);
    assert.equal(JSON.parse(memoria.get('codigo-retro-linux'))['12:0'].hecho, true);
    assert.equal(cargar('index.html', storage).ids['total-linux'].textContent, '2 / 116 pasos');
  });
  prueba('Logros y perfil en pantalla · rango, logros y cada curso con su progreso', () => {
    const { CURSOS } = require('../js/comun/perfil');
    const total = CURSOS.reduce((suma, c) => suma + c.total, 0);
    // Linux terminado, un paso de El camino y tres estrellas de Pico: 120 en total.
    const linux = Object.fromEntries(Array.from({ length: 116 }, (_, i) => [Math.floor(i / 9) + ':' + (i % 9), { hecho: true }]));
    const memoria = new Map([['codigo-retro-linux', JSON.stringify(linux)], ['codigo-retro-camino', '{"0:0":{"hecho":true,"acierto":true}}'],
      ['codigo-retro/robot/1/estrellas', '3']]);
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('perfil.html', storage);
    const texto = nodo => nodo.children.length ? nodo.children.map(texto).join('|') : nodo.textContent;
    assert.equal(ids.rango.textContent, 'Aprendiz');
    assert.equal(ids['avance-total'].textContent, `120 de ${total} en todo el juego · ${Math.floor(12000 / total)} %`);
    assert.equal(ids['siguiente-rango'].textContent, 'Próximo rango: Iniciado, al 15 %.');
    assert.equal(ids['cifra-logros'].textContent, '3 / 24');
    assert.equal(ids['cifra-terminados'].textContent, '1 / 22');
    assert.equal(ids.logros.children.length, 24);
    assert.equal(ids.logros.children[0].className, 'logro conseguido');
    assert.equal(texto(ids.logros.children[0].children[1]), 'Primer paso|Completa tu primer paso en cualquier curso.|Conseguido');
    assert.equal(ids.logros.children[2].className, 'logro');
    assert.equal(texto(ids.logros.children[4].children[1]), 'Pingüino|Termina Linux desde cero.|Conseguido');
    assert.deepEqual(ids.cursos.children.map(g => g.children[0].textContent), ['Aprende', 'Practica', 'Ciberseguridad']);
    assert.equal(ids.cursos.children.flatMap(g => g.children[1].children).length, 22);
    const [linuxCurso] = ids.cursos.children[0].children[1].children;
    assert.equal(linuxCurso.className, 'curso-perfil terminado');
    assert.equal(linuxCurso.children[0].href, 'linux.html');
    assert.equal(texto(linuxCurso.children[0]), 'Linux desde cero|116 / 116 pasos|');
    assert.equal(linuxCurso.children[0].children[2].children[0].style.width, '100%');
    const [pico] = ids.cursos.children[1].children[1].children.slice(1);
    assert.equal(texto(pico.children[0]), 'Pico en la mina|★ 3 / 15|');
    // En inglés, con los enlaces en inglés.
    const en = cargar('perfil.html', storage, {}, 'en').ids;
    assert.equal(en.rango.textContent, 'Apprentice');
    assert.equal(en['siguiente-rango'].textContent, 'Next rank: Initiate, at 15%.');
    assert.equal(texto(en.logros.children[0].children[1]), 'First step|Complete your first step in any course.|Unlocked');
    assert.equal(en.cursos.children[0].children[1].children[0].children[0].href, 'linux.html?lang=en');
    // El Taller: su total es el número de fichas.
    const taller = CURSOS.find(c => c.id === 'taller').total;
    assert.equal(cargar('ejercicios.html', storage).ids['fichas-taller'].children.length, taller);
  });
  prueba('Logros y perfil en pantalla · entregar banderas', () => {
    const memoria = new Map();
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('perfil.html', storage);
    const entregar = valor => {
      ids['entrada-bandera'].value = valor;
      ids['form-bandera'].emitir('submit', { preventDefault() {} });
      return ids['estado-bandera'].textContent;
    };
    assert.equal(ids['cifra-banderas'].textContent, '0 / 6');
    assert.match(entregar('FLAG{falsa}'), /no es de ningún curso/);
    assert.equal(entregar('FLAG{red_ofensiva_0a9e5c3f71b8}'), '¡Bandera capturada! Es la de Red ofensiva.');
    assert.equal(ids['entrada-bandera'].value, '');
    assert.equal(entregar('FLAG{red_ofensiva_0a9e5c3f71b8}'), 'Ya tenías la bandera de Red ofensiva.');
    assert.equal(ids['cifra-banderas'].textContent, '1 / 6');
    assert.equal(ids['lista-banderas'].children.filter(li => li.className === 'bandera capturada').length, 1);
    assert.equal(memoria.get('cr-banderas'), '["ciberred"]');
  });  prueba('Defensa SOC en pantalla · sigue usando su propio temario', () => {
    const { ids } = cargar('cibersoc.html');
    ids.cartuchos.children[0].click();
    assert.equal(ids['titulo-paso'].textContent, 'La cola de alertas');
  });
}
function probarPythonAvanzado(prueba) {
  prueba('Python avanzado en pantalla · usa su temario y guarda su progreso aparte', () => {
    const guardado = {};
    const storage = { getItem: clave => guardado[clave] ?? null, setItem: (clave, valor) => { guardado[clave] = valor; } };
    const { ids, animar } = cargar('avanzado.html', storage);
    assert.equal(ids.cartuchos.children.length, 10);
    assert.equal(ids.cartuchos.children.at(-1).className, 'cartucho dorado');
    ids.cartuchos.children[0].click();
    assert.equal(ids['titulo-paso'].textContent, 'Una lista en una línea');
    ids.ejecutar.click();
    while (animar()) {}
    assert.equal(ids.salida.children.map(n => n.textContent).join(''), '[0, 2, 4, 6, 8]\n[0, 2, 4, 6, 8]\n');
    assert.equal(ids.siguiente.disabled, false);
    assert.equal(guardado['codigo-retro/avanzado/0-0/estrellas'], '1');
    assert.equal(guardado['codigo-retro/curso/0-0/estrellas'], undefined);
  });
  prueba('Python avanzado en pantalla · una clase en el panel de variables', () => {
    const { ids, animar } = cargar('avanzado.html', undefined, LIBRE, 'en');
    ids.cartuchos.children[5].click();
    assert.equal(ids['titulo-paso'].textContent, 'A mold');
    ids.ejecutar.click();
    while (animar()) {}
    const filas = ids.variables.children.map(f => f.children.map(c => c.textContent));
    assert.deepEqual(filas.find(([nombre]) => nombre === 'toby'), ['toby', "Dog(name='Toby', age=3)"]);
  });
  prueba('Python básico en pantalla · al final invita a seguir con el avanzado', () => {
    const html = readFileSync(join(__dirname, '..', 'curso.html'), 'utf8');
    assert.match(html, /href="avanzado.html" data-t="avanzado.seguir"/);
  });
}
function probarWindows(prueba) {
  prueba('Windows desde cero en pantalla · consola de PowerShell y progreso aparte', () => {
    const guardado = {};
    const storage = { getItem: clave => guardado[clave] ?? null, setItem: (clave, valor) => { guardado[clave] = valor; } };
    const { ids, animar } = cargar('windows.html', storage);
    assert.equal(ids.cartuchos.children.length, 12);
    assert.equal(ids.cartuchos.children.at(-1).className, 'cartucho dorado');
    ids.cartuchos.children[0].click();
    assert.equal(ids['titulo-paso'].textContent, 'Tu primera orden');
    assert.equal(ids.archivo.textContent, 'Windows PowerShell');
    ids.ejecutar.click();
    while (animar()) {}
    assert.equal(ids.salida.children.map(n => n.textContent).join(''), 'PS C:\\Users\\aprendiz> whoami\nfaro7\\aprendiz\nPS C:\\Users\\aprendiz> ');
    assert.equal(ids.siguiente.disabled, false);
    assert.match(guardado['codigo-retro-windows'], /"0:0":\{[^}]*"hecho":true/);
    assert.equal(guardado['codigo-retro-linux'], undefined);
    assert.equal(cargar('index.html', storage).ids['total-windows'].textContent, '1 / 133 pasos');
  });
  prueba('Windows desde cero en pantalla · un reto se comprueba y el panel enseña los archivos', () => {
    const { ids, animar } = cargar('windows.html', undefined, LIBRE);
    ids.cartuchos.children[2].click();
    ids.puntos.children[9].click();
    assert.equal(ids['titulo-paso'].textContent, 'Ordena el escritorio');
    assert.deepEqual(ids.archivos.children.map(li => li.textContent), ['Desktop\\', 'foto1.jpg', 'foto2.jpg', 'informe.txt', 'lista.txt', 'viejo\\', 'borrador.txt']);
    escribir(ids, 'mkdir fotos\nmv *.jpg fotos');
    ids.ejecutar.click();
    while (animar()) {}
    const panel = ids.archivos.children.map(li => li.textContent + li.children.join(''));
    assert.ok(panel.includes('fotos\\ · nuevo') && panel.includes('foto1.jpg · borrado'), panel.join(' | '));
    ids.comprobar.click();
    assert.ok(ids.estado.children.every(p => p.textContent.startsWith('✔ ')), ids.estado.children.map(p => p.textContent).join('\n'));
    assert.equal(ids.siguiente.disabled, false);
  });
  prueba('Windows desde cero en pantalla · en inglés, con su temario y la consola de administrador', () => {
    const { ids } = cargar('windows.html', undefined, LIBRE, 'en');
    assert.equal(ids.cartuchos.children[0].firstElementChild.textContent, '1 · What is Windows?');
    ids.cartuchos.children[11].click();
    assert.equal(ids['titulo-paso'].textContent, 'The notice');
    assert.equal(ids.archivo.textContent, 'Administrator: Windows PowerShell');
  });
}
function probarShebang(prueba) {
  const solucion = 'echo "Faro abierto"\necho "Luz encendida"\necho "Turno listo"';
  prueba('Bash en pantalla · un ejercicio no se completa sin #!/bin/bash', () => {
    const { ids } = cargar('bash.html', undefined, LIBRE);
    ids.cartuchos.children[0].click();
    ids.puntos.children[5].click();
    assert.equal(ids.codigo.value, '');
    assert.match(ids.objetivo.textContent, /#!\/bin\/bash/);
    escribir(ids, solucion);
    ids.comprobar.click();
    assert.equal(ids.siguiente.disabled, true);
    assert.match(ids.estado.children[0].textContent, /^✘ .*#!\/bin\/bash/);
    escribir(ids, '#!/bin/bash\n' + solucion);
    ids.comprobar.click();
    assert.equal(ids.siguiente.disabled, false);
  });
  for (const curso of ['bash', 'ciberbash']) prueba(curso + ' en pantalla · ejemplos y soluciones empiezan con #!/bin/bash', () => {
    const { ids } = cargar(curso + '.html', undefined, LIBRE);
    for (let t = 0; t < ids.cartuchos.children.length; t++) {
      if (t) ids.temas.click();
      ids.cartuchos.children[t].click();
      for (let p = 0; p < ids.puntos.children.length; p++) {
        ids.puntos.children[p].click();
        const donde = ids['titulo-paso'].textContent;
        if (ids.codigo.value) assert.match(ids.codigo.value, /^#!\/bin\/bash\n/, donde);
        if (ids.reto.hidden) continue;
        ids.solucion.click();
        assert.match(ids.codigo.value, /^#!\/bin\/bash\n/, donde);
        ids.comprobar.click();
        assert.equal(ids.puntos.children[p].className, 'completo', donde);
      }
    }
  });
  prueba('Taller en pantalla · un ejercicio de Bash pide #!/bin/bash', () => {
    const { ids } = cargar('ejercicios.html');
    ids['filtro-lenguaje'].value = 'bash';
    ids['filtro-lenguaje'].onchange();
    ids['fichas-taller'].children[0].click();
    assert.equal(ids['titulo-ejercicio'].textContent, 'Mi nombre y mis argumentos');
    assert.match(ids.enunciado.children.at(-1).textContent, /#!\/bin\/bash/);
    escribir(ids, 'echo "$0"\necho "$#"');
    ids.comprobar.click();
    assert.equal(ids['titular-veredicto'].textContent, '✘ Todavía no');
    escribir(ids, '#!/bin/bash\necho "$0"\necho "$#"');
    ids.comprobar.click();
    assert.equal(ids['titular-veredicto'].textContent, '✔ ¡Correcto!');
  });
}
module.exports = prueba => {
  probarShebang(prueba);
  probarAvance(prueba);
  probarPrimerosPasos(prueba);
  probarWindows(prueba);
  probarPythonAvanzado(prueba);
  probarAtalaya(prueba);
  probarFaro(prueba);
  probarTaller(prueba);
  probarBash(prueba);
  probarBashEnIngles(prueba);
  probarAspectoBash(prueba);
  probarFinalBash(prueba);
  probarPaginas(prueba);
  probarDemos(prueba);
  probarCurso(prueba);
  probarProyecto(prueba);
  probarCursoEnIngles(prueba);
  prueba('SQL en pantalla · editor, tablas, traza y progreso bilingüe', () => {
    const datos = { 'js/sql/temas-seguridad.js': `CR.Idioma.registrar('es', 'sqlSeguridad', {
      id: 'prueba', titulo: 'Prueba', pasos: [{
        id: 'ejemplo', tipo: 'explica', titulo: 'Ejemplo', texto: ['Mira la tabla.'],
        bd: "CREATE TABLE t (id INTEGER PRIMARY KEY, nombre TEXT); INSERT INTO t VALUES (1,'Ana')",
        codigo: 'SELECT id, nombre FROM t WHERE id=?', parametros: [1]
      }]
    });`, 'js/sql/en/temas-seguridad.js': `CR.Idioma.registrar('en', 'sqlSeguridad', {
      id: 'prueba', titulo: 'Test', pasos: [{
        id: 'ejemplo', tipo: 'explica', titulo: 'Example', texto: ['Look at the table.'],
        bd: "CREATE TABLE t (id INTEGER PRIMARY KEY, name TEXT); INSERT INTO t VALUES (1,'Ana')",
        codigo: 'SELECT name FROM t'
      }]
    });` };
    const memoria = new Map();
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const es = cargar('sql.html', storage, datos).ids;
    const tarjeta = es.cartuchos.children.at(-1);
    assert.equal(tarjeta.tagName, 'A');
    assert.equal(tarjeta.href, 'sqlavanzado.html');
    assert.equal(tarjeta.children[0].textContent, 'Continúa estudiando → SQL avanzado');
    assert.equal(tarjeta.children[3].textContent, '0 / 88 pasos');
    es.cartuchos.children.at(-2).click();
    es.ejecutar.click();
    assert.equal(es.salida.children[0].children[0].tagName, 'TABLE');
    assert.equal(es.salida.children[1].textContent, '1 fila');
    assert.equal(es.tablas.children[0].children[0].textContent, 't');
    es.paso.click();
    assert.match(es.etapa.textContent, /FROM/);
    es['traza-siguiente'].click();
    assert.match(es.etapa.textContent, /WHERE/);
    es.codigo.value = "UPDATE t SET nombre='Bina'";
    es.parametros.value = '';
    es.ejecutar.click();
    assert.equal(es.tablas.children[0].children[1].children[0].children[1].children[0].className, 'modificado');
    es['restaurar-datos'].click();
    assert.equal(es.tablas.children[0].children[1].children[0].children[1].children[0].children[1].textContent, 'Ana');
    es.restaurar.click();
    assert.match(es.codigo.value, /SELECT id, nombre/);
    assert.ok(JSON.parse(memoria.get('cr-sql')).ejemplo.hecho);
    const en = cargar('sql.html', storage, datos, 'en').ids;
    en.continuar.click();
    assert.equal(en['titulo-paso'].textContent, 'Example');
    assert.equal(en.archivo.textContent, 'farm.sql');
    assert.equal(en.siguiente.disabled, false);
  });
  prueba('SQL avanzado en pantalla · usa su temario y su granja, y guarda su progreso aparte', () => {
    const memoria = new Map();
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('sqlavanzado.html', storage);
    assert.equal(ids.cartuchos.children.length, 11);
    assert.ok(ids.cartuchos.children.every(c => c.tagName !== 'A'));
    ids.cartuchos.children[9].click();
    assert.equal(ids['titulo-paso'].textContent, 'Cuenta del 1 al 5');
    assert.ok(ids.tablas.children.some(t => t.children[0].textContent === 'trabajadores'));
    ids.ejecutar.click();
    assert.equal(ids.salida.children[1].textContent, '5 filas');
    assert.ok(JSON.parse(memoria.get('cr-sql-avanzado'))['sqlav-10:1'].hecho);
    assert.equal(memoria.get('cr-sql'), undefined);
    const basico = cargar('sql.html', storage).ids;
    assert.equal(basico.cartuchos.children.at(-1).children[3].textContent, '1 / 88 pasos');
  });

  for (const modo of ['texto', 'parametros']) prueba('SQL formulario en pantalla · ' + modo, () => {
    const paso = {
      tipo: 'formulario', id: 'buscar', titulo: 'Busca animales', texto: ['Elige una especie.'],
      bd: "CREATE TABLE animales (nombre TEXT, especie TEXT); INSERT INTO animales VALUES ('Luna', 'cabra')",
      campos: [{ nombre: 'especie', etiqueta: 'Especie' }], modo,
      plantilla: "SELECT nombre FROM animales WHERE especie = '{especie}'",
      mensajes: { conFilas: 'Encontré a {nombre}', sinFilas: 'No hay animales', error: 'La consulta falló' },
      objetivo: 'Encuentra un animal.', casos: [{ valores: { especie: 'cabra' }, conFilas: true }]
    };
    const datos = { 'js/sql/temas-seguridad.js': "CR.Idioma.registrar('es', 'sqlSeguridad', " +
      JSON.stringify({ id: 'prueba', titulo: 'Prueba', pasos: [paso] }) + ");" };
    const memoria = new Map();
    const storage = { getItem: k => memoria.get(k), setItem: (k, v) => memoria.set(k, v) };
    const { ids } = cargar('sql.html', storage, datos);
    ids.cartuchos.children.at(-2).click();
    const entrada = ids.campos.children[0].children[0];
    entrada.value = 'cabra';
    ids.formulario.emitir('submit', { preventDefault() {} });
    assert.equal(ids['mensaje-form'].textContent, 'Encontré a Luna');
    assert.equal(ids['salida-form'].children[0].children[0].tagName, 'TABLE');
    assert.match(ids['consulta-final'].textContent, modo === 'texto' ? /'cabra'/ : /\?\nParámetros · "cabra"/);
    assert.ok(JSON.parse(memoria.get('cr-sql')).buscar.hecho);
  });

};
