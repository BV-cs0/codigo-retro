(function (CR) {
'use strict';
const tipos = { e: 'explica', p: 'predice', a: 'arregla', r: 'reto', s: 'resumen' };
function ficha([tipo, titulo, texto, codigo, dato, salida, extra]) {
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo, idioma: 'en' };
  if (tipo === 'a' || tipo === 'r') {
    Object.assign(paso, extra, { solucion: dato, salidaEsperada: salida, objetivo: texto,
      pistas: [tipo === 'a' ? 'Run the example and check where it fails.' : 'Try each command on its own first, in the mini terminal from the previous step.'] });
  } else if (tipo === 'p') {
    const posicion = (titulo.length % 3);
    const opciones = dato.slice();
    [opciones[0], opciones[posicion]] = [opciones[posicion], opciones[0]];
    Object.assign(paso, salida, { pregunta: 'What will happen when you run the script?', opciones, correcta: posicion, explicacion: texto });
  } else Object.assign(paso, dato);
  return paso;
}
const remoto = { clave: 'tide-7', fs: { '~/secret.txt': 'secret contents\n' } };
const mapa = '10.7.0.1 beacon7 beacon7.local\n10.7.0.12 buoy buoy.local\n10.7.0.20 radio radio.local\n10.7.0.30 relay relay.local\n';
const registro = '03:10 INFO session started\n03:11 ERROR authentication failure user=root\n03:12 INFO session started\n03:13 ERROR authentication failure user=admin\n03:14 ERROR authentication failure user=admin\n03:15 INFO session closed\n';
const barrido = 'for h in buoy radio relay; do\n  ping -c 1 "$h" > /dev/null\n  if [ $? -eq 0 ]; then\n    echo "$h up"\n  fi\ndone';
const rutas = 'for url in http://buoy.local/ http://buoy.local/status http://relay.local/status; do\n  curl -I "$url" | grep "^HTTP"\ndone';
const estados = 'HTTP/1.1 200 OK\r\nHTTP/1.1 200 OK\r\nHTTP/1.1 404 Not Found\r\n';
const activos = 'buoy up\nradio up\nrelay up\n';
const datos = [
  ["Network reconnaissance", [
    ["e","Where are you?","ip addr shows your network interfaces and their IP addresses. Before attacking anything, confirm where you are standing.","ip addr",{"red":true}],
    ["e","The network map","/etc/hosts translates names into IP addresses. It is the first map of your target: which machines exist and what they are called.","cat /etc/hosts",{"red":true}],
    ["e","Who answers?","ping -c N host sends packets and waits for a reply. If the host exists and answers, you know it is up.","ping -c 2 buoy",{"red":true}],
    ["p","A host that does not exist","If the name is not on the network map, ping cannot resolve it and fails before sending anything.","ping -c 1 ghost",["An error: \"Name or service not known\"","An empty reply and nothing else","It waits forever"],{"red":true}],
    ["r","Extract the host names","The network map mixes IP, short name and .local name on every line. Print only the short name of each host, one per line, in the same order as the file.","cat /etc/hosts","cut -d' ' -f2 /etc/hosts","beacon7\nbuoy\nradio\nrelay\n",{"fs":{"/etc/hosts":mapa}}],
    ["r","Sweep for live hosts","Write a script that checks, one by one, whether buoy, radio and relay answer a ping, and prints \"<host> up\" only for the ones that do.","for h in buoy radio relay; do\n  :\ndone\n",barrido,activos,{"red":true,"requiere":["for","if"]}],
    ["s","Reconnaissance cheat sheet","Keep these commands for the network reconnaissance phase.","ip addr\ncat /etc/hosts\nping -c 2 buoy\ncut -d' ' -f2 /etc/hosts",{"red":true}]
  ]],
  ["HTTP enumeration with curl", [
    ["e","Request a page","curl requests a URL and shows the server's response. With no other options, you see the response body directly.","curl http://buoy.local/",{"red":true}],
    ["e","Headers with -I","-I asks for the headers only, without the body: status code, content type and size. Handy for exploring paths without downloading anything.","curl -I http://buoy.local/status",{"red":true}],
    ["e","A path that does not exist","If the path does not exist, the server answers 404 and curl shows no body: the response arrives empty.","curl http://buoy.local/secret-path",{"red":true}],
    ["p","Which status code do you see?","/status only exists on buoy. Any other host answers 404 for that same path.","curl -I http://relay.local/status",["HTTP/1.1 404 Not Found","HTTP/1.1 200 OK","A connection error"],{"red":true}],
    ["r","Check the status of three paths","Use curl -I to check http://buoy.local/, http://buoy.local/status and http://relay.local/status, in that order. Print only the line starting with HTTP from each response.","curl -I http://buoy.local/\n",rutas,estados,{"red":true,"requiere":["for"]}],
    ["r","Count the reachable paths","With the same three paths from the previous step, count how many answer 200 OK (not 404) and print only that number.","n=0\n","n=0\nfor url in http://buoy.local/ http://buoy.local/status http://relay.local/status; do\n  curl -I \"$url\" | grep \"200 OK\" > /dev/null\n  if [ $? -eq 0 ]; then\n    n=$((n+1))\n  fi\ndone\necho \"$n\"","2\n",{"red":true,"requiere":["for","if"]}],
    ["s","curl cheat sheet","Keep these commands for enumerating a web service.","curl url\ncurl -I url\ncurl -I url | grep '^HTTP'",{"red":true}]
  ]],
  ["Remote access with ssh", [
    ["e","Connect with ssh","ssh user@host opens a remote session. When you run this script it will ask for the password: type tide-7.","ssh watcher@relay\ncat secret.txt\nexit",{"red":true,"remoto":remoto}],
    ["e","Wrong password","If the password does not match, ssh rejects the connection without giving any hint about the right one. Try typing \"wrong\".","ssh watcher@relay",{"red":true,"remoto":remoto}],
    ["p","An unknown host","If the host is not on the network map, ssh does not even ask for a password.","ssh watcher@ghost",["Could not resolve hostname ghost","Permission denied (password)","An established connection"],{"red":true}],
    ["e","Back home","When you leave with exit, your session is yours again: same user, same machine as before connecting.","whoami\nssh watcher@relay\nwhoami\nexit\nwhoami",{"red":true,"remoto":remoto}],
    ["r","Count the failed attempts","The log.txt you took from the remote host mixes INFO and ERROR lines. Count how many lines are ERROR and print only that number.","cat log.txt","grep -c ERROR log.txt","3\n",{"fs":{"log.txt":registro}}],
    ["r","Summarize the log","Print two lines: \"INFO: N\" and \"ERROR: M\", where N and M are how many lines of each type log.txt has.","echo \"INFO: \"\necho \"ERROR: \"","echo \"INFO: $(grep -c INFO log.txt)\"\necho \"ERROR: $(grep -c ERROR log.txt)\"","INFO: 3\nERROR: 3\n",{"fs":{"log.txt":registro},"requiere":["sustitucion"]}],
    ["s","ssh cheat sheet","Keep these commands for remote access.","ssh user@host\nwhoami\nexit\ngrep -c ERROR log.txt",{"fs":{"log.txt":"INFO\nERROR\n"}}]
  ]],
  ["Reconnaissance report", [
    ["e","Before the report","You are going to join the host sweep and the HTTP path check into a single script: everything you learned in this course.","echo \"=== Reconnaissance report ===\""],
    ["r","Network reconnaissance report","Write a script that: 1) pings buoy, radio and relay and prints \"<host> up\" for each one that answers; 2) uses curl -I to check http://buoy.local/, http://buoy.local/status and http://relay.local/status, printing only the HTTP line of each response, in that order.","# Combine the host sweep and the HTTP paths",barrido + '\n' + rutas,activos + estados,{"red":true,"requiere":["for","if"]}],
    ["s","Full reconnaissance cheat sheet","The whole report at a glance: network, HTTP and remote access, one after another.","ip addr\ncat /etc/hosts\nping -c 1 host\ncurl -I http://host/path | grep '^HTTP'\nssh user@host",{"red":true}]
  ]]
];
const frases = [
  'Explore the target before acting: addresses, names and live hosts.',
  'Inspect a web service with curl: headers, paths and status codes.',
  'Get into a remote machine with ssh and analyze what you take from it.',
  'Combine reconnaissance and HTTP enumeration into a single report.'
];
function temaRedCiber(titulo, pasos, indice) {
  const proyecto = indice === frases.length - 1;
  const necesita = proyecto ? 'All of the previous topics.' :
    indice === 0 ? 'No previous step.' : datos[indice - 1][0] + '.';
  return { titulo, frase: frases[indice], necesita, proyecto, pasos: pasos.map(ficha) };
}
const temas = datos.map(([titulo, pasos], indice) => temaRedCiber(titulo, pasos, indice));
if (typeof module !== 'undefined') module.exports = temas;
else CR.Idioma.registrar('en', 'redciber', temas);
})(globalThis.CR);
