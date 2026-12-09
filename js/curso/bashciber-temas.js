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
  ["Reconocimiento", [
    ["e","¿Quién eres y dónde estás?","whoami muestra tu usuario. hostname muestra el nombre del equipo. pwd muestra la carpeta actual. Todo reconocimiento empieza por saber dónde estás parado.","whoami\nhostname\npwd"],
    ["e","Mapea el objetivo","ping -c N host comprueba si un equipo responde. Define tus propios objetivos en /etc/hosts para no depender de ningún nombre previo.","ping -c 2 base-datos",{"fs":{"/etc/hosts":"10.0.0.1 base-datos base-datos.local\n10.0.0.2 web\n10.0.0.3 vpn\n"}}],
    ["e","Procesos en marcha","ps aux lista los procesos activos: usuario, PID y orden. Busca algo que no debería estar ahí.","ps aux",{"procesos":[{"pid":418,"user":"aprendiz","cpu":0.1,"mem":0.3,"command":"bash"},{"pid":512,"user":"root","cpu":0.0,"mem":0.1,"command":"cron"},{"pid":733,"user":"aprendiz","cpu":2.3,"mem":1.1,"command":"/tmp/.oculto -c 10.0.0.9:4444"}]}],
    ["e","Aísla el proceso sospechoso","pgrep -l busca procesos por un patrón y muestra su PID y nombre, sin leer toda la lista de ps aux.","pgrep -l oculto",{"procesos":[{"pid":733,"user":"aprendiz","cpu":2.3,"mem":1.1,"command":"/tmp/.oculto -c 10.0.0.9:4444"}]}],
    ["p","Filtro invertido","-v invierte el filtro de grep: muestra las líneas que NO coinciden con el patrón.","grep -v OK acceso.log",["Las líneas que no contienen OK","Las líneas que contienen OK","Un error de sintaxis"],{"fs":{"acceso.log":"1 OK a\n2 FALLO b\n3 OK c\n"}}],
    ["r","Filtra los intentos fallidos","El registro acceso.log mezcla accesos correctos y fallidos, con FALLO en mayúsculas o minúsculas. Imprime solo esas líneas, en el mismo orden del archivo.","# Usa grep para filtrar","grep -i FALLO acceso.log","10:03 FALLO usuario=root\n10:06 fallo usuario=root\n10:09 FALLO usuario=admin\n",{"fs":{"acceso.log":"10:02 OK usuario=ana\n10:03 FALLO usuario=root\n10:05 OK usuario=leo\n10:06 fallo usuario=root\n10:09 FALLO usuario=admin\n"},"casos":[{"fs":{"acceso.log":"1 OK a\n2 FALLO b\n"},"salida":"2 FALLO b\n"}]}],
    ["s","Chuleta de reconocimiento","Guarda estas órdenes para la fase de reconocimiento.","whoami\nhostname\nping -c 1 base\ngrep -i fallo registro.log",{"fs":{"/etc/hosts":"10.0.0.1 base\n","registro.log":"10:00 OK\n10:01 FALLO\n"}}]
  ]],
  ["Permisos y escalada", [
    ["e","Leer los permisos con ls -l","ls -l muestra el tipo de archivo y sus permisos: dueño, grupo y el resto, cada uno con lectura, escritura y ejecución.","ls -l",{"fs":{"informe.sh":{"contenido":"#!/bin/bash\necho ok\n","permisos":"rwxr-xr-x"},"secreto.txt":{"contenido":"clave\n","permisos":"rw-------"}}}],
    ["e","Cambiar permisos con chmod","chmod cambia permisos. 700 es una forma numérica habitual para dejar un archivo solo para su dueño: lectura, escritura y ejecución para él, nada para el resto.","chmod 700 secreto.txt\nls -l secreto.txt",{"fs":{"secreto.txt":{"contenido":"clave\n","permisos":"rw-r--r--"}}}],
    ["e","Binarios con SUID","Un binario con el bit SUID se ejecuta con los permisos de su dueño, no de quien lo lanza. Si el dueño es root, cualquiera que lo ejecute actúa como root. find -perm -4000 los encuentra en todo el sistema.","find / -perm -4000",{"fs":{"/usr/bin/visor":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"/usr/bin/ls":{"contenido":"","dueno":"root","permisos":"rwxr-xr-x"}}}],
    ["e","Archivos escribibles por cualquiera","find -perm -o+w encuentra archivos que cualquier usuario puede modificar: otra forma habitual de escalar privilegios si luego un proceso con más permisos los usa.","find / -perm -o+w",{"fs":{"/etc/tarea.sh":{"contenido":"echo hola\n","permisos":"rw-rw-rw-","dueno":"root"}}}],
    ["p","Añadir un permiso sin tocar el resto","o+w añade permiso de escritura para 'otros' sin modificar el resto de la cadena de permisos.","chmod o+w nota.txt\nls -l nota.txt",["La columna de 'otros' pasa a incluir w","El archivo queda sin ningún permiso","Se borra el permiso de lectura del dueño"],{"fs":{"nota.txt":{"contenido":"hola\n","permisos":"rw-r--r--"}}}],
    ["r","Audita el sistema en busca de SUID","Escribe un script que imprima, una ruta por línea, cada archivo con el bit SUID activo en todo el sistema.","# Usa find","find / -perm -4000","/usr/bin/sudo\n/opt/backup\n",{"fs":{"/usr/bin/sudo":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"/opt/backup":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"/usr/bin/cat":{"contenido":"","dueno":"root","permisos":"rwxr-xr-x"}},"casos":[{"fs":{"/bin/legado":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"}},"salida":"/bin/legado\n"}]}],
    ["s","Chuleta de permisos","Guarda estas órdenes para auditar permisos y privilegios.","ls -l\nchmod 700 archivo\nchmod o+w archivo\nfind / -perm -4000\nfind / -perm -o+w",{"fs":{"archivo":"dato\n"}}]
  ]],
  ["Ofuscación e integridad", [
    ["e","Camuflar texto con base64","base64 convierte datos en caracteres imprimibles. Es reversible, no es cifrado: cualquiera que lo reconozca puede decodificarlo.","echo \"acceso concedido\" | base64"],
    ["e","Revelar el mensaje con -d","-d invierte la operación: de base64 al texto o los bytes originales.","echo \"c2VjcmV0bw==\" | base64 -d"],
    ["e","Ver los bytes en hexadecimal","xxd -p vuelca el contenido en hexadecimal: útil para inspeccionar bytes que no se imprimen como texto normal.","echo \"hola\" | xxd -p"],
    ["e","Verificar integridad con sha256sum","sha256sum calcula una huella única del contenido. Si el archivo cambia, aunque sea un carácter, la huella cambia por completo: así se detectan modificaciones no autorizadas.","sha256sum informe.txt",{"fs":{"informe.txt":"version original\n"}}],
    ["p","Un cambio mínimo, una huella distinta","Las funciones de hash están diseñadas para que el más mínimo cambio en la entrada produzca una salida completamente distinta.","printf \"hola\\n\" | sha256sum\nprintf \"hola \\n\" | sha256sum",["Sí, una huella completamente distinta","No, son casi iguales","Solo cambian los últimos caracteres"]],
    ["r","Descifra el payload interceptado","El archivo payload.txt contiene un mensaje en base64 capturado en el tráfico de red. Decodifícalo e imprime el mensaje en claro.","# Lee el archivo y decodifica","base64 -d payload.txt","exfiltrar base de datos\n",{"fs":{"payload.txt":"ZXhmaWx0cmFyIGJhc2UgZGUgZGF0b3MK\n"},"casos":[{"fs":{"payload.txt":"c2VjcmV0bw==\n"},"salida":"secreto"}]}],
    ["s","Chuleta de ofuscación","Guarda estas órdenes para ofuscar y verificar datos.","echo \"texto\" | base64\necho \"c2VjcmV0bw==\" | base64 -d\nxxd -p archivo\nsha256sum archivo\nmd5sum archivo",{"fs":{"archivo":"dato\n"}}]
  ]],
  ["Informe de auditoría ofensiva", [
    ["e","Encadenar búsqueda y filtro","find admite -exec para ejecutar una orden sobre cada resultado: así combinas la búsqueda de archivos con un filtro de texto en una sola línea, sin guardar resultados intermedios.","find . -name \"*.log\" -exec grep -l FALLO {} \\;",{"fs":{"a.log":"1 OK\n2 FALLO\n","b.log":"1 OK\n2 OK\n"}}],
    ["r","Informe de auditoría","Escribe un script que imprima, en este orden: 1) cada línea de acceso.log con FALLO, sin importar mayúsculas; 2) cada ruta con el bit SUID activo en el sistema; 3) el mensaje oculto en base64 dentro de payload.txt.","# Une grep, find y base64","grep -i FALLO acceso.log\nfind / -perm -4000\nbase64 -d payload.txt","08:05 FALLO root\n/usr/bin/legado\nconexion con 10.0.0.9 confirmada\n",{"fs":{"acceso.log":"08:00 OK ana\n08:05 FALLO root\n08:10 OK leo\n","/usr/bin/legado":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"payload.txt":"Y29uZXhpb24gY29uIDEwLjAuMC45IGNvbmZpcm1hZGEK\n"}}],
    ["s","Chuleta de la auditoría completa","El informe final en un vistazo: reconocimiento, permisos y ofuscación, uno detrás de otro.","grep -i FALLO acceso.log\nfind / -perm -4000\nfind / -perm -o+w\nbase64 -d payload.txt\nsha256sum informe.txt",{"fs":{"acceso.log":"08:00 OK ana\n08:05 FALLO root\n","payload.txt":"c2VjcmV0bw==\n","informe.txt":"version\n"}}]
  ]],
  ["Caza en los registros", [
    ["e","El registro de accesos","auth.log apunta cada intento de entrar: dirección IP, resultado y usuario. Tu trabajo es encontrar al que está probando contraseñas.","cat auth.log",{"fs":{"auth.log":"10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 FALLO admin\n10.0.0.7 FALLO leo\n10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}],
    ["e","Quédate con las IP","cut parte cada línea por el separador -d y se queda con el campo -f. El campo 1 es la dirección IP.","cut -d' ' -f1 auth.log",{"fs":{"auth.log":"10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 FALLO admin\n10.0.0.7 FALLO leo\n10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}],
    ["e","Cuenta las repeticiones","sort junta las líneas iguales y uniq -c las cuenta. Así ves cuántas veces aparece cada IP.","cut -d' ' -f1 auth.log | sort | uniq -c",{"fs":{"auth.log":"10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 FALLO admin\n10.0.0.7 FALLO leo\n10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}],
    ["p","Sin ordenar antes","uniq solo agrupa líneas iguales que están seguidas. Por eso casi siempre va detrás de sort.","printf \"a\\nb\\na\\n\" | uniq -c",["Tres líneas, cada una contada una sola vez","La a sale una vez, contada dos veces","Un error porque falta sort"]],
    ["r","¿Quién falla más?","Muestra cuántos intentos con FALLO hizo cada IP, de más a menos, con el formato de uniq -c.","cut -d' ' -f1 auth.log","grep FALLO auth.log | cut -d' ' -f1 | sort | uniq -c | sort -rn","      3 10.0.0.9\n      1 10.0.0.7\n",{"fs":{"auth.log":"10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 FALLO admin\n10.0.0.7 FALLO leo\n10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"},"casos":[{"fs":{"auth.log":"10.0.0.2 FALLO a\n10.0.0.3 FALLO b\n10.0.0.3 FALLO c\n"},"salida":"      2 10.0.0.3\n      1 10.0.0.2\n"}]}],
    ["r","¿Consiguió entrar?","Escribe ALERTA si 10.0.0.9 tiene algún acceso OK en auth.log, y TRANQUILO si no.","echo TRANQUILO","if grep \"^10.0.0.9 OK\" auth.log > /dev/null; then\n  echo ALERTA\nelse\n  echo TRANQUILO\nfi","ALERTA\n",{"fs":{"auth.log":"10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 FALLO admin\n10.0.0.7 FALLO leo\n10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"},"requiere":["if"],"casos":[{"fs":{"auth.log":"10.0.0.2 FALLO a\n10.0.0.3 FALLO b\n10.0.0.3 FALLO c\n"},"salida":"TRANQUILO\n"}]}],
    ["s","Chuleta de caza en registros","Muchos fallos seguidos y luego un OK desde la misma IP: así se ve un ataque de fuerza bruta que ha funcionado. Para frenarlo, limita los intentos y usa doble factor.","cut -d' ' -f1 auth.log\nsort | uniq -c\nsort -rn\ngrep \"^10.0.0.9 OK\" auth.log",{"fs":{"auth.log":"10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 FALLO admin\n10.0.0.7 FALLO leo\n10.0.0.9 FALLO root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}]
  ]]
];
const frases = [
  'Explora el sistema objetivo antes de actuar.',
  'Detecta accesos y privilegios mal configurados.',
  'Codifica, decodifica y verifica datos como un analista.',
  'Combina reconocimiento, permisos y ofuscación en un solo informe.',
  'Busca en un registro quién intenta entrar y si lo ha conseguido.'
];
function temaBashCiber(titulo, pasos, indice) {
  const proyecto = indice === 3;
  const necesita = proyecto ? 'Todos los temas anteriores.' :
    indice === 0 ? 'Ningún paso previo.' : datos[indice - 1][0] + '.';
  return { titulo, frase: frases[indice], necesita, proyecto, pasos: pasos.map(ficha) };
}
CR.CursoBashCiber = datos.map(([titulo, pasos], indice) => temaBashCiber(titulo, pasos, indice));
CR.TemaBashCiber = temaBashCiber;
})(globalThis.CR = globalThis.CR || {});
