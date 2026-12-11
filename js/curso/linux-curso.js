(function (CR) {
'use strict';
// «Linux desde cero» usa la pantalla de socciber-pantalla.js con su propio temario y progreso.
// La guía es Lumen, y en la lista de archivos solo se ve la carpeta personal y lo que cambie
// fuera de ella: el resto del Ubuntu simulado taparía lo importante.
const { SpritesFaro, Shell } = CR;
const casa = Shell.SFA.identidad(CR.Idioma.actual()).home;
const propio = ruta => ruta.startsWith(casa + '/') && !/\/\./.test(ruta.slice(casa.length));
CR.CursoPantalla = {
  id: 'linux', temas: CR.CursoLinux, progreso: CR.ProgresoLinux,
  guia: (canvas, final) => SpritesFaro.animar(cuadro => {
    SpritesFaro.retrato(canvas, cuadro);
    SpritesFaro.celebrarBash(final, cuadro);
  }),
  archivos: (ruta, cambio) => Boolean(cambio) || propio(ruta)
};
})(globalThis.CR);
