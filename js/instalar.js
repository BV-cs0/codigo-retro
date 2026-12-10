// Deja instalar el juego y usarlo sin internet (ver sw.js). Solo en la web publicada:
// el .exe y los archivos abiertos desde el disco ya funcionan sin conexión.
(function (CR) {
  'use strict';
  if (location.protocol !== 'https:' || !navigator.serviceWorker) return;
  navigator.serviceWorker.register('sw.js?v=' + CR.VERSION)
    .catch(() => { /* Sin copia local, el juego funciona igual con internet. */ });
})(globalThis.CR);
