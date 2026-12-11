(function (CR) {
'use strict';
const { Atalaya, ProgresoAtalaya, Nix, TecladoFaro } = CR;
const $ = id => document.getElementById(id);
const t = CR.t;
const idioma = CR.Idioma.actual();
const retos = Atalaya.lista(idioma);
const progreso = ProgresoAtalaya.navegador();
const input = $('linea'), salida = $('salida'), pantalla = $('pantalla');
const cierre = $('cierre'), final = $('final'), etica = $('etica');
let reto, sesion, pistas, pregunta, resuelto;
// En el móvil la lista va plegada: abierta, deja el reto y la terminal varias pantallas más abajo.
const estrecha = matchMedia('(max-width: 650px)');
function nodo(tag, texto) {
  const n = document.createElement(tag);
  n.textContent = texto;
  return n;
}
function tablero() {
  $('total').textContent = t('atalaya.total', progreso.resumen());
  $('ver-final').hidden = !terminado();
  $('categorias').replaceChildren(...Atalaya.categorias.map(categoria => {
    const seccion = nodo('section', '');
    seccion.className = 'faro-panel';
    const lista = retos.filter(r => r.categoria === categoria);
    seccion.append(nodo('h3', categoria + ' · ' + t('atalaya.' + categoria)));
    if (!lista.length) seccion.append(nodo('p', t('atalaya.empty')));
    for (const r of lista) {
      const puntos = progreso.mejor(r.id);
      const boton = nodo('button', (puntos ? '✓ ' : '') + r.id + ' · ' + r.titulo + ' · ' +
        t('atalaya.points', { puntos: puntos || r.puntos }));
      boton.type = 'button';
      boton.setAttribute('aria-pressed', String(r === reto));
      boton.addEventListener('click', () => elegir(r));
      seccion.append(boton);
    }
    return seccion;
  }));
}
function chuleta(comandos, destino) {
  const dl = nodo('dl', '');
  // Los retos de Windows traen su propia chuleta de PowerShell.
  if (reto.chuleta) {
    for (const [orden, ejemplo] of reto.chuleta) dl.append(nodo('dt', orden), nodo('dd', ejemplo));
    return destino.replaceChildren(dl);
  }
  for (const comando of new Set(comandos)) {
    const ficha = CR.Shell.Ayuda.ficha(comando, idioma);
    dl.append(nodo('dt', comando), nodo('dd', ficha?.ejemplos.join('\n') ?? comando));
  }
  destino.replaceChildren(dl);
}
function textoPrompt() {
  if (sesion.windows) return pregunta ?? sesion.prompt();
  const { usuario, maquina, home } = sesion.identidad;
  const ruta = sesion.cwd === home || sesion.cwd.startsWith(home + '/') ? '~' + sesion.cwd.slice(home.length) : sesion.cwd;
  return pregunta ?? usuario + '@' + maquina + ':' + ruta + '$';
}
function prompt() { $('prompt').textContent = textoPrompt(); }
function desplazar() { pantalla.scrollTop = pantalla.scrollHeight; }
// En el móvil es muy difícil seleccionar la bandera entera con el dedo: cada una lleva su botón.
function banderaCopiable(valor) {
  const caja = nodo('span', '');
  const texto = nodo('span', valor);
  texto.className = 'bandera-texto';
  const boton = nodo('button', t('atalaya.copy'));
  boton.type = 'button';
  boton.className = 'copiar-bandera';
  boton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(valor);
      boton.textContent = t('atalaya.copied');
    } catch {
      // Sin portapapeles (o sin permiso): la bandera va directa al campo de entrega.
      $('bandera').value = valor;
      boton.textContent = t('atalaya.filled');
    }
  });
  caja.append(texto, boton);
  return caja;
}
// FLAG{...} es el ejemplo de la ayuda, no una bandera. El grupo hace que split las conserve.
const BANDERA = /(FLAG\{(?!\.{3}\})[^{}\s]+\})/;
function lineaSalida(texto, estilo) {
  // Las banderas quedan en las posiciones impares.
  const trozos = estilo === 'usuario' ? [texto] : texto.split(BANDERA);
  const linea = nodo('span', trozos.length > 1 ? '' : texto);
  if (trozos.length > 1) linea.append(...trozos.map((trozo, i) => i % 2 ? banderaCopiable(trozo) : trozo));
  if (estilo) linea.className = estilo;
  return linea;
}
function escribir(eventos) {
  for (const { texto, estilo } of eventos) {
    if (estilo === 'limpiar') salida.replaceChildren();
    else salida.append(lineaSalida(texto, estilo));
  }
}
function iniciar(actual, enfocar = false) {
  reto = actual;
  sesion = Atalaya.sesion(reto, idioma);
  // Las tablas de PowerShell no se parten: en pantallas estrechas se desplazan de lado.
  document.getElementById('pantalla').classList.toggle('consola-windows', Boolean(sesion.windows));
  progreso.abrir(reto.id);
  pistas = 0;
  pregunta = null;
  resuelto = false;
  $('guardia').hidden = false;
  $('titulo-reto').textContent = reto.id + ' · ' + reto.titulo;
  $('texto-reto').textContent = reto.nix;
  $('pista').disabled = !reto.pistas.length;
  $('texto-pista').textContent = '';
  input.value = '';
  input.type = 'text';
  $('bandera').value = '';
  $('resultado-bandera').textContent = '';
  teclado.reset();
  salida.replaceChildren();
  prompt();
  tablero();
  actualizarPuntos();
  chuleta([...reto.cierre.comandos, 'help', 'man', 'base64', 'xxd', 'md5sum', 'sha256sum',
    'curl', 'find', 'ls', 'sudo', idioma === 'en' ? 'submit' : 'enviar'], $('chuleta'));
  if (enfocar) input.focus();
}
function plegar() { $('lista-retos').open = !estrecha.matches; }
function elegir(actual) {
  if (!estrecha.matches) return iniciar(actual, true);
  // Sin enfocar la terminal: el teclado del móvil taparía el enunciado.
  iniciar(actual);
  plegar();
  $('guardia').scrollIntoView();
}
function actualizado() {
  progreso.resolver(reto.id, reto.puntos, pistas);
  resuelto = true;
  tablero();
  $('hecho').textContent = reto.cierre.hecho;
  $('defensa').textContent = reto.cierre.defensa;
  $('comandos-usados').textContent = reto.cierre.comandos.join(', ');
  cierre.showModal();
}
function terminado() {
  return progreso.mejor('E4') > 0 || (retos.length > 0 && retos.every(r => progreso.mejor(r.id) > 0));
}
function mostrarFinal() {
  $('final-total').textContent = t('atalaya.total', progreso.resumen());
  final.showModal();
}
function enviar(e) {
  e.preventDefault();
  const linea = input.value;
  escribir([{ texto: textoPrompt() + (input.type === 'password' ? '' : ' ' + linea) + '\n', estilo: 'usuario' }]);
  sesion.columnas = Math.max(16, Math.floor((pantalla.clientWidth - 28) / (parseFloat(getComputedStyle(input).fontSize) * .6)));
  const r = sesion.ejecutar(linea);
  escribir(r.eventos);
  pregunta = r.pregunta ?? null;
  input.type = r.oculta ? 'password' : 'text';
  input.value = '';
  teclado.reset();
  prompt();
  desplazar();
  if (sesion.entrega.correcta && !resuelto) actualizado();
}
function pegarBandera(e) {
  e.preventDefault();
  const valor = $('bandera').value.trim();
  if (!valor) return;
  const { ok, mensaje } = CR.Shell.entregarBandera(sesion, valor);
  $('resultado-bandera').textContent = mensaje;
  $('resultado-bandera').className = ok ? 'acierto' : 'fallo';
  if (ok && !resuelto) actualizado();
}
function actualizarPuntos() {
  $('puntos-reto').textContent = t('atalaya.points', { puntos: reto.puntos * Math.max(.5, 1 - pistas * .25) });
}
const teclado = TecladoFaro.conectar(input, () => sesion, {
  limpiar: () => salida.replaceChildren(),
  cancelar() {
    sesion.cancelar();
    pregunta = null;
    input.type = 'text';
    prompt();
  },
  listar(lista) { escribir([{ texto: lista.join('  ') + '\n' }]); desplazar(); }
});
$('orden').addEventListener('submit', enviar);
$('entrega').addEventListener('submit', pegarBandera);
$('reiniciar').addEventListener('click', () => iniciar(reto, true));
$('pista').addEventListener('click', () => {
  $('texto-pista').textContent = reto.pistas[pistas++];
  $('pista').disabled = pistas >= reto.pistas.length;
  actualizarPuntos();
});
$('cerrar-reto').addEventListener('click', () => cierre.close());
cierre.addEventListener('close', () => { if (terminado()) mostrarFinal(); else input.focus(); });
$('ver-final').addEventListener('click', mostrarFinal);
$('cerrar-final').addEventListener('click', () => final.close());
final.addEventListener('close', () => input.focus());
$('abrir-etica').addEventListener('click', () => etica.showModal());
etica.addEventListener('cancel', e => { if (!progreso.etica()) e.preventDefault(); });
$('aceptar-etica').addEventListener('click', () => { progreso.aceptar(); etica.close(); });
Nix.animar($('nix'), $('nix-final'));
estrecha.addEventListener?.('change', plegar);
plegar();
const inicial = retos.find(r => r.id === progreso.actual()) ?? retos[0];
if (inicial) iniciar(inicial);
else tablero();
if (!progreso.etica()) etica.showModal();
})(globalThis.CR);
