(function (CR) {
'use strict';
// Laboratorio de redes: 3 capítulos de 5 misiones en la red simulada de Faro-7 (js/shell/comandos/laboratorio.js).
// Cada misión: { id, titulo, texto, cierre, pistas, comandos, solucion, objetivos, lab, fs, cwd }.
// Los objetivos son { tipo: 'faro2', texto, comprobar(sesion) } o { tipo: 'respuesta', texto, valor },
// como en El Faro, así que sirven la misma página y los mismos paneles.
const SSH = 'OpenSSH 9.6p1 Ubuntu 3ubuntu13.5 (Ubuntu Linux; protocol 2.0)';
const NOMBRES = {
  es: { boya: 'boya', relevo: 'relevo', camara: 'camara', local: 'faro7', dominio: 'faro.lan', ejemplo: 'ejemplo.org',
    usuario: 'aprendiz', responder: 'responder' },
  en: { boya: 'buoy', relevo: 'relay', camara: 'camera', local: 'beacon7', dominio: 'beacon.lan', ejemplo: 'example.org',
    usuario: 'apprentice', responder: 'answer' }
};
// La red de siempre: el router, la boya, la radio, el relevo, una cámara vieja y el servidor DNS.
function red(idioma, cambios = {}) {
  const n = NOMBRES[idioma];
  const apagados = cambios.apagados ?? [];
  const equipos = [
    { nombre: 'router', ip: '10.7.0.1', puertos: { 53: 'dnsmasq 2.90', 80: 'lighttpd 1.4.76' } },
    { nombre: n.boya, ip: '10.7.0.12', puertos: { 22: SSH, 23: 'BusyBox telnetd 1.36.1' } },
    { nombre: 'radio', ip: '10.7.0.20', puertos: { 80: 'nginx 1.24.0 (Ubuntu)', 443: 'nginx 1.24.0 (Ubuntu)' } },
    { nombre: n.relevo, ip: '10.7.0.30', puertos: { 22: SSH } },
    { nombre: n.camara, ip: '10.7.0.44', puertos: { 21: 'vsftpd 2.3.4', 80: 'Boa httpd 0.94.14rc21' } },
    { nombre: 'dns', ip: '10.7.0.53', puertos: { 53: 'ISC BIND 9.18.30-0ubuntu0.24.04.2 (Ubuntu Linux)' } }
  ].map(e => ({ ...e, encendido: !apagados.includes(e.nombre) }));
  const escucha = [{ ip: '127.0.0.53%lo', puerto: 53, cola: 4096 }, { ip: '0.0.0.0', puerto: 22, version: SSH }, ...(cambios.escucha ?? [])];
  return { dominio: n.dominio, local: { nombre: n.local, ip: '10.7.0.15', mac: '52:54:00:7a:00:0f' }, puerta: '10.7.0.1', dns: '10.7.0.53',
    equipos, externos: { [n.ejemplo]: '93.184.216.34' }, camino: ['10.7.0.1', '100.64.0.1', '62.40.98.1', '62.40.124.70'],
    escucha, hosts: cambios.hosts, corte: cambios.corte };
}
const uso = (s, nombre, cumple = () => true) => s.invocaciones.some(p => p.nombre === nombre && cumple(p.args));
const leyo = (s, ruta) => s.leidos.has(ruta);

function construir(idioma) {
  const n = NOMBRES[idioma], T = TEXTOS[idioma];
  const responder = valor => n.responder + ' ' + valor;
  const m = (id, comandos, solucion, comprobar, cambios, valor) => {
    const [titulo, texto, objetivo, pistas, cierre, preguntaTexto] = T[id];
    const objetivos = [{ tipo: 'faro2', texto: objetivo, comprobar }];
    if (valor !== undefined) objetivos.push({ tipo: 'respuesta', texto: preguntaTexto, valor });
    return { id, titulo, texto, cierre, pistas, comandos: comandos.split(' '), solucion, objetivos, idioma,
      cwd: '/home/' + n.usuario, fs: {}, lab: red(idioma, cambios) };
  };
  const dominio = nombre => nombre + '.' + n.dominio;
  const boya = [n.boya, dominio(n.boya), '10.7.0.12'];
  const capitulos = [
    { titulo: T.c1, simulado: true, misiones: [
      m('1-1', 'ip ' + n.responder, ['ip addr', responder('10.7.0.15')], s => uso(s, 'ip', a => ['addr', 'a', 'address'].includes(a[0])), {}, '10.7.0.15'),
      m('1-2', 'ip ' + n.responder, ['ip route', responder('10.7.0.1')], s => uso(s, 'ip', a => ['route', 'r'].includes(a[0])), {}, '10.7.0.1'),
      m('1-3', 'ping', ['ping -c 3 ' + n.boya], s => uso(s, 'ping', a => boya.includes(a.at(-1)))),
      m('1-4', 'ping ' + n.responder, ['ping -c 2 radio', responder(n.relevo)],
        s => uso(s, 'ping'), { apagados: [n.relevo] }, n.relevo),
      m('1-5', 'ip ' + n.responder, ['ip addr', responder('254')], s => uso(s, 'ip', a => ['addr', 'a', 'address'].includes(a[0])), {}, '254')
    ] },
    { titulo: T.c2, simulado: true, misiones: [
      m('2-1', 'dig ' + n.responder, ['dig +short ' + dominio('radio'), responder('10.7.0.20')], s => uso(s, 'dig'), {}, '10.7.0.20'),
      m('2-2', 'cat ' + n.responder, ['cat /etc/resolv.conf', responder('10.7.0.53')], s => leyo(s, '/etc/resolv.conf'), {}, '10.7.0.53'),
      m('2-3', 'traceroute ' + n.responder, ['traceroute ' + n.ejemplo, responder('5')], s => uso(s, 'traceroute'), {}, '5'),
      m('2-4', 'cat dig ping ' + n.responder, ['cat /etc/hosts', 'dig +short ' + dominio('radio'), responder('198.51.100.23')],
        s => leyo(s, '/etc/hosts') && uso(s, 'dig'), { hosts: '198.51.100.23 ' + dominio('radio') + ' radio\n' }, '198.51.100.23'),
      m('2-5', 'traceroute ' + n.responder, ['traceroute -m 8 ' + n.ejemplo, responder('62.40.98.1')], s => uso(s, 'traceroute'), { corte: 3 }, '62.40.98.1')
    ] },
    { titulo: T.c3, simulado: true, misiones: [
      m('3-1', 'ss ' + n.responder, ['ss -tln', responder('31337')], s => uso(s, 'ss', a => a.some(x => /^-\w*l/.test(x))),
        { escucha: [{ ip: '0.0.0.0', puerto: 31337, cola: 1, proceso: 'nc', pid: 2741, dueno: n.usuario }] }, '31337'),
      m('3-2', 'nmap ' + n.responder, ['nmap -sn 10.7.0.0/24', responder('7')], s => uso(s, 'nmap', a => a.includes('-sn')), {}, '7'),
      m('3-3', 'nmap ' + n.responder, ['nmap ' + n.boya, responder('23')], s => uso(s, 'nmap', a => boya.includes(a.at(-1))), {}, '23'),
      m('3-4', 'nmap ' + n.responder, ['nmap -p 21 10.7.0.0/24', responder('10.7.0.44')],
        s => uso(s, 'nmap', a => a.some(x => /^-p/.test(x)) && a.at(-1) === '10.7.0.0/24'), {}, '10.7.0.44'),
      m('3-5', 'nmap ' + n.responder, ['nmap -sV -p 21 10.7.0.44', responder('2.3.4')], s => uso(s, 'nmap', a => a.includes('-sV')), {}, '2.3.4')
    ] }
  ];
  return { capitulos, objetivos };
}
const normalizar = texto => texto.trim().replace(/\s+/g, ' ').toLowerCase();
function objetivos(mision, sesion) {
  return mision.objetivos.map(o => o.tipo === 'respuesta' ? sesion.respuestas.has(normalizar(o.valor)) : o.comprobar(sesion));
}

// [título, texto de Lumen, objetivo, pistas, cierre, texto de la respuesta]
const TEXTOS = {
  es: {
    c1: 'Tu equipo en la red', c2: 'Nombres y caminos', c3: 'Puertos y servicios',
    '1-1': ['Tu dirección', 'Te doy la bienvenida al laboratorio. Cada equipo de una red tiene una dirección IP, como el número de una casa en una calle. ¿Cuál es la de faro7?',
      'Mira tus direcciones con ip addr', ['ip addr enseña las tarjetas de red. lo es la de dentro del propio equipo; la que va a la red es eth0.', 'Busca la línea inet de eth0. La IP va antes de la barra. Después escribe responder y la IP.'],
      'Esa es tu dirección en la red de la costa. La parte /24 dice qué trozo es de la red y qué trozo es del equipo.', 'Responde con la IP de eth0'],
    '1-2': ['La puerta de salida', 'Para hablar con un equipo de fuera de tu red, faro7 manda los paquetes a la puerta de enlace: el router. ¿Cuál es su IP?',
      'Mira la tabla de rutas con ip route', ['ip route enseña por dónde sale cada paquete.', 'La línea default via dice la puerta de enlace: todo lo que no es de tu red va hacia ella.'],
      'Todo lo que no es de tu red sale por el router. Si se cae, faro7 solo podrá hablar con sus vecinos.', 'Responde con la IP de la puerta de enlace'],
    '1-3': ['¿Hay alguien?', 'ping manda un mensaje corto y espera la respuesta, como decir «¿hola?» en voz alta. Comprueba que la boya está encendida.',
      'Haz ping a la boya', ['Usa ping -c 3 boya: -c dice cuántos mensajes mandar. Sin -c, en Linux no para nunca.', 'Si ves «64 bytes from», la boya ha contestado.'],
      'La boya contesta y tarda menos de un milisegundo: está en tu misma red. El ttl=64 es típico de Linux.'],
    '1-4': ['El equipo que no contesta', 'La radio y el relevo deberían estar encendidos, pero uno no responde. Averigua cuál.',
      'Prueba con ping', ['Haz ping -c 2 radio y ping -c 2 relevo.', '«Destination Host Unreachable» quiere decir que nadie contestó en esa dirección.'],
      'El relevo está apagado o desconectado. Que un ping no conteste no siempre es una avería: muchos cortafuegos bloquean el ping.', 'Responde con el nombre del equipo que no contesta'],
    '1-5': ['¿Cuántos caben?', 'Tu red es 10.7.0.0/24: los 24 primeros bits son de la red y quedan 8 para los equipos. ¿Cuántos equipos caben como mucho?',
      'Repasa tu red con ip addr', ['8 bits dan 256 combinaciones, de 0 a 255.', 'Dos no sirven para equipos: la .0 nombra la red y la .255 es la de difusión (brd).'],
      'Caben 254 equipos: de 10.7.0.1 a 10.7.0.254. Una red /16 tendría sitio para 65 534.', 'Responde con el número de equipos'],
    '2-1': ['Pregunta al DNS', 'Nadie se aprende las IP de memoria: para eso está el DNS, la agenda de la red. Pregunta qué IP tiene radio.faro.lan.',
      'Pregunta al DNS con dig', ['dig radio.faro.lan pregunta al DNS y enseña la respuesta completa.', 'La IP sale en la ANSWER SECTION. Con dig +short radio.faro.lan solo sale la IP.'],
      'El DNS ha traducido el nombre a la IP. Eso pasa cada vez que escribes una dirección en el navegador.', 'Responde con la IP de radio.faro.lan'],
    '2-2': ['¿Quién responde los nombres?', 'faro7 pregunta los nombres a un servidor DNS. Linux apunta cuál en un archivo. Encuentra su IP.',
      'Lee /etc/resolv.conf', ['La configuración del DNS está en /etc/resolv.conf.', 'La línea nameserver dice a quién pregunta. search añade el dominio a los nombres cortos.'],
      'Ese es tu servidor DNS. Si alguien lo cambiara por uno suyo, podría mandarte a webs falsas.', 'Responde con la IP del servidor DNS'],
    '2-3': ['El camino a fuera', 'Un paquete no va directo a Internet: salta de router en router. traceroute enseña cada salto. ¿Cuántos hay hasta ejemplo.org?',
      'Sigue el camino con traceroute', ['Usa traceroute ejemplo.org. Cada línea numerada es un salto.', 'El último salto es el propio ejemplo.org. Cuenta las líneas numeradas.'],
      'Cinco saltos: tu router, el del proveedor, dos más en Internet y el destino. Cada uno tarda un poco más.', 'Responde con el número de saltos'],
    '2-4': ['Una dirección trucada', 'Al hacer ping a radio se va a una IP rara que no contesta. Linux mira /etc/hosts antes de preguntar al DNS. Encuentra la IP falsa.',
      'Compara /etc/hosts con lo que dice el DNS', ['Lee /etc/hosts con cat y busca la línea de radio.', 'dig no mira /etc/hosts: dig +short radio.faro.lan dice la IP buena.'],
      'Alguien metió una línea en /etc/hosts para desviar a la radio. Es un truco clásico de malware: vigila ese archivo.', 'Responde con la IP falsa'],
    '2-5': ['Dónde se corta', 'Hoy no hay forma de llegar a ejemplo.org. Usa traceroute para ver en qué router se pierde el camino.',
      'Sigue el camino con traceroute', ['traceroute -m 8 ejemplo.org limita la prueba a 8 saltos.', 'Las líneas con * * * son saltos que no contestan. El último que contestó es el que buscas.'],
      'El camino se corta después de 62.40.98.1. Con eso puedes avisar al proveedor de dónde está el problema.', 'Responde con la IP del último router que contestó'],
    '3-1': ['Tus puertas abiertas', 'Un puerto es una puerta de entrada a un programa. ss enseña qué puertas tiene abiertas faro7. Hay una que no debería estar.',
      'Mira los puertos que escuchan con ss', ['ss -tln: t es TCP, l los que escuchan y n enseña números en vez de nombres.', 'El 22 es SSH y el 53 de 127.0.0.53 es el DNS interno. ¿Cuál queda?'],
      'El 31337 lo abrió nc: una puerta trasera clásica. Con ss -tlnp verías el programa que la tiene abierta.', 'Responde con el puerto que sobra'],
    '3-2': ['¿Quién está encendido?', 'nmap explora redes. Con -sn solo pregunta quién está encendido, sin mirar puertos. ¿Cuántos equipos hay en 10.7.0.0/24?',
      'Explora la red con nmap -sn', ['Usa nmap -sn 10.7.0.0/24.', 'Al final nmap dice cuántos «hosts up» encontró. faro7 también cuenta.'],
      'Siete equipos encendidos. Explorar una red ajena sin permiso es ilegal: aquí todo es simulado y tuyo.', 'Responde con el número de equipos encendidos'],
    '3-3': ['Las puertas de la boya', 'Sin -sn, nmap prueba los 1000 puertos más usados. Mira los de la boya: uno deja pasar las contraseñas sin cifrar.',
      'Explora la boya con nmap', ['Usa nmap boya.', 'SSH (22) va cifrado. Telnet (23) manda todo, contraseñas incluidas, como texto legible.'],
      'Telnet viaja sin cifrar: cualquiera en la red puede leer la contraseña. Hay que cerrarlo y usar SSH.', 'Responde con el número del puerto inseguro'],
    '3-4': ['FTP en la red', 'Alguien dejó un servidor FTP (puerto 21) en la red. Busca en todos los equipos a la vez cuál lo tiene abierto.',
      'Explora el puerto 21 de toda la red', ['Con -p eliges los puertos: nmap -p 21 10.7.0.0/24.', 'Busca el equipo con 21/tcp open.'],
      'La cámara tiene FTP abierto. Los aparatos baratos suelen traer servicios viejos que nadie revisa.', 'Responde con la IP del equipo con FTP'],
    '3-5': ['Una versión con historia', 'Sabiendo la versión de un servicio puedes buscar sus fallos conocidos. Averigua qué versión de FTP tiene la cámara.',
      'Pide las versiones con nmap -sV', ['-sV pregunta a cada puerto abierto qué programa y qué versión es.', 'Usa nmap -sV -p 21 10.7.0.44. La respuesta es solo el número de versión.'],
      'vsftpd 2.3.4 es famosa: en 2011 alguien coló una puerta trasera en su código. Mantén todo actualizado. ¡Laboratorio completado!', 'Responde con el número de versión']
  },
  en: {
    c1: 'Your machine on the network', c2: 'Names and routes', c3: 'Ports and services',
    '1-1': ['Your address', 'Welcome to the lab. Every machine on a network has an IP address, like a house number on a street. What is the address of beacon7?',
      'Check your addresses with ip addr', ['ip addr shows the network cards. lo is the one inside the machine itself; the one on the network is eth0.', 'Find the inet line of eth0. The IP comes before the slash. Then type answer and the IP.'],
      'That is your address on the coast network. The /24 part says which piece is the network and which piece is the machine.', 'Answer with the IP of eth0'],
    '1-2': ['The way out', 'To talk to a machine outside your network, beacon7 sends the packets to the gateway: the router. What is its IP?',
      'Check the routing table with ip route', ['ip route shows where each packet goes.', 'The default via line names the gateway: everything outside your network goes there.'],
      'Everything outside your network goes through the router. If it fails, beacon7 can only talk to its neighbours.', 'Answer with the IP of the gateway'],
    '1-3': ['Anyone there?', 'ping sends a short message and waits for the reply, like saying "hello?" out loud. Check that the buoy is on.',
      'Ping the buoy', ['Use ping -c 3 buoy: -c says how many messages to send. Without -c, Linux never stops.', 'If you see "64 bytes from", the buoy replied.'],
      'The buoy replies in under a millisecond: it is on your own network. ttl=64 is typical of Linux.'],
    '1-4': ['The silent machine', 'The radio and the relay should be on, but one does not reply. Find out which one.',
      'Try ping', ['Run ping -c 2 radio and ping -c 2 relay.', '"Destination Host Unreachable" means nobody replied at that address.'],
      'The relay is off or unplugged. A ping with no reply is not always a fault: many firewalls block ping.', 'Answer with the name of the silent machine'],
    '1-5': ['How many fit?', 'Your network is 10.7.0.0/24: the first 24 bits belong to the network and 8 are left for machines. How many machines fit at most?',
      'Check your network with ip addr', ['8 bits give 256 combinations, from 0 to 255.', 'Two cannot be used for machines: .0 names the network and .255 is the broadcast address (brd).'],
      '254 machines fit: from 10.7.0.1 to 10.7.0.254. A /16 network would have room for 65,534.', 'Answer with the number of machines'],
    '2-1': ['Ask DNS', 'Nobody learns IPs by heart: that is what DNS is for, the address book of the network. Ask for the IP of radio.beacon.lan.',
      'Ask DNS with dig', ['dig radio.beacon.lan asks DNS and shows the full reply.', 'The IP is in the ANSWER SECTION. With dig +short radio.beacon.lan you only get the IP.'],
      'DNS turned the name into the IP. That happens every time you type an address in the browser.', 'Answer with the IP of radio.beacon.lan'],
    '2-2': ['Who answers the names?', 'beacon7 asks a DNS server for names. Linux writes down which one in a file. Find its IP.',
      'Read /etc/resolv.conf', ['The DNS settings live in /etc/resolv.conf.', 'The nameserver line says who it asks. search adds the domain to short names.'],
      'That is your DNS server. If someone swapped it for their own, they could send you to fake websites.', 'Answer with the IP of the DNS server'],
    '2-3': ['The way outside', 'A packet does not go straight to the Internet: it hops from router to router. traceroute shows each hop. How many hops to example.org?',
      'Follow the route with traceroute', ['Use traceroute example.org. Each numbered line is a hop.', 'The last hop is example.org itself. Count the numbered lines.'],
      'Five hops: your router, the provider router, two more on the Internet and the target. Each one takes a little longer.', 'Answer with the number of hops'],
    '2-4': ['A rigged address', 'Pinging radio goes to a strange IP that never replies. Linux reads /etc/hosts before asking DNS. Find the fake IP.',
      'Compare /etc/hosts with what DNS says', ['Read /etc/hosts with cat and find the radio line.', 'dig does not read /etc/hosts: dig +short radio.beacon.lan gives the good IP.'],
      'Someone added a line to /etc/hosts to divert the radio. It is a classic malware trick: watch that file.', 'Answer with the fake IP'],
    '2-5': ['Where it breaks', 'Today there is no way to reach example.org. Use traceroute to see at which router the route is lost.',
      'Follow the route with traceroute', ['traceroute -m 8 example.org limits the test to 8 hops.', 'Lines with * * * are hops that do not reply. The last one that replied is the one you want.'],
      'The route breaks after 62.40.98.1. With that you can tell the provider where the problem is.', 'Answer with the IP of the last router that replied'],
    '3-1': ['Your open doors', 'A port is a door into a program. ss shows which doors beacon7 has open. One of them should not be there.',
      'Check the listening ports with ss', ['ss -tln: t is TCP, l the listening ones and n shows numbers instead of names.', 'Port 22 is SSH and 53 on 127.0.0.53 is the local DNS. Which one is left?'],
      'Port 31337 was opened by nc: a classic back door. With ss -tlnp you would see the program that holds it.', 'Answer with the extra port'],
    '3-2': ['Who is on?', 'nmap explores networks. With -sn it only asks who is on, without checking ports. How many machines are on 10.7.0.0/24?',
      'Explore the network with nmap -sn', ['Use nmap -sn 10.7.0.0/24.', 'At the end nmap says how many "hosts up" it found. beacon7 counts too.'],
      'Seven machines are on. Scanning a network that is not yours without permission is illegal: here everything is simulated and yours.', 'Answer with the number of machines that are on'],
    '3-3': ['The doors of the buoy', 'Without -sn, nmap tries the 1000 most common ports. Check the buoy: one port lets passwords through without encryption.',
      'Explore the buoy with nmap', ['Use nmap buoy.', 'SSH (22) is encrypted. Telnet (23) sends everything, passwords too, as readable text.'],
      'Telnet travels unencrypted: anyone on the network can read the password. Close it and use SSH.', 'Answer with the number of the unsafe port'],
    '3-4': ['FTP on the network', 'Someone left an FTP server (port 21) on the network. Search every machine at once to see which one has it open.',
      'Scan port 21 on the whole network', ['With -p you pick the ports: nmap -p 21 10.7.0.0/24.', 'Look for the machine with 21/tcp open.'],
      'The camera has FTP open. Cheap devices often ship old services that nobody checks.', 'Answer with the IP of the machine with FTP'],
    '3-5': ['A version with a past', 'Knowing the version of a service lets you look up its known flaws. Find out which FTP version the camera runs.',
      'Ask for versions with nmap -sV', ['-sV asks each open port which program and version it is.', 'Use nmap -sV -p 21 10.7.0.44. The answer is just the version number.'],
      'vsftpd 2.3.4 is famous: in 2011 someone slipped a back door into its code. Keep everything up to date. Lab complete!', 'Answer with the version number']
  }
};
const Redes = { construir, red, objetivos };
for (const idioma of ['es', 'en']) CR.Idioma?.registrar(idioma, 'redes', { ...construir(idioma), objetivos });
CR.Redes = Redes;
if (typeof module !== 'undefined') module.exports = Redes;
})(globalThis.CR = globalThis.CR || {});
