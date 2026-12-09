'use strict';
require('../js/shell/ejecutor');
for (const archivo of ['curso/webciber-temas', 'curso/bash-validar']) require('../js/' + archivo);
const CursoWebCiberEn = require('../js/curso/webciber-temas-en');
const { CursoWebCiber, ValidarBash, Shell } = globalThis.CR;
module.exports = { CursoWebCiber, CursoWebCiberEn, ValidarBash, Bash: Shell.Bash };
