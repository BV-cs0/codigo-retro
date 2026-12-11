'use strict';
require('../js/shell/ejecutor');
for (const archivo of ['curso/bash-temas', 'curso/bash-proyecto', 'curso/bash-validar', 'ejercicios/bash-retos'])
  require('../js/' + archivo);
const { CursoBash, EjerciciosBash, ValidarBash, Shell } = globalThis.CR;
const CursoBashEn = [...require('../js/curso/en/bash-temas'), require('../js/curso/en/bash-proyecto')];
const BashAvanzado = require('../js/curso/bash-avanzado-temas');
const BashAvanzadoEn = require('../js/curso/en/bash-avanzado-temas');
module.exports = { CursoBash, CursoBashEn, BashAvanzado, BashAvanzadoEn, EjerciciosBash, ValidarBash, Bash: Shell.Bash };
