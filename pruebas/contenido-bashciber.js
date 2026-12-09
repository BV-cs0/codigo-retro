'use strict';
require('../js/shell/ejecutor');
for (const archivo of ['curso/bashciber-temas', 'curso/bash-validar']) require('../js/' + archivo);
const CursoBashCiberEn = require('../js/curso/bashciber-temas-en');
const { CursoBashCiber, ValidarBash, Shell } = globalThis.CR;
module.exports = { CursoBashCiber, CursoBashCiberEn, ValidarBash, Bash: Shell.Bash };
