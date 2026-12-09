(function (CR) {
  'use strict';
  if (typeof module !== 'undefined') {
    require('../comun/idioma');
    require('../sql/motor');
    require('../sql/validar');
  }
  function textoError(error) {
    const partes = [error.mensaje, error.explicacion].filter(Boolean);
    return [...new Set(partes)].join(' — ');
  }
  function comprobar(ficha, sql) {
    const fallo = CR.ValidarSQL.comprobar(ficha, sql, ficha.bd, ficha.parametros);
    if (!fallo) return { ok: true, checks: [{ ok: true, texto: CR.t('ejercicios.sql_correcto') }] };
    const texto = fallo.error ? textoError(fallo.error) : CR.t('sql.validar_' + fallo.clave, fallo.datos);
    return { ok: false, checks: [{ ok: false, texto }] };
  }
  CR.ValidarTallerSQL = { comprobar };
  if (typeof module !== 'undefined') module.exports = CR.ValidarTallerSQL;
})(globalThis.CR = globalThis.CR || {});
