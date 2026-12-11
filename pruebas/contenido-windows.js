'use strict';
// Carga el PowerShell simulado (validar.js trae todos sus módulos) y los dos temarios de «Windows desde cero».
require('../js/ps/validar');
require('../js/curso/windows-temas');
const CursoWindowsEn = require('../js/curso/en/windows-temas');
const { CursoWindows, ValidarPS, PS } = globalThis.CR;
// Lo que se ve en la consola sin las líneas del prompt: salida, avisos y errores, en orden.
const consola = resultado => resultado.eventos.filter(e => e.estilo !== 'eco').map(e => e.texto).join('');
module.exports = { CursoWindows, CursoWindowsEn, ValidarPS, PS, consola };
