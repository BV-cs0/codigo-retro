(function (CR) {
'use strict';
const tipos = { e: 'explica', p: 'predice', a: 'arregla', r: 'reto', s: 'resumen' };
function ficha([tipo, titulo, texto, codigo, dato, salida, extra]) {
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo };
  if (tipo === 'a' || tipo === 'r') {
    Object.assign(paso, extra, { solucion: dato, salidaEsperada: salida, objetivo: texto,
      pistas: [tipo === 'a' ? 'Ejecuta el ejemplo y revisa dónde falla.' : 'Prueba primero cada orden por separado en la mini terminal del paso anterior.'] });
  } else if (tipo === 'p') {
    const posicion = (titulo.length % 3);
    const opciones = dato.slice();
    [opciones[0], opciones[posicion]] = [opciones[posicion], opciones[0]];
    Object.assign(paso, salida, { pregunta: '¿Qué ocurrirá al ejecutar el script?', opciones, correcta: posicion, explicacion: texto });
  } else Object.assign(paso, dato);
  return paso;
}
const datos = [
  ["Reconocimiento de red", [
    ["e","¿Dónde estás tú?","ip addr muestra tus interfaces de red y sus direcciones IP. Antes de atacar nada, confirma dónde estás parado tú.","ip addr",{"red":true}],
    ["e","El mapa de la red","/etc/hosts traduce nombres a direcciones IP. Es el primer mapa del objetivo: qué máquinas existen y cómo se llaman.","cat /etc/hosts",{"red":true}],
    ["e","¿Quién responde?","ping -c N host envía paquetes y espera respuesta. Si el host existe y responde, confirmas que está activo.","ping -c 2 boya",{"red":true}],
    ["p","Un host que no existe","Si el nombre no está en el mapa de red, ping no puede resolverlo y falla antes de enviar nada.","ping -c 1 fantasma",["Un error: «Name or service not known»","Una respuesta vacía, sin más","Se queda esperando para siempre"],{"red":true}],
    ["r","Extrae los nombres de host","El mapa de red mezcla IP, nombre corto y nombre con .local en cada línea. Imprime solo el nombre corto de cada host, uno por línea, en el mismo orden del archivo.","cat /etc/hosts","cut -d' ' -f2 /etc/hosts","faro7\nboya\nradio\nrelevo\n",{"fs":{"/etc/hosts":"10.7.0.1 faro7 faro7.local\n10.7.0.12 boya boya.local\n10.7.0.20 radio radio.local\n10.7.0.30 relevo relevo.local\n"}}],
    ["r","Barrido de hosts activos","Escribe un script que compruebe, uno por uno, si boya, radio y relevo responden a ping, e imprima «<host> activo» solo para los que respondan.","for h in boya radio relevo; do\n  :\ndone\n","for h in boya radio relevo; do\n  ping -c 1 \"$h\" > /dev/null\n  if [ $? -eq 0 ]; then\n    echo \"$h activo\"\n  fi\ndone","boya activo\nradio activo\nrelevo activo\n",{"red":true,"requiere":["for","if"]}],
    ["s","Chuleta de reconocimiento","Guarda estas órdenes para la fase de reconocimiento de red.","ip addr\ncat /etc/hosts\nping -c 2 boya\ncut -d' ' -f2 /etc/hosts",{"red":true}]
  ]],
  ["Enumeración HTTP con curl", [
    ["e","Pide una página","curl pide una URL y muestra la respuesta del servidor. Sin más opciones, ves directamente el cuerpo de la respuesta.","curl http://boya.local/",{"red":true}],
    ["e","Cabeceras con -I","-I pide solo las cabeceras, sin el cuerpo: código de estado, tipo de contenido y tamaño. Útil para explorar rutas sin descargar nada.","curl -I http://boya.local/estado",{"red":true}],
    ["e","Una ruta que no existe","Si la ruta no existe, el servidor responde 404 y curl no muestra ningún cuerpo: la respuesta llega vacía.","curl http://boya.local/ruta-secreta",{"red":true}],
    ["p","¿Qué código de estado ves?","/estado solo existe en boya. Cualquier otro host responde 404 a esa misma ruta.","curl -I http://relevo.local/estado",["HTTP/1.1 404 Not Found","HTTP/1.1 200 OK","Un error de conexión"],{"red":true}],
    ["r","Comprueba el estado de tres rutas","Comprueba con curl -I el estado de http://boya.local/, http://boya.local/estado y http://relevo.local/estado, en ese orden. Imprime solo la línea que empieza por HTTP de cada respuesta.","curl -I http://boya.local/\n","for url in http://boya.local/ http://boya.local/estado http://relevo.local/estado; do\n  curl -I \"$url\" | grep \"^HTTP\"\ndone","HTTP/1.1 200 OK\r\nHTTP/1.1 200 OK\r\nHTTP/1.1 404 Not Found\r\n",{"red":true,"requiere":["for"]}],
    ["r","Cuenta las rutas accesibles","Con las mismas tres rutas del paso anterior, cuenta cuántas responden 200 OK (y no 404) e imprime solo ese número.","n=0\n","n=0\nfor url in http://boya.local/ http://boya.local/estado http://relevo.local/estado; do\n  curl -I \"$url\" | grep \"200 OK\" > /dev/null\n  if [ $? -eq 0 ]; then\n    n=$((n+1))\n  fi\ndone\necho \"$n\"","2\n",{"red":true,"requiere":["for","if"]}],
    ["s","Chuleta de curl","Guarda estas órdenes para enumerar un servicio web.","curl url\ncurl -I url\ncurl -I url | grep '^HTTP'",{"red":true}]
  ]],
  ["Acceso remoto con ssh", [
    ["e","Conéctate con ssh","ssh usuario@host abre una sesión remota. Al ejecutar este script te pedirá la contraseña: escribe marea-7.","ssh vigia@relevo\ncat secreto.txt\nexit",{"red":true,"remoto":{"clave":"marea-7","fs":{"~/secreto.txt":"contenido secreto\n"}}}],
    ["e","Contraseña incorrecta","Si la contraseña no coincide, ssh rechaza la conexión sin darte ninguna pista sobre cuál era la correcta. Prueba a escribir «mal».","ssh vigia@relevo",{"red":true,"remoto":{"clave":"marea-7","fs":{"~/secreto.txt":"contenido secreto\n"}}}],
    ["p","Un host que no existe","Si el host no está en el mapa de red, ssh ni siquiera llega a pedir contraseña.","ssh vigia@fantasma",["Could not resolve hostname fantasma","Permission denied (password)","Una conexión establecida"],{"red":true}],
    ["e","Vuelves a casa","Al salir con exit, tu sesión vuelve a ser la tuya: mismo usuario, mismo equipo que antes de conectar.","whoami\nssh vigia@relevo\nwhoami\nexit\nwhoami",{"red":true,"remoto":{"clave":"marea-7","fs":{"~/secreto.txt":"contenido secreto\n"}}}],
    ["r","Cuenta los intentos fallidos","El registro.txt que sacaste del host remoto mezcla líneas INFO y ERROR. Cuenta cuántas líneas son ERROR e imprime solo ese número.","cat registro.txt","grep -c ERROR registro.txt","3\n",{"fs":{"registro.txt":"03:10 INFO sesion iniciada\n03:11 ERROR fallo de autenticacion usuario=root\n03:12 INFO sesion iniciada\n03:13 ERROR fallo de autenticacion usuario=admin\n03:14 ERROR fallo de autenticacion usuario=admin\n03:15 INFO sesion cerrada\n"}}],
    ["r","Resume el registro","Imprime dos líneas: «INFO: N» y «ERROR: M», donde N y M son cuántas líneas de cada tipo hay en registro.txt.","echo \"INFO: \"\necho \"ERROR: \"","echo \"INFO: $(grep -c INFO registro.txt)\"\necho \"ERROR: $(grep -c ERROR registro.txt)\"","INFO: 3\nERROR: 3\n",{"fs":{"registro.txt":"03:10 INFO sesion iniciada\n03:11 ERROR fallo de autenticacion usuario=root\n03:12 INFO sesion iniciada\n03:13 ERROR fallo de autenticacion usuario=admin\n03:14 ERROR fallo de autenticacion usuario=admin\n03:15 INFO sesion cerrada\n"},"requiere":["sustitucion"]}],
    ["s","Chuleta de ssh","Guarda estas órdenes para el acceso remoto.","ssh usuario@host\nwhoami\nexit\ngrep -c ERROR registro.txt",{"fs":{"registro.txt":"INFO\nERROR\n"}}]
  ]],
  ["Informe de reconocimiento", [
    ["e","Antes del informe","Vas a unir en un solo script el barrido de hosts y la comprobación de rutas HTTP: todo lo que has aprendido en este curso.","echo \"=== Informe de reconocimiento ===\""],
    ["r","Informe de reconocimiento de red","Escribe un script que: 1) haga un barrido de ping a boya, radio y relevo e imprima «<host> activo» para cada uno que responda; 2) compruebe con curl -I el estado de http://boya.local/, http://boya.local/estado y http://relevo.local/estado, imprimiendo solo la línea HTTP de cada respuesta, en ese orden.","# Combina el barrido de hosts y las rutas HTTP","for h in boya radio relevo; do\n  ping -c 1 \"$h\" > /dev/null\n  if [ $? -eq 0 ]; then\n    echo \"$h activo\"\n  fi\ndone\nfor url in http://boya.local/ http://boya.local/estado http://relevo.local/estado; do\n  curl -I \"$url\" | grep \"^HTTP\"\ndone","boya activo\nradio activo\nrelevo activo\nHTTP/1.1 200 OK\r\nHTTP/1.1 200 OK\r\nHTTP/1.1 404 Not Found\r\n",{"red":true,"requiere":["for","if"]}],
    ["s","Chuleta completa de reconocimiento","Todo el informe de un vistazo: red, HTTP y acceso remoto, uno detrás de otro.","ip addr\ncat /etc/hosts\nping -c 1 host\ncurl -I http://host/ruta | grep '^HTTP'\nssh usuario@host",{"red":true}]
  ]]
];
const frases = [
  'Explora el objetivo antes de actuar: direcciones, nombres y hosts activos.',
  'Inspecciona un servicio web con curl: cabeceras, rutas y códigos de estado.',
  'Accede a un equipo remoto con ssh y analiza lo que te lleves de él.',
  'Combina reconocimiento y enumeración HTTP en un solo informe.'
];
function temaRedCiber(titulo, pasos, indice) {
  const proyecto = indice === frases.length - 1;
  const necesita = proyecto ? 'Todos los temas anteriores.' :
    indice === 0 ? 'Ningún paso previo.' : datos[indice - 1][0] + '.';
  return { titulo, frase: frases[indice], necesita, proyecto, pasos: pasos.map(ficha) };
}
CR.CursoRedCiber = datos.map(([titulo, pasos], indice) => temaRedCiber(titulo, pasos, indice));
CR.TemaRedCiber = temaRedCiber;
})(globalThis.CR = globalThis.CR || {});
