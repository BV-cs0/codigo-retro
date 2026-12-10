'use strict';
require('../js/shell/ejecutor');
for (const archivo of ['curso/iniciociber-temas', 'curso/bash-validar']) require('../js/' + archivo);
const CursoInicioEn = require('../js/curso/iniciociber-temas-en');
const { CursoInicioCiber: CursoInicio, ValidarBash, Shell } = globalThis.CR;
module.exports = { CursoInicio, CursoInicioEn, ValidarBash, Bash: Shell.Bash };
