(function (CR) {
'use strict';
// «Linux desde cero»: un Ubuntu 24.04 simulado (js/shell/comandos/sistema*.js) para aprender a usarlo y administrarlo.
// Cada paso es [tipo, título, texto, código, …], como en iniciociber-temas.js:
//   e (explica)  [..., datos]
//   p (predice)  [..., opciones con la correcta primero, datos]
//   r (reto)     [..., solución, salida esperada, datos con su pista]
//   s (resumen)  [..., datos]
// Todos los pasos llevan sistema: true (o la configuración del sistema que necesiten).
const tipos = { e: 'explica', p: 'predice', r: 'reto', s: 'resumen' };
function ficha([tipo, titulo, texto, codigo, dato, salida, extra]) {
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo, sistema: true };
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

const casa = { fs: { 'notas.txt': 'Comprar pan\nLlamar a Ana\n', 'proyectos/ideas.txt': 'Un blog sobre faros\n',
  'proyectos/web/index.html': '<h1>Faro</h1>\n', 'proyectos/web/estilo.css': 'h1 { color: gold; }\n' } };
const escritorio = { fs: { 'foto1.jpg': '', 'foto2.jpg': '', 'informe.txt': 'Informe de noviembre\n',
  'lista.txt': 'pan\nleche\n', 'viejo/borrador.txt': 'Primer borrador\n' } };
const diario = { fs: { 'diario.txt': 'lunes: llegué al faro\nmartes: limpié la lente\nmiércoles: tormenta, sin barcos\n' +
  'jueves: llegó un barco de pesca\nviernes: revisé la radio\nsábado: tormenta otra vez\ndomingo: descanso\n' } };
const permisos = { fs: { 'claves.txt': 'wifi=girasol-42\n', 'saludo.sh': '#!/bin/bash\necho "Hola desde un script"\n',
  'copia.sh': { contenido: '#!/bin/bash\necho "Copia hecha"\n', permisos: 'rw-------' } } };
const minero = { procesos: [{ pid: 733, user: 'aprendiz', cpu: 97.0, mem: 4.2, command: './minero' }] };
const conNginx = { sistema: { instalados: ['nginx'] } };
const red = { red: true };
const auth = '2024-11-16T05:00:01.000000+00:00 faro7 sshd[2001]: Failed password for root from 198.51.100.7 port 40000 ssh2\n' +
  '2024-11-16T05:00:09.000000+00:00 faro7 sshd[2003]: Accepted password for aprendiz from 10.7.0.20 port 40002 ssh2\n';
const tablaUfw = 'Status: active\n\nTo                         Action      From\n--                         ------      ----\n' +
  '22/tcp                     ALLOW       Anywhere\n80/tcp                     ALLOW       Anywhere\n' +
  '22/tcp (v6)                ALLOW       Anywhere (v6)\n80/tcp (v6)                ALLOW       Anywhere (v6)\n';
const pagina = '<h1>El faro de Lumen</h1>\n<p>Abierto todas las noches.</p>\n';
const encargo = { fs: { 'encargo.txt': 'ENCARGO: la web del faro\n1. Cuenta para marta, que mantendrá la web\n' +
  '2. Instalar nginx y dejarlo en marcha\n3. Publicar la página del faro\n4. La carpeta de la web, para marta\n' +
  '5. Cortafuegos: solo SSH y la web\n6. Revisar el diario de nginx\n' } };
const marta = [{ nombre: 'marta', grupos: ['www-data'] }];
const servidor = { fs: { ...encargo.fs, 'index.html': pagina }, sistema: { instalados: ['nginx'], usuarios: marta } };
const publicado = { fs: { ...encargo.fs, '/var/www/html/index.html': pagina }, sistema: { instalados: ['nginx'], usuarios: marta } };
const { web, otroDia } = typeof module !== 'undefined' ? require('./linux-registros') : CR.RegistrosLinux;

const datos = [
  ['¿Qué es Linux?', [
    ['e', 'Tu primera orden', 'Linux es un sistema operativo, como Windows o macOS. Mueve la mayoría de los servidores de internet, los móviles Android y muchos routers. Aquí trabajas en un Ubuntu simulado: escribes una orden y el equipo contesta. `whoami` pregunta «¿qué usuario soy?». Pulsa ▶ Ejecutar.', 'whoami', {}],
    ['e', 'El núcleo', 'El corazón de Linux es el núcleo (kernel): el programa que habla con el procesador, la memoria y los discos. `uname` dice cómo se llama el sistema y `uname -r`, qué versión del núcleo tiene.', 'uname\nuname -r', {}],
    ['e', 'La distribución', 'Linux en sí solo es el núcleo. Una distribución lo junta con programas y herramientas: Ubuntu, Debian, Fedora, Linux Mint o Kali son distribuciones. El archivo /etc/os-release dice cuál es esta.', 'cat /etc/os-release', {}],
    ['e', 'El prompt', 'En una terminal de verdad, antes de cada orden ves algo como `aprendiz@faro7:~$`. Es el prompt: tu usuario, el nombre del equipo, la carpeta en la que estás (~ es tu carpeta personal) y $, que eres un usuario normal. Si ves #, eres root, el administrador. Estas tres órdenes sacan cada parte.', 'whoami\nhostname\npwd', {}],
    ['e', 'El manual', 'No hace falta memorizarlo todo: `man` abre el manual de cualquier orden, con sus opciones y ejemplos. En un Linux real, el manual se cierra pulsando q.', 'man uname', {}],
    ['p', 'Solo una línea', '`grep` enseña solo las líneas que contienen lo que buscas: aquí, la que empieza por PRETTY_NAME, el nombre completo de la distribución.', 'grep PRETTY_NAME /etc/os-release', ['PRETTY_NAME="Ubuntu 24.04.1 LTS"', 'Ubuntu', 'Todo el archivo'], {}],
    ['r', 'La ficha del equipo', 'Muestra el nombre del equipo y, debajo, la versión del núcleo.', 'whoami', 'hostname\nuname -r', 'faro7\n6.8.0-49-generic\n', { pista: 'hostname dice el nombre del equipo, y uname con la opción -r, la versión del núcleo. Escribe cada orden en su línea.' }],
    ['s', 'Chuleta para empezar', 'Con estas órdenes ya sabes en qué equipo estás y quién eres en él.', 'whoami                 # qué usuario soy\nhostname               # nombre del equipo\npwd                    # en qué carpeta estoy\nuname -r               # versión del núcleo\ncat /etc/os-release    # qué distribución es\nman uname              # el manual de una orden\n\naprendiz@faro7:~$      # usuario@equipo:carpeta$\n                       # $ usuario normal · # root', {}]
  ]],
  ['El árbol de carpetas', [
    ['e', 'Todo empieza en /', 'En Linux no hay C: ni D:. Todo cuelga de una sola carpeta, la raíz, que se escribe /. `ls /` muestra lo que hay en ella.', 'ls /', {}],
    ['e', 'Cada cosa en su sitio', 'Cada carpeta tiene su función: /etc guarda la configuración, /home las carpetas de los usuarios, /var lo que cambia (como los registros), /usr los programas, /tmp lo temporal y /root es la carpeta del administrador. Mira qué hay en /etc.', 'ls /etc', {}],
    ['e', 'Tu carpeta personal', 'Cada usuario tiene su carpeta dentro de /home. `cd` sin nada más te lleva a ella desde donde estés, igual que `cd ~`.', 'cd /etc\npwd\ncd\npwd', {}],
    ['e', 'Rutas absolutas y relativas', 'Una ruta absoluta empieza por / y vale desde cualquier sitio. Una relativa parte de la carpeta en la que estás. Estas dos órdenes leen el mismo archivo.', 'cat /home/aprendiz/proyectos/web/index.html\ncat proyectos/web/index.html', casa],
    ['e', 'Subir con ..', 'Dos puntos (..) significan «la carpeta de arriba», y uno (.), «esta misma». `cd ../..` sube dos niveles.', 'cd proyectos/web\npwd\ncd ../..\npwd', casa],
    ['p', '¿Dónde acabo?', 'Desde /var/log, `..` sube a la carpeta que la contiene: /var.', 'cd /var/log\ncd ..\npwd', ['/var', '/var/log', '/'], {}],
    ['r', 'La configuración de SSH', 'SSH es el programa para entrar en un equipo a distancia, y su configuración vive en /etc/ssh. Entra en esa carpeta con cd y muestra con pwd dónde estás y con ls qué contiene.', 'pwd', 'cd /etc/ssh\npwd\nls', '/etc/ssh\nsshd_config\n', { pista: 'Primero cd /etc/ssh. Después, en otra línea, pwd, y en la última, ls.' }],
    ['s', 'Chuleta del árbol', 'Saber dónde vive cada cosa ahorra muchas búsquedas.', '/          la raíz: de ahí cuelga todo\n/etc       configuración\n/home      carpetas de los usuarios\n/root      carpeta del administrador\n/var/log   registros\n/usr/bin   programas\n/tmp       archivos temporales\n\ncd /etc    ir a una ruta absoluta\ncd ..      subir un nivel\ncd         volver a tu carpeta (~)', {}]
  ]],
  ['Archivos y carpetas', [
    ['e', 'Crear carpetas', '`mkdir` crea una carpeta. Con -p crea también las de en medio si no existen. `find` enseña todo lo que hay dentro.', 'mkdir fotos\nmkdir -p trabajo/2024/informes\nfind trabajo', {}],
    ['e', 'Crear archivos', '`touch` crea un archivo vacío, y `echo` con > escribe un texto en un archivo. `ls -l` enseña el tamaño de cada uno en bytes.', 'touch vacio.txt\necho "Hola, Linux" > saludo.txt\nls -l', {}],
    ['e', 'Copiar', '`cp` copia un archivo. Para copiar una carpeta con todo lo que tiene dentro hace falta -r.', 'cp lista.txt lista-copia.txt\ncp -r viejo copia-viejo\nls', escritorio],
    ['e', 'Mover y renombrar', '`mv` mueve un archivo a otra carpeta. Si el destino es un nombre nuevo, lo renombra.', 'mv informe.txt viejo/\nmv lista.txt compra.txt\nls\nls viejo', escritorio],
    ['e', 'Borrar', '`rm` borra un archivo y `rm -r`, una carpeta con todo lo que tenga. Cuidado: en la terminal no hay papelera y lo borrado no vuelve.', 'rm foto1.jpg\nrm -r viejo\nls', escritorio],
    ['e', 'Comodines', 'El asterisco significa «lo que sea»: `*.jpg` son todos los archivos que terminan en .jpg.', 'ls *.jpg\nls *.txt', escritorio],
    ['p', 'Mover es renombrar', 'mv no copia: el archivo cambia de nombre y el viejo desaparece.', 'touch viejo.txt\nmv viejo.txt nuevo.txt\nls', ['nuevo.txt', 'nuevo.txt y viejo.txt', 'viejo.txt'], {}],
    ['r', 'Ordena el escritorio', 'Crea una carpeta llamada fotos, mete dentro todos los archivos .jpg y muestra lo que hay en fotos.', 'ls', 'mkdir fotos\nmv *.jpg fotos\nls fotos', 'foto1.jpg\nfoto2.jpg\n', { ...escritorio, archivos: { 'foto1.jpg': { existe: false } }, casos: [{ fs: { 'playa.jpg': '', 'nota.txt': 'mañana\n' }, salida: 'playa.jpg\n' }], pista: 'mkdir fotos crea la carpeta. Después, mv *.jpg fotos mueve todas las fotos de una vez. Termina con ls fotos.' }],
    ['s', 'Chuleta de archivos', 'Crear, copiar, mover y borrar: lo que más se hace en una terminal.', 'mkdir fotos              # crear una carpeta\nmkdir -p a/b/c           # con las de en medio\ntouch nota.txt           # crear un archivo vacío\necho hola > nota.txt     # escribir en un archivo\ncp a.txt b.txt           # copiar\ncp -r carpeta copia      # copiar una carpeta\nmv a.txt fotos/          # mover\nmv a.txt b.txt           # renombrar\nrm a.txt                 # borrar (no hay papelera)\nrm -r carpeta            # borrar una carpeta entera\nls *.jpg                 # * es «lo que sea»', {}]
  ]],
  ['Leer y buscar', [
    ['e', 'El principio y el final', '`cat` enseña un archivo entero. Para uno largo es mejor ver solo el principio con `head` o el final con `tail`; con -n eliges cuántas líneas.', 'head -n 3 diario.txt\necho ---\ntail -n 2 diario.txt', diario],
    ['e', 'Contar', '`wc -l` cuenta las líneas de un archivo. Sin -l cuenta también las palabras y los bytes.', 'wc -l diario.txt\nwc diario.txt', diario],
    ['e', 'Buscar con grep', '`grep` enseña solo las líneas que contienen una palabra. Con -n dice además en qué línea está cada una.', 'grep tormenta diario.txt\ngrep -n barco diario.txt', diario],
    ['e', 'Al revés y contando', '`grep -v` hace lo contrario: enseña las líneas que no contienen la palabra. `grep -c` no las enseña: las cuenta. Y con -i le dan igual las mayúsculas.', 'grep -v tormenta diario.txt\ngrep -c tormenta diario.txt\ngrep -i LUNES diario.txt', diario],
    ['e', 'La tubería', 'El símbolo `|` pasa lo que sale de una orden a la siguiente. Así se juntan órdenes pequeñas para hacer cosas grandes.', 'cat /etc/passwd | wc -l\ngrep barco diario.txt | wc -l', diario],
    ['e', 'Columnas con cut', 'Muchos archivos de Linux separan sus datos con dos puntos. `cut -d: -f1` corta por los dos puntos y se queda con la primera columna: aquí, los nombres de las cuentas.', 'cut -d: -f1 /etc/passwd', {}],
    ['p', 'Mayúsculas', 'grep distingue mayúsculas: «Tormenta» no es «tormenta». Sin -i no encuentra nada, y wc -l cuenta cero líneas.', 'grep Tormenta diario.txt | wc -l', ['0', '2', 'Un error'], diario],
    ['r', 'Las cuentas con Bash', 'En /etc/passwd, la última columna dice qué shell usa cada cuenta. Muestra solo los nombres de las cuentas que usan /bin/bash.', 'cat /etc/passwd', 'grep /bin/bash /etc/passwd | cut -d: -f1', 'root\naprendiz\n', { casos: [{ fs: { '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nana:x:1001:1001::/home/ana:/bin/sh\nluis:x:1002:1002::/home/luis:/bin/bash\n' }, salida: 'root\nluis\n' }], pista: 'Primero grep /bin/bash /etc/passwd para quedarte con esas líneas. Después pásalas por una tubería a cut -d: -f1.' }],
    ['s', 'Chuleta para leer', 'Con esto encuentras lo que buscas en archivos de miles de líneas.', 'head -n 3 a.txt          # las 3 primeras líneas\ntail -n 3 a.txt          # las 3 últimas\nwc -l a.txt              # contar líneas\ngrep palabra a.txt       # líneas con esa palabra\ngrep -i / -v / -c / -n   # sin mayúsculas / al revés / contar / nº de línea\norden | otra             # tubería: pasar el resultado\ncut -d: -f1 a.txt        # primera columna, separada por :', {}]
  ]],
  ['Usuarios y grupos', [
    ['e', 'Tu identidad', 'Para Linux eres un número: tu UID. `id` lo enseña junto a tu grupo principal y los demás grupos a los que perteneces.', 'id', {}],
    ['e', 'Los grupos', 'Un grupo junta cuentas para darles permisos a la vez. Estar en sudo te deja administrar el equipo, y estar en adm, leer los registros. `groups` dice los grupos de una cuenta.', 'groups\ngroups root', {}],
    ['e', '/etc/passwd por dentro', 'Cada cuenta es una línea de /etc/passwd con siete campos separados por dos puntos: nombre, x (la contraseña está en otro sitio), UID, número de grupo, descripción, carpeta personal y shell.', 'grep aprendiz /etc/passwd', {}],
    ['e', 'Cuentas que no son personas', 'No todas las cuentas son de personas: www-data es la del servidor web y syslog, la de los registros. Su shell es nologin, así que nadie puede entrar con ellas. Las personas suelen tener un UID de 1000 en adelante.', 'grep nologin /etc/passwd', {}],
    ['e', '/etc/group', 'Los grupos están en /etc/group: nombre, x, número y, al final, las cuentas que pertenecen a él.', 'grep -E "^(sudo|adm):" /etc/group', {}],
    ['e', 'Las contraseñas, aparte', 'Las contraseñas no se guardan tal cual, sino su huella (hash), y en /etc/shadow, que solo puede leer root. Mira sus permisos: el dueño es root y el grupo, shadow.', 'ls -l /etc/shadow', {}],
    ['p', 'Leer /etc/shadow', 'No eres root ni estás en el grupo shadow, así que te toca la última parte de los permisos: ---, nada.', 'cat /etc/shadow', ['Un error: «Permission denied»', 'Las huellas de las contraseñas', 'Nada'], {}],
    ['r', '¿Cuántas cuentas hay?', 'Cuenta cuántas cuentas hay en este sistema: una por cada línea de /etc/passwd. Debe salir solo el número.', 'cat /etc/passwd', 'cat /etc/passwd | wc -l', '5\n', { casos: [{ fs: { '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\naprendiz:x:1000:1000::/home/aprendiz:/bin/bash\n' }, salida: '2\n' }], pista: 'wc -l cuenta líneas, pero si le das el archivo escribe también su nombre. Pásaselo por una tubería: cat /etc/passwd | wc -l.' }],
    ['s', 'Chuleta de usuarios', 'Cada cosa que pasa en Linux la hace alguna cuenta.', 'id                  # mi UID y mis grupos\ngroups ana          # grupos de una cuenta\n/etc/passwd         # cuentas: nombre:x:UID:GID:descripción:carpeta:shell\n/etc/group          # grupos y sus miembros\n/etc/shadow         # huellas de las contraseñas (solo root)\nUID 0               # root, el administrador\nUID 1000 o más      # personas', {}]
  ]],
  ['Permisos', [
    ['e', 'Leer los permisos', '`ls -l` enseña los permisos al principio de cada línea. El primer carácter dice qué es (- archivo, d carpeta) y después vienen tres grupos de tres letras: r leer, w cambiar y x ejecutar.', 'ls -l', permisos],
    ['e', 'Dueño, grupo y otros', 'Los tres grupos de letras son para el dueño, para el grupo del archivo y para todos los demás. En -rw-r--r--, el dueño lee y cambia, y el resto solo lee. Las dos columnas de nombres dicen quién es el dueño y cuál el grupo.', 'ls -l claves.txt', permisos],
    ['e', 'chmod con letras', '`chmod` cambia los permisos. u es el dueño, g el grupo, o los demás y a todos; + añade y - quita.', 'chmod go-r claves.txt\nls -l claves.txt\nchmod u+x saludo.sh\nls -l saludo.sh', permisos],
    ['e', 'chmod con números', 'También con números: leer vale 4, cambiar 2 y ejecutar 1, y se suman. 640: el dueño lee y cambia (6), el grupo lee (4) y los demás nada (0). 755 es lo típico de un programa y 600, de un archivo privado.', 'chmod 640 claves.txt\nls -l claves.txt', permisos],
    ['e', 'Ejecutar un script', 'Un script es un archivo con órdenes. Para arrancarlo hace falta la x, y se escribe ./ delante para decir «el que está aquí».', 'chmod +x saludo.sh\n./saludo.sh', permisos],
    ['e', 'Permisos de una carpeta', 'En una carpeta, r deja ver lo que hay, w crear y borrar dentro, y x entrar. Con 700 solo entra el dueño.', 'mkdir privado\nchmod 700 privado\nls -l', {}],
    ['p', 'Sin la x', 'saludo.sh tiene rw-r--r--: nadie puede ejecutarlo hasta que alguien le dé la x.', './saludo.sh', ['Un error: «Permission denied»', 'Hola desde un script', 'Nada'], permisos],
    ['r', 'Prepara la copia', 'copia.sh solo lo puede leer su dueño y nadie puede ejecutarlo. Ponle los permisos típicos de un programa: el dueño lo lee, cambia y ejecuta, y el grupo y los demás lo leen y ejecutan. Después compruébalo con ls -l copia.sh.', 'ls -l copia.sh', 'chmod 755 copia.sh\nls -l copia.sh', '-rwxr-xr-x 1 aprendiz aprendiz 31 Nov 16 03:14 copia.sh\n', { ...permisos, pista: 'Dueño: 4+2+1 = 7. Grupo y demás: 4+1 = 5. Es chmod 755 copia.sh.' }],
    ['s', 'Chuleta de permisos', 'Regla de oro: cada archivo, con los permisos justos y ni uno más.', '-rwxr-x---           # tipo · dueño · grupo · otros\nr = 4   w = 2   x = 1\nchmod 755 prog.sh    # rwxr-xr-x, un programa\nchmod 600 claves     # rw-------, privado\nchmod 700 carpeta    # solo entra el dueño\nchmod u+x prog.sh    # dar x al dueño\nchmod go-r claves    # quitar lectura a grupo y otros\n./prog.sh            # ejecutar el de esta carpeta', {}]
  ]],
  ['sudo y administración', [
    ['e', 'Pedir permiso con sudo', 'root puede hacerlo todo, así que no se trabaja como root. Se pone `sudo` delante de una orden y solo esa orden se ejecuta como root. En un Ubuntu real, sudo te pide tu contraseña; aquí no hace falta.', 'sudo head -n 2 /etc/shadow', {}],
    ['e', '¿Puedo usar sudo?', '`sudo -l` dice qué puedes hacer con sudo: (ALL : ALL) ALL significa «todo». Puedes porque estás en el grupo sudo.', 'sudo -l\ngroups', {}],
    ['e', 'Crear una cuenta', '`useradd` crea una cuenta. Con -m le hace su carpeta en /home y con -s le eliges la shell. Si no la eliges, Ubuntu le pone /bin/sh, más pobre que bash.', 'sudo useradd -m -s /bin/bash ana\ntail -n 1 /etc/passwd\nls /home', {}],
    ['e', 'Su contraseña', '`passwd` cambia contraseñas, y con sudo puedes ponérsela a otra cuenta. Pulsa ▶ Ejecutar y escribe la misma contraseña dos veces: no se ve mientras la escribes.', 'sudo useradd -m -s /bin/bash ana\necho "Contraseña nueva para ana:"\nsudo passwd ana', {}],
    ['e', 'Añadir a un grupo', '`usermod -aG` mete una cuenta en un grupo. La -a es importante: sin ella, la cuenta sale de todos sus otros grupos.', 'sudo useradd -m ana\nsudo usermod -aG sudo ana\ngroups ana', {}],
    ['e', 'Cambiar el dueño', '`chown` cambia el dueño de un archivo, y con usuario:grupo también su grupo. Solo root puede regalar archivos, así que va con sudo.', 'echo "plan secreto" > plan.txt\nsudo useradd -m ana\nsudo chown ana:ana plan.txt\nls -l plan.txt', {}],
    ['p', 'Solo esa orden', 'sudo solo vale para la orden que lleva detrás; la siguiente vuelve a ser tuya.', 'sudo whoami\nwhoami', ['root y luego aprendiz', 'root dos veces', 'aprendiz dos veces'], {}],
    ['r', 'Una cuenta para Ana', 'Crea la cuenta ana con su carpeta en /home y bash como shell, métela en el grupo sudo y muestra sus grupos con groups ana.', 'sudo useradd ana', 'sudo useradd -m -s /bin/bash ana\nsudo usermod -aG sudo ana\ngroups ana', 'ana : ana sudo\n', { archivos: { '/etc/passwd': { contiene: 'ana:x:1001:1001::/home/ana:/bin/bash' }, '/home/ana/.bashrc': {} }, pista: 'useradd con -m (carpeta) y -s /bin/bash (shell). Después, usermod -aG sudo ana. Todo con sudo delante.' }],
    ['s', 'Chuleta de administración', 'Con sudo, cada orden de administrador queda apuntada.', 'sudo orden                     # una orden como root\nsudo -l                        # qué puedo hacer con sudo\nsudo useradd -m -s /bin/bash ana\nsudo passwd ana                # ponerle contraseña\nsudo usermod -aG sudo ana      # meterla en un grupo\nsudo userdel -r ana            # borrarla con su carpeta\nsudo groupadd equipo           # crear un grupo\nsudo chown ana:equipo a.txt    # cambiar dueño y grupo', {}]
  ]],
  ['Instalar programas', [
    ['e', 'Los paquetes', 'En Linux los programas vienen en paquetes, que se descargan de unos almacenes llamados repositorios. `apt` es el gestor de paquetes de Ubuntu y Debian. Mira los que ya tienes (en un Ubuntu de verdad salen cientos).', 'apt list --installed', {}],
    ['e', 'Poner al día la lista', 'Antes de instalar se descarga la lista de paquetes al día con `sudo apt update`. No instala nada: solo pregunta qué hay de nuevo.', 'sudo apt update', {}],
    ['e', 'Buscar un programa', '`apt search` busca en el nombre y en la descripción de los paquetes. Para buscar no hace falta sudo.', 'apt search tree', {}],
    ['e', 'Instalar', 'tree todavía no está instalado: si lo escribes, Ubuntu contesta «Command \'tree\' not found». `sudo apt install` lo instala, y desde ese momento ya se puede usar.', 'sudo apt install tree\ntree proyectos', casa],
    ['p', 'Un programa sin instalar', 'Ubuntu avisa de que el programa no está y te dice qué paquete lo trae.', 'cowsay hola', ['«Command \'cowsay\' not found» y cómo instalarlo', 'Una vaca que dice hola', 'Nada'], {}],
    ['e', 'Sin preguntas', 'A veces apt pregunta «Do you want to continue? [Y/n]». Con -y responde que sí de antemano, algo muy útil en los scripts.', 'sudo apt install -y cowsay\ncowsay ¡Ya sé instalar programas!', {}],
    ['e', 'Quitar un programa', '`sudo apt remove` desinstala un paquete. Después, el programa vuelve a no existir.', 'sudo apt install tree\nsudo apt remove -y tree\napt list --installed', {}],
    ['r', 'Instala y usa', 'Instala el programa tree y úsalo para enseñar el árbol de la carpeta proyectos.', 'tree proyectos', 'sudo apt install tree\ntree proyectos', 'proyectos\n├── ideas.txt\n└── web\n    ├── estilo.css\n    └── index.html\n\n1 directory, 3 files\n', { ...casa, comparar: 'final', estado: { paquetes: { tree: true } }, pista: 'Primero, sudo apt install tree. En la línea siguiente, tree proyectos.' }],
    ['s', 'Chuleta de apt', 'Así se instala casi todo en Ubuntu y Debian.', 'sudo apt update            # poner al día la lista\nsudo apt upgrade           # actualizar lo instalado\napt search palabra         # buscar\napt show tree              # ver un paquete\nsudo apt install tree      # instalar\nsudo apt install -y tree   # sin preguntar\nsudo apt remove tree       # quitar\napt list --installed       # lo que tengo', {}]
  ]],
  ['Procesos y servicios', [
    ['e', 'Los procesos', 'Cada programa en marcha es un proceso, con su número (PID) y su dueño. `ps aux` los lista todos. El PID 1 es el primero en arrancar y pone en marcha a los demás.', 'ps aux', minero],
    ['e', 'Buscar uno', '`pgrep -l` busca procesos por su nombre y dice su PID.', 'pgrep -l cron\npgrep -l sshd', {}],
    ['e', 'Parar un proceso', 'Alguien dejó en marcha ./minero, que se come casi todo el procesador. `kill` con su PID le pide que termine.', 'kill 733\nps aux', minero],
    ['e', 'Los servicios', 'Un servicio es un programa que trabaja solo, en segundo plano, como el de SSH. `systemd` los vigila y `systemctl status` dice cómo están: active (running) es que funciona.', 'systemctl status ssh', {}],
    ['e', 'Parar y arrancar', 'stop para un servicio y start lo arranca. Son cambios en el sistema, así que van con sudo. `is-active` responde con una palabra.', 'sudo systemctl stop cron\nsystemctl is-active cron\nsudo systemctl start cron\nsystemctl is-active cron', {}],
    ['e', 'Arrancar al encender', 'enable hace que un servicio arranque solo cada vez que se enciende el equipo, y disable lo evita. No es lo mismo que start: start lo arranca ahora; enable, en los próximos arranques.', 'sudo systemctl disable nginx\nsystemctl is-enabled nginx\nsudo systemctl enable nginx\nsystemctl is-enabled nginx', conNginx],
    ['p', 'Matar el servicio', 'Si matas el proceso principal de un servicio, systemd lo marca como caído: failed.', 'sudo kill 612\nsystemctl is-active ssh', ['failed', 'active', 'inactive'], {}],
    ['r', 'El servidor web, en marcha', 'El servidor web nginx está parado y no arranca al encender. Arráncalo, haz que arranque solo cada vez y muestra que está activo con systemctl is-active nginx.', 'systemctl status nginx', 'sudo systemctl start nginx\nsudo systemctl enable nginx\nsystemctl is-active nginx', 'Created symlink /etc/systemd/system/multi-user.target.wants/nginx.service → /usr/lib/systemd/system/nginx.service.\nactive\n', { sistema: { instalados: ['nginx'], servicios: { nginx: { activo: false, habilitado: false } } }, estado: { servicios: { nginx: ['active', 'enabled'] } }, pista: 'sudo systemctl start nginx lo arranca y sudo systemctl enable nginx lo deja listo para los próximos arranques. Termina con systemctl is-active nginx.' }],
    ['s', 'Chuleta de procesos', 'Saber qué está en marcha es la mitad de entender un sistema.', 'ps aux                          # todos los procesos\npgrep -l cron                   # buscar uno por su nombre\nkill 733                        # pedirle que termine\nsystemctl status ssh            # estado de un servicio\nsudo systemctl start nginx      # arrancar\nsudo systemctl stop nginx       # parar\nsudo systemctl restart nginx    # reiniciar\nsudo systemctl enable nginx     # arrancar al encender', {}]
  ]],
  ['Registros', [
    ['e', 'La carpeta de los registros', 'Linux apunta lo que pasa en registros (logs), dentro de /var/log. Mira los permisos: el dueño es syslog y el grupo, adm. Tú estás en adm, así que puedes leerlos sin sudo.', 'ls -l /var/log', {}],
    ['e', 'auth.log: quién entra', 'auth.log guarda las entradas al equipo y los usos de sudo. Cada línea lleva la fecha y la hora, el equipo, el programa con su PID y el mensaje.', 'cat /var/log/auth.log', {}],
    ['e', 'Los intentos fallidos', 'Cada contraseña equivocada en SSH deja una línea «Failed password». Muchas seguidas desde la misma dirección son alguien probando contraseñas a ver si acierta: un ataque de fuerza bruta.', 'grep "Failed password" /var/log/auth.log', {}],
    ['e', '¿Entró alguien?', '«Accepted» es una entrada que salió bien. Conviene comprobar que cada una es de alguien conocido y desde una dirección conocida.', 'grep Accepted /var/log/auth.log', {}],
    ['e', 'El diario de systemd', '`journalctl` lee el diario de systemd, que junta los registros de todos los servicios. Con -u eliges un servicio y con -n, cuántas de las últimas líneas ver.', 'journalctl -u ssh -n 4', {}],
    ['e', 'Lo que pasa ahora', 'Los servicios también apuntan cuándo arrancan y cuándo paran. Si un servicio falla, lo primero es mirar su diario.', 'sudo systemctl restart cron\njournalctl -u cron', {}],
    ['p', 'sudo deja huella', 'Cada vez que usas sudo queda apuntado en auth.log: quién, desde qué carpeta y qué orden.', 'sudo whoami\ntail -n 1 /var/log/auth.log', ['root y una línea con COMMAND=/usr/bin/whoami', 'root y nada más', 'Un error: no puedes leer auth.log'], {}],
    ['r', 'Cuenta los fallos', 'Alguien ha intentado entrar por SSH. Muestra cuántas veces se equivocó de contraseña según /var/log/auth.log. Debe salir solo el número.', 'cat /var/log/auth.log', 'grep "Failed password" /var/log/auth.log | wc -l', '3\n', { casos: [{ fs: { '/var/log/auth.log': auth }, salida: '1\n' }], pista: 'grep "Failed password" /var/log/auth.log saca esas líneas. Pásalas por una tubería a wc -l para contarlas (grep -c también vale).' }],
    ['s', 'Chuleta de registros', 'Los registros cuentan lo que pasó: aprende a leerlos y sabrás qué ocurre en el equipo.', '/var/log/auth.log                 # entradas y sudo\n/var/log/syslog                   # el resto del sistema\ngrep "Failed password" auth.log   # contraseñas equivocadas\ngrep Accepted auth.log            # entradas que salieron bien\njournalctl -u ssh                 # diario de un servicio\njournalctl -n 20                  # las 20 últimas líneas\ntail -n 5 archivo                 # el final de un registro', {}]
  ]],
  ['Registros a fondo', [
    ['e', 'Los registros de nginx', 'Cada programa puede llevar sus propios registros. nginx, el servidor web, guarda los suyos en /var/log/nginx: access.log apunta cada visita y error.log, lo que sale mal.', 'ls -l /var/log/nginx', web],
    ['e', 'Una línea por visita', 'Cada línea de access.log es una petición: la IP de quien visita, la fecha, lo que pidió (entre comillas), el código de respuesta, los bytes enviados y, al final, el programa con el que pidió, el user agent. 200 es «todo bien» y 404, «no existe».', 'head -n 2 /var/log/nginx/access.log', web],
    ['e', 'Solo las direcciones', '`cut` corta cada línea por un separador y se queda con un trozo. Con -d " " corta por los espacios, y -f 1 se queda con el primer campo: la IP.', 'cut -d " " -f 1 /var/log/nginx/access.log', web],
    ['e', 'Quién visita más', 'Esta tubería es la receta más usada para analizar registros: `sort` junta las líneas repetidas, `uniq -c` cuenta cuántas hay de cada una y `sort -rn` ordena de más a menos.', 'cut -d " " -f 1 /var/log/nginx/access.log | sort | uniq -c | sort -rn', web],
    ['e', 'Lo que no existe', 'Que pidan /favicon.ico y reciban un 404 es normal: los navegadores buscan el icono de la web por su cuenta. Pero nadie pide /.env, /.git/config o /wp-login.php por casualidad: es un escáner buscando archivos olvidados. La comilla delante del 404 hace que grep solo encuentre el código de respuesta.', 'grep \'" 404 \' /var/log/nginx/access.log', web],
    ['p', 'La huella de la herramienta', 'Muchas herramientas se presentan en el user agent, y Nikto, un escáner de webs, firma cada petición con su nombre. Un atacante con cuidado lo cambia, así que no te fíes solo de eso.', 'grep -c Nikto /var/log/nginx/access.log', ['8', '1', '0'], web],
    ['e', 'Lo que salió mal', 'error.log apunta cada fallo al servir una petición: la hora, el archivo que nginx buscó y quién lo pidió. Si una web da errores, es lo primero que se mira.', 'tail -n 2 /var/log/nginx/error.log', web],
    ['e', 'Qué se instaló', '/var/log/dpkg.log guarda cada paquete que se instala (install), se actualiza (upgrade) o se quita (remove), con su fecha. Si aparece algo que nadie instaló, como una herramienta de ataque, sospecha.', 'grep " install " /var/log/dpkg.log', web],
    ['e', 'Atar cabos', 'La misma IP que escaneó la web a las 02:31 probó contraseñas por SSH a las 02:40. Un dato suelto dice poco; cruzar registros distintos cuenta la historia completa, y eso es lo que hace un analista SOC.', 'grep 203.0.113.9 /var/log/auth.log', web],
    ['r', 'El escáner', 'Averigua qué IP pidió más páginas que no existen. Muestra solo la primera línea de la cuenta: cuántas pidió y qué IP es.', 'grep \'" 404 \' /var/log/nginx/access.log', 'grep \'" 404 \' /var/log/nginx/access.log | cut -d " " -f 1 | sort | uniq -c | sort -rn | head -n 1', '      6 203.0.113.9\n', { ...web, casos: [{ ...otroDia, salida: '      3 198.51.100.23\n' }], pista: 'Saca las IP de esas líneas con cut -d " " -f 1, cuéntalas con sort | uniq -c | sort -rn y quédate con la primera con head -n 1.' }],
    ['s', 'Chuleta de registros a fondo', 'Con cut, sort, uniq y grep puedes analizar cualquier registro de texto, sea de una web, de SSH o de un cortafuegos.', '/var/log/nginx/access.log     # visitas a la web\n/var/log/nginx/error.log      # lo que salió mal\n/var/log/dpkg.log             # paquetes instalados\ncut -d " " -f 1 archivo       # el primer campo\nsort | uniq -c | sort -rn     # contar y ordenar\ngrep \'" 404 \' access.log       # páginas que no existen\ngrep -c Nikto access.log      # cuántas líneas lo tienen\nhead -n 1                     # solo la primera', web]
  ]],
  ['Red y cortafuegos', [
    ['e', 'Tu dirección', 'Cada equipo de una red tiene una dirección IP. `ip addr` enseña las tuyas: la de eth0 es la de la red, y 127.0.0.1 eres tú hablando contigo (localhost).', 'ip addr', red],
    ['e', 'Nombres y direcciones', '/etc/hosts dice qué dirección tiene cada nombre sin preguntar a nadie. En internet, ese trabajo lo hace el DNS.', 'cat /etc/hosts', red],
    ['e', '¿Responde?', '`ping` llama a otro equipo y espera respuesta. Con -c 2 lo hace dos veces; sin -c sigue hasta que lo paras.', 'ping -c 2 boya', red],
    ['e', 'Puertos que escuchan', 'Cada servicio de red espera en un puerto: SSH en el 22 y la web en el 80. `ss -tuln` enseña los que esperan conexiones (LISTEN). 0.0.0.0 quiere decir «desde cualquier dirección».', 'ss -tuln', conNginx],
    ['e', '¿Quién escucha?', 'Con -p, ss dice qué programa tiene abierto cada puerto, pero solo si usas sudo.', 'sudo ss -tlnp', conNginx],
    ['e', 'El cortafuegos', 'Un cortafuegos decide qué conexiones pueden entrar. En Ubuntu se maneja con `ufw` y viene apagado. Al encenderlo, se bloquea todo lo que entra salvo lo que permitas.', 'sudo ufw status', {}],
    ['p', 'Reglas sin encender', 'Las reglas se guardan, pero no hacen nada hasta que enciendes el cortafuegos con ufw enable.', 'sudo ufw allow 22/tcp\nsudo ufw status', ['«Rules updated» y luego «Status: inactive»', 'La regla 22/tcp ALLOW en una tabla', 'Un error'], {}],
    ['r', 'Solo SSH y la web', 'Deja pasar SSH (22/tcp) y la web (80/tcp), enciende el cortafuegos con sudo ufw --force enable (--force evita la pregunta) y muestra su estado.', 'sudo ufw status', 'sudo ufw allow 22/tcp\nsudo ufw allow 80/tcp\nsudo ufw --force enable\nsudo ufw status', tablaUfw, { comparar: 'final', estado: { ufw: { activo: true, reglas: ['22/tcp ALLOW', '80/tcp ALLOW'] } }, pista: 'Primero las dos reglas con sudo ufw allow. Abre SSH antes de encenderlo: en un servidor de verdad, si no, te quedarías fuera. Termina con sudo ufw status.' }],
    ['s', 'Chuleta de red', 'Cada puerto abierto es una puerta: deja abiertas solo las que uses.', 'ip addr                    # mis direcciones\ncat /etc/hosts             # nombres y direcciones\nping -c 2 boya             # ¿responde?\nss -tuln                   # puertos que escuchan\nsudo ss -tlnp              # y qué programa los usa\nsudo ufw allow 22/tcp      # permitir SSH\nsudo ufw enable            # encender el cortafuegos\nsudo ufw status            # ver las reglas', {}]
  ]],
  ['Proyecto: tu servidor web', [
    ['e', 'El encargo', 'Lumen necesita una web para el faro. Vas a montarla como en un trabajo de verdad, paso a paso: una cuenta para quien la mantendrá, el servidor, la página, los permisos, el cortafuegos y el diario. Lee el encargo.', 'cat encargo.txt', encargo],
    ['r', 'La cuenta de Marta', 'Crea la cuenta marta con su carpeta y bash como shell, y métela en el grupo www-data, el del servidor web. Muestra sus grupos con groups marta.', 'cat encargo.txt', 'sudo useradd -m -s /bin/bash -G www-data marta\ngroups marta', 'marta : marta www-data\n', { ...encargo, archivos: { '/etc/passwd': { contiene: 'marta:x:1001:1001::/home/marta:/bin/bash' } }, pista: 'sudo useradd -m -s /bin/bash crea la cuenta, y -G www-data la mete en el grupo. También puedes hacerlo después con sudo usermod -aG www-data marta.' }],
    ['r', 'Instala nginx', 'Pon al día la lista de paquetes, instala nginx y comprueba con systemctl is-active nginx que se ha quedado en marcha.', 'systemctl is-active nginx', 'sudo apt update\nsudo apt install -y nginx\nsystemctl is-active nginx', 'active\n', { fs: encargo.fs, sistema: { usuarios: marta }, comparar: 'final', estado: { paquetes: { nginx: true }, servicios: { nginx: 'active' } }, pista: 'sudo apt update, después sudo apt install -y nginx y, al final, systemctl is-active nginx.' }],
    ['r', 'Publica la página', 'Tu página está en index.html, en tu carpeta. Cópiala a /var/www/html, la carpeta que publica nginx (es de root: necesitas sudo), y muestra lo que hay allí con ls -l /var/www/html.', 'ls -l /var/www/html', 'sudo cp index.html /var/www/html/\nls -l /var/www/html', 'total 8\n-rw-r--r-- 1 root root  59 Nov 16 03:14 index.html\n-rw-r--r-- 1 root root 210 Nov 16 03:14 index.nginx-debian.html\n', { ...servidor, archivos: { '/var/www/html/index.html': { exacto: pagina } }, pista: 'sudo cp index.html /var/www/html/ copia la página. Después, ls -l /var/www/html.' }],
    ['r', 'La web, para Marta', 'Marta tiene que poder cambiar la web sin sudo. Haz que la carpeta /var/www/html y todo lo que tiene dentro sean de marta y del grupo www-data, y compruébalo con ls -l /var/www/html.', 'ls -l /var/www/html', 'sudo chown -R marta:www-data /var/www/html\nls -l /var/www/html', 'total 8\n-rw-r--r-- 1 marta www-data  59 Nov 16 03:14 index.html\n-rw-r--r-- 1 marta www-data 210 Nov 16 03:14 index.nginx-debian.html\n', { ...publicado, pista: 'chown con -R cambia también lo de dentro, y marta:www-data pone dueño y grupo a la vez. Va con sudo.' }],
    ['r', 'Abre solo lo justo', 'nginx escucha en el puerto 80 y SSH en el 22. Permite los dos en el cortafuegos usando sus nombres, ssh y http, enciéndelo con sudo ufw --force enable y muestra su estado.', 'sudo ufw status', 'sudo ufw allow ssh\nsudo ufw allow http\nsudo ufw --force enable\nsudo ufw status', tablaUfw, { ...publicado, comparar: 'final', estado: { ufw: { activo: true, reglas: ['22/tcp ALLOW', '80/tcp ALLOW'] } }, pista: 'sudo ufw allow ssh y sudo ufw allow http. Después, sudo ufw --force enable y sudo ufw status.' }],
    ['r', 'Revisa el diario', 'Comprueba en el diario de systemd que nginx arrancó bien: muestra solo las líneas de nginx que dicen Started.', 'journalctl -u nginx', 'journalctl -u nginx | grep Started', 'Nov 16 01:02:02 faro7 systemd[1]: Started nginx.service - A high performance web server and a reverse proxy server.\n', { ...publicado, pista: 'journalctl -u nginx saca el diario de nginx. Pásalo por una tubería a grep Started.' }],
    ['s', 'Tu servidor, de principio a fin', 'Esto es lo que hace cada día quien administra servidores Linux. Para seguir, pon en práctica la terminal en El Faro y aprende a escribir scripts en Bash.', 'sudo useradd -m -s /bin/bash -G www-data marta\nsudo apt update\nsudo apt install -y nginx\nsystemctl is-active nginx\nsudo cp index.html /var/www/html/\nsudo chown -R marta:www-data /var/www/html\nsudo ufw allow ssh\nsudo ufw allow http\nsudo ufw --force enable\njournalctl -u nginx', {}]
  ]]
];
const conPunto = texto => /[?!.]$/.test(texto) ? texto : texto + '.';
const frases = [
  'Qué es Linux, qué es una distribución y tus primeras órdenes.',
  'Dónde guarda Linux cada cosa y cómo moverte por él.',
  'Crear, copiar, mover y borrar.',
  'Leer archivos largos y encontrar lo que importa.',
  'Quién es quién en el sistema.',
  'Quién puede leer, cambiar o ejecutar cada archivo.',
  'Hacer de administrador solo cuando hace falta.',
  'Paquetes, repositorios y apt.',
  'Lo que está en marcha y cómo controlarlo.',
  'Lo que el sistema apunta y cómo leerlo.',
  'Las visitas a la web, los paquetes y cómo encontrar a quien ataca.',
  'Tu dirección, los puertos abiertos y cómo cerrarlos.',
  'Monta un servidor web de principio a fin.'
];
// El número de cada tema en el progreso guardado. Los temas nuevos siguen la cuenta,
// aunque se muestren antes: así nadie pierde lo que ya había hecho.
const NUMEROS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 10, 11];
CR.CursoLinux = datos.map(([titulo, pasos], indice) => ({
  id: NUMEROS[indice], titulo, frase: frases[indice], necesita: indice ? conPunto(datos[indice - 1][0]) : 'Nada: empieza aquí.',
  proyecto: indice === datos.length - 1, pasos: pasos.map(ficha)
}));
})(globalThis.CR = globalThis.CR || {});
