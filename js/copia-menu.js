// Botones del menú para descargar y recuperar el progreso.
(function (CR) {
  'use strict';
  const $ = id => document.getElementById(id);
  const avisar = clave => { $('aviso-progreso').textContent = CR.t(clave); };

  function descargar() {
    const fecha = new Date().toISOString().slice(0, 10);
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(new Blob([CR.Copia.exportar(localStorage, fecha)], { type: 'application/json' }));
    enlace.download = 'codigo-retro-progreso-' + fecha + '.json';
    enlace.click();
    // Algunos navegadores cancelan la descarga si se libera el enlace al momento.
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
    avisar('copia.descargado');
  }

  async function recuperar() {
    const campo = $('archivo-progreso');
    const [archivo] = campo.files;
    // Se vacía para que elegir otra vez el mismo archivo vuelva a avisar.
    campo.value = '';
    if (!archivo) return;
    // Un archivo que no se puede leer cuenta como no válido.
    const datos = CR.Copia.leer(await archivo.text().catch(() => ''));
    if (!datos) return avisar('copia.no_valido');
    if (!confirm(CR.t('copia.confirmar'))) return;
    try {
      CR.Copia.restaurar(localStorage, datos);
    } catch {
      return avisar('copia.sin_espacio');
    }
    location.reload();
  }

  $('descargar-progreso').addEventListener('click', descargar);
  $('recuperar-progreso').addEventListener('click', () => $('archivo-progreso').click());
  $('archivo-progreso').addEventListener('change', recuperar);
})(globalThis.CR);
