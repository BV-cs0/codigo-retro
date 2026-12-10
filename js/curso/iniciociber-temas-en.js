(function (CR) {
'use strict';
// Versión en inglés de iniciociber-temas.js: mismos pasos, en el mismo orden.
const tipos = { e: 'explica', p: 'predice', r: 'reto', s: 'resumen' };
function ficha([tipo, titulo, texto, codigo, dato, salida, extra]) {
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo, idioma: 'en' };
  if (tipo === 'r') {
    const { pista, ...datosReto } = extra;
    Object.assign(paso, datosReto, { solucion: dato, salidaEsperada: salida, objetivo: texto, pistas: [pista] });
  } else if (tipo === 'p') {
    const posicion = (titulo.length % 3);
    const opciones = dato.slice();
    [opciones[0], opciones[posicion]] = [opciones[posicion], opciones[0]];
    Object.assign(paso, { pregunta: 'What will come out when you run this?', opciones, correcta: posicion, explicacion: texto }, salida);
  } else Object.assign(paso, dato);
  return paso;
}

const machine = { fs: {
  'welcome.txt': 'Welcome. On this machine you do everything by typing commands.\n',
  '.key': 'sunflower-42\n',
  'documents/tasks.txt': '1. Check who has logged in\n2. Change the wifi password\n'
} };
const access = '08:01 OK ana 10.7.0.12\n08:14 FAIL root 203.0.113.9\n08:15 FAIL root 203.0.113.9\n08:16 FAIL admin 203.0.113.9\n08:30 OK luis 10.7.0.20\n08:41 FAIL ana 10.7.0.12\n08:55 OK admin 203.0.113.9\n';
const logs = { fs: { 'access.log': access, 'web/errors.log': 'page not found\n', 'web/index.html': '<h1>Beacon</h1>\n', 'backups/backup.log': 'backup done\n' } };
const users = { fs: { '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nwww-data:x:33:33:www-data:/var/www:/usr/sbin/nologin\napprentice:x:1000:1000:apprentice:/home/apprentice:/bin/bash\nana:x:1001:1001:ana:/home/ana:/bin/bash\n' } };
const permissions = { fs: { 'passwords.txt': 'wifi=sunflower-42\n', 'hello.sh': '#!/bin/bash\necho "Access granted"\n' } };
const processes = { procesos: [{ pid: 418, user: 'apprentice', cpu: 0.1, mem: 0.3, command: 'bash' }, { pid: 733, user: 'apprentice', cpu: 97.0, mem: 4.2, command: './miner' }] };
const net = { red: true };
const ports = { fs: { 'ports.txt': '21 FTP move files\n22 SSH control a machine remotely\n23 Telnet like SSH but not encrypted\n53 DNS turn names into addresses\n80 HTTP unencrypted web\n443 HTTPS encrypted web\n445 SMB share files on Windows\n3389 RDP Windows remote desktop\n' } };
const nmapReport = { fs: { 'nmap.txt': '$ nmap -sV 10.7.0.12\nNmap scan report for buoy (10.7.0.12)\n\nPORT     STATE    SERVICE  VERSION\n22/tcp   open     ssh      OpenSSH 9.6\n23/tcp   closed   telnet\n80/tcp   open     http     Apache 2.4.49\n3306/tcp filtered mysql\n' } };
const capture = { fs: { 'capture.txt': 'N  FROM       TO         TYPE  CONTENT\n1  10.7.0.20  10.7.0.12  TCP   SYN\n2  10.7.0.12  10.7.0.20  TCP   SYN, ACK\n3  10.7.0.20  10.7.0.12  TCP   ACK\n4  10.7.0.20  10.7.0.12  HTTP  POST /login user=ana&password=cat123\n5  10.7.0.12  10.7.0.20  HTTP  200 OK\n' } };
const john = { fs: { 'john.txt': '$ john --wordlist=words.txt hashes.txt\n123456     (luis)\nsunflower  (ana)\n2 passwords cracked in 1 second\n1 not cracked: the one from marta, which is very long\n' } };
const request = { fs: { 'request.txt': 'POST /buy HTTP/1.1\nHost: shop.local\nCookie: session=a91f3c\n\nproduct=torch&quantity=1&price=25\n' } };
const permission = { fs: { 'permission.txt': 'PERMISSION TO TEST - Beacon Company\nbuoy      YES\nradio     YES\nrelay     NO\nbeacon7   NO\n' } };
const phases = { fs: { 'phases.txt': '1. Plan      agree on the permission and the limits\n2. Recon     gather information\n3. Analyse   see which services and flaws there are\n4. Exploit   prove that the flaw is real\n5. Report    explain the flaw and how to fix it\n' } };

const datos = [
  ['The terminal', [
    ['e', 'Your first command', 'Cybersecurity is about protecting computers and the information they keep. Almost everything is done in the terminal: you type a command and the machine answers. `whoami` asks “which user am I?”. Press ▶ Run and look at the console.', 'whoami', {}],
    ['e', 'Where am I?', '`pwd` tells you which folder you are in and `ls` shows what is inside. It is the first thing you type when you land on an unknown machine.', 'pwd\nls', machine],
    ['e', 'Go in and read', '`cd` goes into a folder and `cat` shows what is written in a file.', 'cd documents\nls\ncat tasks.txt', machine],
    ['e', 'Hidden files', 'Files whose name starts with a dot do not show up with `ls`. With `ls -a` they do. A lot of sensitive information is kept there, so always look.', 'ls -a', machine],
    ['e', 'Save what you find', '`>` saves into a file what would go to the console, wiping what it had. `>>` adds it at the end without deleting anything.', 'echo "Machine checked" > notes.txt\nwhoami >> notes.txt\ncat notes.txt', {}],
    ['p', 'One arrow or two', 'With “>” the file starts from scratch; with “>>” you add to the end. Here “>” is used both times.', 'echo one > list.txt\necho two > list.txt\ncat list.txt', ['Just “two”', '“one” and “two”', 'Just “one”'], {}],
    ['r', 'The hidden key', 'Someone saved a key in a hidden file in this folder. Find it and show the key in the console.', 'ls', 'cat .key', 'sunflower-42\n', { ...machine, casos: [{ fs: { '.key': 'tide-99\n' }, salida: 'tide-99\n' }], pista: 'With “ls -a” you will see the name of the hidden file. Then read it with cat, typing the dot too.' }],
    ['s', 'Terminal cheat sheet', 'With these commands you can already get around any Linux machine.', 'whoami               # who am I\npwd                  # where am I\nls -a                # what is here, hidden things too\ncd documents         # go into a folder\ncat tasks.txt        # read a file\necho hi > a.txt      # save, wiping what was there\necho hi >> a.txt     # add at the end', {}]
  ]],
  ['Looking for clues', [
    ['e', 'Logs', 'Computers write down what happens in files called logs. This one says who tried to get in: time, result, user and from which address.', 'cat access.log', logs],
    ['e', 'grep, your search tool', '`grep` shows only the lines containing the word you ask for. That way you get the failed attempts without reading everything.', 'grep FAIL access.log', logs],
    ['e', 'The pipe', 'The `|` symbol is called a pipe: it hands the result of one command to the next. `wc -l` counts lines, so this counts how many failures there were.', 'grep FAIL access.log | wc -l', logs],
    ['e', 'Who keeps trying?', 'You can chain several: `cut` keeps the fourth column (the address), `sort` puts them in order and `uniq -c` counts the repeated ones. The one that fails most is the suspect.', "grep FAIL access.log | cut -d' ' -f4 | sort | uniq -c", logs],
    ['e', 'Finding files', '`grep` searches inside files; `find` searches for the files themselves. The asterisk means “anything”: here, everything ending in .log.', 'find . -name "*.log"', logs],
    ['p', 'Count without showing', 'With -c, grep does not show the lines: it counts them. See how many of them mention root.', 'grep -c root access.log', ['2', 'Both lines in full', '7'], logs],
    ['r', 'Did they get in?', 'The address 203.0.113.9 failed many times. Show only the line where it managed to get in: the one with that address that says OK.', 'grep 203.0.113.9 access.log', 'grep 203.0.113.9 access.log | grep OK', '08:55 OK admin 203.0.113.9\n', { ...logs, casos: [{ fs: { 'access.log': '09:00 FAIL root 203.0.113.9\n09:02 OK ana 10.7.0.12\n09:05 OK root 203.0.113.9\n' }, salida: '09:05 OK root 203.0.113.9\n' }], pista: 'You already have the lines for that address. Pipe them into a second grep that looks for OK.' }],
    ['s', 'Search cheat sheet', 'Searching logs well is the daily job of whoever defends a network.', 'grep FAIL access.log      # lines with that word\ngrep -c FAIL access.log   # how many there are\ncommand | wc -l           # count lines\nsort | uniq -c            # count repeated ones\nfind . -name "*.log"      # find files', logs]
  ]],
  ['Users and permissions', [
    ['e', 'The users on the machine', 'On Linux the list of users is in /etc/passwd, one per line. The first one, root, is the administrator: it can do anything, and that is why attackers want it.', 'cat /etc/passwd', users],
    ['e', 'Who can do what', '`ls -l` shows the permissions at the start of each line: r is read, w is change and x is run. They appear three times: for the owner, for their group and for everyone else.', 'ls -l', permissions],
    ['e', 'Permission to start', 'hello.sh is a program, but without the x it cannot be run. `chmod +x` adds it and `./` starts it.', 'chmod +x hello.sh\n./hello.sh', permissions],
    ['e', 'Permissions as numbers', 'They can also be written as numbers: read is worth 4, change 2 and run 1, and you add them up. 640 means the owner reads and changes (6), their group only reads (4) and the rest get nothing (0).', 'chmod 640 passwords.txt\nls -l passwords.txt', permissions],
    ['p', 'Without the x', 'This program does not have permission to run yet, and nobody has given it.', './hello.sh', ['An error: “Permission denied”', 'It prints “Access granted”', 'Nothing happens'], permissions],
    ['e', 'What is running', '`ps aux` lists the programs that are running. The %CPU column says how much processor each one uses: an unknown one hogging it all is very suspicious.', 'ps aux', processes],
    ['r', 'Lock the drawer', 'Anyone can read passwords.txt. Change its permissions so only the owner can read and change it, and check it with ls -l passwords.txt.', 'ls -l passwords.txt', 'chmod 600 passwords.txt\nls -l passwords.txt', '-rw------- 1 apprentice apprentice 18 Nov 16 03:14 passwords.txt\n', { ...permissions, pista: 'Read is worth 4 and change is worth 2: add them for the owner. The group and everyone else stay at 0. You set it with chmod and those three numbers.' }],
    ['s', 'Permissions cheat sheet', 'Golden rule: every file gets just the permissions it needs, and not one more.', 'cat /etc/passwd           # users on the machine\nls -l                     # see permissions\nchmod +x program.sh       # allow running it\nchmod 600 passwords.txt   # owner only\n./program.sh              # run\nps aux                    # running programs', {}]
  ]],
  ['Networks and ports', [
    ['e', 'Your address', 'Every machine on a network has an IP address, like every house has a number. `ip addr` shows yours: it is the inet line under eth0. 127.0.0.1 is you talking to yourself.', 'ip addr', net],
    ['e', 'Names instead of numbers', 'Numbers are hard to remember, so machines have names. The /etc/hosts file says which address is which. On the internet, DNS does that job.', 'cat /etc/hosts', net],
    ['e', 'Are you there?', '`ping` calls another machine and waits for an answer; with -c 2 it calls twice. A ttl=64 in the reply usually means Linux, and 128 means Windows.', 'ping -c 2 buoy', net],
    ['e', 'Ports', 'A machine has thousands of numbered doors, called ports, and each service answers at its own. These are the ones worth knowing.', 'cat ports.txt', ports],
    ['e', 'Asking for a web page', '`curl` requests a web page from the terminal. With -I it brings only the header: 200 OK means everything went well and 404 means the page does not exist.', 'curl http://buoy.local/status\ncurl -I http://buoy.local/status', net],
    ['p', 'The browser padlock', 'The padlock means the web page travels encrypted, with HTTPS. Each service has its own port.', 'grep HTTPS ports.txt', ['443', '80', '22'], { ...ports, pregunta: 'Which port number will come out?' }],
    ['r', 'Just your address', 'ip addr shows lots of things. Show only the line with your address on this network, the one containing 10.7.', 'ip addr', 'ip addr | grep 10.7', '    inet 10.7.0.1/24 brd 10.7.0.255 scope global eth0\n', { ...net, pista: 'Pipe what ip addr prints into grep, and search for 10.7.' }],
    ['s', 'Network cheat sheet', 'Before you can protect a network you need to know what is on it.', 'ip addr                          # my address\ncat /etc/hosts                   # names and addresses\nping -c 2 buoy                   # does it answer?\ncurl http://buoy.local/status    # request a page\n\n22 SSH · 53 DNS · 80 HTTP · 443 HTTPS', {}]
  ]],
  ['Tools of the trade', [
    ['e', 'nmap: open doors', 'Cybersecurity has programs made for the job. `nmap` is usually the first: it asks a machine which ports are open and what is behind them. The game scans nothing for real: here you read a report like the ones nmap produces.', 'cat nmap.txt', nmapReport],
    ['r', 'Only what is open', 'From the nmap report, show only the lines for the open ports: the ones that say open.', 'cat nmap.txt', 'grep open nmap.txt', '22/tcp   open     ssh      OpenSSH 9.6\n80/tcp   open     http     Apache 2.4.49\n', { ...nmapReport, casos: [{ fs: { 'nmap.txt': 'PORT     STATE    SERVICE\n21/tcp   open     ftp\n25/tcp   closed   smtp\n' }, salida: '21/tcp   open     ftp\n' }], pista: 'grep keeps the lines containing a word. Here the word is open.' }],
    ['e', 'Wireshark: listening in', '`Wireshark` captures what travels across a network. The first three lines are the handshake that starts a TCP connection. Look at line 4: the page is not encrypted (HTTP), so the password can be read as it is.', 'cat capture.txt', capture],
    ['p', 'What a snoop sees', 'We look for the form being sent and cut at the = sign. The page is not encrypted, so everything travels in plain sight.', 'grep POST capture.txt | cut -d= -f3', ['The password: cat123', 'Nothing, because it is encrypted', 'The user name: ana'], capture],
    ['e', 'A password fingerprint', 'A well built site does not store your password but its fingerprint (hash): a code made from it that cannot be undone. `sha256sum` calculates one. Change a single letter and the hash is completely different.', 'echo sunflower | sha256sum\necho Sunflower | sha256sum', {}],
    ['e', 'John: guessing passwords', 'If someone steals the hashes, `John the Ripper` or `Hashcat` try millions of words until one gives the same hash. Short, common ones fall quickly: use long passwords, a different one on each site.', 'cat john.txt', john],
    ['e', 'Burp Suite: what the browser sends', '`Burp Suite` sits between your browser and the site, and lets you read and change every request before it arrives. Here the price comes from the browser: if the site does not check it, someone could change it.', 'cat request.txt', request],
    ['s', 'Your toolbox', 'They all have a free version and come with Kali Linux, the system used for auditing.', 'nmap: see open ports\nWireshark: capture traffic\nBurp Suite: inspect a website\nJohn and Hashcat: try passwords\nGobuster: find hidden pages\nHydra: try logins\nMetasploit: test known flaws', {}]
  ]],
  ['Your path', [
    ['e', 'Permission first', 'All of this is only for your own machines or with written permission. Testing someone else’s machine is a crime, even if you break nothing. The permission says what you may touch and what you may not.', 'cat permission.txt', permission],
    ['e', 'The five phases', 'A security test (pentest) follows an order and ends with a report: finding a flaw is not much use if you do not explain how to fix it.', 'cat phases.txt', phases],
    ['p', 'What may I test?', 'Only the machines marked YES are covered by the permission. The rest are off limits, even if they are on the same network.', 'grep -c YES permission.txt', ['2', '4', '1'], { ...permission, pregunta: 'How many machines could you test?' }],
    ['s', 'Where to go next', 'You have the basics. To practise legally, use sites built for it or set up your own lab.', 'PRACTISE WITH PERMISSION\nOverTheWire: the terminal\nTryHackMe: beginner paths\npicoCTF: short challenges\nHack The Box: harder\n\nYOUR LAB\nVirtualBox + Kali Linux\n+ Metasploitable, no internet\n\nIN THIS GAME\nOperation Watchtower\nOffensive Networking\nSOC Defense', {}]
  ]]
];
const frases = [
  'Your first commands: get around a machine and read what it keeps.',
  'Find what matters among hundreds of lines.',
  'Who can read, change or run each thing.',
  'Addresses, ports and how machines talk.',
  'What nmap, Wireshark, John and Burp Suite are for.',
  'What you may do, what you may not and how to keep learning.'
];
const temas = datos.map(([titulo, pasos], indice) => ({
  titulo, frase: frases[indice], necesita: indice ? datos[indice - 1][0] + '.' : 'Nothing: start here.',
  proyecto: false, pasos: pasos.map(ficha)
}));
if (typeof module !== 'undefined') module.exports = temas;
else CR.Idioma.registrar('en', 'iniciociber', temas);
})(globalThis.CR);
