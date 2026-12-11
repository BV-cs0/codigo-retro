'use strict';
const assert = require('node:assert/strict');
require('../js/shell/ejecutor');
require('../js/shell/bash');
const { Bash } = globalThis.CR.Shell;

const NOTA = 'hola mundo\nadiós mundo\nhola otra vez\nfin\n';
const nueva = () => Bash.sesionTerminal({ idioma: 'es',
  fs: { 'nota.txt': NOTA, 'notas/a.txt': 'A\n', 'notas/sub/b.txt': 'B\n' } });

module.exports = prueba => {
  prueba('sed · sustituir, borrar, imprimir y rangos', () => {
    const s = nueva();
    const casos = [
      ["sed 's/hola/HEY/' nota.txt", 'HEY mundo\nadiós mundo\nHEY otra vez\nfin\n'],
      ["sed 's/o/0/g' nota.txt", 'h0la mund0\nadiós mund0\nh0la 0tra vez\nfin\n'],
      ["sed -n '2,3p' nota.txt", 'adiós mundo\nhola otra vez\n'],
      ["sed '/adiós/d' nota.txt", 'hola mundo\nhola otra vez\nfin\n'],
      ["sed -n '$p' nota.txt", 'fin\n'],
      ["sed '2!d' nota.txt", 'adiós mundo\n'],
      ["sed '2q' nota.txt", 'hola mundo\nadiós mundo\n'],
      ["sed -n '/hola/=' nota.txt", '1\n3\n'],
      ["sed '1,/adiós/d' nota.txt", 'hola otra vez\nfin\n'],
      ["sed 's/\\(h[a-z]*\\) \\(mundo\\)/\\2 \\1/' nota.txt", 'mundo hola\nadiós mundo\nhola otra vez\nfin\n'],
      ["sed -E 's/(o)+/[&]/2' nota.txt", 'hola mund[o]\nadiós mundo\nhola [o]tra vez\nfin\n'],
      ["sed 's/HOLA/X/I' nota.txt", 'X mundo\nadiós mundo\nX otra vez\nfin\n'],
      ["echo a+b | sed 's/a+/X/'", 'Xb\n'],
      ["echo aab | sed -E 's/a+/X/'", 'Xb\n'],
      ["echo uno dos | sed -e 's/uno/1/' -e 's/dos/2/'", '1 2\n'],
      ["cat nota.txt | sed 's/mundo/world/;s/fin/end/' | tail -1", 'end\n']
    ];
    for (const [linea, salida] of casos) {
      const r = s.ejecutar(linea);
      assert.equal(r.error, '', linea);
      assert.equal(r.salida, salida, linea);
    }
  });
  prueba('sed · -i cambia el archivo y los errores son los de GNU', () => {
    const s = nueva();
    assert.equal(s.ejecutar("sed -i 's/fin/FIN/' nota.txt").salida, '');
    assert.equal(s.ejecutar('tail -1 nota.txt').salida, 'FIN\n');
    const mal = [
      ["sed 'x' nota.txt", "sed: -e expression #1, char 1: unknown command: `x'\n", 1],
      ["sed 's/a' nota.txt", "sed: -e expression #1, char 3: unterminated `s' command\n", 1],
      ["sed 's/x/y/' nada.txt", "sed: can't read nada.txt: No such file or directory\n", 2]
    ];
    for (const [linea, error, codigo] of mal) {
      const r = s.ejecutar(linea);
      assert.equal(r.error, error, linea);
      assert.equal(r.codigo, codigo, linea);
    }
  });
  prueba('tar · crear, listar y sacar un paquete', () => {
    const s = nueva();
    const crear = s.ejecutar('tar -czvf copia.tar.gz notas');
    assert.equal(crear.salida, 'notas/\nnotas/a.txt\nnotas/sub/\nnotas/sub/b.txt\n');
    assert.equal(crear.codigo, 0);
    assert.equal(s.ejecutar('tar -tf copia.tar.gz').salida, crear.salida);
    assert.match(s.ejecutar('tar -tvf copia.tar.gz').salida, /^-rw-r--r-- {6}2 2026-11-16 03:14 notas\/a\.txt$/m);
    s.ejecutar('mkdir otra');
    assert.equal(s.ejecutar('tar xzf copia.tar.gz -C otra').codigo, 0);
    assert.equal(s.ejecutar('cat otra/notas/sub/b.txt').salida, 'B\n');
    // Rutas absolutas: se guardan sin la barra del principio y se avisa.
    const absoluta = s.ejecutar('tar -cf abs.tar /home/aprendiz/notas/a.txt');
    assert.equal(absoluta.error, "tar: Removing leading `/' from member names\n");
    assert.equal(s.ejecutar('tar -tf abs.tar').salida, 'home/aprendiz/notas/a.txt\n');
  });
  prueba('tar · errores', () => {
    const s = nueva();
    const mal = [
      ['tar -tf nota.txt', 'tar: nota.txt: This does not look like a tar archive\n'],
      ['tar -f x.tar', "tar: You must specify one of the '-ctx' options\nTry 'tar --help' for more information.\n"],
      ['tar -cf vacio.tar', 'tar: Cowardly refusing to create an empty archive\n'],
      ['tar -cf x.tar nada', 'tar: nada: Cannot stat: No such file or directory\n'],
      ['tar -x', 'tar: Refusing to read archive contents from terminal (missing -f option?)\n']
    ];
    for (const [linea, error] of mal) {
      const r = s.ejecutar(linea);
      assert.equal(r.error, error, linea);
      assert.equal(r.codigo, 2, linea);
    }
  });
};
