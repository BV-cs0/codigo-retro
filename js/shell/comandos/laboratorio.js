(function (CR) {
'use strict';
// Laboratorio de redes: una red local simulada con varios equipos. Solo existe en las sesiones
// que traen `lab` (las misiones de redes.html). ip y ping cambian de comportamiento en ellas,
// y traceroute, dig, nmap y ss solo existen ahí. Las salidas imitan las de Ubuntu 24.04.
//
// lab = { dominio, local: { nombre, ip, mac }, puerta, dns, equipos: [{ nombre, ip, encendido, puertos }],
//   externos: { nombre: ip }, camino: [ip...], corte, escucha: [{ ip, puerto, proceso, pid, dueno }] }
// puertos: { numero: 'versión del servicio' }. corte: tras ese salto, ningún router contesta.
const Shell = CR.Shell;
const { registrar, opciones, soloLab } = Shell.Base;
const t = CR.t;
const texto = clave => idioma => t[idioma]('redes.' + clave);
const SERVICIOS = { 21: 'ftp', 22: 'ssh', 23: 'telnet', 25: 'smtp', 53: 'domain', 80: 'http', 110: 'pop3', 139: 'netbios-ssn',
  143: 'imap', 443: 'https', 445: 'microsoft-ds', 3306: 'mysql', 3389: 'ms-wbt-server', 8080: 'http-proxy', 31337: 'Elite' };
const servicio = puerto => SERVICIOS[puerto] ?? 'unknown';
const FECHA = '2026-11-16 03:14 UTC';
const ms = n => n.toFixed(3) + ' ms';

function archivos(lab, identidad) {
  const hosts = '127.0.0.1 localhost\n127.0.1.1 ' + identidad.maquina + '\n' + (lab.hosts ?? '') +
    '\n# The following lines are desirable for IPv6 capable hosts\n::1     ip6-localhost ip6-loopback\n';
  return { '/etc/hosts': hosts, '/etc/resolv.conf': 'nameserver ' + lab.dns + '\nsearch ' + lab.dominio + '\n' };
}
// Todos los equipos de la red, también el propio, con su nombre completo.
function equipos(lab) {
  const propio = { nombre: lab.local.nombre, ip: lab.local.ip, encendido: true, propio: true,
    puertos: Object.fromEntries((lab.escucha ?? []).filter(e => !e.ip.startsWith('127.')).map(e => [e.puerto, e.version ?? ''])) };
  return [...lab.equipos.map(e => ({ encendido: true, ...e })), propio];
}
const completo = (lab, equipo) => equipo.ip === lab.puerta ? '_gateway' : equipo.nombre + '.' + lab.dominio;
const porIp = (lab, ip) => equipos(lab).find(e => e.ip === ip);
// El DNS conoce los nombres completos de la red y los externos. dig no mira /etc/hosts.
function dns(lab, nombre) {
  const n = nombre.replace(/\.$/, '').toLowerCase();
  const equipo = equipos(lab).find(e => (e.nombre + '.' + lab.dominio).toLowerCase() === n);
  if (equipo) return equipo.ip;
  return Object.entries(lab.externos ?? {}).find(([externo]) => externo.toLowerCase() === n)?.[1];
}
// Para ping, traceroute y nmap: primero /etc/hosts y después el DNS, que añade el dominio de search.
function resolver(s, nombre) {
  if (/^\d+\.\d+\.\d+\.\d+$/.test(nombre)) return nombre;
  try {
    for (const linea of s.fs.leer('/etc/hosts').split('\n')) {
      const [ip, ...nombres] = linea.split('#')[0].trim().split(/\s+/);
      if (ip && nombres.includes(nombre)) return ip;
    }
  } catch { /* Sin /etc/hosts. */ }
  return dns(s.lab, nombre) ?? dns(s.lab, nombre + '.' + s.lab.dominio);
}
const enRed = (lab, ip) => ip.split('.').slice(0, 3).join('.') === lab.local.ip.split('.').slice(0, 3).join('.');
const subred = lab => lab.local.ip.split('.').slice(0, 3).join('.') + '.0/24';
// ¿Contesta esa dirección? En la red local, los equipos encendidos; fuera, los externos conocidos.
function contesta(lab, ip) {
  if (ip === '127.0.0.1') return true;
  if (enRed(lab, ip)) return Boolean(porIp(lab, ip)?.encendido);
  return Object.values(lab.externos ?? {}).includes(ip) && !lab.corte;
}

function ip(c) {
  const lab = c.sesion.lab, [orden, ...resto] = c.args;
  if (resto.length) return c.invalido(c.args.join(' '));
  if (['addr', 'a', 'address'].includes(orden)) {
    return c.out('1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN group default qlen 1000\n' +
      '    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00\n    inet 127.0.0.1/8 scope host lo\n' +
      '       valid_lft forever preferred_lft forever\n' +
      '2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP group default qlen 1000\n' +
      '    link/ether ' + lab.local.mac + ' brd ff:ff:ff:ff:ff:ff\n' +
      '    inet ' + lab.local.ip + '/24 brd ' + lab.local.ip.replace(/\d+$/, '255') + ' scope global dynamic eth0\n' +
      '       valid_lft 85934sec preferred_lft 85934sec\n');
  }
  if (['route', 'r'].includes(orden)) {
    return c.out('default via ' + lab.puerta + ' dev eth0 proto dhcp src ' + lab.local.ip + ' metric 100\n' +
      subred(lab) + ' dev eth0 proto kernel scope link src ' + lab.local.ip + ' metric 100\n');
  }
  c.invalido(c.args.join(' ') || 'ip');
}

function ping(c) {
  const lab = c.sesion.lab;
  const { flags, args } = opciones(c, '', 'c');
  const n = Number(flags.c ?? 4);
  if (args.length !== 1 || !Number.isInteger(n) || n < 1 || n > 10) return c.invalido(c.args.join(' ') || 'ping');
  const [host] = args;
  const direccion = resolver(c.sesion, host);
  if (!direccion) return c.error('ping: ' + host + ': Name or service not known', 2);
  const equipo = porIp(lab, direccion);
  const nombre = /^\d/.test(host) ? null : equipo ? completo(lab, equipo) : host;
  c.out('PING ' + host + ' (' + direccion + ') 56(84) bytes of data.\n');
  const local = enRed(lab, direccion) || direccion === '127.0.0.1';
  if (contesta(lab, direccion)) {
    const tiempo = local ? 0.412 : 11.874;
    for (let i = 1; i <= n; i++)
      c.out('64 bytes from ' + (nombre ? nombre + ' (' + direccion + ')' : direccion) + ': icmp_seq=' + i +
        ' ttl=' + (local ? 64 : 56) + ' time=' + (tiempo + i * 0.013).toFixed(3) + ' ms\n');
    return c.out('\n--- ' + host + ' ping statistics ---\n' + n + ' packets transmitted, ' + n + ' received, 0% packet loss, time ' +
      (n - 1) * 1001 + 'ms\nrtt min/avg/max/mdev = ' + [tiempo + 0.013, tiempo + (n + 1) * 0.0065, tiempo + n * 0.013].map(x => x.toFixed(3)).join('/') +
      '/' + (n > 1 ? '0.004' : '0.000') + ' ms\n');
  }
  // En la red local nadie contesta al ARP: el propio equipo avisa. Fuera, los paquetes se pierden sin más.
  if (local) for (let i = 1; i <= n; i++) c.out('From ' + lab.local.ip + ' icmp_seq=' + i + ' Destination Host Unreachable\n');
  c.out('\n--- ' + host + ' ping statistics ---\n' + n + ' packets transmitted, 0 received, ' + (local ? '+' + n + ' errors, ' : '') +
    '100% packet loss, time ' + (n - 1) * 1001 + 'ms\n' + (local && n > 1 ? 'pipe ' + Math.min(n, 3) + '\n' : ''));
  c.codigo = 1;
}

function traceroute(c) {
  const lab = c.sesion.lab;
  const { flags, args } = opciones(c, 'n', 'm');
  const maximo = Number(flags.m ?? 30);
  if (args.length !== 1 || !Number.isInteger(maximo) || maximo < 1 || maximo > 30) return c.invalido(c.args.join(' ') || 'traceroute');
  const [host] = args;
  const destino = resolver(c.sesion, host);
  if (!destino) return c.error(host + ': Name or service not known\nCannot handle "host" cmdline arg `' + host + "' on position 1 (argc 1)", 2);
  c.out('traceroute to ' + host + ' (' + destino + '), ' + maximo + ' hops max, 60 byte packets\n');
  const nombreSalto = ip => {
    if (flags.n) return ip;
    const equipo = porIp(lab, ip);
    return (equipo ? completo(lab, equipo) : ip) + ' (' + ip + ')';
  };
  const linea = (n, ip) => {
    const base = enRed(lab, ip) ? 0.4 : 4 * n + 0.1;
    c.out(String(n).padStart(2) + '  ' + nombreSalto(ip) + '  ' + [0, 0.021, 0.043].map(d => ms(base + d)).join('  ') + '\n');
  };
  if (enRed(lab, destino)) {
    if (contesta(lab, destino)) return linea(1, destino);
    for (let n = 1; n <= maximo; n++) c.out(String(n).padStart(2) + '  ' + lab.local.nombre + ' (' + lab.local.ip + ')  3075.428 ms !H  3075.401 ms !H  3075.389 ms !H\n');
    return;
  }
  const saltos = [...lab.camino, destino];
  for (let n = 1; n <= maximo; n++) {
    const ip = saltos[n - 1];
    if (lab.corte && n > lab.corte) c.out(String(n).padStart(2) + '  * * *\n');
    else if (ip) linea(n, ip);
    if (!lab.corte && n === saltos.length) return;
  }
}

function dig(c) {
  const lab = c.sesion.lab;
  const corta = c.args.includes('+short');
  const args = c.args.filter(a => a !== '+short');
  if (args.length !== 1 || args[0].startsWith('-') || args[0].startsWith('+')) return c.invalido(c.args.join(' ') || 'dig');
  const nombre = args[0].replace(/\.$/, '');
  const ip = dns(lab, nombre);
  if (corta) return ip ? c.out(ip + '\n') : undefined;
  const pregunta = nombre + '.';
  const tamano = 32 + pregunta.length + (ip ? 16 : 0);
  c.out('\n; <<>> DiG 9.18.30-0ubuntu0.24.04.2-Ubuntu <<>> ' + args[0] + '\n;; global options: +cmd\n;; Got answer:\n' +
    ';; ->>HEADER<<- opcode: QUERY, status: ' + (ip ? 'NOERROR' : 'NXDOMAIN') + ', id: 4821\n' +
    ';; flags: qr rd ra; QUERY: 1, ANSWER: ' + (ip ? 1 : 0) + ', AUTHORITY: 0, ADDITIONAL: 1\n\n' +
    ';; OPT PSEUDOSECTION:\n; EDNS: version: 0, flags:; udp: 1232\n;; QUESTION SECTION:\n;' + pregunta + '\t\t\tIN\tA\n\n' +
    (ip ? ';; ANSWER SECTION:\n' + pregunta + '\t\t3600\tIN\tA\t' + ip + '\n\n' : '') +
    ';; Query time: 1 msec\n;; SERVER: ' + lab.dns + '#53(' + lab.dns + ') (UDP)\n;; WHEN: Mon Nov 16 03:14:00 UTC 2026\n' +
    ';; MSG SIZE  rcvd: ' + tamano + '\n\n');
}

// --- nmap -----------------------------------------------------------------------------
function puertosPedidos(texto) {
  const lista = [];
  for (const trozo of texto.split(',')) {
    const [a, b = a] = trozo.split('-').map(Number);
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || b > 65535 || a > b) return null;
    for (let p = a; p <= b; p++) lista.push(p);
  }
  return lista;
}
function objetivos(c, objetivo) {
  const lab = c.sesion.lab;
  const red = /^(\d+\.\d+\.\d+)\.(\d+)\/24$/.exec(objetivo);
  if (red) {
    if (red[1] + '.0/24' !== subred(lab)) return { direcciones: 256, equipos: [] };
    return { direcciones: 256, equipos: equipos(lab).filter(e => e.encendido).sort((a, b) => Number(a.ip.split('.')[3]) - Number(b.ip.split('.')[3])) };
  }
  const ip = resolver(c.sesion, objetivo);
  if (!ip) return null;
  const equipo = porIp(lab, ip);
  return { direcciones: 1, equipos: equipo?.encendido ? [equipo] : [], nombre: objetivo };
}
function nmap(c) {
  const lab = c.sesion.lab;
  const flags = {}, args = [];
  let ping = false, versiones = false;
  for (let i = 0; i < c.args.length; i++) {
    const a = c.args[i];
    if (a === '-sn') ping = true;
    else if (a === '-sV') versiones = true;
    else if (a === '-p') flags.p = c.args[++i];
    else if (a.startsWith('-p')) flags.p = a.slice(2);
    else if (a.startsWith('-')) return c.invalido(a);
    else args.push(a);
  }
  if (args.length !== 1 || flags.p === undefined && c.args.includes('-p') || (ping && (versiones || flags.p)))
    return c.invalido(c.args.join(' ') || 'nmap');
  const pedidos = flags.p ? puertosPedidos(flags.p) : null;
  if (flags.p && !pedidos) return c.error('Error #487: Your port specifications are illegal.  Example of proper form: "-100,200-1024,T:3000-4000,U:60000-"\nQUITTING!', 1, false);
  const destino = objetivos(c, args[0]);
  if (!destino) {
    c.out('Starting Nmap 7.94SVN ( https://nmap.org ) at ' + FECHA + '\n');
    c.error('Failed to resolve "' + args[0] + '".', 0, false);
    return c.out('WARNING: No targets were specified, so 0 hosts scanned.\nNmap done: 0 IP addresses (0 hosts up) scanned in 0.05 seconds\n');
  }
  c.out('Starting Nmap 7.94SVN ( https://nmap.org ) at ' + FECHA + '\n');
  for (const equipo of destino.equipos) informe(c, equipo, { ping, versiones, pedidos });
  if (destino.direcciones === 1 && !destino.equipos.length)
    c.out('Note: Host seems down. If it is really up, but blocking our ping probes, try -Pn\n');
  const segundos = destino.direcciones === 1 ? (destino.equipos.length ? (versiones ? 6.41 : 0.08) : 3.04) : ping ? 2.41 : versiones ? 12.87 : 3.36;
  c.out('Nmap done: ' + destino.direcciones + ' IP address' + (destino.direcciones === 1 ? '' : 'es') + ' (' + destino.equipos.length +
    ' host' + (destino.equipos.length === 1 ? '' : 's') + ' up) scanned in ' + segundos.toFixed(2) + ' seconds\n');
}
function informe(c, equipo, { ping, versiones, pedidos }) {
  const lab = c.sesion.lab;
  c.out('Nmap scan report for ' + completo(lab, equipo) + ' (' + equipo.ip + ')\n');
  c.out('Host is up' + (equipo.propio ? ' (0.000040s latency)' : ' (0.00042s latency)') + '.\n');
  if (ping) return;
  const abiertos = Object.keys(equipo.puertos ?? {}).map(Number).sort((a, b) => a - b);
  const filas = (pedidos ?? abiertos).map(p => ({ puerto: p, abierto: abiertos.includes(p) }));
  const mostradas = pedidos && pedidos.length <= 25 ? filas : filas.filter(f => f.abierto);
  const ocultos = (pedidos ? pedidos.length : 1000) - mostradas.length;
  if (ocultos > 0) c.out('Not shown: ' + ocultos + ' closed tcp port' + (ocultos === 1 ? '' : 's') + ' (conn-refused)\n');
  if (!mostradas.length) {
    if (!ocultos) return;
    return c.out('All ' + ocultos + ' scanned ports on ' + completo(lab, equipo) + ' (' + equipo.ip + ') are in ignored states.\n\n');
  }
  const anchoPuerto = Math.max(4, ...mostradas.map(f => (f.puerto + '/tcp').length));
  const anchoServicio = Math.max(7, ...mostradas.map(f => servicio(f.puerto).length));
  c.out('PORT'.padEnd(anchoPuerto) + ' STATE  ' + (versiones ? 'SERVICE'.padEnd(anchoServicio) + ' VERSION' : 'SERVICE') + '\n');
  for (const f of mostradas) {
    const estado = (f.abierto ? 'open' : 'closed').padEnd(6);
    const version = versiones && f.abierto ? ' ' + (equipo.puertos[f.puerto] || '') : '';
    c.out((f.puerto + '/tcp').padEnd(anchoPuerto) + ' ' + estado + ' ' + (versiones ? servicio(f.puerto).padEnd(anchoServicio) + version : servicio(f.puerto)) + '\n');
  }
  if (versiones) c.out('Service Info: OS: Unix\n\nService detection performed. Please report any incorrect results at https://nmap.org/submit/ .\n');
  c.out('\n');
}

// --- ss -------------------------------------------------------------------------------
function ss(c) {
  const lab = c.sesion.lab;
  const { flags, args } = opciones(c, 'tlnpa');
  if (args.length) return c.invalido(args[0]);
  const usuario = c.sesion.identidad.usuario;
  const puerto = p => flags.n ? String(p) : SERVICIOS[p] ?? String(p);
  const escucha = (flags.l || flags.a ? lab.escucha ?? [] : []).map(e => ({ estado: 'LISTEN', recv: 0, send: e.cola ?? 128,
    local: e.ip, puertoLocal: puerto(e.puerto), remota: '0.0.0.0', puertoRemoto: '*', e }));
  const establecidas = (!flags.l ? lab.conexiones ?? [] : []).map(e => ({ estado: 'ESTAB', recv: 0, send: 0,
    local: lab.local.ip, puertoLocal: String(e.puertoLocal), remota: e.remota, puertoRemoto: puerto(e.puerto), e }));
  const filas = [...escucha, ...establecidas];
  const ancho = (titulo, campo) => Math.max(titulo.length, ...filas.map(f => f[campo].length));
  const [aLocal, aPuerto, aRemota] = [ancho('Local Address', 'local'), ancho('Port', 'puertoLocal'), ancho('Peer Address', 'remota')];
  const aEstado = Math.max(5, ...filas.map(f => f.estado.length));
  c.out('State'.padEnd(aEstado) + ' Recv-Q Send-Q ' + 'Local Address'.padStart(aLocal) + ':' + 'Port'.padEnd(aPuerto) + ' ' +
    'Peer Address'.padStart(aRemota) + ':PortProcess\n');
  for (const f of filas) {
    const propio = f.e.dueno === usuario;
    const proceso = flags.p && propio && f.e.proceso ? ' users:(("' + f.e.proceso + '",pid=' + f.e.pid + ',fd=3))' : '';
    c.out(f.estado.padEnd(aEstado) + ' ' + String(f.recv).padEnd(6) + ' ' + String(f.send).padEnd(6) + ' ' + f.local.padStart(aLocal) + ':' +
      f.puertoLocal.padEnd(aPuerto) + ' ' + f.remota.padStart(aRemota) + ':' + f.puertoRemoto + proceso + '\n');
  }
}

function R(nombre, ejemplos, ejecutar, ayuda = {}) {
  soloLab.add(nombre);
  registrar(nombre, texto(nombre), ejemplos, ejecutar,
    Object.fromEntries(Object.entries(ayuda).map(([op, clave]) => [op, texto(clave)])));
}
R('traceroute', ['traceroute 93.184.216.34', 'traceroute -m 8 93.184.216.34'], traceroute, { '-m N': 'traceroute_m', '-n': 'traceroute_n' });
R('dig', ['dig radio.faro.lan', 'dig +short radio.faro.lan'], dig, { '+short': 'dig_short' });
R('nmap', ['nmap -sn 10.7.0.0/24', 'nmap boya', 'nmap -p 22,80 10.7.0.0/24', 'nmap -sV -p 21 10.7.0.44'], nmap,
  { '-sn': 'nmap_sn', '-p LIST': 'nmap_p', '-sV': 'nmap_sv' });
Shell.Laboratorio = { archivos, ip, ping, ss, resolver, dns };
})(globalThis.CR = globalThis.CR || {});
