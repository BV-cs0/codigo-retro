(function (CR) {
'use strict';
const tipos = { e: 'explica', p: 'predice', a: 'arregla', r: 'reto', s: 'resumen' };
function ficha([tipo, titulo, texto, codigo, dato, salida, extra]) {
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo, reto: { sitios } };
  if (tipo === 'a' || tipo === 'r') {
    Object.assign(paso, extra, { solucion: dato, salidaEsperada: salida, objetivo: texto,
      pistas: [tipo === 'a' ? 'Ejecuta el ejemplo y revisa dónde falla.' : 'Prueba primero la orden curl sola y mira qué devuelve.'] });
  } else if (tipo === 'p') {
    const posicion = (titulo.length % 3);
    const opciones = dato.slice();
    [opciones[0], opciones[posicion]] = [opciones[posicion], opciones[0]];
    Object.assign(paso, salida, { pregunta: '¿Qué ocurrirá al ejecutar el script?', opciones, correcta: posicion, explicacion: texto });
  } else Object.assign(paso, dato);
  return paso;
}
const factura = (id, cliente, importe) => ({ codigo: 200, parametros: { id },
  cuerpo: 'Factura ' + id + '\nCliente: ' + cliente + '\nImporte: ' + importe + ' EUR\n' });
const sitios = { 'http://puerto.local': {
  '/': { codigo: 200, cabeceras: { 'Content-Type': 'text/html; charset=utf-8', Server: 'nginx/1.18.0', 'X-Powered-By': 'PHP/7.4.3' },
    cuerpo: '<h1>Club Náutico</h1>\n<p>Bienvenido al puerto.</p>\n' },
  '/ayuda': { codigo: 200, cuerpo: 'Escribe a la oficina del puerto.\n' },
  '/admin': { codigo: 403, cuerpo: 'Prohibido.\n' },
  '/panel': [
    { codigo: 200, cookie: { rol: 'admin' }, cuerpo: 'Panel de administración\nClave de respaldo: ancla-42\n' },
    { codigo: 403, cabeceras: { 'Set-Cookie': 'rol=visitante; Path=/' }, cuerpo: 'Acceso denegado: eres rol=visitante.\n' }
  ],
  '/factura': [factura('5', 'marina', '120'), factura('6', 'bruno', '75'), factura('7', 'tú', '40'),
    { codigo: 404, cuerpo: 'Factura no encontrada.\n' }],
  '/copias/': { codigo: 200, cuerpo: 'Index of /copias/\nusuarios.b64\n' },
  '/copias/usuarios.b64': { codigo: 200, cuerpo: 'YWRtaW46YW5jbGEtNDIKbWFyaW5hOnZlbGEtMTcKYnJ1bm86cmVtby04OAo=\n' }
} };
const lista = 'ayuda\nsecreto\nadmin\nblog\npanel\n';
const enumerar = 'while read r; do\n  curl -I "http://puerto.local/$r" | grep "404" > /dev/null\n  if [ $? -ne 0 ]; then\n    echo "/$r"\n  fi\ndone < rutas.txt';
const roles = 'for rol in visitante editor admin; do\n  curl -I -b "rol=$rol" http://puerto.local/panel | grep "^HTTP"\ndone';
const clientes = 'for id in 4 5 6 7; do\n  curl "http://puerto.local/factura?id=$id" | grep Cliente\ndone';
const contar = 'n=0\nfor id in 1 2 3 4 5 6 7 8; do\n  curl -I "http://puerto.local/factura?id=$id" | grep "200 OK" > /dev/null\n  if [ $? -eq 0 ]; then\n    n=$((n+1))\n  fi\ndone\necho "$n"';
const auditoria = 'curl -I http://puerto.local/ | grep Server\ncurl -I -b "rol=admin" http://puerto.local/panel | grep "^HTTP"\ncurl http://puerto.local/copias/usuarios.b64 | base64 -d | grep admin';
const datos = [
  ["Cabeceras que delatan", [
    ["e","Pide la portada","puerto.local es una web simulada, hecha para practicar. Ataca solo sitios tuyos o con permiso escrito. curl te enseña el HTML que recibe el navegador.","curl http://puerto.local/",{}],
    ["e","Las cabeceras","Antes del HTML el servidor envía cabeceras. curl -I las muestra: aquí ves qué programa usa y en qué versión.","curl -I http://puerto.local/",{}],
    ["e","Filtra lo que importa","Con una tubería y grep te quedas con una cabecera concreta. Una versión antigua a la vista ayuda a buscar sus fallos conocidos.","curl -I http://puerto.local/ | grep X-Powered-By",{}],
    ["p","Solo la cabeza","La opción -I pide únicamente las cabeceras: el cuerpo de la página no llega.","curl -I http://puerto.local/ayuda",["Solo las cabeceras, sin el texto de la página","Solo el texto de la página","Las cabeceras y después el texto"],{}],
    ["r","Saca la versión del servidor","Muestra solo la cabecera Server de la portada de http://puerto.local/.","curl -I http://puerto.local/","curl -I http://puerto.local/ | grep Server","Server: nginx/1.18.0\r\n",{}],
    ["r","Descubre rutas ocultas","rutas.txt trae nombres de páginas habituales. Prueba cada uno en http://puerto.local/ y escribe, con la barra delante, solo los que no den 404.","while read r; do\n  echo \"/$r\"\ndone < rutas.txt",enumerar,"/ayuda\n/admin\n/panel\n",{"fs":{"rutas.txt":lista},"requiere":["while-read","if"]}],
    ["s","Chuleta de cabeceras","Para defenderte: oculta las versiones (server_tokens off en nginx) y quita X-Powered-By.","curl url\ncurl -I url\ncurl -I url | grep Server",{}]
  ]],
  ["Cookies que mandan", [
    ["e","El panel te rechaza","/panel responde que no puedes pasar. Fíjate en el motivo: dice qué rol cree que tienes.","curl http://puerto.local/panel",{}],
    ["e","La galleta que te dan","La cabecera Set-Cookie guarda un dato en tu navegador. Aquí el servidor te apunta como visitante.","curl -I http://puerto.local/panel",{}],
    ["e","Devuelve la cookie","curl -b envía una cookie con la petición, igual que hace el navegador en cada visita.","curl -b \"rol=visitante\" http://puerto.local/panel",{}],
    ["p","¿Quién decide tu rol?","La cookie está en tu equipo, así que puedes cambiarla. Este servidor se la cree sin comprobar nada.","curl -b \"rol=admin\" http://puerto.local/panel",["Entras en el panel de administración","El servidor detecta el cambio y te bloquea","curl se niega a enviar la cookie"],{}],
    ["r","Prueba varios roles","Pide /panel con la cookie rol igual a visitante, editor y admin, en ese orden. Muestra solo la línea HTTP de cada respuesta.","curl -I http://puerto.local/panel\n",roles,"HTTP/1.1 403 Forbidden\r\nHTTP/1.1 403 Forbidden\r\nHTTP/1.1 200 OK\r\n",{"requiere":["for"]}],
    ["r","Saca la clave del panel","Entra en el panel como admin y muestra solo la línea que contiene la palabra Clave.","curl http://puerto.local/panel","curl -b \"rol=admin\" http://puerto.local/panel | grep Clave","Clave de respaldo: ancla-42\n",{}],
    ["s","Chuleta de cookies","Para defenderte: guarda el rol en el servidor, nunca en una cookie que el visitante pueda editar.","curl -I url | grep Set-Cookie\ncurl -b \"nombre=valor\" url",{}]
  ]],
  ["Números que no son tuyos", [
    ["e","Tu factura","Lo que va detrás de ? son parámetros. Esta dirección pide la factura 7, que es la tuya. Ponla siempre entre comillas.","curl \"http://puerto.local/factura?id=7\"",{}],
    ["e","Un número que no es tuyo","Cambia el 7 por un 6. Si el servidor no comprueba de quién es la factura, la verás: ese fallo se llama IDOR.","curl \"http://puerto.local/factura?id=6\"",{}],
    ["e","Cuando no existe","Un número sin factura devuelve un mensaje distinto. Esa diferencia permite saber cuáles existen.","curl \"http://puerto.local/factura?id=99\"",{}],
    ["p","¿Qué código llega?","La factura 99 no existe, así que el servidor responde con el código de página no encontrada.","curl -I \"http://puerto.local/factura?id=99\"",["HTTP/1.1 404 Not Found","HTTP/1.1 200 OK","HTTP/1.1 403 Forbidden"],{}],
    ["r","¿De quién son?","Pide las facturas 4, 5, 6 y 7 con un bucle y muestra solo las líneas de Cliente.","curl \"http://puerto.local/factura?id=7\"\n",clientes,"Cliente: marina\nCliente: bruno\nCliente: tú\n",{"requiere":["for"]}],
    ["r","Cuenta las facturas expuestas","Prueba los números del 1 al 8 y escribe solo cuántos responden 200 OK.","n=0\n",contar,"3\n",{"requiere":["for","if"]}],
    ["s","Chuleta de IDOR","Para defenderte: en cada petición comprueba que el dato pertenece a quien lo pide.","curl \"url?id=7\"\nfor id in 1 2 3; do\n  curl -I \"url?id=$id\"\ndone",{}]
  ]],
  ["Auditoría de la web", [
    ["e","Una carpeta abierta","Algunas webs enseñan el contenido de una carpeta. Esta tiene una copia de los usuarios que nunca debió estar ahí.","curl http://puerto.local/copias/",{}],
    ["r","Informe final","Escribe tres órdenes: 1) la cabecera Server de la portada; 2) la línea HTTP de /panel con la cookie rol=admin; 3) descarga /copias/usuarios.b64, descífralo con base64 -d y muestra la línea de admin.","# Portada, panel y copia expuesta",auditoria,"Server: nginx/1.18.0\r\nHTTP/1.1 200 OK\r\nadmin:ancla-42\n",{}],
    ["s","Chuleta de la auditoría","Anota cada fallo con su arreglo: oculta versiones, comprueba permisos en el servidor, no publiques copias y recuerda que Base64 no es cifrado.","curl -I url\ncurl -b \"rol=admin\" url\ncurl \"url?id=6\"\ncurl url | base64 -d",{}]
  ]]
];
const frases = [
  'Lee lo que el servidor cuenta de sí mismo y busca páginas que no se anuncian.',
  'Descubre qué pasa cuando una web se fía de una cookie.',
  'Cambia un parámetro y comprueba si ves datos ajenos.',
  'Junta lo aprendido en una auditoría y propón los arreglos.'
];
function temaWebCiber(titulo, pasos, indice) {
  const proyecto = indice === frases.length - 1;
  const necesita = proyecto ? 'Todos los temas anteriores.' :
    indice === 0 ? 'Ningún paso previo.' : datos[indice - 1][0] + '.';
  return { titulo, frase: frases[indice], necesita, proyecto, pasos: pasos.map(ficha) };
}
CR.CursoWebCiber = datos.map(([titulo, pasos], indice) => temaWebCiber(titulo, pasos, indice));
})(globalThis.CR = globalThis.CR || {});
