'use strict';
require('../js/shell/ejecutor');
for (const archivo of ['curso/redciber-temas', 'curso/bash-validar']) require('../js/' + archivo);
const CursoRedCiberEn = require('../js/curso/redciber-temas-en');
const { CursoRedCiber, ValidarBash, Shell } = globalThis.CR;
module.exports = { CursoRedCiber, CursoRedCiberEn, ValidarBash, Bash: Shell.Bash };
