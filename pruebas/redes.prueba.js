'use strict';
const assert = require('node:assert/strict');
require('../js/shell/ejecutor');
require('../js/shell/bash');
const Redes = require('../js/redes/misiones');
const { Bash, Base } = globalThis.CR.Shell;

const sesion = (mision, idioma) => Bash.sesionTerminal({ ...mision, idioma, mision });

module.exports = prueba => {
  for (const idioma of ['es', 'en']) {
    const { capitulos } = Redes.construir(idioma);
    prueba('Redes ' + idioma + ' · 3 capítulos de 5 misiones', () => {
      assert.equal(capitulos.length, 3);
      assert.ok(capitulos.every(c => c.misiones.length === 5 && c.simulado));
      assert.deepEqual(capitulos.flatMap(c => c.misiones.map(m => m.id)),
        ['1-1', '1-2', '1-3', '1-4', '1-5', '2-1', '2-2', '2-3', '2-4', '2-5', '3-1', '3-2', '3-3', '3-4', '3-5']);
    });
    for (const mision of capitulos.flatMap(c => c.misiones)) {
      prueba('Redes ' + idioma + ' · ' + mision.id + ' · ' + mision.titulo, () => {
        const s = sesion(mision, idioma);
        assert.ok(Redes.objetivos(mision, s).every(o => !o), 'sin hacer nada no se cumple');
        for (const linea of mision.solucion) {
          const r = s.ejecutar(linea);
          assert.equal(r.error, '', linea);
          assert.equal(r.codigo, 0, linea);
        }
        assert.ok(Redes.objetivos(mision, s).every(Boolean));
        assert.ok(mision.texto && mision.cierre && mision.pistas.length >= 2);
      });
    }
    prueba('Redes ' + idioma + ' · un equipo apagado no contesta al ping ni a nmap', () => {
      const mision = capitulos[0].misiones[3];
      const s = sesion(mision, idioma);
      const relevo = idioma === 'en' ? 'relay' : 'relevo';
      const r = s.ejecutar('ping -c 2 ' + relevo);
      assert.equal(r.codigo, 1);
      assert.match(r.salida, /Destination Host Unreachable/);
      assert.match(s.ejecutar('nmap ' + relevo).salida, /0 hosts up/);
      assert.match(s.ejecutar('nmap -sn 10.7.0.0/24').salida, /\(6 hosts up\)/);
    });
  }
  prueba('Redes · /etc/hosts manda en ping y dig pregunta al DNS', () => {
    const mision = Redes.construir('es').capitulos[1].misiones[3];
    const s = sesion(mision, 'es');
    assert.match(s.ejecutar('ping -c 1 radio').salida, /198\.51\.100\.23/);
    assert.equal(s.ejecutar('dig +short radio.faro.lan').salida, '10.7.0.20\n');
    assert.match(s.ejecutar('dig nada.faro.lan').salida, /NXDOMAIN/);
  });
  prueba('Redes · traceroute se corta y nmap enseña versiones', () => {
    const { capitulos } = Redes.construir('es');
    const corte = sesion(capitulos[1].misiones[4], 'es').ejecutar('traceroute -m 6 ejemplo.org').salida;
    assert.match(corte, / 4 {2}\* \* \*/);
    assert.equal(corte.trim().split('\n').length, 7);
    const s = sesion(capitulos[2].misiones[4], 'es');
    assert.match(s.ejecutar('nmap -sV -p 21 camara').salida, /21\/tcp open {3}ftp {5}vsftpd 2\.3\.4/);
    assert.match(s.ejecutar('nmap -p 1-30 boya').salida, /23\/tcp open/);
  });
  prueba('Redes · las órdenes del laboratorio solo existen en el laboratorio', () => {
    for (const nombre of ['traceroute', 'dig', 'nmap']) assert.ok(Base.soloLab.has(nombre));
    const normal = Bash.sesionTerminal({ idioma: 'es' });
    assert.equal(normal.ejecutar('nmap boya').codigo, 127);
    const lab = sesion(Redes.construir('es').capitulos[0].misiones[0], 'es');
    assert.match(lab.ejecutar('help').salida, /^nmap /m);
  });
};
