(function (CR) {
  'use strict';
  // Textos del curso «Windows desde cero» y de su validador (js/ps/validar.js).
  Object.assign(CR.Idiomas.es, {
    "windows.diferencia": "en la línea {linea} esperaba «{esperaba}» y salió «{obtuviste}».",
    "windows.nada": "nada",
    "windows.comprueba_orden": "Comprobación: {orden}",
    "windows.sin_errores": "Sin errores en rojo",
    "windows.usa_tuberia": "Usa una tubería |",
    "windows.usa_variable": "Guarda algo en una variable",
    "windows.usa_if": "Usa if",
    "windows.usa_foreach": "Recorre una lista con foreach o ForEach-Object",
    "windows.usa_orden": "Usa {orden}",
    "windows.consejo_sudo": "En Windows no hay sudo: los cambios del sistema se hacen desde un PowerShell abierto como administrador.",
    "windows.consejo_orden": "PowerShell no conoce esa orden. Revisa cómo se escribe o búscala con Get-Command *palabra*.",
    "windows.consejo_parametro": "Algún parámetro no es correcto. Mira los que admite la orden con Get-Help y su nombre.",
    "windows.consejo_permiso": "Windows ha denegado el acceso. ¿Hace falta ser administrador para esto?",
    "windows.consola": "Windows PowerShell",
    "windows.consola_admin": "Administrador: Windows PowerShell"
  });
  Object.assign(CR.Idiomas.en, {
    "windows.diferencia": "on line {linea} expected “{esperaba}” and got “{obtuviste}”.",
    "windows.nada": "nothing",
    "windows.comprueba_orden": "Check: {orden}",
    "windows.sin_errores": "No errors in red",
    "windows.usa_tuberia": "Use a pipeline |",
    "windows.usa_variable": "Store something in a variable",
    "windows.usa_if": "Use if",
    "windows.usa_foreach": "Go through a list with foreach or ForEach-Object",
    "windows.usa_orden": "Use {orden}",
    "windows.consejo_sudo": "Windows has no sudo: system changes are made from a PowerShell opened as administrator.",
    "windows.consejo_orden": "PowerShell does not know that command. Check the spelling or search for it with Get-Command *word*.",
    "windows.consejo_parametro": "One of the parameters is wrong. See the ones the command takes with Get-Help and its name.",
    "windows.consejo_permiso": "Windows denied access. Do you need to be an administrator for this?",
    "windows.consola": "Windows PowerShell",
    "windows.consola_admin": "Administrator: Windows PowerShell"
  });
})(globalThis.CR);
