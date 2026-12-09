'use strict';
require('../js/shell/ejecutor');
for (const archivo of ['curso/socciber-temas', 'curso/bash-validar']) require('../js/' + archivo);
const CursoSocCiberEn = require('../js/curso/socciber-temas-en');
const { CursoSocCiber, ValidarBash, Shell } = globalThis.CR;
module.exports = { CursoSocCiber, CursoSocCiberEn, ValidarBash, Bash: Shell.Bash };
