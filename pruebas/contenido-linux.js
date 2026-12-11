'use strict';
require('../js/shell/ejecutor');
for (const archivo of ['curso/linux-temas', 'curso/bash-validar']) require('../js/' + archivo);
const CursoLinuxEn = require('../js/curso/en/linux-temas');
const { CursoLinux, ValidarBash, Shell } = globalThis.CR;
module.exports = { CursoLinux, CursoLinuxEn, ValidarBash, Bash: Shell.Bash, Shell };
