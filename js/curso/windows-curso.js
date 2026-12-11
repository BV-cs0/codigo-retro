(function (CR) {
'use strict';
// «Windows desde cero» usa la pantalla de socciber-pantalla.js con PowerShell 5.1 (js/ps) como motor.
// La guía es Lumen, como en Linux. En la lista de archivos se ve lo que hay en la carpeta personal
// (sin AppData ni lo oculto) y lo que cambie fuera de ella.
const { SpritesFaro, PS } = CR;
const idioma = CR.Idioma.actual();
const casa = 'C:\\Users\\' + PS.EquipoDatos.IDENTIDAD[idioma].usuario;
const esCarpeta = nodo => nodo?.tipo === 'carpeta';
const visible = (ruta, nodo) => ruta.startsWith(casa + '\\') && !/^\\AppData(\\|$)/i.test(ruta.slice(casa.length)) && !nodo?.oculto;
// Las carpetas vacías del perfil (Contacts, Music…) solo estorban: se ven si tienen algún archivo.
function conArchivos(ruta, nodos) {
  const base = ruta + '\\';
  for (const [r, n] of nodos) if (r.startsWith(base) && !esCarpeta(n) && visible(r, n)) return true;
  return false;
}
const nombres = [...PS.Comandos.cmdlets().map(d => d.nombre), ...PS.Comandos.alias().map(a => a.alias),
  ...PS.Comandos.programas().map(d => d.nombre.replace(/\.exe$/i, ''))];
const opcionesEquipo = ficha => ({ ...(ficha.equipo || {}), idioma });

CR.CursoPantalla = {
  id: 'windows', temas: CR.CursoWindows, progreso: CR.ProgresoWindows,
  guia: (canvas, final) => SpritesFaro.animar(cuadro => {
    SpritesFaro.retrato(canvas, cuadro);
    SpritesFaro.celebrarBash(final, cuadro);
  }),
  archivos: (ruta, cambio, nodo, nodos) => Boolean(cambio) || (visible(ruta, nodo) && (!esCarpeta(nodo) || conArchivos(ruta, nodos))),
  motor: {
    lenguaje: 'powershell', validar: CR.ValidarPS, casa, separador: '\\', pasoAPaso: false, eco: false,
    virtuales: new Set([casa]),
    ordenes: [...new Set(nombres.map(n => n.toLowerCase()))].map(nombre => ({ nombre })),
    archivo: ficha => CR.t(ficha.equipo?.admin ? 'windows.consola_admin' : 'windows.consola'),
    inicial: ficha => PS.Equipo.crear(opcionesEquipo(ficha), idioma).disco.nodos,
    preparar: (codigo, opciones) => PS.Interprete.preparar(codigo, { ...opcionesEquipo(opciones),
      entradas: opciones.entradas, interactiva: opciones.interactiva }),
    nodos: sesion => sesion.fs.nodos,
    esCarpeta,
    variables: () => [],
    fallo: resultado => Boolean(resultado.error),
    cierre: null
  }
};
})(globalThis.CR);
