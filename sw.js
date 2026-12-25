// Quien instaló Código Retro como app tiene un service worker antiguo en /codigo-retro/.
// Este lo sustituye: borra su caché (las que empiezan por codigo-retro-; Modo Root usa modo-root-), se da de baja y manda cada pestaña a Modo Root.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', evento => {
  evento.waitUntil((async () => {
    const claves = await caches.keys();
    await Promise.all(claves.filter(clave => clave.startsWith('codigo-retro-')).map(clave => caches.delete(clave)));
    await self.registration.unregister();
    const pestanas = await self.clients.matchAll({ type: 'window' });
    pestanas.forEach(pestana => {
      const url = new URL(pestana.url);
      const ruta = url.pathname.replace(/^\/codigo-retro/, '') || '/';
      pestana.navigate('https://bv-cs0.github.io/modo-root' + ruta + url.search + url.hash);
    });
  })());
});
