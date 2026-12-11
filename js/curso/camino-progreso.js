(function (CR) {
'use strict';
// Progreso de «El camino a la ciberseguridad». Cada paso guarda { hecho } y, si es pregunta,
// también { respuesta, acierto } de la última vez que se contestó.
const clave = 'codigo-retro-camino';
let memoria = {}, persistente = true;
function leer() {
  if (!persistente) return memoria;
  try { return JSON.parse(localStorage.getItem(clave)) || memoria; }
  catch { return memoria; }
}
function guardar(id, datos) {
  const actual = leer();
  actual[id] = { ...actual[id], ...datos };
  memoria = actual;
  try { localStorage.setItem(clave, JSON.stringify(actual)); }
  catch { persistente = false; }
}
const contar = (tema, campo) => Object.entries(leer()).filter(([k, v]) => k.startsWith(tema) && v[campo]).length;
CR.ProgresoCamino = {
  guardar, estado: id => leer()[id] || {},
  total: (tema = '') => contar(tema, 'hecho'),
  aciertos: (tema = '') => contar(tema, 'acierto')
};
})(globalThis.CR = globalThis.CR || {});
