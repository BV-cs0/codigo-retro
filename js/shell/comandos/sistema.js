(function (CR) {
'use strict';
// Un Ubuntu simulado para el curso de Linux: archivos del sistema, usuarios y grupos, sudo y registros.
// sistema-servicios.js añade apt, systemctl, journalctl, ss, ufw y cowsay.
// Solo existe en las sesiones que piden { sistema }: El Faro y los demás cursos no lo ven.
const S = CR.Shell;
const { registrar, opciones, soloSistema } = S.Base;
const t = CR.t;
const localizar = clave => idioma => t[idioma](clave);
const AHORA = 3 * 3600 + 14 * 60; // 03:14:00, la hora fija del simulador.
const DIA = 20043; // 16/11/2024 en días desde 1970, como lo cuenta /etc/shadow.
const rutas = { sudo: '/usr/bin/sudo' };
const catalogo = {
  cowsay: { version: '3.03+dfsg2-8', resumen: 'configurable talking cow', ordenes: { cowsay: '/usr/games/cowsay' } },
  cron: { version: '3.0pl1-184ubuntu2', resumen: 'process scheduling daemon', base: true },
  curl: { version: '8.5.0-2ubuntu10.5', resumen: 'command line tool for transferring data with URL syntax', base: true },
  nginx: { version: '1.24.0-2ubuntu7.1', resumen: 'small, powerful, scalable web/proxy server', archivos: {
    '/var/www/': null, '/var/www/html/': null,
    '/var/www/html/index.nginx-debian.html': '<!DOCTYPE html>\n<html>\n<head>\n<title>Welcome to nginx!</title>\n</head>\n' +
      '<body>\n<h1>Welcome to nginx!</h1>\n<p>If you see this page, the nginx web server is successfully installed and working.</p>\n</body>\n</html>\n'
  } },
  'openssh-server': { version: '1:9.6p1-3ubuntu13.5', resumen: 'secure shell (SSH) server, for secure access from remote machines', base: true },
  tree: { version: '2.1.1-2ubuntu3', resumen: 'displays an indented directory tree, in color', ordenes: { tree: '/usr/bin/tree' } },
  ufw: { version: '0.36.2-6', resumen: 'program for managing a Netfilter firewall', base: true }
};
const servicios = {
  cron: { paquete: 'cron', descripcion: 'Regular background program processing daemon', pid: 580,
    procesos: [['root', '/usr/sbin/cron -f -P']], puertos: [] },
  nginx: { paquete: 'nginx', descripcion: 'A high performance web server and a reverse proxy server', cola: 511,
    procesos: [['root', 'nginx: master process /usr/sbin/nginx'], ['www-data', 'nginx: worker process']], puertos: [80] },
  ssh: { paquete: 'openssh-server', descripcion: 'OpenBSD Secure Shell server', pid: 612, cola: 4096,
    procesos: [['root', '/usr/sbin/sshd -D']], puertos: [22] }
};

// --- Archivos del sistema -------------------------------------------------
const carpeta = { permisos: 'rwxr-xr-x' };
const registro = contenido => ({ contenido, permisos: 'rw-r-----', dueno: 'syslog', grupo: 'adm' });
// Ubuntu 24.04 escribe los registros con fecha ISO y microsegundos; journalctl los muestra como «Nov 16 03:14:00».
const linea = (maquina, { hora, micro, proceso, mensaje }) => '2024-11-16T' + hora + '.' + String(micro).padStart(6, '0') +
  '+00:00 ' + maquina + ' ' + proceso + ': ' + mensaje + '\n';
const reloj = segundos => [3600, 60, 1].map(n => String(Math.floor(segundos / n) % 60).padStart(2, '0')).join(':');
const lineaDiario = (maquina, { hora, proceso, mensaje }) => 'Nov 16 ' + hora + ' ' + maquina + ' ' + proceso + ': ' + mensaje + '\n';
function diarioBase(usuario) {
  return [
    ['01:02:00', 'systemd[1]', 'Started cron.service - Regular background program processing daemon.', 'cron'],
    ['01:02:00', 'systemd[1]', 'Starting ssh.service - OpenBSD Secure Shell server...', 'ssh'],
    ['01:02:01', 'sshd[612]', 'Server listening on 0.0.0.0 port 22.', 'ssh', true],
    ['01:02:01', 'sshd[612]', 'Server listening on :: port 22.', 'ssh', true],
    ['01:02:01', 'systemd[1]', 'Started ssh.service - OpenBSD Secure Shell server.', 'ssh'],
    ['02:40:11', 'sshd[1873]', 'Failed password for root from 203.0.113.9 port 50122 ssh2', 'ssh', true],
    ['02:40:15', 'sshd[1873]', 'Failed password for root from 203.0.113.9 port 50122 ssh2', 'ssh', true],
    ['02:40:19', 'sshd[1875]', 'Failed password for invalid user admin from 203.0.113.9 port 50130 ssh2', 'ssh', true],
    ['02:41:03', 'sshd[1880]', 'Accepted password for ' + usuario + ' from 10.7.0.20 port 51544 ssh2', 'ssh', true]
  ].map(([hora, proceso, mensaje, unidad, auth = false], i) => ({ hora, micro: i * 104729 + 3371, proceso, mensaje, unidad, auth }));
}
const gruposIniciales = ({ usuario }) => [usuario, 'adm', 'sudo'];
function archivos({ usuario, maquina }, idioma) {
  const nombre = usuario[0].toUpperCase() + usuario.slice(1);
  const diario = diarioBase(usuario);
  const fs = {};
  for (const ruta of ['/', '/boot/', '/etc/', '/etc/ssh/', '/home/', '/media/', '/mnt/', '/opt/', '/run/', '/srv/',
    '/usr/', '/usr/bin/', '/usr/games/', '/usr/lib/', '/usr/sbin/', '/usr/share/', '/var/', '/var/lib/', '/var/log/'])
    fs[ruta] = carpeta;
  Object.assign(fs, {
    '/bin': { enlace: 'usr/bin', permisos: 'rwxrwxrwx' }, '/lib': { enlace: 'usr/lib', permisos: 'rwxrwxrwx' },
    '/sbin': { enlace: 'usr/sbin', permisos: 'rwxrwxrwx' },
    '/proc/': { permisos: 'r-xr-xr-x' }, '/root/': { permisos: 'rwx------' }, '/tmp/': { permisos: 'rwxrwxrwx' },
    '/etc/hostname': maquina + '\n',
    '/etc/hosts': '127.0.0.1 localhost\n' + (S.Red ? S.Red.red(idioma).archivo : ''),
    '/etc/os-release': 'PRETTY_NAME="Ubuntu 24.04.1 LTS"\nNAME="Ubuntu"\nVERSION_ID="24.04"\n' +
      'VERSION="24.04.1 LTS (Noble Numbat)"\nVERSION_CODENAME=noble\nID=ubuntu\nID_LIKE=debian\n' +
      'HOME_URL="https://www.ubuntu.com/"\n',
    '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\ndaemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin\n' +
      'www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\nsyslog:x:102:102::/nonexistent:/usr/sbin/nologin\n' +
      usuario + ':x:1000:1000:' + nombre + ':/home/' + usuario + ':/bin/bash\n',
    '/etc/group': 'root:x:0:\ndaemon:x:1:\nadm:x:4:syslog,' + usuario + '\nsudo:x:27:' + usuario +
      '\nwww-data:x:33:\nshadow:x:42:\nsyslog:x:102:\n' + usuario + ':x:1000:\n',
    '/etc/shadow': { contenido: 'root:*:19950:0:99999:7:::\ndaemon:*:19950:0:99999:7:::\n' +
      'www-data:*:19950:0:99999:7:::\nsyslog:!:19950::::::\n' + usuario +
      ':$y$j9T$Lumen7Faro0$Qm3xR8vK2pW9tYc4bN6aZ1dE5fG7hJ0kL2mN4pQ6rS8:20040:0:99999:7:::\n',
    permisos: 'rw-r-----', grupo: 'shadow' },
    '/etc/ssh/sshd_config': 'Include /etc/ssh/sshd_config.d/*.conf\n#Port 22\n#PermitRootLogin prohibit-password\n' +
      'PasswordAuthentication yes\nKbdInteractiveAuthentication no\nUsePAM yes\nX11Forwarding yes\n' +
      'PrintMotd no\nSubsystem sftp /usr/lib/openssh/sftp-server\n',
    '/root/.bashrc': '# ~/.bashrc: executed by bash(1) for non-login shells.\n',
    '/root/.profile': '# ~/.profile: executed by Bourne-compatible login shells.\n',
    '.bashrc': '# ~/.bashrc: executed by bash(1) for non-login shells.\nalias ll=\'ls -alF\'\nalias la=\'ls -A\'\n',
    '.profile': '# ~/.profile: executed by the command interpreter for login shells.\n',
    '/var/log/auth.log': registro(diario.filter(e => e.auth).map(e => linea(maquina, e)).join('')),
    '/var/log/syslog': registro(diario.filter(e => !e.auth).map(e => linea(maquina, e)).join(''))
  });
  return fs;
}
function procesos({ usuario }, propios = []) {
  const base = [{ pid: 1, user: 'root', cpu: 0.0, mem: 0.6, command: '/sbin/init' },
    { pid: 1042, user: usuario, cpu: 0.0, mem: 0.2, command: 'bash' }];
  const pids = new Set(propios.map(p => p.pid));
  return [...base.filter(p => !pids.has(p.pid)), ...propios];
}

// --- Estado del sistema ---------------------------------------------------
function arrancar(sesion, nombre, pid) {
  const sis = sesion.sistema, estado = sis.servicios.get(nombre);
  estado.pids = servicios[nombre].procesos.map(([user, command], i) => {
    const numero = i === 0 && pid ? pid : sis.pid++;
    sesion.procesos.set(numero, { pid: numero, user, cpu: 0.0, mem: 0.4, command });
    return numero;
  });
  estado.activo = true;
  estado.fallido = false;
}
function parar(sesion, nombre) {
  const estado = sesion.sistema.servicios.get(nombre);
  for (const pid of estado.pids ?? []) sesion.procesos.delete(pid);
  estado.pids = [];
  estado.activo = false;
  estado.fallido = false;
}
// Si alguien mató con kill el proceso principal, systemd marca el servicio como caído.
// Un servicio cuyo proceso principal ha muerto queda en failed, con la señal que lo mató.
const SENALES = { TERM: 15, KILL: 9 };
function revisar(sesion, senal = 'TERM') {
  for (const [nombre, estado] of sesion.sistema.servicios) {
    if (!estado.activo || sesion.procesos.has(estado.pids[0])) continue;
    parar(sesion, nombre);
    estado.fallido = true;
    estado.desde = 'ahora';
    anotar(sesion, { proceso: 'systemd[1]', unidad: nombre, mensaje: nombre + '.service: Main process exited, code=killed, status=' + SENALES[senal] + '/' + senal });
    anotar(sesion, { proceso: 'systemd[1]', unidad: nombre, mensaje: nombre + ".service: Failed with result 'signal'." });
  }
}
function crear(config, sesion) {
  const ajustes = config === true ? {} : config;
  const instalados = new Set(ajustes.instalados ?? []);
  sesion.sistema = {
    paquetes: new Map(Object.entries(catalogo).map(([nombre, p]) => [nombre, Boolean(p.base) || instalados.has(nombre)])),
    servicios: new Map(),
    ufw: { activo: Boolean(ajustes.ufw?.activo), reglas: [...(ajustes.ufw?.reglas ?? [])] },
    diario: diarioBase(sesion.identidad.usuario),
    pid: 2301,
    reloj: { segundos: AHORA, micro: 0 }
  };
  for (const paquete of instalados) instalarArchivos(sesion.fs, paquete);
  for (const [nombre, servicio] of Object.entries(servicios)) {
    if (!sesion.sistema.paquetes.get(servicio.paquete)) continue;
    const { activo = true, habilitado = true } = ajustes.servicios?.[nombre] ?? {};
    sesion.sistema.servicios.set(nombre, { activo: false, habilitado, desde: 'arranque', pids: [] });
    if (!activo) continue;
    arrancar(sesion, nombre, servicio.pid);
    // ssh y cron ya traen sus líneas del arranque en diarioBase.
    if (!servicio.pid) for (const [mensaje, micro] of [['Starting ' + nombre + '.service - ' + servicio.descripcion + '...', 520000],
      ['Started ' + nombre + '.service - ' + servicio.descripcion + '.', 730000]])
      anotarArranque(sesion, { hora: '01:02:02', micro, proceso: 'systemd[1]', mensaje, unidad: nombre, auth: false });
  }
  // Cuentas que el paso trae ya creadas: { nombre, shell, grupos }.
  for (const { nombre, shell = '/bin/bash', grupos: extra = [] } of ajustes.usuarios ?? [])
    nuevoUsuario(sesion.fs, { nombre, shell, extra });
  return sesion.sistema;
}
// Una línea del arranque: va a su sitio en el diario, que está ordenado por hora.
function anotarArranque(sesion, entrada) {
  const diario = sesion.sistema.diario;
  const despues = diario.findIndex(e => e.hora > entrada.hora);
  diario.splice(despues < 0 ? diario.length : despues, 0, entrada);
  anadir(sesion.fs, '/var/log/syslog', linea(sesion.identidad.maquina, entrada));
}
// Archivos que deja un paquete al instalarse (nginx publica su página de bienvenida).
function instalarArchivos(fs, paquete) {
  for (const [ruta, contenido] of Object.entries(catalogo[paquete]?.archivos ?? {})) {
    const carpeta = ruta.endsWith('/');
    fs.inicial(carpeta ? ruta.slice(0, -1) : ruta, carpeta ? { permisos: 'rwxr-xr-x' } : contenido, carpeta);
  }
}

// --- Ayudas para las órdenes -------------------------------------------------
// El propio sistema lee y escribe sus archivos sin mirar permisos (la orden ya comprobó si eres root).
const leer = (fs, ruta) => fs.nodos.get(ruta)?.contenido ?? '';
function escribir(fs, ruta, contenido) {
  const nodo = fs.nodos.get(ruta);
  if (nodo) fs.poner(ruta, { ...nodo, contenido, simBytes: undefined, fecha: S.SFA.FECHA });
  else fs.inicial(ruta, { contenido, dueno: 'root' });
}
const anadir = (fs, ruta, texto) => escribir(fs, ruta, leer(fs, ruta) + texto);
// Cada línea nueva avanza un poco el reloj: así las horas del registro siempre van en orden.
function anotar(sesion, { proceso, mensaje, unidad, auth = false }) {
  const tiempo = sesion.sistema.reloj;
  tiempo.micro += 213457;
  if (tiempo.micro >= 1000000) { tiempo.segundos++; tiempo.micro -= 1000000; }
  const entrada = { hora: reloj(tiempo.segundos), micro: tiempo.micro, proceso, mensaje, unidad, auth };
  sesion.sistema.diario.push(entrada);
  anadir(sesion.fs, auth ? '/var/log/auth.log' : '/var/log/syslog', linea(sesion.identidad.maquina, entrada));
}
const esRoot = c => c.sesion.identidad.usuario === 'root';
const guia = (c, clave, datos) => t[c.sesion.idioma]('linux.' + clave, datos);
const filas = texto => texto.split('\n').filter(Boolean).map(l => l.split(':'));
const usuarios = fs => filas(leer(fs, '/etc/passwd')).map(([nombre, , uid, gid, comentario = '', casa = '', shell = '']) =>
  ({ nombre, uid: Number(uid), gid: Number(gid), comentario, casa, shell }));
const grupos = fs => filas(leer(fs, '/etc/group')).map(([nombre, , gid, miembros = '']) =>
  ({ nombre, gid: Number(gid), miembros: miembros ? miembros.split(',') : [] }));
const guardarUsuarios = (fs, lista) => escribir(fs, '/etc/passwd',
  lista.map(u => [u.nombre, 'x', u.uid, u.gid, u.comentario, u.casa, u.shell].join(':') + '\n').join(''));
const guardarGrupos = (fs, lista) => escribir(fs, '/etc/group',
  lista.map(g => [g.nombre, 'x', g.gid, g.miembros.join(',')].join(':') + '\n').join(''));
function gruposDe(fs, nombre) {
  const usuario = usuarios(fs).find(u => u.nombre === nombre);
  const lista = grupos(fs);
  const primario = lista.find(g => g.gid === usuario.gid) ?? { nombre: String(usuario.gid), gid: usuario.gid };
  return [primario, ...lista.filter(g => g.gid !== usuario.gid && g.miembros.includes(nombre))];
}
// Los grupos de la sesión no cambian hasta volver a entrar, como en Linux.
function gruposSesion(c) {
  if (esRoot(c)) return gruposDe(c.fs, 'root');
  const lista = grupos(c.fs);
  return (c.sesion.identidad.grupos ?? [c.sesion.identidad.usuario])
    .map(nombre => lista.find(g => g.nombre === nombre)).filter(Boolean);
}
const siguienteId = numeros => Math.max(999, ...numeros.filter(n => n >= 1000 && n < 60000)) + 1;
function R(nombre, ruta, ejemplos, ejecutar, ayuda = {}) {
  soloSistema.add(nombre);
  rutas[nombre] = ruta;
  registrar(nombre, localizar('linux.orden_' + nombre), ejemplos, ejecutar,
    Object.fromEntries(Object.entries(ayuda).map(([op, clave]) => [op, localizar('linux.' + clave)])));
}
function sinPermiso(c, texto) {
  c.error(texto, 1, guia(c, 'guia_root'));
  return true;
}

// --- sudo -------------------------------------------------------------------
const integradas = new Set('cd export alias unalias unset history read set shift return break continue local exit type source .'.split(' '));
function comoRoot(s, accion) {
  const fs = s.fs;
  const antes = { usuario: fs.usuario, grupos: fs.grupos, identidad: s.identidad, USER: s.vars.USER, HOME: s.vars.HOME };
  fs.usuario = 'root';
  fs.grupos = ['root'];
  s.identidad = { ...antes.identidad, usuario: 'root', home: '/root', grupos: ['root'] };
  Object.assign(s.vars, { USER: 'root', HOME: '/root' });
  try { return accion(); }
  finally {
    Object.assign(fs, { usuario: antes.usuario, grupos: antes.grupos });
    s.identidad = antes.identidad;
    Object.assign(s.vars, { USER: antes.USER, HOME: antes.HOME });
  }
}
function programa(c, orden) {
  const s = c.sesion;
  if (orden.includes('/')) {
    try { return comoRoot(s, () => c.fs.acceso(c.ruta(orden))) && c.ruta(orden); }
    catch { return null; }
  }
  const encontrado = S.Entorno.buscar(s, orden);
  if (encontrado) return encontrado.ruta;
  const propia = S.Base.comandos[orden] && S.Base.disponible(orden, s) && !S.Entorno.binarios.has(orden);
  return propia && S.Sistema.ruta(s, orden) !== null ? '/usr/bin/' + orden : null;
}
function sudo(c) {
  const s = c.sesion, { usuario, maquina } = s.identidad;
  if (!c.args.length) return c.error('usage: sudo -h | -K | -k | -V\nusage: sudo [-u user] command [arg ...]', 1, guia(c, 'guia_sudo'));
  if (usuario !== 'root' && !s.identidad.grupos?.includes('sudo')) return c.error(usuario + ' is not in the sudoers file.', 1, false);
  const [orden, ...resto] = c.args;
  if (orden === '-l' && !resto.length)
    return c.out('User ' + usuario + ' may run the following commands on ' + maquina + ':\n    (ALL : ALL) ALL\n');
  if (['-i', '-s', 'su', 'bash', 'sh'].includes(orden)) return c.error(t[s.idioma]('atalaya.noRoot'), 1, guia(c, 'guia_sudo_cada'));
  if (orden.startsWith('-')) return c.invalido(orden);
  if (integradas.has(orden)) return c.error('sudo: ' + orden + ': command not found', 1, guia(c, 'guia_sudo_integrada'));
  const ruta = programa(c, orden);
  if (!ruta) return c.error('sudo: ' + orden + ': command not found', 1);
  anotar(s, { proceso: 'sudo', auth: true,
    mensaje: usuario + ' : TTY=pts/0 ; PWD=' + s.cwd + ' ; USER=root ; COMMAND=' + [ruta, ...resto].join(' ') });
  const hijo = S.Ejecutor.contexto(s, orden, resto, c.entrada, c.captura, c.resultado);
  Object.assign(hijo, { resultado: c.resultado, linea: c.linea, palabras: c.palabras, compuestos: c.compuestos,
    volcar: c.volcar, entradaRedirigida: c.entradaRedirigida });
  comoRoot(s, () => S.Ejecutor.invocar(hijo));
  if (hijo.script) c.script = { ...hijo.script, comoRoot: true };
}

// --- Quién soy ----------------------------------------------------------------
R('uname', '/usr/bin/uname', ['uname', 'uname -a', 'uname -r'], c => {
  const { flags, args } = opciones(c, 'asnrvmo');
  if (args.length) return c.error("uname: extra operand '" + args[0] + "'\nTry 'uname --help' for more information.");
  const partes = { s: 'Linux', n: c.sesion.identidad.maquina, r: '6.8.0-49-generic',
    v: '#49-Ubuntu SMP PREEMPT_DYNAMIC Mon Nov  4 02:06:24 UTC 2024', m: 'x86_64', o: 'GNU/Linux' };
  if (flags.a) return c.out([partes.s, partes.n, partes.r, partes.v, 'x86_64 x86_64 x86_64', partes.o].join(' ') + '\n');
  const pedidas = [...'snrvmo'].filter(k => flags[k]);
  c.out((pedidas.length ? pedidas : ['s']).map(k => partes[k]).join(' ') + '\n');
}, { '-a': 'uname_a', '-r': 'uname_r', '-n': 'uname_n' });
R('id', '/usr/bin/id', ['id', 'id root', 'id -Gn'], c => {
  const { flags, args } = opciones(c, 'ugGn');
  if (args.length > 1) return c.error("id: extra operand '" + args[1] + "'\nTry 'id --help' for more information.");
  const nombre = args[0] ?? c.sesion.identidad.usuario;
  const usuario = usuarios(c.fs).find(u => u.nombre === nombre);
  if (!usuario) return c.error("id: '" + nombre + "': no such user", 1, guia(c, 'guia_usuario'));
  const lista = args.length ? gruposDe(c.fs, nombre) : gruposSesion(c);
  const ver = g => flags.n ? g.nombre : g.gid;
  if (flags.u) return c.out((flags.n ? usuario.nombre : usuario.uid) + '\n');
  if (flags.g) return c.out(ver(lista[0]) + '\n');
  if (flags.G) return c.out(lista.map(ver).join(' ') + '\n');
  if (flags.n) return c.error('id: cannot print only names or real IDs in default format');
  c.out('uid=' + usuario.uid + '(' + usuario.nombre + ') gid=' + lista[0].gid + '(' + lista[0].nombre + ') groups=' +
    lista.map(g => g.gid + '(' + g.nombre + ')').join(',') + '\n');
}, { '-u': 'id_u', '-G': 'id_G', '-n': 'id_n' });
R('groups', '/usr/bin/groups', ['groups', 'groups root'], c => {
  const { args } = opciones(c);
  if (!args.length) return c.out(gruposSesion(c).map(g => g.nombre).join(' ') + '\n');
  for (const nombre of args) {
    if (!usuarios(c.fs).some(u => u.nombre === nombre)) c.error("groups: '" + nombre + "': no such user", 1, guia(c, 'guia_usuario'));
    else c.out(nombre + ' : ' + gruposDe(c.fs, nombre).map(g => g.nombre).join(' ') + '\n');
  }
});

// --- Usuarios y grupos ----------------------------------------------------------
const bloqueo = (orden, archivo = 'passwd') => orden + ': Permission denied.\n' + orden + ': cannot lock /etc/' + archivo + '; try again later.';
// Lo que copia useradd -m de /etc/skel a la casa nueva.
const esqueleto = {
  '.bash_logout': '# ~/.bash_logout: executed by bash(1) when login shell exits.\n',
  '.bashrc': '# ~/.bashrc: executed by bash(1) for non-login shells.\n',
  '.profile': '# ~/.profile: executed by the command interpreter for login shells.\n'
};
function crearCasa(fs, nombre, casa) {
  fs.inicial(casa, { dueno: nombre, grupo: nombre, permisos: 'rwxr-x---' }, true);
  for (const [archivo, contenido] of Object.entries(esqueleto))
    fs.inicial(casa + '/' + archivo, { contenido, dueno: nombre, grupo: nombre });
}
// Lo que hace useradd por dentro. También lo usa crear() para las cuentas que un paso trae ya hechas.
function nuevoUsuario(fs, { nombre, shell = '/bin/sh', extra = [], comentario = '', conCasa = true }) {
  const lista = usuarios(fs), listaGrupos = grupos(fs);
  const uid = siguienteId(lista.map(u => u.uid));
  const gid = listaGrupos.some(g => g.gid === uid) ? siguienteId(listaGrupos.map(g => g.gid)) : uid;
  const casa = '/home/' + nombre;
  guardarUsuarios(fs, [...lista, { nombre, uid, gid, comentario, casa, shell }]);
  guardarGrupos(fs, [...listaGrupos.map(g => extra.includes(g.nombre) ? { ...g, miembros: [...g.miembros, nombre] } : g),
    { nombre, gid, miembros: [] }]);
  anadir(fs, '/etc/shadow', nombre + ':!:' + DIA + ':0:99999:7:::\n');
  if (conCasa) crearCasa(fs, nombre, casa);
  return { uid, gid, casa, shell };
}
R('useradd', '/usr/sbin/useradd', ['useradd -m -s /bin/bash ana', 'useradd -m -G sudo ana'], c => {
  if (!esRoot(c)) return sinPermiso(c, bloqueo('useradd'));
  const { flags, args } = opciones(c, 'm', 'sGc');
  if (args.length !== 1) return c.invalido(c.args.join(' ') || 'useradd');
  const [nombre] = args;
  if (!/^[a-z_][a-z0-9_-]*$/.test(nombre)) return c.error("useradd: invalid user name '" + nombre + "': use --badname to ignore", 3, false);
  if (usuarios(c.fs).some(u => u.nombre === nombre)) return c.error("useradd: user '" + nombre + "' already exists", 9, false);
  const extra = flags.G ? flags.G.split(',') : [];
  const falta = extra.find(g => !grupos(c.fs).some(x => x.nombre === g));
  if (falta) return c.error("useradd: group '" + falta + "' does not exist", 6, guia(c, 'guia_grupo'));
  const { uid, gid, casa, shell } = nuevoUsuario(c.fs, { nombre, shell: flags.s, extra, comentario: flags.c, conCasa: Boolean(flags.m) });
  const proceso = 'useradd[' + c.sesion.sistema.pid++ + ']';
  anotar(c.sesion, { proceso, auth: true, mensaje: 'new group: name=' + nombre + ', GID=' + gid });
  anotar(c.sesion, { proceso, auth: true, mensaje: 'new user: name=' + nombre + ', UID=' + uid + ', GID=' + gid +
    ', home=' + casa + ', shell=' + shell + ', from=/dev/pts/0' });
}, { '-m': 'useradd_m', '-s': 'useradd_s', '-G': 'useradd_G' });
R('usermod', '/usr/sbin/usermod', ['usermod -aG sudo ana', 'usermod -s /bin/bash ana'], c => {
  if (!esRoot(c)) return sinPermiso(c, bloqueo('usermod'));
  const { flags, args } = opciones(c, 'a', 'Gs');
  if (args.length !== 1 || (!flags.G && !flags.s) || (flags.a && !flags.G)) return c.invalido(c.args.join(' ') || 'usermod');
  const [nombre] = args;
  const lista = usuarios(c.fs), listaGrupos = grupos(c.fs);
  if (!lista.some(u => u.nombre === nombre)) return c.error("usermod: user '" + nombre + "' does not exist", 6, guia(c, 'guia_usuario'));
  const nuevos = flags.G ? flags.G.split(',') : [];
  const falta = nuevos.find(g => !listaGrupos.some(x => x.nombre === g));
  if (falta) return c.error("usermod: group '" + falta + "' does not exist", 6, guia(c, 'guia_grupo'));
  if (flags.G) guardarGrupos(c.fs, listaGrupos.map(g => {
    const dentro = g.miembros.includes(nombre);
    if (nuevos.includes(g.nombre) && !dentro) return { ...g, miembros: [...g.miembros, nombre] };
    if (!nuevos.includes(g.nombre) && dentro && !flags.a) return { ...g, miembros: g.miembros.filter(m => m !== nombre) };
    return g;
  }));
  if (flags.s) guardarUsuarios(c.fs, lista.map(u => u.nombre === nombre ? { ...u, shell: flags.s } : u));
}, { '-aG': 'usermod_aG', '-s': 'useradd_s' });
R('userdel', '/usr/sbin/userdel', ['userdel ana', 'userdel -r ana'], c => {
  if (!esRoot(c)) return sinPermiso(c, bloqueo('userdel'));
  const { flags, args } = opciones(c, 'r');
  if (args.length !== 1) return c.invalido(c.args.join(' ') || 'userdel');
  const [nombre] = args;
  const lista = usuarios(c.fs);
  const usuario = lista.find(u => u.nombre === nombre);
  if (!usuario) return c.error("userdel: user '" + nombre + "' does not exist", 6, guia(c, 'guia_usuario'));
  guardarUsuarios(c.fs, lista.filter(u => u.nombre !== nombre));
  guardarGrupos(c.fs, grupos(c.fs).filter(g => !(g.nombre === nombre && g.gid === usuario.gid && !g.miembros.length))
    .map(g => ({ ...g, miembros: g.miembros.filter(m => m !== nombre) })));
  escribir(c.fs, '/etc/shadow', leer(c.fs, '/etc/shadow').split('\n').filter(l => l && !l.startsWith(nombre + ':')).map(l => l + '\n').join(''));
  if (flags.r && c.fs.nodos.has(usuario.casa)) c.fs.borrar(usuario.casa, true, true);
  anotar(c.sesion, { proceso: 'userdel[' + c.sesion.sistema.pid++ + ']', auth: true, mensaje: "delete user '" + nombre + "'" });
}, { '-r': 'userdel_r' });
R('groupadd', '/usr/sbin/groupadd', ['groupadd equipo'], c => {
  if (!esRoot(c)) return sinPermiso(c, bloqueo('groupadd', 'group'));
  const { args } = opciones(c);
  if (args.length !== 1) return c.invalido(c.args.join(' ') || 'groupadd');
  const lista = grupos(c.fs);
  if (lista.some(g => g.nombre === args[0])) return c.error("groupadd: group '" + args[0] + "' already exists", 9, false);
  const gid = siguienteId(lista.map(g => g.gid));
  guardarGrupos(c.fs, [...lista, { nombre: args[0], gid, miembros: [] }]);
  anotar(c.sesion, { proceso: 'groupadd[' + c.sesion.sistema.pid++ + ']', auth: true, mensaje: 'group added to /etc/group: name=' + args[0] + ', GID=' + gid });
});
function huella(clave) {
  const hex = S.Hashes.sha256(new TextEncoder().encode(clave));
  return '$y$j9T$' + hex.slice(0, 16) + '$' + hex.slice(16, 59);
}
R('passwd', '/usr/bin/passwd', ['sudo passwd ana', 'passwd'], c => {
  const { args } = opciones(c);
  const actual = c.sesion.identidad.usuario, root = esRoot(c);
  const nombre = args[0] ?? actual;
  if (args.length > 1) return c.invalido(args[1]);
  if (!usuarios(c.fs).some(u => u.nombre === nombre)) return c.error("passwd: user '" + nombre + "' does not exist", 1, guia(c, 'guia_usuario'));
  if (!root && nombre !== actual) return sinPermiso(c, 'passwd: You may not view or modify password information for ' + nombre + '.');
  const fs = c.fs;
  // Las respuestas llegan cuando sudo ya ha terminado: aquí no se vuelve a mirar quién eres.
  const nueva = () => c.preguntar('New password: ', primera => c.preguntar('Retype new password: ', segunda => {
    if (!primera) return c.error('No password has been supplied.\npasswd: Authentication token manipulation error\npasswd: password unchanged', 10, false);
    if (primera !== segunda) return c.error('Sorry, passwords do not match.\npasswd: Authentication token manipulation error\npasswd: password unchanged', 10, false);
    escribir(fs, '/etc/shadow', leer(fs, '/etc/shadow').split('\n').filter(Boolean).map(l => {
      const campos = l.split(':');
      if (campos[0] === nombre) Object.assign(campos, { 1: huella(primera), 2: String(DIA) });
      return campos.join(':') + '\n';
    }).join(''));
    c.out('passwd: password updated successfully\n');
  }, true), true);
  if (root) return nueva();
  c.out('Changing password for ' + nombre + '.\n');
  c.preguntar('Current password: ', () => nueva(), true);
});

// --- Dueño y grupo de los archivos -----------------------------------------------
function cambiarDueno(c, orden, rutasArchivos, recursivo, { dueno, grupo }) {
  const actual = c.sesion.identidad.usuario;
  const misGrupos = gruposSesion(c).map(g => g.nombre);
  for (const visible of rutasArchivos) {
    try {
      const ruta = c.fs.resolver(c.ruta(visible));
      const nodo = c.fs.obtener(ruta);
      const permitido = esRoot(c) || (nodo.dueno === actual && (!dueno || dueno === actual) && (!grupo || misGrupos.includes(grupo)));
      if (!permitido) {
        c.error(orden + ': ' + (orden === 'chgrp' ? 'changing group of ' : 'changing ownership of ') + "'" + visible + "': Operation not permitted", 1, guia(c, 'guia_root'));
        continue;
      }
      for (const otra of recursivo ? c.fs.rama(ruta) : [ruta]) {
        const anterior = c.fs.nodos.get(otra);
        c.fs.poner(otra, { ...anterior, dueno: dueno || anterior.dueno, grupo: grupo || anterior.grupo });
      }
    } catch (e) { c.error(orden + ": cannot access '" + visible + "': " + e.message); }
  }
}
R('chown', '/usr/bin/chown', ['sudo chown ana notas.txt', 'sudo chown ana:equipo notas.txt'], c => {
  const { flags, args } = opciones(c, 'R');
  if (args.length < 2) return c.error((args.length ? "chown: missing operand after '" + args[0] + "'" : 'chown: missing operand') +
    "\nTry 'chown --help' for more information.");
  const [destino, ...archivos] = args;
  const [dueno, grupo] = destino.split(':');
  const usuario = dueno ? usuarios(c.fs).find(u => u.nombre === dueno) : null;
  if (dueno && !usuario) return c.error("chown: invalid user: '" + destino + "'", 1, guia(c, 'guia_usuario'));
  if (grupo && !grupos(c.fs).some(g => g.nombre === grupo)) return c.error("chown: invalid group: '" + destino + "'", 1, guia(c, 'guia_grupo'));
  // «ana:» pone también el grupo principal de ana.
  const grupoFinal = grupo === '' && usuario ? gruposDe(c.fs, dueno)[0].nombre : grupo;
  cambiarDueno(c, 'chown', archivos, flags.R, { dueno, grupo: grupoFinal });
}, { 'USER:GROUP': 'chown_ug', '-R': 'chown_R' });
R('chgrp', '/usr/bin/chgrp', ['sudo chgrp equipo informe.txt'], c => {
  const { flags, args } = opciones(c, 'R');
  if (args.length < 2) return c.error((args.length ? "chgrp: missing operand after '" + args[0] + "'" : 'chgrp: missing operand') +
    "\nTry 'chgrp --help' for more information.");
  const [grupo, ...archivos] = args;
  if (!grupos(c.fs).some(g => g.nombre === grupo)) return c.error("chgrp: invalid group: '" + grupo + "'", 1, guia(c, 'guia_grupo'));
  cambiarDueno(c, 'chgrp', archivos, flags.R, { grupo });
}, { '-R': 'chown_R' });

// --- Lo que usan el ejecutor y la terminal ---------------------------------------------
function ruta(sesion, nombre) {
  for (const [paquete, datos] of Object.entries(catalogo))
    if (datos.ordenes?.[nombre]) return sesion.sistema.paquetes.get(paquete) ? datos.ordenes[nombre] : null;
  return rutas[nombre];
}
function falta(c) {
  const nombre = c.nombre;
  if (nombre.includes('/')) return false;
  const paquete = Object.keys(catalogo).find(p => catalogo[p].ordenes?.[nombre]);
  if (!paquete || c.sesion.sistema.paquetes.get(paquete)) return false;
  c.error("Command '" + nombre + "' not found, but can be installed with:\n\nsudo apt install " + paquete, 127,
    guia(c, 'guia_instalar', { paquete }));
  return true;
}
// El PATH de un usuario normal en Ubuntu 24.04 (/etc/environment).
const PATH = '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin:/usr/games:/usr/local/games:/snap/bin';
S.Sistema = { crear, archivos, procesos, gruposIniciales, ruta, falta, sudo, catalogo, servicios, arrancar, parar,
  revisar, anotar, lineaDiario, instalarArchivos, leer, escribir, R, esRoot, guia, sinPermiso, PATH };
if (typeof module !== 'undefined') module.exports = S.Sistema;
})(globalThis.CR = globalThis.CR || {});
