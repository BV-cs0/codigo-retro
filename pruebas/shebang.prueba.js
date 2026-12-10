'use strict';
const assert = require('node:assert/strict');
require('../js/comun/shebang');
const { valido, poner } = globalThis.CR.Shebang;

module.exports = prueba => {
  prueba('Shebang · reconoce las formas correctas de la primera línea', () => {
    for (const bien of ['#!/bin/bash\necho a', '#!/bin/bash', '#! /bin/bash\n', '#!/usr/bin/bash\n',
      '#!/usr/bin/env bash\n', '#!/bin/bash -e\n', '#!/bin/bash\r\necho a'])
      assert.equal(valido(bien), true, JSON.stringify(bien));
    for (const mal of ['', 'echo a', '\n#!/bin/bash', ' #!/bin/bash', '#/bin/bash', '#!bin/bash', '#!/bin/sh',
      '#!/bin/bashx', '# !/bin/bash', '#!\n/bin/bash'])
      assert.equal(valido(mal), false, JSON.stringify(mal));
  });
  prueba('Shebang · solo se añade a los scripts que no empiezan con uno', () => {
    assert.equal(poner('echo a'), '#!/bin/bash\necho a');
    assert.equal(poner('#!/bin/bash\necho a'), '#!/bin/bash\necho a');
    assert.equal(poner(''), '');
  });
};
