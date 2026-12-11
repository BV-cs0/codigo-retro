(function (CR) {
'use strict';
// Versión en inglés de linux-temas.js: mismos pasos, en el mismo orden.
const tipos = { e: 'explica', p: 'predice', r: 'reto', s: 'resumen' };
function ficha([tipo, titulo, texto, codigo, dato, salida, extra]) {
  const paso = { tipo: tipos[tipo], titulo, texto: [texto], codigo, sistema: true, idioma: 'en' };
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

const home = { fs: { 'notes.txt': 'Buy bread\nCall Ana\n', 'projects/ideas.txt': 'A blog about lighthouses\n',
  'projects/web/index.html': '<h1>Beacon</h1>\n', 'projects/web/style.css': 'h1 { color: gold; }\n' } };
const desk = { fs: { 'photo1.jpg': '', 'photo2.jpg': '', 'report.txt': 'November report\n',
  'list.txt': 'bread\nmilk\n', 'old/draft.txt': 'First draft\n' } };
const logbook = { fs: { 'logbook.txt': 'monday: arrived at the lighthouse\ntuesday: cleaned the lens\nwednesday: storm, no ships\n' +
  'thursday: a fishing ship arrived\nfriday: checked the radio\nsaturday: storm again\nsunday: rest\n' } };
const permissions = { fs: { 'passwords.txt': 'wifi=sunflower-42\n', 'hello.sh': '#!/bin/bash\necho "Hello from a script"\n',
  'backup.sh': { contenido: '#!/bin/bash\necho "Backup done"\n', permisos: 'rw-------' } } };
const miner = { procesos: [{ pid: 733, user: 'apprentice', cpu: 97.0, mem: 4.2, command: './miner' }] };
const withNginx = { sistema: { instalados: ['nginx'] } };
const net = { red: true };
const auth = '2024-11-16T05:00:01.000000+00:00 beacon7 sshd[2001]: Failed password for root from 198.51.100.7 port 40000 ssh2\n' +
  '2024-11-16T05:00:09.000000+00:00 beacon7 sshd[2003]: Accepted password for apprentice from 10.7.0.20 port 40002 ssh2\n';
const ufwTable = 'Status: active\n\nTo                         Action      From\n--                         ------      ----\n' +
  '22/tcp                     ALLOW       Anywhere\n80/tcp                     ALLOW       Anywhere\n' +
  '22/tcp (v6)                ALLOW       Anywhere (v6)\n80/tcp (v6)                ALLOW       Anywhere (v6)\n';
const page = '<h1>Lumen lighthouse</h1>\n<p>Open every single night.</p>\n';
const job = { fs: { 'job.txt': 'JOB: the lighthouse website\n1. Account for marta, who will look after the site\n' +
  '2. Install nginx and leave it running\n3. Publish the lighthouse page\n4. The web folder, for marta\n' +
  '5. Firewall: only SSH and the web\n6. Check the nginx journal\n' } };
const marta = [{ nombre: 'marta', grupos: ['www-data'] }];
const server = { fs: { ...job.fs, 'index.html': page }, sistema: { instalados: ['nginx'], usuarios: marta } };
const published = { fs: { ...job.fs, '/var/www/html/index.html': page }, sistema: { instalados: ['nginx'], usuarios: marta } };
const { web, otroDia: anotherDay } = typeof module !== 'undefined' ? require('../linux-registros') : CR.RegistrosLinux;

const datos = [
  ['What is Linux?', [
    ['e', 'Your first command', 'Linux is an operating system, like Windows or macOS. It runs most internet servers, Android phones and many routers. Here you work on a simulated Ubuntu: you type a command and the machine answers. `whoami` asks “which user am I?”. Press ▶ Run.', 'whoami', {}],
    ['e', 'The kernel', 'The heart of Linux is the kernel: the program that talks to the processor, the memory and the disks. `uname` says what the system is called and `uname -r`, which kernel version it has.', 'uname\nuname -r', {}],
    ['e', 'The distribution', 'Linux itself is only the kernel. A distribution bundles it with programs and tools: Ubuntu, Debian, Fedora, Linux Mint and Kali are distributions. The file /etc/os-release says which one this is.', 'cat /etc/os-release', {}],
    ['e', 'The prompt', 'On a real terminal, before each command you see something like `apprentice@beacon7:~$`. That is the prompt: your user, the machine name, the folder you are in (~ is your home folder) and $, meaning a normal user. If you see #, you are root, the administrator. These three commands print each part.', 'whoami\nhostname\npwd', {}],
    ['e', 'The manual', 'You do not need to memorize everything: `man` opens the manual of any command, with its options and examples. On a real Linux, you close the manual by pressing q.', 'man uname', {}],
    ['p', 'Just one line', '`grep` shows only the lines that contain what you look for: here, the one starting with PRETTY_NAME, the full name of the distribution.', 'grep PRETTY_NAME /etc/os-release', ['PRETTY_NAME="Ubuntu 24.04.1 LTS"', 'Ubuntu', 'The whole file'], {}],
    ['r', 'The machine card', 'Show the machine name and, below it, the kernel version.', 'whoami', 'hostname\nuname -r', 'beacon7\n6.8.0-49-generic\n', { pista: 'hostname gives the machine name, and uname with the -r option, the kernel version. Write each command on its own line.' }],
    ['s', 'Cheat sheet to begin', 'With these commands you already know which machine you are on and who you are on it.', 'whoami                   # which user I am\nhostname                 # machine name\npwd                      # which folder I am in\nuname -r                 # kernel version\ncat /etc/os-release      # which distribution\nman uname                # the manual of a command\n\napprentice@beacon7:~$    # user@machine:folder$\n                         # $ normal user · # root', {}]
  ]],
  ['The folder tree', [
    ['e', 'Everything starts at /', 'Linux has no C: or D:. Everything hangs from a single folder, the root, written /. `ls /` shows what is in it.', 'ls /', {}],
    ['e', 'A place for everything', 'Each folder has its job: /etc holds the configuration, /home the users\' folders, /var what changes (like the logs), /usr the programs, /tmp temporary things and /root is the administrator\'s folder. Look at what is in /etc.', 'ls /etc', {}],
    ['e', 'Your home folder', 'Each user has a folder inside /home. `cd` on its own takes you there from anywhere, just like `cd ~`.', 'cd /etc\npwd\ncd\npwd', {}],
    ['e', 'Absolute and relative paths', 'An absolute path starts with / and works from anywhere. A relative one starts from the folder you are in. These two commands read the same file.', 'cat /home/apprentice/projects/web/index.html\ncat projects/web/index.html', home],
    ['e', 'Going up with ..', 'Two dots (..) mean “the folder above”, and one (.), “this same one”. `cd ../..` goes up two levels.', 'cd projects/web\npwd\ncd ../..\npwd', home],
    ['p', 'Where do I end up?', 'From /var/log, `..` goes up to the folder that holds it: /var.', 'cd /var/log\ncd ..\npwd', ['/var', '/var/log', '/'], {}],
    ['r', 'The SSH configuration', 'SSH is the program for logging into a machine remotely, and its configuration lives in /etc/ssh. Go into that folder with cd and show with pwd where you are and with ls what it holds.', 'pwd', 'cd /etc/ssh\npwd\nls', '/etc/ssh\nsshd_config\n', { pista: 'First cd /etc/ssh. Then, on another line, pwd, and on the last one, ls.' }],
    ['s', 'Folder tree cheat sheet', 'Knowing where everything lives saves a lot of searching.', '/          the root: everything hangs from it\n/etc       configuration\n/home      users\' folders\n/root      administrator\'s folder\n/var/log   logs\n/usr/bin   programs\n/tmp       temporary files\n\ncd /etc    go to an absolute path\ncd ..      go up one level\ncd         back to your home (~)', {}]
  ]],
  ['Files and folders', [
    ['e', 'Making folders', '`mkdir` makes a folder. With -p it also makes the ones in between if they do not exist. `find` shows everything inside.', 'mkdir photos\nmkdir -p work/2024/reports\nfind work', {}],
    ['e', 'Making files', '`touch` makes an empty file, and `echo` with > writes some text into a file. `ls -l` shows the size of each one in bytes.', 'touch empty.txt\necho "Hello, Linux" > hello.txt\nls -l', {}],
    ['e', 'Copying', '`cp` copies a file. To copy a folder with everything inside it you need -r.', 'cp list.txt list-copy.txt\ncp -r old old-copy\nls', desk],
    ['e', 'Moving and renaming', '`mv` moves a file to another folder. If the target is a new name, it renames it.', 'mv report.txt old/\nmv list.txt shopping.txt\nls\nls old', desk],
    ['e', 'Deleting', '`rm` deletes a file and `rm -r`, a folder with everything in it. Careful: the terminal has no recycle bin and what you delete does not come back.', 'rm photo1.jpg\nrm -r old\nls', desk],
    ['e', 'Wildcards', 'The asterisk means “anything”: `*.jpg` is every file ending in .jpg.', 'ls *.jpg\nls *.txt', desk],
    ['p', 'Moving is renaming', 'mv does not copy: the file changes its name and the old one is gone.', 'touch old.txt\nmv old.txt new.txt\nls', ['new.txt', 'new.txt and old.txt', 'old.txt'], {}],
    ['r', 'Tidy up the desk', 'Make a folder called photos, move every .jpg file into it and show what is in photos.', 'ls', 'mkdir photos\nmv *.jpg photos\nls photos', 'photo1.jpg\nphoto2.jpg\n', { ...desk, archivos: { 'photo1.jpg': { existe: false } }, casos: [{ fs: { 'beach.jpg': '', 'note.txt': 'tomorrow\n' }, salida: 'beach.jpg\n' }], pista: 'mkdir photos makes the folder. Then mv *.jpg photos moves all the photos at once. Finish with ls photos.' }],
    ['s', 'Files cheat sheet', 'Make, copy, move and delete: what you do most in a terminal.', 'mkdir photos             # make a folder\nmkdir -p a/b/c           # with the ones in between\ntouch note.txt           # make an empty file\necho hi > note.txt       # write into a file\ncp a.txt b.txt           # copy\ncp -r folder copy        # copy a folder\nmv a.txt photos/         # move\nmv a.txt b.txt           # rename\nrm a.txt                 # delete (no recycle bin)\nrm -r folder             # delete a whole folder\nls *.jpg                 # * means “anything”', {}]
  ]],
  ['Reading and searching', [
    ['e', 'The start and the end', '`cat` shows a whole file. For a long one it is better to see just the start with `head` or the end with `tail`; with -n you choose how many lines.', 'head -n 3 logbook.txt\necho ---\ntail -n 2 logbook.txt', logbook],
    ['e', 'Counting', '`wc -l` counts the lines of a file. Without -l it also counts the words and the bytes.', 'wc -l logbook.txt\nwc logbook.txt', logbook],
    ['e', 'Searching with grep', '`grep` shows only the lines that contain a word. With -n it also says which line each one is on.', 'grep storm logbook.txt\ngrep -n ship logbook.txt', logbook],
    ['e', 'Inverted and counted', '`grep -v` does the opposite: it shows the lines that do not contain the word. `grep -c` does not show them: it counts them. And with -i capital letters do not matter.', 'grep -v storm logbook.txt\ngrep -c storm logbook.txt\ngrep -i MONDAY logbook.txt', logbook],
    ['e', 'The pipe', 'The `|` symbol passes what comes out of one command to the next. That is how small commands join up to do big things.', 'cat /etc/passwd | wc -l\ngrep ship logbook.txt | wc -l', logbook],
    ['e', 'Columns with cut', 'Many Linux files separate their data with colons. `cut -d: -f1` cuts at the colons and keeps the first column: here, the account names.', 'cut -d: -f1 /etc/passwd', {}],
    ['p', 'Capital letters', 'grep tells capitals apart: “Storm” is not “storm”. Without -i it finds nothing, and wc -l counts zero lines.', 'grep Storm logbook.txt | wc -l', ['0', '2', 'An error'], logbook],
    ['r', 'Accounts with Bash', 'In /etc/passwd, the last column says which shell each account uses. Show only the names of the accounts that use /bin/bash.', 'cat /etc/passwd', 'grep /bin/bash /etc/passwd | cut -d: -f1', 'root\napprentice\n', { casos: [{ fs: { '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\nana:x:1001:1001::/home/ana:/bin/sh\nluis:x:1002:1002::/home/luis:/bin/bash\n' }, salida: 'root\nluis\n' }], pista: 'First grep /bin/bash /etc/passwd to keep those lines. Then pipe them into cut -d: -f1.' }],
    ['s', 'Reading cheat sheet', 'With this you find what you need in files thousands of lines long.', 'head -n 3 a.txt          # the first 3 lines\ntail -n 3 a.txt          # the last 3\nwc -l a.txt              # count lines\ngrep word a.txt          # lines with that word\ngrep -i / -v / -c / -n   # ignore case / inverted / count / line number\ncommand | other          # pipe: pass the result on\ncut -d: -f1 a.txt        # first column, split by :', {}]
  ]],
  ['Users and groups', [
    ['e', 'Your identity', 'To Linux you are a number: your UID. `id` shows it with your main group and the other groups you belong to.', 'id', {}],
    ['e', 'Groups', 'A group brings accounts together to give them permissions at once. Being in sudo lets you administer the machine, and being in adm, read the logs. `groups` lists an account\'s groups.', 'groups\ngroups root', {}],
    ['e', 'Inside /etc/passwd', 'Each account is a line of /etc/passwd with seven fields split by colons: name, x (the password is kept elsewhere), UID, group number, description, home folder and shell.', 'grep apprentice /etc/passwd', {}],
    ['e', 'Accounts that are not people', 'Not every account belongs to a person: www-data is the web server\'s and syslog, the logs\'. Their shell is nologin, so nobody can log in with them. People usually have a UID of 1000 or more.', 'grep nologin /etc/passwd', {}],
    ['e', '/etc/group', 'Groups live in /etc/group: name, x, number and, at the end, the accounts that belong to it.', 'grep -E "^(sudo|adm):" /etc/group', {}],
    ['e', 'Passwords, kept apart', 'Passwords are not stored as they are but as their fingerprint (hash), and in /etc/shadow, which only root can read. Look at its permissions: the owner is root and the group, shadow.', 'ls -l /etc/shadow', {}],
    ['p', 'Reading /etc/shadow', 'You are not root and not in the shadow group, so you get the last part of the permissions: ---, nothing.', 'cat /etc/shadow', ['An error: “Permission denied”', 'The password fingerprints', 'Nothing'], {}],
    ['r', 'How many accounts?', 'Count how many accounts this system has: one per line of /etc/passwd. Only the number must come out.', 'cat /etc/passwd', 'cat /etc/passwd | wc -l', '5\n', { casos: [{ fs: { '/etc/passwd': 'root:x:0:0:root:/root:/bin/bash\napprentice:x:1000:1000::/home/apprentice:/bin/bash\n' }, salida: '2\n' }], pista: 'wc -l counts lines, but if you give it the file it also prints its name. Pipe it in instead: cat /etc/passwd | wc -l.' }],
    ['s', 'Users cheat sheet', 'Everything that happens on Linux is done by some account.', 'id                  # my UID and my groups\ngroups ana          # an account\'s groups\n/etc/passwd         # accounts: name:x:UID:GID:description:home:shell\n/etc/group          # groups and their members\n/etc/shadow         # password fingerprints (root only)\nUID 0               # root, the administrator\nUID 1000 or more    # people', {}]
  ]],
  ['Permissions', [
    ['e', 'Reading permissions', '`ls -l` shows the permissions at the start of each line. The first character says what it is (- file, d folder) and then come three groups of three letters: r read, w change and x execute.', 'ls -l', permissions],
    ['e', 'Owner, group and others', 'The three groups of letters are for the owner, for the file\'s group and for everybody else. In -rw-r--r--, the owner reads and changes, and the rest only read. The two name columns say who the owner is and which the group is.', 'ls -l passwords.txt', permissions],
    ['e', 'chmod with letters', '`chmod` changes permissions. u is the owner, g the group, o the others and a everyone; + adds and - removes.', 'chmod go-r passwords.txt\nls -l passwords.txt\nchmod u+x hello.sh\nls -l hello.sh', permissions],
    ['e', 'chmod with numbers', 'Numbers work too: read is worth 4, change 2 and execute 1, and they add up. 640: the owner reads and changes (6), the group reads (4) and the others nothing (0). 755 is typical of a program and 600, of a private file.', 'chmod 640 passwords.txt\nls -l passwords.txt', permissions],
    ['e', 'Running a script', 'A script is a file full of commands. To start it, it needs the x, and you write ./ in front to say “the one right here”.', 'chmod +x hello.sh\n./hello.sh', permissions],
    ['e', 'Folder permissions', 'On a folder, r lets you see what is inside, w create and delete inside, and x go in. With 700 only the owner gets in.', 'mkdir private\nchmod 700 private\nls -l', {}],
    ['p', 'No x', 'hello.sh has rw-r--r--: nobody can run it until someone gives it the x.', './hello.sh', ['An error: “Permission denied”', 'Hello from a script', 'Nothing'], permissions],
    ['r', 'Get the backup ready', 'Only its owner can read backup.sh and nobody can run it. Give it the typical permissions of a program: the owner reads, changes and runs it, and the group and the others read and run it. Then check it with ls -l backup.sh.', 'ls -l backup.sh', 'chmod 755 backup.sh\nls -l backup.sh', '-rwxr-xr-x 1 apprentice apprentice 31 Nov 16 03:14 backup.sh\n', { ...permissions, pista: 'Owner: 4+2+1 = 7. Group and others: 4+1 = 5. It is chmod 755 backup.sh.' }],
    ['s', 'Permissions cheat sheet', 'Golden rule: every file with just the permissions it needs and not one more.', '-rwxr-x---           # type · owner · group · others\nr = 4   w = 2   x = 1\nchmod 755 prog.sh    # rwxr-xr-x, a program\nchmod 600 secrets    # rw-------, private\nchmod 700 folder     # only the owner gets in\nchmod u+x prog.sh    # give x to the owner\nchmod go-r secrets   # take read from group and others\n./prog.sh            # run the one in this folder', {}]
  ]],
  ['sudo and administration', [
    ['e', 'Asking with sudo', 'root can do anything, so nobody works as root. You put `sudo` in front of a command and only that command runs as root. On a real Ubuntu, sudo asks for your password; here it is not needed.', 'sudo head -n 2 /etc/shadow', {}],
    ['e', 'Can I use sudo?', '`sudo -l` says what you can do with sudo: (ALL : ALL) ALL means “everything”. You can because you are in the sudo group.', 'sudo -l\ngroups', {}],
    ['e', 'Making an account', '`useradd` makes an account. With -m it gets its folder in /home and with -s you choose its shell. If you do not, Ubuntu gives it /bin/sh, much poorer than bash.', 'sudo useradd -m -s /bin/bash ana\ntail -n 1 /etc/passwd\nls /home', {}],
    ['e', 'Its password', '`passwd` changes passwords, and with sudo you can set one for another account. Press ▶ Run and type the same password twice: it does not show while you type.', 'sudo useradd -m -s /bin/bash ana\necho "New password for ana:"\nsudo passwd ana', {}],
    ['e', 'Adding to a group', '`usermod -aG` puts an account into a group. The -a matters: without it, the account leaves all its other groups.', 'sudo useradd -m ana\nsudo usermod -aG sudo ana\ngroups ana', {}],
    ['e', 'Changing the owner', '`chown` changes the owner of a file, and with user:group its group too. Only root can give files away, so it goes with sudo.', 'echo "secret plan" > plan.txt\nsudo useradd -m ana\nsudo chown ana:ana plan.txt\nls -l plan.txt', {}],
    ['p', 'Only that command', 'sudo only applies to the command right after it; the next one is yours again.', 'sudo whoami\nwhoami', ['root and then apprentice', 'root twice', 'apprentice twice'], {}],
    ['r', 'An account for Ana', 'Make the account ana with its folder in /home and bash as its shell, put it in the sudo group and show its groups with groups ana.', 'sudo useradd ana', 'sudo useradd -m -s /bin/bash ana\nsudo usermod -aG sudo ana\ngroups ana', 'ana : ana sudo\n', { archivos: { '/etc/passwd': { contiene: 'ana:x:1001:1001::/home/ana:/bin/bash' }, '/home/ana/.bashrc': {} }, pista: 'useradd with -m (folder) and -s /bin/bash (shell). Then usermod -aG sudo ana. All of it with sudo in front.' }],
    ['s', 'Administration cheat sheet', 'With sudo, every administrator command gets written down.', 'sudo command                   # one command as root\nsudo -l                        # what I can do with sudo\nsudo useradd -m -s /bin/bash ana\nsudo passwd ana                # set its password\nsudo usermod -aG sudo ana      # put it in a group\nsudo userdel -r ana            # delete it with its folder\nsudo groupadd team             # make a group\nsudo chown ana:team a.txt      # change owner and group', {}]
  ]],
  ['Installing programs', [
    ['e', 'Packages', 'On Linux, programs come in packages, downloaded from stores called repositories. `apt` is the package manager of Ubuntu and Debian. Look at the ones you already have (a real Ubuntu lists hundreds).', 'apt list --installed', {}],
    ['e', 'Refreshing the list', 'Before installing you download the up-to-date package list with `sudo apt update`. It installs nothing: it only asks what is new.', 'sudo apt update', {}],
    ['e', 'Searching for a program', '`apt search` looks in the name and the description of the packages. Searching needs no sudo.', 'apt search tree', {}],
    ['e', 'Installing', 'tree is not installed yet: if you type it, Ubuntu answers “Command \'tree\' not found”. `sudo apt install` installs it, and from then on you can use it.', 'sudo apt install tree\ntree projects', home],
    ['p', 'A program not installed', 'Ubuntu tells you the program is missing and which package brings it.', 'cowsay hello', ['“Command \'cowsay\' not found” and how to install it', 'A cow saying hello', 'Nothing'], {}],
    ['e', 'No questions', 'Sometimes apt asks “Do you want to continue? [Y/n]”. With -y it answers yes in advance, very handy in scripts.', 'sudo apt install -y cowsay\ncowsay I can install programs now!', {}],
    ['e', 'Removing a program', '`sudo apt remove` uninstalls a package. After that, the program is gone again.', 'sudo apt install tree\nsudo apt remove -y tree\napt list --installed', {}],
    ['r', 'Install and use', 'Install the tree program and use it to show the tree of the projects folder.', 'tree projects', 'sudo apt install tree\ntree projects', 'projects\n├── ideas.txt\n└── web\n    ├── index.html\n    └── style.css\n\n1 directory, 3 files\n', { ...home, comparar: 'final', estado: { paquetes: { tree: true } }, pista: 'First, sudo apt install tree. On the next line, tree projects.' }],
    ['s', 'apt cheat sheet', 'This is how almost everything gets installed on Ubuntu and Debian.', 'sudo apt update            # refresh the list\nsudo apt upgrade           # update what is installed\napt search word            # search\napt show tree              # look at a package\nsudo apt install tree      # install\nsudo apt install -y tree   # without asking\nsudo apt remove tree       # remove\napt list --installed       # what I have', {}]
  ]],
  ['Processes and services', [
    ['e', 'Processes', 'Every running program is a process, with its number (PID) and its owner. `ps aux` lists them all. PID 1 is the first to start and it starts all the others.', 'ps aux', miner],
    ['e', 'Finding one', '`pgrep -l` looks for processes by name and gives their PID.', 'pgrep -l cron\npgrep -l sshd', {}],
    ['e', 'Stopping a process', 'Someone left ./miner running, and it eats almost all the processor. `kill` with its PID asks it to finish.', 'kill 733\nps aux', miner],
    ['e', 'Services', 'A service is a program that works on its own, in the background, like the SSH one. `systemd` watches over them and `systemctl status` says how they are: active (running) means it works.', 'systemctl status ssh', {}],
    ['e', 'Stop and start', 'stop stops a service and start starts it. They change the system, so they go with sudo. `is-active` answers in one word.', 'sudo systemctl stop cron\nsystemctl is-active cron\nsudo systemctl start cron\nsystemctl is-active cron', {}],
    ['e', 'Starting at boot', 'enable makes a service start on its own every time the machine boots, and disable prevents it. It is not the same as start: start runs it now; enable, on the next boots.', 'sudo systemctl disable nginx\nsystemctl is-enabled nginx\nsudo systemctl enable nginx\nsystemctl is-enabled nginx', withNginx],
    ['p', 'Killing the service', 'If you kill the main process of a service, systemd marks it as crashed: failed.', 'sudo kill 612\nsystemctl is-active ssh', ['failed', 'active', 'inactive'], {}],
    ['r', 'The web server, running', 'The nginx web server is stopped and does not start at boot. Start it, make it start on its own every time and show that it is active with systemctl is-active nginx.', 'systemctl status nginx', 'sudo systemctl start nginx\nsudo systemctl enable nginx\nsystemctl is-active nginx', 'Created symlink /etc/systemd/system/multi-user.target.wants/nginx.service → /usr/lib/systemd/system/nginx.service.\nactive\n', { sistema: { instalados: ['nginx'], servicios: { nginx: { activo: false, habilitado: false } } }, estado: { servicios: { nginx: ['active', 'enabled'] } }, pista: 'sudo systemctl start nginx starts it and sudo systemctl enable nginx gets it ready for the next boots. Finish with systemctl is-active nginx.' }],
    ['s', 'Processes cheat sheet', 'Knowing what is running is half of understanding a system.', 'ps aux                          # every process\npgrep -l cron                   # find one by name\nkill 733                        # ask it to finish\nsystemctl status ssh            # state of a service\nsudo systemctl start nginx      # start\nsudo systemctl stop nginx       # stop\nsudo systemctl restart nginx    # restart\nsudo systemctl enable nginx     # start at boot', {}]
  ]],
  ['Logs', [
    ['e', 'The logs folder', 'Linux writes down what happens in logs, inside /var/log. Look at the permissions: the owner is syslog and the group, adm. You are in adm, so you can read them without sudo.', 'ls -l /var/log', {}],
    ['e', 'auth.log: who gets in', 'auth.log keeps the logins to the machine and every use of sudo. Each line has the date and time, the machine, the program with its PID and the message.', 'cat /var/log/auth.log', {}],
    ['e', 'Failed attempts', 'Every wrong password over SSH leaves a “Failed password” line. Many in a row from the same address are someone trying passwords to see if one works: a brute-force attack.', 'grep "Failed password" /var/log/auth.log', {}],
    ['e', 'Did anyone get in?', '“Accepted” is a login that worked. It is worth checking that each one is someone you know, from an address you know.', 'grep Accepted /var/log/auth.log', {}],
    ['e', 'The systemd journal', '`journalctl` reads the systemd journal, which gathers the logs of every service. With -u you choose a service and with -n, how many of the last lines to see.', 'journalctl -u ssh -n 4', {}],
    ['e', 'What happens now', 'Services also write down when they start and when they stop. If a service fails, the first thing is to read its journal.', 'sudo systemctl restart cron\njournalctl -u cron', {}],
    ['p', 'sudo leaves a trace', 'Every time you use sudo it is written in auth.log: who, from which folder and which command.', 'sudo whoami\ntail -n 1 /var/log/auth.log', ['root and a line with COMMAND=/usr/bin/whoami', 'root and nothing else', 'An error: you cannot read auth.log'], {}],
    ['r', 'Count the failures', 'Someone has tried to get in over SSH. Show how many times they got the password wrong according to /var/log/auth.log. Only the number must come out.', 'cat /var/log/auth.log', 'grep "Failed password" /var/log/auth.log | wc -l', '3\n', { casos: [{ fs: { '/var/log/auth.log': auth }, salida: '1\n' }], pista: 'grep "Failed password" /var/log/auth.log gets those lines. Pipe them into wc -l to count them (grep -c works too).' }],
    ['s', 'Logs cheat sheet', 'Logs tell you what happened: learn to read them and you will know what goes on in the machine.', '/var/log/auth.log                 # logins and sudo\n/var/log/syslog                   # the rest of the system\ngrep "Failed password" auth.log   # wrong passwords\ngrep Accepted auth.log            # logins that worked\njournalctl -u ssh                 # journal of a service\njournalctl -n 20                  # the last 20 lines\ntail -n 5 file                    # the end of a log', {}]
  ]],
  ['Logs in depth', [
    ['e', 'The nginx logs', 'Every program can keep its own logs. nginx, the web server, keeps its logs in /var/log/nginx: access.log records every visit and error.log, whatever goes wrong.', 'ls -l /var/log/nginx', web],
    ['e', 'One line per visit', 'Each line of access.log is a request: the IP of the visitor, the date, what they asked for (in quotes), the response code, the bytes sent and, at the end, the program they asked with, the user agent. 200 means “all good” and 404, “does not exist”.', 'head -n 2 /var/log/nginx/access.log', web],
    ['e', 'Just the addresses', '`cut` splits each line on a separator and keeps one piece. With -d " " it splits on spaces, and -f 1 keeps the first field: the IP.', 'cut -d " " -f 1 /var/log/nginx/access.log', web],
    ['e', 'Who visits most', 'This pipeline is the most used recipe for analysing logs: `sort` puts repeated lines together, `uniq -c` counts how many there are of each and `sort -rn` sorts from most to fewest.', 'cut -d " " -f 1 /var/log/nginx/access.log | sort | uniq -c | sort -rn', web],
    ['e', 'What does not exist', 'Asking for /favicon.ico and getting a 404 is normal: browsers look for the site icon on their own. But nobody asks for /.env, /.git/config or /wp-login.php by chance: it is a scanner looking for forgotten files. The quote before the 404 makes grep find only the response code.', 'grep \'" 404 \' /var/log/nginx/access.log', web],
    ['p', 'The tool’s fingerprint', 'Many tools introduce themselves in the user agent, and Nikto, a web scanner, signs every request with its name. A careful attacker changes it, so do not rely on that alone.', 'grep -c Nikto /var/log/nginx/access.log', ['8', '1', '0'], web],
    ['e', 'What went wrong', 'error.log records every failure while serving a request: the time, the file nginx looked for and who asked for it. If a website gives errors, it is the first place to look.', 'tail -n 2 /var/log/nginx/error.log', web],
    ['e', 'What was installed', '/var/log/dpkg.log keeps every package that is installed (install), updated (upgrade) or removed (remove), with its date. If something shows up that nobody installed, such as an attack tool, be suspicious.', 'grep " install " /var/log/dpkg.log', web],
    ['e', 'Connecting the dots', 'The same IP that scanned the website at 02:31 tried SSH passwords at 02:40. A single clue says little; crossing different logs tells the whole story, and that is what a SOC analyst does.', 'grep 203.0.113.9 /var/log/auth.log', web],
    ['r', 'The scanner', 'Find out which IP asked for the most pages that do not exist. Show only the first line of the count: how many it asked for and which IP it is.', 'grep \'" 404 \' /var/log/nginx/access.log', 'grep \'" 404 \' /var/log/nginx/access.log | cut -d " " -f 1 | sort | uniq -c | sort -rn | head -n 1', '      6 203.0.113.9\n', { ...web, casos: [{ ...anotherDay, salida: '      3 198.51.100.23\n' }], pista: 'Take the IPs out of those lines with cut -d " " -f 1, count them with sort | uniq -c | sort -rn and keep the first one with head -n 1.' }],
    ['s', 'Logs in depth cheat sheet', 'With cut, sort, uniq and grep you can analyse any text log, whether it comes from a website, SSH or a firewall.', '/var/log/nginx/access.log     # visits to the website\n/var/log/nginx/error.log      # what went wrong\n/var/log/dpkg.log             # installed packages\ncut -d " " -f 1 file          # the first field\nsort | uniq -c | sort -rn     # count and sort\ngrep \'" 404 \' access.log       # pages that do not exist\ngrep -c Nikto access.log      # how many lines have it\nhead -n 1                     # just the first one', web]
  ]],
  ['Network and firewall', [
    ['e', 'Your address', 'Every machine on a network has an IP address. `ip addr` shows yours: the eth0 one is the network one, and 127.0.0.1 is you talking to yourself (localhost).', 'ip addr', net],
    ['e', 'Names and addresses', '/etc/hosts says which address each name has without asking anyone. On the internet, DNS does that job.', 'cat /etc/hosts', net],
    ['e', 'Are you there?', '`ping` calls another machine and waits for an answer. With -c 2 it does it twice; without -c it goes on until you stop it.', 'ping -c 2 buoy', net],
    ['e', 'Listening ports', 'Each network service waits on a port: SSH on 22 and the web on 80. `ss -tuln` shows the ones waiting for connections (LISTEN). 0.0.0.0 means “from any address”.', 'ss -tuln', withNginx],
    ['e', 'Who is listening?', 'With -p, ss says which program holds each port open, but only if you use sudo.', 'sudo ss -tlnp', withNginx],
    ['e', 'The firewall', 'A firewall decides which connections may come in. On Ubuntu you manage it with `ufw` and it starts switched off. Once on, everything coming in is blocked except what you allow.', 'sudo ufw status', {}],
    ['p', 'Rules while off', 'Rules are saved, but they do nothing until you switch the firewall on with ufw enable.', 'sudo ufw allow 22/tcp\nsudo ufw status', ['“Rules updated” and then “Status: inactive”', 'The 22/tcp ALLOW rule in a table', 'An error'], {}],
    ['r', 'Only SSH and the web', 'Let SSH (22/tcp) and the web (80/tcp) through, switch the firewall on with sudo ufw --force enable (--force skips the question) and show its status.', 'sudo ufw status', 'sudo ufw allow 22/tcp\nsudo ufw allow 80/tcp\nsudo ufw --force enable\nsudo ufw status', ufwTable, { comparar: 'final', estado: { ufw: { activo: true, reglas: ['22/tcp ALLOW', '80/tcp ALLOW'] } }, pista: 'First the two rules with sudo ufw allow. Open SSH before switching it on: on a real server you would lock yourself out otherwise. Finish with sudo ufw status.' }],
    ['s', 'Network cheat sheet', 'Every open port is a door: leave open only the ones you use.', 'ip addr                    # my addresses\ncat /etc/hosts             # names and addresses\nping -c 2 buoy             # are you there?\nss -tuln                   # listening ports\nsudo ss -tlnp              # and which program uses them\nsudo ufw allow 22/tcp      # allow SSH\nsudo ufw enable            # switch the firewall on\nsudo ufw status            # see the rules', {}]
  ]],
  ['Project: your web server', [
    ['e', 'The job', 'Lumen needs a website for the lighthouse. You will set it up like in a real job, step by step: an account for whoever looks after it, the server, the page, the permissions, the firewall and the journal. Read the job.', 'cat job.txt', job],
    ['r', 'Marta\'s account', 'Make the account marta with its folder and bash as its shell, and put it in the www-data group, the web server\'s. Show its groups with groups marta.', 'cat job.txt', 'sudo useradd -m -s /bin/bash -G www-data marta\ngroups marta', 'marta : marta www-data\n', { ...job, archivos: { '/etc/passwd': { contiene: 'marta:x:1001:1001::/home/marta:/bin/bash' } }, pista: 'sudo useradd -m -s /bin/bash makes the account, and -G www-data puts it in the group. You can also do it afterwards with sudo usermod -aG www-data marta.' }],
    ['r', 'Install nginx', 'Refresh the package list, install nginx and check with systemctl is-active nginx that it is left running.', 'systemctl is-active nginx', 'sudo apt update\nsudo apt install -y nginx\nsystemctl is-active nginx', 'active\n', { fs: job.fs, sistema: { usuarios: marta }, comparar: 'final', estado: { paquetes: { nginx: true }, servicios: { nginx: 'active' } }, pista: 'sudo apt update, then sudo apt install -y nginx and, at the end, systemctl is-active nginx.' }],
    ['r', 'Publish the page', 'Your page is in index.html, in your folder. Copy it to /var/www/html, the folder nginx publishes (it belongs to root: you need sudo), and show what is there with ls -l /var/www/html.', 'ls -l /var/www/html', 'sudo cp index.html /var/www/html/\nls -l /var/www/html', 'total 8\n-rw-r--r-- 1 root root  58 Nov 16 03:14 index.html\n-rw-r--r-- 1 root root 210 Nov 16 03:14 index.nginx-debian.html\n', { ...server, archivos: { '/var/www/html/index.html': { exacto: page } }, pista: 'sudo cp index.html /var/www/html/ copies the page. Then, ls -l /var/www/html.' }],
    ['r', 'The site, for Marta', 'Marta must be able to change the site without sudo. Make the /var/www/html folder and everything inside it belong to marta and the www-data group, and check it with ls -l /var/www/html.', 'ls -l /var/www/html', 'sudo chown -R marta:www-data /var/www/html\nls -l /var/www/html', 'total 8\n-rw-r--r-- 1 marta www-data  58 Nov 16 03:14 index.html\n-rw-r--r-- 1 marta www-data 210 Nov 16 03:14 index.nginx-debian.html\n', { ...published, pista: 'chown with -R also changes what is inside, and marta:www-data sets owner and group at once. It goes with sudo.' }],
    ['r', 'Open just enough', 'nginx listens on port 80 and SSH on 22. Allow both in the firewall using their names, ssh and http, switch it on with sudo ufw --force enable and show its status.', 'sudo ufw status', 'sudo ufw allow ssh\nsudo ufw allow http\nsudo ufw --force enable\nsudo ufw status', ufwTable, { ...published, comparar: 'final', estado: { ufw: { activo: true, reglas: ['22/tcp ALLOW', '80/tcp ALLOW'] } }, pista: 'sudo ufw allow ssh and sudo ufw allow http. Then, sudo ufw --force enable and sudo ufw status.' }],
    ['r', 'Check the journal', 'Check in the systemd journal that nginx started properly: show only the nginx lines that say Started.', 'journalctl -u nginx', 'journalctl -u nginx | grep Started', 'Nov 16 01:02:02 beacon7 systemd[1]: Started nginx.service - A high performance web server and a reverse proxy server.\n', { ...published, pista: 'journalctl -u nginx gets the nginx journal. Pipe it into grep Started.' }],
    ['s', 'Your server, start to finish', 'This is what people who run Linux servers do every day. To keep going, practice the terminal in The Lighthouse and learn to write Bash scripts.', 'sudo useradd -m -s /bin/bash -G www-data marta\nsudo apt update\nsudo apt install -y nginx\nsystemctl is-active nginx\nsudo cp index.html /var/www/html/\nsudo chown -R marta:www-data /var/www/html\nsudo ufw allow ssh\nsudo ufw allow http\nsudo ufw --force enable\njournalctl -u nginx', {}]
  ]]
];
const conPunto = texto => /[?!.]$/.test(texto) ? texto : texto + '.';
const frases = [
  'What Linux is, what a distribution is and your first commands.',
  'Where Linux keeps everything and how to move around it.',
  'Make, copy, move and delete.',
  'Read long files and find what matters.',
  'Who is who on the system.',
  'Who can read, change or run each file.',
  'Be the administrator only when you need to.',
  'Packages, repositories and apt.',
  'What is running and how to control it.',
  'What the system writes down and how to read it.',
  'Visits to the website, packages and how to find whoever is attacking.',
  'Your address, the open ports and how to close them.',
  'Set up a web server from start to finish.'
];
// The number of each topic in the saved progress: the same as in linux-temas.js.
const NUMEROS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 10, 11];
const temas = datos.map(([titulo, pasos], indice) => ({
  id: NUMEROS[indice], titulo, frase: frases[indice], necesita: indice ? conPunto(datos[indice - 1][0]) : 'Nothing: start here.',
  proyecto: indice === datos.length - 1, pasos: pasos.map(ficha)
}));
if (typeof module !== 'undefined') module.exports = temas;
else CR.Idioma.registrar('en', 'linux', temas);
})(globalThis.CR = globalThis.CR || {});
