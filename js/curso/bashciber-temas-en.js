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
const datos = [
  ["Reconnaissance", [
    ["e","Who are you, and where are you?","whoami shows your user. hostname shows the machine's name. pwd shows the current folder. Every reconnaissance starts with knowing where you stand.","whoami\nhostname\npwd"],
    ["e","Map the target","ping -c N host checks whether a machine responds. Define your own targets in /etc/hosts so you don't depend on any name set up beforehand.","ping -c 2 database",{"fs":{"/etc/hosts":"10.0.0.1 database database.local\n10.0.0.2 web\n10.0.0.3 vpn\n"}}],
    ["e","Running processes","ps aux lists active processes: user, PID and command. Look for something that shouldn't be there.","ps aux",{"procesos":[{"pid":418,"user":"learner","cpu":0.1,"mem":0.3,"command":"bash"},{"pid":512,"user":"root","cpu":0.0,"mem":0.1,"command":"cron"},{"pid":733,"user":"learner","cpu":2.3,"mem":1.1,"command":"/tmp/.hidden -c 10.0.0.9:4444"}]}],
    ["e","Isolate the suspicious process","pgrep -l searches processes by a pattern and shows their PID and name, without reading the whole ps aux list.","pgrep -l hidden",{"procesos":[{"pid":733,"user":"learner","cpu":2.3,"mem":1.1,"command":"/tmp/.hidden -c 10.0.0.9:4444"}]}],
    ["p","Inverted filter","-v inverts grep's filter: it shows the lines that do NOT match the pattern.","grep -v OK access.log",["The lines that do not contain OK","The lines that contain OK","A syntax error"],{"fs":{"access.log":"1 OK a\n2 FAIL b\n3 OK c\n"}}],
    ["r","Filter the failed attempts","The access.log file mixes correct and failed accesses, with FAIL in upper or lower case. Print only those lines, in the same order as the file.","# Use grep to filter","grep -i FAIL access.log","10:03 FAIL user=root\n10:06 fail user=root\n10:09 FAIL user=admin\n",{"fs":{"access.log":"10:02 OK user=ana\n10:03 FAIL user=root\n10:05 OK user=leo\n10:06 fail user=root\n10:09 FAIL user=admin\n"},"casos":[{"fs":{"access.log":"1 OK a\n2 FAIL b\n"},"salida":"2 FAIL b\n"}]}],
    ["s","Reconnaissance cheat sheet","Keep these commands for the reconnaissance phase.","whoami\nhostname\nping -c 1 host\ngrep -i fail log.log",{"fs":{"/etc/hosts":"10.0.0.1 host\n","log.log":"10:00 OK\n10:01 FAIL\n"}}]
  ]],
  ["Permissions and privilege escalation", [
    ["e","Reading permissions with ls -l","ls -l shows a file's type and its permissions: owner, group and everyone else, each with read, write and execute.","ls -l",{"fs":{"report.sh":{"contenido":"#!/bin/bash\necho ok\n","permisos":"rwxr-xr-x"},"secret.txt":{"contenido":"secret\n","permisos":"rw-------"}}}],
    ["e","Changing permissions with chmod","chmod changes permissions. 700 is a common numeric form to leave a file for its owner only: read, write and execute for them, nothing for everyone else.","chmod 700 secret.txt\nls -l secret.txt",{"fs":{"secret.txt":{"contenido":"secret\n","permisos":"rw-r--r--"}}}],
    ["e","SUID binaries","A binary with the SUID bit runs with its owner's permissions, not the permissions of whoever launches it. If the owner is root, anyone who runs it acts as root. find -perm -4000 finds them across the whole system.","find / -perm -4000",{"fs":{"/usr/bin/viewer":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"/usr/bin/ls":{"contenido":"","dueno":"root","permisos":"rwxr-xr-x"}}}],
    ["e","Files anyone can write to","find -perm -o+w finds files that any user can modify: another common way to escalate privileges if a more privileged process later uses them.","find / -perm -o+w",{"fs":{"/etc/task.sh":{"contenido":"echo hello\n","permisos":"rw-rw-rw-","dueno":"root"}}}],
    ["p","Add one permission without touching the rest","o+w adds write permission for 'others' without changing the rest of the permission string.","chmod o+w note.txt\nls -l note.txt",["The 'others' column now includes w","The file is left with no permissions at all","The owner's read permission is removed"],{"fs":{"note.txt":{"contenido":"hello\n","permisos":"rw-r--r--"}}}],
    ["r","Audit the system for SUID","Write a script that prints, one path per line, every file with the SUID bit set across the whole system.","# Use find","find / -perm -4000","/usr/bin/sudo\n/opt/backup\n",{"fs":{"/usr/bin/sudo":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"/opt/backup":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"/usr/bin/cat":{"contenido":"","dueno":"root","permisos":"rwxr-xr-x"}},"casos":[{"fs":{"/bin/legacy":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"}},"salida":"/bin/legacy\n"}]}],
    ["s","Permissions cheat sheet","Keep these commands to audit permissions and privileges.","ls -l\nchmod 700 file\nchmod o+w file\nfind / -perm -4000\nfind / -perm -o+w",{"fs":{"file":"data\n"}}]
  ]],
  ["Obfuscation and integrity", [
    ["e","Disguise text with base64","base64 turns data into printable characters. It is reversible, not encryption: anyone who recognizes it can decode it.","echo \"access granted\" | base64"],
    ["e","Reveal the message with -d","-d reverses the operation: from base64 back to the original text or bytes.","echo \"c2VjcmV0\" | base64 -d"],
    ["e","View the bytes in hexadecimal","xxd -p dumps the content in hexadecimal: useful for inspecting bytes that don't print as normal text.","echo \"hello\" | xxd -p"],
    ["e","Verify integrity with sha256sum","sha256sum computes a unique fingerprint of the content. If the file changes, even by a single character, the fingerprint changes completely: that's how unauthorized changes are detected.","sha256sum report.txt",{"fs":{"report.txt":"original version\n"}}],
    ["p","One tiny change, a completely different fingerprint","Hash functions are designed so the smallest change in the input produces a completely different output.","printf \"hello\\n\" | sha256sum\nprintf \"hello \\n\" | sha256sum",["Yes, a completely different fingerprint","No, they're almost the same","Only the last characters change"]],
    ["r","Decrypt the intercepted payload","The file payload.txt holds a base64 message captured from network traffic. Decode it and print the message in the clear.","# Read the file and decode it","base64 -d payload.txt","exfiltrate database\n",{"fs":{"payload.txt":"ZXhmaWx0cmF0ZSBkYXRhYmFzZQo=\n"},"casos":[{"fs":{"payload.txt":"c2VjcmV0\n"},"salida":"secret"}]}],
    ["s","Obfuscation cheat sheet","Keep these commands to obfuscate and verify data.","echo \"text\" | base64\necho \"c2VjcmV0\" | base64 -d\nxxd -p file\nsha256sum file\nmd5sum file",{"fs":{"file":"data\n"}}]
  ]],
  ["Offensive audit report", [
    ["e","Chaining search and filter","find supports -exec to run a command on each result: this combines a file search with a text filter in a single line, without saving intermediate results.","find . -name \"*.log\" -exec grep -l FAIL {} \\;",{"fs":{"a.log":"1 OK\n2 FAIL\n","b.log":"1 OK\n2 OK\n"}}],
    ["r","Audit report","Write a script that prints, in this order: 1) every line of access.log with FAIL, regardless of case; 2) every path with the SUID bit set on the system; 3) the message hidden in base64 inside payload.txt.","# Combine grep, find and base64","grep -i FAIL access.log\nfind / -perm -4000\nbase64 -d payload.txt","08:05 FAIL root\n/usr/bin/legacy\nconnection to 10.0.0.9 confirmed\n",{"fs":{"access.log":"08:00 OK ana\n08:05 FAIL root\n08:10 OK leo\n","/usr/bin/legacy":{"contenido":"","suid":true,"dueno":"root","permisos":"rwsr-xr-x"},"payload.txt":"Y29ubmVjdGlvbiB0byAxMC4wLjAuOSBjb25maXJtZWQK\n"}}],
    ["s","Full audit cheat sheet","The final report at a glance: reconnaissance, permissions and obfuscation, one after another.","grep -i FAIL access.log\nfind / -perm -4000\nfind / -perm -o+w\nbase64 -d payload.txt\nsha256sum report.txt",{"fs":{"access.log":"08:00 OK ana\n08:05 FAIL root\n","payload.txt":"c2VjcmV0\n","report.txt":"version\n"}}]
  ]],
  ["Hunting in the logs", [
    ["e","The access log","auth.log records every login attempt: IP address, result and user. Your job is to find who is guessing passwords.","cat auth.log",{"fs":{"auth.log":"10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 FAIL admin\n10.0.0.7 FAIL leo\n10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}],
    ["e","Keep the IPs","cut splits each line on the -d separator and keeps field -f. Field 1 is the IP address.","cut -d' ' -f1 auth.log",{"fs":{"auth.log":"10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 FAIL admin\n10.0.0.7 FAIL leo\n10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}],
    ["e","Count the repeats","sort puts equal lines together and uniq -c counts them. That shows how many times each IP appears.","cut -d' ' -f1 auth.log | sort | uniq -c",{"fs":{"auth.log":"10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 FAIL admin\n10.0.0.7 FAIL leo\n10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}],
    ["p","Without sorting first","uniq only groups equal lines that sit next to each other. That is why it almost always comes after sort.","printf \"a\\nb\\na\\n\" | uniq -c",["Three lines, each counted only once","a appears once, counted twice","An error because sort is missing"]],
    ["r","Who fails the most?","Show how many FAIL attempts each IP made, from most to least, in the uniq -c format.","cut -d' ' -f1 auth.log","grep FAIL auth.log | cut -d' ' -f1 | sort | uniq -c | sort -rn","      3 10.0.0.9\n      1 10.0.0.7\n",{"fs":{"auth.log":"10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 FAIL admin\n10.0.0.7 FAIL leo\n10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"},"casos":[{"fs":{"auth.log":"10.0.0.2 FAIL a\n10.0.0.3 FAIL b\n10.0.0.3 FAIL c\n"},"salida":"      2 10.0.0.3\n      1 10.0.0.2\n"}]}],
    ["r","Did they get in?","Print ALERT if 10.0.0.9 has any OK access in auth.log, and CLEAR if it does not.","echo CLEAR","if grep \"^10.0.0.9 OK\" auth.log > /dev/null; then\n  echo ALERT\nelse\n  echo CLEAR\nfi","ALERT\n",{"fs":{"auth.log":"10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 FAIL admin\n10.0.0.7 FAIL leo\n10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"},"requiere":["if"],"casos":[{"fs":{"auth.log":"10.0.0.2 FAIL a\n10.0.0.3 FAIL b\n10.0.0.3 FAIL c\n"},"salida":"CLEAR\n"}]}],
    ["s","Log hunting cheat sheet","Many failures in a row and then an OK from the same IP: that is what a successful brute-force attack looks like. To stop it, limit attempts and use two-factor login.","cut -d' ' -f1 auth.log\nsort | uniq -c\nsort -rn\ngrep \"^10.0.0.9 OK\" auth.log",{"fs":{"auth.log":"10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 FAIL admin\n10.0.0.7 FAIL leo\n10.0.0.9 FAIL root\n10.0.0.4 OK ana\n10.0.0.9 OK root\n"}}]
  ]]
];
const frases = [
  'Explore the target system before acting.',
  'Detect misconfigured access and privileges.',
  'Encode, decode and verify data like an analyst.',
  'Combine reconnaissance, permissions and obfuscation into a single report.',
  'Search a log for who is trying to get in and whether they managed it.'
];
function temaBashCiber(titulo, pasos, indice) {
  const proyecto = indice === 3;
  const necesita = proyecto ? 'All of the previous topics.' :
    indice === 0 ? 'No previous step.' : datos[indice - 1][0] + '.';
  return { titulo, frase: frases[indice], necesita, proyecto, pasos: pasos.map(ficha) };
}
const temas = datos.map(([titulo, pasos], indice) => temaBashCiber(titulo, pasos, indice));
if (typeof module !== 'undefined') module.exports = temas;
else CR.Idioma.registrar('en', 'bashciber', temas);
})(globalThis.CR);
