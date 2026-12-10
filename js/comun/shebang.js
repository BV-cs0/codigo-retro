// Un script de Bash de verdad empieza con la línea que dice qué programa lo ejecuta.
(function (CR) {
  'use strict';
  const VALIDA = /^#![ \t]*(?:\/(?:usr\/)?bin\/bash|\/usr\/bin\/env[ \t]+bash)(?:[ \t]+-\w+)*[ \t]*(?:\r?\n|$)/;
  const valido = codigo => VALIDA.test(codigo);
  // Para los ejemplos y soluciones del juego. Un editor vacío se queda vacío: ahí la escribe el jugador.
  const poner = codigo => !codigo || codigo.startsWith('#!') ? codigo : '#!/bin/bash\n' + codigo;
  // Añade el requisito al resultado de corregir un ejercicio.
  function exigir(resultado, codigo) {
    const ok = valido(codigo);
    const requisito = { ok, texto: CR.t(ok ? 'bash.shebang_bien' : 'bash.shebang_falta') };
    return { ok: ok && resultado.ok, checks: [requisito, ...resultado.checks] };
  }
  CR.Shebang = { valido, poner, exigir };
})(globalThis.CR ||= {});
