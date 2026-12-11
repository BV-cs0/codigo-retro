// Página «Logros y perfil»: rango, logros y progreso de cada curso.
(function (CR) {
  'use strict';
  const $ = id => document.getElementById(id);
  const t = CR.t;
  function nodo(tag, clase, texto) {
    const elemento = document.createElement(tag);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }
  // Los enlaces que se crean aquí no pasan por Idioma.aplicar: llevan el idioma a mano.
  const enlace = pagina => CR.Idioma.actual() === 'en' ? pagina + '?lang=en' : pagina;

  // Medalla de 12 × 13 píxeles: cinta (c), borde (o), cara (x), brillo (b) y estrella (e).
  const MEDALLA = [
    '.cc......cc.', '..cc....cc..', '...cc..cc...', '....cccc....', '...oooooo...', '..oxxxxxxo..', '.oxbxxexxxo.',
    '.oxxxeeexxo.', '.oxeeeeeeeo.', '.oxxeeeeexo.', '.oxxexxxexo.', '..oxxxxxxo..', '...oooooo...'
  ];
  const COLORES = {
    hito: ['#f1d479', '#9a7a2c'], aprende: ['#89ede3', '#2f7f78'], practica: ['#a9f4c1', '#3d8a57'],
    ciber: ['#d6b4ff', '#6c459f'], rojo: ['#ff9a9a', '#a33d4a'], azul: ['#9cc1ff', '#3b5fa8'], morado: ['#c99bff', '#6a3aa8']
  };
  function medalla(canvas, color, conseguida) {
    const [cara, borde] = conseguida ? COLORES[color] : ['#3b3350', '#54476a'];
    const paleta = conseguida ? { c: '#c25b6e', o: borde, x: cara, b: '#fff2dc', e: borde } : { c: '#2a2438', o: borde, x: cara, b: borde, e: borde };
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 12, 13);
    MEDALLA.forEach((fila, y) => [...fila].forEach((letra, x) => {
      if (!paleta[letra]) return;
      ctx.fillStyle = paleta[letra];
      ctx.fillRect(x, y, 1, 1);
    }));
  }
  function barra(hechos, total) {
    const fondo = nodo('span', 'barra-avance'), relleno = nodo('span');
    fondo.setAttribute('aria-hidden', 'true');
    relleno.style.width = (100 * hechos / total) + '%';
    fondo.append(relleno);
    return fondo;
  }

  function pintarResumen(perfil) {
    const rango = id => t('perfil.rango_' + id);
    $('rango').textContent = rango(perfil.rango);
    $('avance-total').textContent = t('perfil.avance', { hechos: perfil.hechos, total: perfil.total, porcentaje: perfil.porcentaje });
    $('barra-total').replaceChildren(barra(perfil.hechos, perfil.total));
    $('siguiente-rango').textContent = perfil.siguiente
      ? t('perfil.siguiente', { rango: rango(perfil.siguiente.id), porcentaje: perfil.siguiente.desde })
      : t('perfil.rango_maximo');
    const conseguidos = perfil.logros.filter(l => l.conseguido).length;
    $('cifra-logros').textContent = conseguidos + ' / ' + perfil.logros.length;
    $('cifra-terminados').textContent = perfil.terminados + ' / ' + perfil.cursos.length;
    medalla($('insignia-rango'), 'hito', perfil.hechos > 0);
  }

  function logro({ id, color, conseguido }) {
    const item = nodo('li', conseguido ? 'logro conseguido' : 'logro');
    const dibujo = nodo('canvas');
    Object.assign(dibujo, { width: 12, height: 13 });
    dibujo.setAttribute('aria-hidden', 'true');
    medalla(dibujo, color, conseguido);
    const texto = nodo('div');
    texto.append(nodo('h3', '', t('perfil.logro_' + id)), nodo('p', '', t('perfil.logro_' + id + '_texto')),
      nodo('p', 'estado-logro', t(conseguido ? 'perfil.conseguido' : 'perfil.pendiente')));
    item.append(dibujo, texto);
    return item;
  }

  function curso({ nombre, pagina, unidad, hechos, total }) {
    const item = nodo('li', hechos >= total ? 'curso-perfil terminado' : 'curso-perfil');
    const vinculo = nodo('a');
    vinculo.href = enlace(pagina);
    vinculo.append(nodo('span', 'nombre-curso', t(nombre)), nodo('span', 'cuenta-curso', t('perfil.unidad_' + unidad, { hechos, total })),
      barra(hechos, total));
    item.append(vinculo);
    return item;
  }

  const GRUPOS = [['aprende', 'menu.aprende'], ['practica', 'menu.practica'], ['ciber', 'menu.ciberseguridad']];
  function pintarCursos(cursos) {
    $('cursos').replaceChildren(...GRUPOS.map(([grupo, titulo]) => {
      const bloque = nodo('div', 'grupo-perfil');
      const lista = nodo('ul', 'lista-cursos');
      lista.append(...cursos.filter(c => c.grupo === grupo).map(curso));
      bloque.append(nodo('h3', '', t(titulo)), lista);
      return bloque;
    }));
  }

  // Banderas: una por curso de ciber, con su nombre y si ya está capturada.
  function pintarBanderas(perfil) {
    const capturadas = CR.Banderas.capturadas();
    $('cifra-banderas').textContent = perfil.banderas + ' / ' + CR.Perfil.BANDERAS;
    $('lista-banderas').replaceChildren(...CR.Banderas.CURSOS.map(id => {
      const datos = perfil.cursos.find(c => c.id === id);
      const tiene = capturadas.has(id);
      return nodo('li', tiene ? 'bandera capturada' : 'bandera', (tiene ? '🚩 ' : '· ') + t(datos.nombre));
    }));
  }
  $('form-bandera').addEventListener('submit', evento => {
    evento.preventDefault();
    const entrada = $('entrada-bandera');
    const resultado = CR.Banderas.capturar(entrada.value);
    const nombre = resultado && t(CR.Perfil.CURSOS.find(c => c.id === resultado.curso).nombre);
    $('estado-bandera').textContent = !resultado ? t('banderas.mala')
      : t(resultado.nueva ? 'banderas.buena' : 'banderas.repetida', { curso: nombre });
    if (resultado) entrada.value = '';
    actualizar();
  });

  function actualizar() {
    CR.ProgresoFaro.refrescar();
    CR.ProgresoRedes.refrescar();
    const perfil = CR.Perfil.resumen(CR);
    pintarResumen(perfil);
    $('logros').replaceChildren(...perfil.logros.map(logro));
    pintarCursos(perfil.cursos);
    pintarBanderas(perfil);
  }
  actualizar();
  // Al volver con el botón Atrás desde un curso, el progreso puede haber cambiado.
  window.addEventListener('pageshow', actualizar);
})(globalThis.CR);
