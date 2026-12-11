// Guarda el juego en el dispositivo para usarlo sin internet. Con conexión siempre pide los
// archivos nuevos; la copia guardada solo se usa cuando no hay red.
'use strict';
const PREFIJO = 'codigo-retro-';
const CACHE = PREFIJO + new URL(location.href).searchParams.get('v');
const PAGINAS = ['./', 'index.html', 'curso.html', 'sql.html', 'bash.html', 'ejercicios.html', 'terminal.html',
  'robot.html', 'mago.html', 'granja.html', 'retos.html', 'ciberbash.html', 'ciberpython.html', 'ciberred.html',
  'ciberweb.html', 'cibersoc.html', 'ciberinicio.html', 'avanzado.html', 'sqlavanzado.html', 'bashavanzado.html', 'camino.html', 'linux.html', 'windows.html', 'perfil.html', 'creador.html', 'apoya.html', 'redes.html'];
const FIJOS = ['manifest.webmanifest', 'iconos/icono-192.png', 'iconos/icono-512.png'];

// Los scripts y estilos se sacan de cada página, así no hay otra lista que mantener.
async function guardarJuego() {
  const cache = await caches.open(CACHE);
  const recursos = new Set(FIJOS);
  await Promise.all(PAGINAS.map(async pagina => {
    const respuesta = await fetch(pagina, { cache: 'reload' });
    if (!respuesta.ok) throw new Error('No se pudo guardar ' + pagina);
    const html = await respuesta.clone().text();
    for (const [, ruta] of html.matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)) recursos.add(ruta);
    await cache.put(pagina, respuesta);
  }));
  await cache.addAll([...recursos]);
}

async function borrarCopiasViejas() {
  for (const nombre of await caches.keys()) {
    if (nombre.startsWith(PREFIJO) && nombre !== CACHE) await caches.delete(nombre);
  }
  await self.clients.claim();
}

async function responder(peticion) {
  const cache = await caches.open(CACHE);
  let respuesta;
  try {
    respuesta = await fetch(peticion);
  } catch (error) {
    // Sin red. Las páginas llevan ?lang=…, que no cambia el archivo.
    const guardada = await cache.match(peticion, { ignoreSearch: peticion.mode === 'navigate' });
    if (guardada) return guardada;
    throw error;
  }
  if (respuesta.status === 200) {
    await cache.put(peticion, respuesta.clone()).catch(() => { /* Sin sitio: se sirve igual. */ });
  }
  return respuesta;
}

self.addEventListener('install', evento => {
  self.skipWaiting();
  evento.waitUntil(guardarJuego());
});
self.addEventListener('activate', evento => evento.waitUntil(borrarCopiasViejas()));
self.addEventListener('fetch', evento => {
  const { request } = evento;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  evento.respondWith(responder(request));
});
