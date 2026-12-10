(function (CR) {
'use strict';
// Curso para empezar de cero. Cada paso es [tipo, título, texto, código, …]:
//   e (explica)  [..., datos]
//   p (predice)  [..., opciones con la correcta primero, datos]
//   r (reto)     [..., solución, salida esperada, datos con su pista]
//   s (resumen)  [..., datos]
const tipos = { e: 'explica', p: 'predice', r: 'reto', s: 'resumen' };
function ficha([tipo, titulo, texto, codigo, dato, salida, extra]) {
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo };
  if (tipo === 'r') {
    const { pista, ...datosReto } = extra;
    Object.assign(paso, datosReto, { solucion: dato, salidaEsperada: salida, objetivo: texto, pistas: [pista] });
  } else if (tipo === 'p') {
    const posicion = (titulo.length % 3);
    const opciones = dato.slice();
    [opciones[0], opciones[posicion]] = [opciones[posicion], opciones[0]];
    Object.assign(paso, { pregunta: '¿Qué saldrá al ejecutar esto?', opciones, correcta: posicion, explicacion: texto }, salida);
  } else Object.assign(paso, dato);
  return paso;
}

const equipo = { fs: {
  'bienvenida.txt': 'Bienvenido. En este equipo todo se hace escribiendo órdenes.\n',
  '.clave': 'girasol-42\n',
  'documentos/tareas.txt': '1. Revisar quién ha entrado\n2. Cambiar la contraseña del wifi\n'
} };
const accesos = '08:01 OK ana 10.7.0.12\n08:14 FALLO root 203.0.113.9\n08:15 FALLO root 203.0.113.9\n08:16 FALLO admin 203.0.113.9\n08:30 OK luis 10.7.0.20\n08:41 FALLO ana 10.7.0.12\n08:55 OK admin 203.0.113.9\n';
const registros = { fs: { 'accesos.log': accesos, 'web/errores.log': 'pagina no encontrada\n', 'web/index.html': '<h1>Faro</h1>\n', 'copias/copia.log': 'copia hecha\n' } };
const usuarios = { fs: { '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\naprendiz:x:1000:1000:aprendiz:/home/aprendiz:/bin/bash\nana:x:1001:1001:ana:/home/ana:/bin/bash\n' } };
const permisos = { fs: { 'claves.txt': 'wifi=girasol-42\n', 'saludo.sh': '#!/bin/bash\necho "Permiso concedido"\n' } };
const procesos = { procesos: [{ pid: 418, user: 'aprendiz', cpu: 0.1, mem: 0.3, command: 'bash' }, { pid: 733, user: 'aprendiz', cpu: 97.0, mem: 4.2, command: './minero' }] };
const red = { red: true };
const puertos = { fs: { 'puertos.txt': '21 FTP pasar archivos\n22 SSH controlar un equipo a distancia\n23 Telnet como SSH pero sin cifrar\n53 DNS traducir nombres a direcciones\n80 HTTP web sin cifrar\n443 HTTPS web cifrada\n445 SMB compartir archivos en Windows\n3389 RDP escritorio remoto de Windows\n' } };
const informeNmap = { fs: { 'nmap.txt': '$ nmap -sV 10.7.0.12\nNmap scan report for boya (10.7.0.12)\n\nPORT     STATE    SERVICE  VERSION\n22/tcp   open     ssh      OpenSSH 9.6\n23/tcp   closed   telnet\n80/tcp   open     http     Apache 2.4.49\n3306/tcp filtered mysql\n' } };
const captura = { fs: { 'captura.txt': 'N  ORIGEN     DESTINO    TIPO  CONTENIDO\n1  10.7.0.20  10.7.0.12  TCP   SYN\n2  10.7.0.12  10.7.0.20  TCP   SYN, ACK\n3  10.7.0.20  10.7.0.12  TCP   ACK\n4  10.7.0.20  10.7.0.12  HTTP  POST /entrar usuario=ana&clave=gato123\n5  10.7.0.12  10.7.0.20  HTTP  200 OK\n' } };
const john = { fs: { 'john.txt': '$ john --wordlist=palabras.txt huellas.txt\n123456     (luis)\ngirasol    (ana)\n2 contraseñas descubiertas en 1 segundo\n1 sin descubrir: la de marta, que es muy larga\n' } };
const envio = { fs: { 'envio.txt': 'POST /comprar HTTP/1.1\nHost: tienda.local\nCookie: sesion=a91f3c\n\nproducto=linterna&cantidad=1&precio=25\n' } };
const permiso = { fs: { 'permiso.txt': 'PERMISO PARA PRUEBAS - Empresa del Faro\nboya     SI\nradio    SI\nrelevo   NO\nfaro7    NO\n' } };
const fases = { fs: { 'fases.txt': '1. Planificar   acordar el permiso y los límites\n2. Reconocer    reunir información\n3. Analizar     ver qué servicios y fallos hay\n4. Explotar     demostrar que el fallo es real\n5. Informar     explicar el fallo y cómo arreglarlo\n' } };

const datos = [
  ['La terminal', [
    ['e', 'Tu primera orden', 'La ciberseguridad consiste en proteger equipos y la información que guardan. Casi todo se hace desde la terminal: escribes una orden y el equipo contesta. `whoami` pregunta «¿qué usuario soy?». Pulsa ▶ Ejecutar y mira la consola.', 'whoami', {}],
    ['e', '¿Dónde estoy?', '`pwd` te dice en qué carpeta estás y `ls` enseña lo que hay dentro. Es lo primero que se escribe al llegar a un equipo desconocido.', 'pwd\nls', equipo],
    ['e', 'Entrar y leer', '`cd` entra en una carpeta y `cat` muestra lo que hay escrito en un archivo.', 'cd documentos\nls\ncat tareas.txt', equipo],
    ['e', 'Archivos escondidos', 'Los archivos cuyo nombre empieza por punto no salen con `ls`. Con `ls -a` sí. Ahí se guarda mucha información delicada, así que siempre se mira.', 'ls -a', equipo],
    ['e', 'Guardar lo que descubres', '`>` guarda en un archivo lo que saldría por la consola, borrando lo que tuviera. `>>` lo añade al final sin borrar nada.', 'echo "Equipo revisado" > notas.txt\nwhoami >> notas.txt\ncat notas.txt', {}],
    ['p', 'Una flecha o dos', 'Con «>» se empieza el archivo de cero; con «>>» se añade al final. Aquí se usa «>» las dos veces.', 'echo uno > lista.txt\necho dos > lista.txt\ncat lista.txt', ['Solo «dos»', '«uno» y «dos»', 'Solo «uno»'], {}],
    ['r', 'La clave escondida', 'Alguien guardó una clave en un archivo escondido de esta carpeta. Búscalo y muestra la clave en la consola.', 'ls', 'cat .clave', 'girasol-42\n', { ...equipo, casos: [{ fs: { '.clave': 'marea-99\n' }, salida: 'marea-99\n' }], pista: 'Con «ls -a» verás el nombre del archivo escondido. Después léelo con cat, escribiendo también el punto.' }],
    ['s', 'Chuleta de la terminal', 'Con estas órdenes ya puedes moverte por cualquier equipo con Linux.', 'whoami               # quién soy\npwd                  # dónde estoy\nls -a                # qué hay, también lo escondido\ncd documentos        # entrar en una carpeta\ncat tareas.txt       # leer un archivo\necho hola > a.txt    # guardar, borrando lo anterior\necho hola >> a.txt   # añadir al final', {}]
  ]],
  ['Buscar pistas', [
    ['e', 'Los registros', 'Los equipos apuntan lo que pasa en archivos llamados registros (en inglés, logs). Este dice quién intentó entrar: hora, resultado, usuario y desde qué dirección.', 'cat accesos.log', registros],
    ['e', 'grep, tu buscador', '`grep` muestra solo las líneas que contienen la palabra que le pidas. Así sacas los intentos fallidos sin leerlo todo.', 'grep FALLO accesos.log', registros],
    ['e', 'La tubería', 'El símbolo `|` se llama tubería: pasa el resultado de una orden a la siguiente. `wc -l` cuenta líneas, así que esto cuenta cuántos fallos hubo.', 'grep FALLO accesos.log | wc -l', registros],
    ['e', '¿Quién insiste?', 'Se pueden encadenar varias: `cut` se queda con la cuarta columna (la dirección), `sort` las ordena y `uniq -c` cuenta las repetidas. La que más falla es la sospechosa.', "grep FALLO accesos.log | cut -d' ' -f4 | sort | uniq -c", registros],
    ['e', 'Buscar archivos', '`grep` busca dentro de los archivos; `find` busca los propios archivos. El asterisco significa «lo que sea»: aquí, todo lo que termine en .log.', 'find . -name "*.log"', registros],
    ['p', 'Contar sin mostrar', 'Con -c, grep no enseña las líneas: las cuenta. Fíjate en cuántas hablan de root.', 'grep -c root accesos.log', ['2', 'Las dos líneas enteras', '7'], registros],
    ['r', '¿Llegó a entrar?', 'La dirección 203.0.113.9 falló muchas veces. Muestra solo la línea en la que consiguió entrar: la que tiene esa dirección y dice OK.', 'grep 203.0.113.9 accesos.log', 'grep 203.0.113.9 accesos.log | grep OK', '08:55 OK admin 203.0.113.9\n', { ...registros, casos: [{ fs: { 'accesos.log': '09:00 FALLO root 203.0.113.9\n09:02 OK ana 10.7.0.12\n09:05 OK root 203.0.113.9\n' }, salida: '09:05 OK root 203.0.113.9\n' }], pista: 'Ya tienes las líneas de esa dirección. Pásalas por una tubería a un segundo grep que busque OK.' }],
    ['s', 'Chuleta para buscar', 'Buscar bien en los registros es el trabajo diario de quien defiende una red.', 'grep FALLO accesos.log      # líneas con esa palabra\ngrep -c FALLO accesos.log   # cuántas son\norden | wc -l               # contar líneas\nsort | uniq -c              # contar repetidas\nfind . -name "*.log"        # buscar archivos', registros]
  ]],
  ['Usuarios y permisos', [
    ['e', 'Los usuarios del equipo', 'En Linux la lista de usuarios está en /etc/passwd, uno por línea. El primero, root, es el administrador: puede hacerlo todo, y por eso es lo que quiere conseguir un atacante.', 'cat /etc/passwd', usuarios],
    ['e', 'Quién puede qué', '`ls -l` enseña los permisos al principio de cada línea: r es leer, w es cambiar y x es ejecutar. Salen tres veces: para el dueño, para su grupo y para todos los demás.', 'ls -l', permisos],
    ['e', 'Permiso para arrancar', 'saludo.sh es un programa, pero sin la x no se puede ejecutar. `chmod +x` se la pone y `./` lo arranca.', 'chmod +x saludo.sh\n./saludo.sh', permisos],
    ['e', 'Permisos con números', 'También se escriben con números: leer vale 4, cambiar 2 y ejecutar 1, y se suman. 640 significa que el dueño lee y cambia (6), su grupo solo lee (4) y los demás nada (0).', 'chmod 640 claves.txt\nls -l claves.txt', permisos],
    ['p', 'Sin la x', 'Este programa todavía no tiene permiso para ejecutarse, y nadie se lo ha dado.', './saludo.sh', ['Un error: «Permission denied»', 'Escribe «Permiso concedido»', 'No pasa nada'], permisos],
    ['e', 'Qué está en marcha', '`ps aux` lista los programas que están funcionando. La columna %CPU dice cuánto procesador gasta cada uno: uno que no conoces y lo acapara todo es muy sospechoso.', 'ps aux', procesos],
    ['r', 'Cierra el cajón', 'Cualquiera puede leer claves.txt. Cambia sus permisos para que solo el dueño pueda leerlo y cambiarlo, y compruébalo con ls -l claves.txt.', 'ls -l claves.txt', 'chmod 600 claves.txt\nls -l claves.txt', '-rw------- 1 aprendiz aprendiz 16 Nov 16 03:14 claves.txt\n', { ...permisos, pista: 'Leer vale 4 y cambiar vale 2: súmalos para el dueño. El grupo y los demás se quedan en 0. Se pone con chmod y esos tres números.' }],
    ['s', 'Chuleta de permisos', 'Regla de oro: cada archivo, con los permisos justos y ni uno más.', 'cat /etc/passwd        # usuarios del equipo\nls -l                  # ver permisos\nchmod +x programa.sh   # dejar ejecutarlo\nchmod 600 claves.txt   # solo para el dueño\n./programa.sh          # ejecutar\nps aux                 # programas en marcha', {}]
  ]],
  ['Redes y puertos', [
    ['e', 'Tu dirección', 'Cada equipo de una red tiene una dirección IP, como cada casa tiene su número. `ip addr` enseña la tuya: es la línea inet de eth0. La 127.0.0.1 eres tú hablando contigo.', 'ip addr', red],
    ['e', 'Nombres en vez de números', 'Recordar números cuesta, así que los equipos tienen nombre. El archivo /etc/hosts dice qué dirección es cada uno. En internet ese trabajo lo hace el DNS.', 'cat /etc/hosts', red],
    ['e', '¿Estás ahí?', '`ping` llama a otro equipo y espera respuesta; con -c 2 llama dos veces. El ttl=64 de la respuesta suele indicar Linux, y un 128, Windows.', 'ping -c 2 boya', red],
    ['e', 'Los puertos', 'Un equipo tiene miles de puertas numeradas, los puertos, y cada servicio atiende en la suya. Estos son los que conviene saberse.', 'cat puertos.txt', puertos],
    ['e', 'Pedir una web', '`curl` pide una página web desde la terminal. Con -I solo trae la cabecera: 200 OK significa que todo ha ido bien y 404, que esa página no existe.', 'curl http://boya.local/estado\ncurl -I http://boya.local/estado', red],
    ['p', 'El candado del navegador', 'El candado quiere decir que la web viaja cifrada, con HTTPS. Cada servicio tiene su puerto.', 'grep HTTPS puertos.txt', ['443', '80', '22'], { ...puertos, pregunta: '¿Qué número de puerto saldrá?' }],
    ['r', 'Solo tu dirección', 'ip addr enseña muchas cosas. Muestra únicamente la línea con tu dirección en esta red, la que contiene 10.7.', 'ip addr', 'ip addr | grep 10.7', '    inet 10.7.0.1/24 brd 10.7.0.255 scope global eth0\n', { ...red, pista: 'Pasa lo que sale de ip addr por una tubería a grep, y busca 10.7.' }],
    ['s', 'Chuleta de redes', 'Antes de proteger una red hay que saber qué hay en ella.', 'ip addr                         # mi dirección\ncat /etc/hosts                  # nombres y direcciones\nping -c 2 boya                  # ¿responde?\ncurl http://boya.local/estado   # pedir una página\n\n22 SSH · 53 DNS · 80 HTTP · 443 HTTPS', {}]
  ]],
  ['Los programas del oficio', [
    ['e', 'nmap: puertas abiertas', 'En ciberseguridad se usan programas hechos para el oficio. `nmap` suele ser el primero: pregunta a un equipo qué puertos tiene abiertos y qué hay detrás. El juego no escanea nada de verdad: aquí lees un informe como los que saca nmap.', 'cat nmap.txt', informeNmap],
    ['r', 'Solo lo que está abierto', 'Del informe de nmap, muestra únicamente las líneas de los puertos abiertos: las que dicen open.', 'cat nmap.txt', 'grep open nmap.txt', '22/tcp   open     ssh      OpenSSH 9.6\n80/tcp   open     http     Apache 2.4.49\n', { ...informeNmap, casos: [{ fs: { 'nmap.txt': 'PORT     STATE    SERVICE\n21/tcp   open     ftp\n25/tcp   closed   smtp\n' }, salida: '21/tcp   open     ftp\n' }], pista: 'grep se queda con las líneas que contienen una palabra. Aquí la palabra es open.' }],
    ['e', 'Wireshark: escuchar la red', '`Wireshark` captura lo que viaja por una red. Las tres primeras líneas son el saludo con el que empieza una conexión TCP. Mira la 4: como la web no cifra (HTTP), la contraseña se lee tal cual.', 'cat captura.txt', captura],
    ['p', 'Lo que ve un curioso', 'Se busca el envío del formulario y se corta por el signo =. Como la web no cifra, todo viaja a la vista.', 'grep POST captura.txt | cut -d= -f3', ['La contraseña: gato123', 'Nada, porque va cifrada', 'El nombre de usuario: ana'], captura],
    ['e', 'La huella de una contraseña', 'Una web bien hecha no guarda tu contraseña, sino su huella (hash): un código que sale de ella y no se puede deshacer. `sha256sum` calcula una. Cambia una sola letra y la huella es completamente distinta.', 'echo girasol | sha256sum\necho Girasol | sha256sum', {}],
    ['e', 'John: adivinar contraseñas', 'Si alguien roba las huellas, `John the Ripper` o `Hashcat` prueban millones de palabras hasta que una da la misma huella. Las cortas y corrientes caen enseguida: usa contraseñas largas y distintas en cada sitio.', 'cat john.txt', john],
    ['e', 'Burp Suite: lo que envía el navegador', '`Burp Suite` se coloca entre tu navegador y la web, y deja leer y cambiar cada envío antes de que llegue. Aquí el precio sale del navegador: si la web no lo comprueba, alguien podría cambiarlo.', 'cat envio.txt', envio],
    ['s', 'Tu caja de herramientas', 'Todos tienen versión gratuita y vienen en Kali Linux, el sistema que se usa para auditar.', 'nmap: ver puertos abiertos\nWireshark: capturar el tráfico\nBurp Suite: revisar una web\nJohn y Hashcat: probar contraseñas\nGobuster: buscar páginas ocultas\nHydra: probar inicios de sesión\nMetasploit: probar fallos conocidos', {}]
  ]],
  ['Tu camino', [
    ['e', 'Primero, el permiso', 'Todo esto solo se usa en tus propios equipos o con permiso por escrito. Probar un equipo ajeno es delito, aunque no rompas nada. El permiso dice qué se puede tocar y qué no.', 'cat permiso.txt', permiso],
    ['e', 'Las cinco fases', 'Una prueba de seguridad (pentest) sigue un orden y termina con un informe: encontrar un fallo sirve de poco si no explicas cómo arreglarlo.', 'cat fases.txt', fases],
    ['p', '¿Qué puedo probar?', 'Solo entran en el permiso los equipos marcados con SI. Los demás están prohibidos, aunque estén en la misma red.', 'grep -c SI permiso.txt', ['2', '4', '1'], { ...permiso, pregunta: '¿Cuántos equipos podrías probar?' }],
    ['s', 'Por dónde seguir', 'Ya tienes la base. Para practicar de forma legal, usa sitios hechos para eso o monta tu propio laboratorio.', 'PRACTICAR CON PERMISO\nOverTheWire: la terminal\nTryHackMe: rutas para empezar\npicoCTF: retos cortos\nHack The Box: más difícil\n\nTU LABORATORIO\nVirtualBox + Kali Linux\n+ Metasploitable, sin internet\n\nEN ESTE JUEGO\nOperación Atalaya\nRed ofensiva\nDefensa SOC', {}]
  ]]
];
const frases = [
  'Tus primeras órdenes: moverte por un equipo y leer lo que guarda.',
  'Encuentra lo importante entre cientos de líneas.',
  'Quién puede leer, cambiar o ejecutar cada cosa.',
  'Direcciones, puertos y cómo hablan los equipos.',
  'Para qué sirven nmap, Wireshark, John y Burp Suite.',
  'Lo que se puede hacer, lo que no y cómo seguir aprendiendo.'
];
CR.CursoInicioCiber = datos.map(([titulo, pasos], indice) => ({
  titulo, frase: frases[indice], necesita: indice ? datos[indice - 1][0] + '.' : 'Nada: empieza aquí.',
  proyecto: false, pasos: pasos.map(ficha)
}));
})(globalThis.CR = globalThis.CR || {});
