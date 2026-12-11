(function (CR) {
'use strict';
// Programas, servicios, registros, puertos y cortafuegos del Ubuntu simulado (ver sistema.js).
const S = CR.Shell;
const Y = S.Sistema;
const { opciones } = S.Base;
const { R, catalogo, servicios } = Y;
const nombreProceso = servicio => servicios[servicio].procesos[0][1].split(/[: ]/)[0].split('/').pop();

// --- apt ----------------------------------------------------------------------
const cabecera = 'Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n';
const cuentas = (nuevos, quitar) => '0 upgraded, ' + nuevos + ' newly installed, ' + quitar + ' to remove and 0 not upgraded.\n';
function bloqueo(c, listas) {
  const texto = listas ?
    'E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/' :
    'E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\n' +
    'E: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?';
  c.error(texto, 100, Y.guia(c, 'guia_root'));
}
const instalado = (c, paquete) => c.sesion.sistema.paquetes.get(paquete);
function ficha(c, paquete) {
  const dentro = instalado(c, paquete);
  return paquete + '/noble' + (dentro ? ',now ' : ' ') + catalogo[paquete].version + ' amd64' + (dentro ? ' [installed]' : '');
}
function desconocido(c, paquetes) {
  const falta = paquetes.find(p => !Object.hasOwn(catalogo, p));
  if (falta) c.error('E: Unable to locate package ' + falta, 100, Y.guia(c, 'guia_paquete'));
  return falta;
}
function activarServicio(c, nombre) {
  const servicio = servicios[nombre];
  c.sesion.sistema.servicios.set(nombre, { activo: false, habilitado: true, desde: 'ahora', pids: [] });
  Y.arrancar(c.sesion, nombre);
  Y.anotar(c.sesion, { proceso: 'systemd[1]', unidad: nombre, mensaje: 'Starting ' + nombre + '.service - ' + servicio.descripcion + '...' });
  Y.anotar(c.sesion, { proceso: 'systemd[1]', unidad: nombre, mensaje: 'Started ' + nombre + '.service - ' + servicio.descripcion + '.' });
}
function instalar(c, paquetes) {
  if (!Y.esRoot(c)) return bloqueo(c);
  c.out(cabecera);
  if (desconocido(c, paquetes)) return;
  const nuevos = [...new Set(paquetes)].filter(p => !instalado(c, p));
  for (const p of paquetes.filter(p => instalado(c, p))) c.out(p + ' is already the newest version (' + catalogo[p].version + ').\n');
  if (nuevos.length) c.out('The following NEW packages will be installed:\n  ' + nuevos.join(' ') + '\n');
  c.out(cuentas(nuevos.length, 0));
  for (const p of nuevos) c.out('Unpacking ' + p + ' (' + catalogo[p].version + ') ...\n');
  for (const p of nuevos) {
    c.out('Setting up ' + p + ' (' + catalogo[p].version + ') ...\n');
    c.sesion.sistema.paquetes.set(p, true);
    Y.instalarArchivos(c.fs, p);
    for (const [nombre, servicio] of Object.entries(servicios)) if (servicio.paquete === p) activarServicio(c, nombre);
  }
}
function quitar(c, paquetes, si) {
  if (!Y.esRoot(c)) return bloqueo(c);
  c.out(cabecera);
  if (desconocido(c, paquetes)) return;
  for (const p of paquetes.filter(p => !instalado(c, p))) c.out("Package '" + p + "' is not installed, so not removed\n");
  const fuera = [...new Set(paquetes)].filter(p => instalado(c, p));
  if (fuera.length) c.out('The following packages will be REMOVED:\n  ' + fuera.join(' ') + '\n');
  c.out(cuentas(0, fuera.length));
  if (!fuera.length) return;
  const seguir = () => {
    for (const p of fuera) {
      c.out('Removing ' + p + ' (' + catalogo[p].version + ') ...\n');
      c.sesion.sistema.paquetes.set(p, false);
      for (const [nombre, servicio] of Object.entries(servicios)) {
        if (servicio.paquete !== p || !c.sesion.sistema.servicios.has(nombre)) continue;
        Y.parar(c.sesion, nombre);
        c.sesion.sistema.servicios.delete(nombre);
      }
    }
  };
  if (si) return seguir();
  c.preguntar('Do you want to continue? [Y/n] ', respuesta => {
    if (['', 'y', 'yes'].includes(respuesta.trim().toLowerCase())) return seguir();
    c.out('Abort.\n');
    c.codigo = 1;
  });
}
function buscarPaquetes(c, termino) {
  c.out('Sorting... Done\nFull Text Search... Done\n');
  const patron = termino.toLowerCase();
  for (const p of Object.keys(catalogo).sort())
    if (p.includes(patron) || catalogo[p].resumen.toLowerCase().includes(patron)) c.out(ficha(c, p) + '\n  ' + catalogo[p].resumen + '\n\n');
}
function mostrar(c, paquete) {
  if (!Object.hasOwn(catalogo, paquete)) return c.error('N: Unable to locate package ' + paquete + '\nE: No packages found', 100, Y.guia(c, 'guia_paquete'));
  c.out('Package: ' + paquete + '\nVersion: ' + catalogo[paquete].version + '\nPriority: optional\nOrigin: Ubuntu\n' +
    'Description: ' + catalogo[paquete].resumen + '\n\n');
}
function listar(c, resto) {
  if (resto.length > 1 || (resto[0] && !['--installed', '--upgradable'].includes(resto[0]))) return c.invalido('list ' + resto.join(' '));
  c.out('Listing... Done\n');
  if (resto[0] === '--upgradable') return;
  for (const p of Object.keys(catalogo).sort()) if (resto[0] !== '--installed' || instalado(c, p)) c.out(ficha(c, p) + '\n');
}
R('apt', '/usr/bin/apt', ['apt list --installed', 'apt search tree', 'sudo apt update', 'sudo apt install tree'], c => {
  const si = c.args.some(a => a === '-y' || a === '--yes');
  const [orden, ...resto] = c.args.filter(a => a !== '-y' && a !== '--yes');
  if (orden === 'list') return listar(c, resto);
  if (orden === 'search' && resto.length === 1) return buscarPaquetes(c, resto[0]);
  if (orden === 'show' && resto.length === 1) return mostrar(c, resto[0]);
  if (orden === 'update' && !resto.length) {
    if (!Y.esRoot(c)) return bloqueo(c, true);
    return c.out('Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nHit:2 http://archive.ubuntu.com/ubuntu noble-updates InRelease\n' +
      'Hit:3 http://security.ubuntu.com/ubuntu noble-security InRelease\n' + cabecera + 'All packages are up to date.\n');
  }
  if (orden === 'upgrade' && !resto.length) {
    if (!Y.esRoot(c)) return bloqueo(c);
    return c.out(cabecera + 'Calculating upgrade... Done\n' + cuentas(0, 0));
  }
  if (orden === 'install' && resto.length) return instalar(c, resto);
  if (['remove', 'purge'].includes(orden) && resto.length) return quitar(c, resto, si);
  c.invalido(c.args.join(' ') || 'apt');
}, { 'update': 'apt_update', 'install': 'apt_install', 'remove': 'apt_remove', 'search': 'apt_search', 'list --installed': 'apt_list' });

// --- systemctl ----------------------------------------------------------------------
const unidad = nombre => nombre.replace(/\.service$/, '');
const desde = estado => estado.desde === 'ahora' ? 'Sat 2024-11-16 03:14:00 UTC; 1s ago' : 'Sat 2024-11-16 01:02:01 UTC; 2h 11min ago';
function estadoServicio(c, nombre) {
  const estado = c.sesion.sistema.servicios.get(nombre), servicio = servicios[nombre];
  const cargado = '     Loaded: loaded (/usr/lib/systemd/system/' + nombre + '.service; ' +
    (estado.habilitado ? 'enabled' : 'disabled') + '; preset: enabled)\n';
  if (estado.fallido) {
    c.out('× ' + nombre + '.service - ' + servicio.descripcion + '\n' + cargado +
      '     Active: failed (Result: signal) since ' + desde(estado) + '\n');
    return 3;
  }
  if (!estado.activo) {
    c.out('○ ' + nombre + '.service - ' + servicio.descripcion + '\n' + cargado + '     Active: inactive (dead)' +
      (estado.desde === 'ahora' ? ' since ' + desde(estado) : '') + '\n');
    return 3;
  }
  c.out('● ' + nombre + '.service - ' + servicio.descripcion + '\n' + cargado + '     Active: active (running) since ' +
    desde(estado) + '\n   Main PID: ' + estado.pids[0] + ' (' + nombreProceso(nombre) + ')\n');
  return 0;
}
const verbos = { start: 'start', stop: 'stop', restart: 'restart' };
function cambiarServicio(c, orden, nombre) {
  const s = c.sesion, servicio = servicios[nombre], estado = s.sistema.servicios.get(nombre);
  const anotar = mensaje => Y.anotar(s, { proceso: 'systemd[1]', unidad: nombre, mensaje });
  if (['stop', 'restart'].includes(orden) && estado.activo) {
    Y.parar(s, nombre);
    anotar('Stopping ' + nombre + '.service - ' + servicio.descripcion + '...');
    anotar(nombre + '.service: Deactivated successfully.');
    anotar('Stopped ' + nombre + '.service - ' + servicio.descripcion + '.');
  }
  if (['start', 'restart'].includes(orden) && !estado.activo) {
    Y.arrancar(s, nombre);
    anotar('Starting ' + nombre + '.service - ' + servicio.descripcion + '...');
    anotar('Started ' + nombre + '.service - ' + servicio.descripcion + '.');
  }
  if (orden === 'stop') estado.fallido = false;
  estado.desde = 'ahora';
}
function habilitar(c, orden, nombre) {
  const estado = c.sesion.sistema.servicios.get(nombre);
  const enlace = '/etc/systemd/system/multi-user.target.wants/' + nombre + '.service';
  if (orden === 'enable' && !estado.habilitado) c.out('Created symlink ' + enlace + ' → /usr/lib/systemd/system/' + nombre + '.service.\n');
  if (orden === 'disable' && estado.habilitado) c.out('Removed "' + enlace + '".\n');
  estado.habilitado = orden === 'enable';
}
function listarUnidades(c, resto) {
  if (resto.some(a => !['--type=service', '--state=running'].includes(a))) return c.invalido('list-units ' + resto.join(' '));
  const activas = [...c.sesion.sistema.servicios].filter(([, e]) => e.activo).map(([n]) => n).sort();
  const ancho = Math.max(4, ...activas.map(n => (n + '.service').length));
  c.out('  ' + 'UNIT'.padEnd(ancho) + ' LOAD   ACTIVE SUB     DESCRIPTION\n');
  for (const n of activas) c.out('  ' + (n + '.service').padEnd(ancho) + ' loaded active running ' + servicios[n].descripcion + '\n');
  c.out('\n' + activas.length + ' loaded units listed.\n');
}
R('systemctl', '/usr/bin/systemctl', ['systemctl status ssh', 'sudo systemctl restart nginx', 'sudo systemctl enable nginx'], c => {
  Y.revisar(c.sesion);
  const [orden, ...resto] = c.args;
  if (orden === 'list-units') return listarUnidades(c, resto);
  const validos = ['status', 'start', 'stop', 'restart', 'enable', 'disable', 'is-active', 'is-enabled'];
  if (!validos.includes(orden) || !resto.length || resto.some(a => a.startsWith('-'))) return c.invalido(c.args.join(' ') || 'systemctl');
  const existe = nombre => c.sesion.sistema.servicios.has(unidad(nombre));
  let codigo = 0;
  for (const visible of resto) {
    const nombre = unidad(visible);
    if (orden === 'status') {
      if (!existe(visible)) { c.error('Unit ' + nombre + '.service could not be found.', 4, Y.guia(c, 'guia_servicio')); codigo = 4; continue; }
      codigo = Math.max(codigo, estadoServicio(c, nombre));
    } else if (orden === 'is-active') {
      const estado = existe(visible) ? c.sesion.sistema.servicios.get(nombre) : {};
      const activo = Boolean(estado.activo);
      c.out((activo ? 'active' : estado.fallido ? 'failed' : 'inactive') + '\n');
      if (!activo) codigo = 3;
    } else if (orden === 'is-enabled') {
      if (!existe(visible)) { c.error('Failed to get unit file state for ' + nombre + '.service: No such file or directory', 1, Y.guia(c, 'guia_servicio')); codigo = 1; continue; }
      const habilitado = c.sesion.sistema.servicios.get(nombre).habilitado;
      c.out((habilitado ? 'enabled' : 'disabled') + '\n');
      if (!habilitado) codigo = 1;
    } else if (!Y.esRoot(c)) {
      return Y.sinPermiso(c, orden in verbos ? 'Failed to ' + orden + ' ' + nombre + '.service: Interactive authentication required.\n' +
        "See system logs and 'systemctl status " + nombre + ".service' for details." : 'Failed to ' + orden + ' unit: Interactive authentication required.');
    } else if (!existe(visible)) {
      return c.error(orden in verbos ? 'Failed to ' + orden + ' ' + nombre + '.service: Unit ' + nombre + '.service not found.' :
        'Failed to ' + orden + ' unit: Unit file ' + nombre + '.service does not exist.', orden in verbos ? 5 : 1, Y.guia(c, 'guia_servicio'));
    } else if (orden in verbos) cambiarServicio(c, orden, nombre);
    else habilitar(c, orden, nombre);
  }
  c.codigo = codigo;
}, { 'status': 'systemctl_status', 'start': 'systemctl_start', 'stop': 'systemctl_stop', 'restart': 'systemctl_restart', 'enable': 'systemctl_enable' });

// --- journalctl -----------------------------------------------------------------------
R('journalctl', '/usr/bin/journalctl', ['journalctl -u ssh', 'journalctl -n 5', 'journalctl -u ssh -n 3'], c => {
  let filtro = null, cuantas = null, alReves = false, callado = false;
  for (let i = 0; i < c.args.length; i++) {
    const arg = c.args[i];
    if (arg === '-u' && c.args[i + 1]) filtro = unidad(c.args[++i]);
    else if (arg === '-n' && /^\d+$/.test(c.args[i + 1] ?? '')) cuantas = Number(c.args[++i]);
    else if (arg === '-r') alReves = true;
    else if (arg === '-q') callado = true;
    else if (arg !== '--no-pager') return c.invalido(arg);
  }
  const grupos = c.sesion.identidad.grupos ?? [];
  if (!Y.esRoot(c) && !grupos.includes('adm') && !grupos.includes('systemd-journal')) {
    if (!callado) c.out("Hint: You are currently not seeing messages from other users and the system.\n      Users in groups 'adm', 'systemd-journal' can see all messages.\n      Pass -q to turn off this notice.\n");
    return c.out('-- No entries --\n');
  }
  let entradas = c.sesion.sistema.diario.filter(e => !filtro || e.unidad === filtro);
  if (cuantas !== null) entradas = cuantas ? entradas.slice(-cuantas) : [];
  if (alReves) entradas = entradas.slice().reverse();
  if (!entradas.length) return c.out('-- No entries --\n');
  for (const e of entradas) c.out(Y.lineaDiario(c.sesion.identidad.maquina, e));
}, { '-u SERVICE': 'journalctl_u', '-n N': 'journalctl_n' });

// --- ss ----------------------------------------------------------------------------
const nombresPuerto = { 22: 'ssh', 80: 'http', 443: 'https' };
R('ss', '/usr/bin/ss', ['ss -tuln', 'sudo ss -tulnp'], c => {
  if (c.sesion.lab) return S.Laboratorio.ss(c);
  const { flags, args } = opciones(c, 'tulnpa');
  if (args.length) return c.invalido(args[0]);
  Y.revisar(c.sesion);
  const filas = [];
  const verTcp = flags.t || !flags.u;
  if ((flags.l || flags.a) && verTcp) {
    for (const ip of ['0.0.0.0', '[::]']) {
      for (const [nombre, estado] of c.sesion.sistema.servicios) {
        if (!estado.activo) continue;
        for (const puerto of servicios[nombre].puertos) filas.push({ ip, puerto, nombre, estado });
      }
    }
  }
  filas.sort((a, b) => (a.ip === b.ip ? 0 : a.ip === '0.0.0.0' ? -1 : 1) || a.puerto - b.puerto);
  const puertoVisible = p => flags.n ? String(p) : nombresPuerto[p] ?? String(p);
  const anchoIp = Math.max('Local Address'.length, ...filas.map(f => f.ip.length));
  const anchoPuerto = Math.max('Port'.length, ...filas.map(f => puertoVisible(f.puerto).length));
  const anchoOtro = 'Peer Address'.length;
  c.out('Netid State  Recv-Q Send-Q ' + 'Local Address'.padStart(anchoIp) + ':' + 'Port'.padEnd(anchoPuerto) + ' ' +
    'Peer Address'.padStart(anchoOtro) + ':PortProcess\n');
  for (const f of filas) {
    const proceso = flags.p && Y.esRoot(c) ? ' users:(("' + nombreProceso(f.nombre) + '",pid=' + f.estado.pids[0] + ',fd=3))' : '';
    c.out('tcp   LISTEN 0      ' + String(servicios[f.nombre].cola).padEnd(6) + ' ' + f.ip.padStart(anchoIp) + ':' +
      puertoVisible(f.puerto).padEnd(anchoPuerto) + ' ' + (f.ip === '[::]' ? '[::]' : '0.0.0.0').padStart(anchoOtro) + ':*' + proceso + '\n');
  }
}, { '-t': 'ss_t', '-u': 'ss_u', '-l': 'ss_l', '-n': 'ss_n', '-p': 'ss_p' });

// --- ufw -------------------------------------------------------------------------------
const servicioUfw = { ssh: '22/tcp', http: '80/tcp', https: '443/tcp' };
function regla(texto) {
  if (Object.hasOwn(servicioUfw, texto)) return servicioUfw[texto];
  const partes = /^(\d{1,5})(?:\/(tcp|udp))?$/.exec(texto);
  return partes && Number(partes[1]) >= 1 && Number(partes[1]) <= 65535 ? texto : null;
}
function estadoUfw(c) {
  const ufw = c.sesion.sistema.ufw;
  if (!ufw.activo) return c.out('Status: inactive\n');
  c.out('Status: active\n');
  if (!ufw.reglas.length) return;
  c.out('\nTo                         Action      From\n--                         ------      ----\n');
  for (const v6 of [false, true]) for (const { regla: r, accion } of ufw.reglas)
    c.out((r + (v6 ? ' (v6)' : '')).padEnd(27) + accion.padEnd(12) + 'Anywhere' + (v6 ? ' (v6)' : '') + '\n');
}
function cambiarRegla(c, accion, texto) {
  const r = regla(texto);
  if (!r) return c.error('ERROR: Bad port', 1, Y.guia(c, 'guia_puerto'));
  const ufw = c.sesion.sistema.ufw;
  const anterior = ufw.reglas.find(x => x.regla === r);
  if (anterior?.accion === accion) return c.out('Skipping adding existing rule\nSkipping adding existing rule (v6)\n');
  if (anterior) {
    ufw.reglas = ufw.reglas.map(x => x.regla === r ? { regla: r, accion } : x);
    return c.out('Rule updated\nRule updated (v6)\n');
  }
  ufw.reglas = [...ufw.reglas, { regla: r, accion }];
  c.out('Rules updated\nRules updated (v6)\n');
}
function borrarRegla(c, accion, texto) {
  const ufw = c.sesion.sistema.ufw, r = regla(texto);
  if (!r) return c.error('ERROR: Bad port', 1, Y.guia(c, 'guia_puerto'));
  if (!ufw.reglas.some(x => x.regla === r && x.accion === accion))
    return c.out('Could not delete non-existent rule\nCould not delete non-existent rule (v6)\n');
  ufw.reglas = ufw.reglas.filter(x => !(x.regla === r && x.accion === accion));
  c.out('Rule deleted\nRule deleted (v6)\n');
}
function encender(c) {
  c.sesion.sistema.ufw.activo = true;
  c.out('Firewall is active and enabled on system startup\n');
}
R('ufw', '/usr/sbin/ufw', ['sudo ufw status', 'sudo ufw allow 22/tcp', 'sudo ufw enable'], c => {
  if (!Y.esRoot(c)) return Y.sinPermiso(c, 'ERROR: You need to be root to run this script');
  const forzar = c.args[0] === '--force';
  const [orden, ...resto] = forzar ? c.args.slice(1) : c.args;
  if (orden === 'status' && !resto.length) return estadoUfw(c);
  if (orden === 'enable' && !resto.length) {
    if (forzar) return encender(c);
    return c.preguntar('Command may disrupt existing ssh connections. Proceed with operation (y|n)? ', respuesta => {
      if (respuesta.trim().toLowerCase().startsWith('y')) return encender(c);
      c.out('Aborted\n');
    });
  }
  if (orden === 'disable' && !resto.length) {
    c.sesion.sistema.ufw.activo = false;
    return c.out('Firewall stopped and disabled on system startup\n');
  }
  if (['allow', 'deny'].includes(orden) && resto.length === 1) return cambiarRegla(c, orden.toUpperCase(), resto[0]);
  if (orden === 'delete' && ['allow', 'deny'].includes(resto[0]) && resto.length === 2)
    return borrarRegla(c, resto[0].toUpperCase(), resto[1]);
  c.invalido(c.args.join(' ') || 'ufw');
}, { 'status': 'ufw_status', 'enable': 'ufw_enable', 'allow PORT': 'ufw_allow', 'deny PORT': 'ufw_deny', 'delete allow PORT': 'ufw_delete' });

// --- cowsay: el primer programa que se instala en el curso ------------------------------------
function envolver(texto) {
  if (texto.length <= 39) return [texto];
  const lineas = [];
  let actual = '';
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    if (actual && (actual + ' ' + palabra).length > 39) { lineas.push(actual); actual = palabra; }
    else actual = actual ? actual + ' ' + palabra : palabra;
  }
  return [...lineas, actual];
}
function vaca(texto) {
  const lineas = envolver(texto);
  const ancho = Math.max(...lineas.map(l => l.length));
  const bordes = (i, n) => n === 1 ? ['<', '>'] : i === 0 ? ['/', '\\'] : i === n - 1 ? ['\\', '/'] : ['|', '|'];
  return ' ' + '_'.repeat(ancho + 2) + '\n' +
    lineas.map((l, i) => { const [a, b] = bordes(i, lineas.length); return a + ' ' + l.padEnd(ancho) + ' ' + b + '\n'; }).join('') +
    ' ' + '-'.repeat(ancho + 2) + '\n' +
    '        \\   ^__^\n         \\  (oo)\\_______\n            (__)\\       )\\/\\\n                ||----w |\n                ||     ||\n';
}
R('cowsay', '/usr/games/cowsay', ['cowsay Hola', 'echo Hola | cowsay'], c => {
  const texto = c.args.length ? c.args.join(' ') : (c.entrada ?? '').replace(/\n+$/, '').replace(/\n/g, ' ');
  c.out(vaca(texto));
});
})(globalThis.CR = globalThis.CR || {});
