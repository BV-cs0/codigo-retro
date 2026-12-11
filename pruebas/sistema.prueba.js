'use strict';
const assert = require('node:assert/strict');
const { Bash, Shell } = require('./contenido-linux');

// El Ubuntu 24.04 simulado del curso de Linux (js/shell/comandos/sistema*.js).
const correr = (codigo, opciones = {}) => Bash.correr(codigo, { sistema: true, ...opciones });

module.exports = prueba => {
  prueba('Sistema · quién eres y en qué equipo', () => {
    assert.equal(correr('whoami\nhostname\nuname -r').salida, 'aprendiz\nfaro7\n6.8.0-49-generic\n');
    assert.equal(correr('id').salida, 'uid=1000(aprendiz) gid=1000(aprendiz) groups=1000(aprendiz),4(adm),27(sudo)\n');
    assert.equal(correr('whoami\nhostname', { idioma: 'en' }).salida, 'apprentice\nbeacon7\n');
  });
  prueba('Sistema · sudo ejecuta una sola orden como root y lo apunta en auth.log', () => {
    const r = correr('sudo whoami\nwhoami\ngrep -c COMMAND= /var/log/auth.log');
    assert.equal(r.salida, 'root\naprendiz\n1\n');
    assert.match(correr('cat /etc/shadow').stderr, /Permission denied/);
    assert.match(correr('sudo cat /etc/shadow').salida, /^root:\*:/);
  });
  prueba('Sistema · sudo no abre una shell de root', () => {
    const r = correr('sudo -i');
    assert.notEqual(r.codigo, 0);
    assert.notEqual(r.stderr, '');
  });
  prueba('Sistema · un programa sin instalar se instala con apt y se quita', () => {
    assert.match(correr('tree').stderr, /Command 'tree' not found, but can be installed with:\n\nsudo apt install tree/);
    assert.equal(correr('tree').codigo, 127);
    const r = correr('sudo apt install tree\ntree /etc/ssh');
    assert.equal(r.codigo, 0);
    assert.equal(r.sistema.paquetes.get('tree'), true);
    assert.match(correr('sudo apt install -y tree\nsudo apt remove -y tree\ntree').stderr, /Command 'tree' not found/);
    assert.match(correr('apt install tree').stderr, /lock|permission|root/i);
    assert.match(correr('sudo apt install inventado').stderr, /E: Unable to locate package inventado/);
  });
  prueba('Sistema · systemctl para, arranca y habilita servicios con sudo', () => {
    assert.equal(correr('sudo systemctl stop cron\nsystemctl is-active cron\nsudo systemctl start cron\nsystemctl is-active cron').salida,
      'inactive\nactive\n');
    assert.match(correr('systemctl stop cron').stderr, /Interactive authentication required/);
    const nginx = correr('sudo systemctl disable nginx\nsystemctl is-enabled nginx', { sistema: { instalados: ['nginx'] } });
    assert.match(nginx.salida, /disabled\n$/);
    assert.equal(nginx.sistema.servicios.get('nginx').habilitado, false);
  });
  prueba('Sistema · matar el proceso de un servicio lo deja en failed', () => {
    assert.equal(correr('sudo kill 612\nsystemctl is-active ssh').salida, 'failed\n');
    assert.match(correr('sudo kill 612\njournalctl -u ssh -n 2').salida, /status=15\/TERM\n.*Failed with result 'signal'/);
    assert.match(correr('sudo kill -9 612\ngrep ssh.service /var/log/syslog').salida, /ssh\.service: Main process exited, code=killed, status=9\/KILL\n/);
  });
  prueba('Sistema · ufw guarda reglas y solo filtra al encenderlo', () => {
    const r = correr('sudo ufw allow 22/tcp\nsudo ufw --force enable\nsudo ufw status');
    assert.match(r.salida, /Status: active\n[\s\S]*22\/tcp\s+ALLOW\s+Anywhere\n/);
    assert.equal(r.sistema.ufw.activo, true);
    assert.notEqual(correr('ufw enable').codigo, 0);
  });
  prueba('Sistema · useradd, usermod y userdel cambian passwd, group y /home', () => {
    const r = correr('sudo useradd -m -s /bin/bash ana\nsudo usermod -aG sudo ana\ngroups ana\nls /home');
    assert.equal(r.salida, 'ana : ana sudo\nana\naprendiz\n');
    assert.match(r.fs.obtener('/etc/passwd').contenido, /^ana:x:1001:1001::\/home\/ana:\/bin\/bash$/m);
    assert.equal(correr('sudo useradd -m ana\nsudo userdel -r ana\nls /home').salida, 'aprendiz\n');
    assert.match(correr('useradd ana').stderr, /Permission denied|cannot lock/);
  });
  prueba('Sistema · los registros se leen por estar en adm', () => {
    assert.equal(correr('grep -c "Failed password" /var/log/auth.log').salida, '3\n');
    assert.match(correr('journalctl -u ssh -n 1').salida, /Accepted password for aprendiz/);
  });
  prueba('Sistema · las órdenes de Ubuntu solo existen dentro del curso', () => {
    for (const orden of ['apt', 'systemctl', 'useradd', 'ufw', 'journalctl']) {
      const fuera = Bash.correr(orden + ' --help');
      assert.notEqual(fuera.codigo, 0, orden);
      assert.equal(Shell.Ejecutor.disponible ? Shell.Ejecutor.disponible(orden, {}) : false, false, orden);
    }
  });
};
