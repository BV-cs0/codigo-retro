(function (CR) {
'use strict';
// PowerShell simulado: el equipo entero (disco, registro, cuentas, procesos, servicios, eventos, red y Defender).
// Cada ejecución empieza con uno nuevo, preparado con las opciones del paso del curso.
const PS = CR.PS = CR.PS || {};
if (typeof module !== 'undefined') for (const m of ['valores', 'disco', 'equipo-datos']) require('./' + m);
const V = PS.Valores, D = PS.Disco, E = PS.EquipoDatos;
const { Fecha, Obj, Tabla } = V;

const INSTALACION = Fecha.de(2024, 10, 1, 9, 23).ms;
const PERFIL = Fecha.de(2024, 10, 10, 18, 40).ms;
const ACTUALIZADO = Fecha.de(2024, 11, 16, 2, 10).ms;
const carpeta = (extra = {}) => ({ tipo: 'carpeta', fecha: INSTALACION, ...extra });
const archivo = (contenido, extra = {}) => ({ tipo: 'archivo', contenido, codificacion: 'ansi', fecha: INSTALACION, ...extra });
const binario = (tam, extra = {}) => archivo('MZ\u0090\u0000\u0003\u0000\u0000\u0000\u0004', { tam, binario: true, ...extra });
const ace = (quien, derechos, herencia = '(OI)(CI)') => ({ quien, derechos, herencia });

function discoBase(eq) {
  const p = D.principales(eq.idioma, eq.equipo, eq.usuario), d = eq.disco;
  const poner = (ruta, nodo) => d.poner(ruta, nodo);
  const instalador = 'NT SERVICE\\TrustedInstaller';
  const sistemaProtegido = { hereda: false, acl: [ace(instalador, 'F', '(CI)'), ace(p.sistema, 'F'), ace(p.admins, 'F'), ace(p.usuarios, 'RX')] };
  poner('C:\\', carpeta({ hereda: false, acl: [ace(p.sistema, 'F'), ace(p.admins, 'F'), ace(p.usuarios, 'RX'),
    ace(p.autenticados, 'AD', ''), ace(p.autenticados, 'M', '(OI)(CI)(IO)')] }));
  poner('C:\\PerfLogs', carpeta({ hereda: false, acl: [ace(p.sistema, 'F'), ace(p.admins, 'F')] }));
  for (const programas of ['C:\\Program Files', 'C:\\Program Files (x86)']) {
    poner(programas, carpeta({ soloLectura: true, fecha: ACTUALIZADO, ...sistemaProtegido }));
    for (const c of ['Common Files', 'Internet Explorer', 'Windows Defender', 'WindowsPowerShell']) poner(programas + '\\' + c, carpeta());
  }
  poner('C:\\Program Files\\Windows Defender\\MpCmdRun.exe', binario(1653760));
  poner('C:\\Program Files\\Notepad++', carpeta({ fecha: Fecha.de(2024, 10, 20, 17, 5).ms }));
  poner('C:\\Program Files\\Notepad++\\notepad++.exe', binario(8234776));
  poner('C:\\Program Files\\WindowsApps', carpeta({ oculto: true }));
  for (const c of ['Microsoft', 'Microsoft\\Edge', 'Microsoft\\Edge\\Application']) poner('C:\\Program Files (x86)\\' + c, carpeta());
  poner('C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', binario(4174616));
  poner('C:\\ProgramData', carpeta({ oculto: true, hereda: false,
    acl: [ace(p.sistema, 'F'), ace(p.admins, 'F'), ace(p.usuarios, 'RX'), ace(p.usuarios, 'AD', '(CI)')] }));
  for (const c of ['Microsoft', 'Microsoft\\Windows Defender', 'Microsoft\\Windows', 'Microsoft\\Windows\\Start Menu',
    'Microsoft\\Windows\\Start Menu\\Programs', 'Microsoft\\Windows\\Start Menu\\Programs\\Startup']) poner('C:\\ProgramData\\' + c, carpeta());
  poner('C:\\Users', carpeta({ soloLectura: true, fecha: PERFIL, hereda: false,
    acl: [ace(p.sistema, 'F'), ace(p.admins, 'F'), ace(p.usuarios, 'RX'), ace(p.todos, 'RX')] }));
  poner('C:\\Users\\Public', carpeta({ soloLectura: true, fecha: PERFIL, hereda: false,
    acl: [ace(p.interactivo, 'M'), ace(p.sistema, 'F'), ace(p.admins, 'F')] }));
  for (const c of ['Documents', 'Downloads', 'Music', 'Pictures', 'Videos']) poner('C:\\Users\\Public\\' + c, carpeta({ soloLectura: true, fecha: PERFIL }));
  poner('C:\\Users\\Public\\Desktop', carpeta({ soloLectura: true, oculto: true, fecha: PERFIL }));
  poner('C:\\Users\\Default', carpeta({ soloLectura: true, oculto: true }));
  const casa = eq.casa;
  poner(casa, carpeta({ fecha: PERFIL, hereda: false, acl: [ace(p.sistema, 'F'), ace(p.admins, 'F'), ace(p.yo, 'F')] }));
  for (const c of ['Contacts', 'Desktop', 'Documents', 'Downloads', 'Favorites', 'Links', 'Music', 'Pictures', 'Saved Games', 'Searches', 'Videos'])
    poner(casa + '\\' + c, carpeta({ soloLectura: true, fecha: PERFIL }));
  poner(casa + '\\AppData', carpeta({ oculto: true, fecha: PERFIL }));
  for (const c of ['Local', 'Local\\Temp', 'Local\\Microsoft', 'Local\\Microsoft\\OneDrive', 'Local\\Microsoft\\WindowsApps', 'LocalLow', 'Roaming',
    'Roaming\\Microsoft', 'Roaming\\Microsoft\\Windows', 'Roaming\\Microsoft\\Windows\\Start Menu', 'Roaming\\Microsoft\\Windows\\Start Menu\\Programs',
    'Roaming\\Microsoft\\Windows\\Start Menu\\Programs\\Startup']) poner(casa + '\\AppData\\' + c, carpeta({ fecha: PERFIL }));
  poner(casa + '\\AppData\\Local\\Microsoft\\OneDrive\\OneDrive.exe', binario(3967424));
  poner(casa + '\\NTUSER.DAT', binario(2359296, { oculto: true, sistema: true, bloqueado: true, fecha: ACTUALIZADO }));
  poner('C:\\Windows', carpeta({ fecha: ACTUALIZADO, ...sistemaProtegido }));
  for (const c of ['Logs', 'System32', 'System32\\config', 'System32\\drivers', 'System32\\drivers\\etc', 'System32\\WindowsPowerShell',
    'System32\\WindowsPowerShell\\v1.0', 'Temp', 'Web', 'Web\\Wallpaper', 'Web\\Wallpaper\\Windows']) poner('C:\\Windows\\' + c, carpeta());
  poner('C:\\Windows\\Temp', carpeta({ hereda: false, acl: [ace(p.sistema, 'F'), ace(p.admins, 'F'), ace(p.usuarios, 'AD', '(CI)')] }));
  for (const [n, tam] of [['explorer.exe', 5615104], ['notepad.exe', 360448], ['regedit.exe', 372736]]) poner('C:\\Windows\\' + n, binario(tam));
  for (const [n, tam] of [['cmd.exe', 323584], ['notepad.exe', 201216], ['whoami.exe', 77824], ['ipconfig.exe', 36864], ['PING.EXE', 24576],
    ['HOSTNAME.EXE', 16384], ['NETSTAT.EXE', 45056], ['icacls.exe', 45056], ['net.exe', 61440], ['taskmgr.exe', 1638400],
    ['SecurityHealthSystray.exe', 98304], ['winver.exe', 61440]]) poner('C:\\Windows\\System32\\' + n, binario(tam));
  poner('C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe', binario(450560));
  for (const n of ['SAM', 'SECURITY', 'SOFTWARE', 'SYSTEM']) poner('C:\\Windows\\System32\\config\\' + n, binario(n === 'SOFTWARE' ? 104857600 : 65536, { bloqueado: true }));
  poner('C:\\Windows\\System32\\drivers\\etc\\hosts', archivo(eq.t(
    '# Archivo hosts: nombres de equipo con su dirección IP.\n# Windows lo mira antes de preguntar al DNS.\n#\n#\t127.0.0.1       localhost\n#\t::1             localhost\n',
    '# Hosts file: computer names with their IP address.\n# Windows checks it before asking DNS.\n#\n#\t127.0.0.1       localhost\n#\t::1             localhost\n')));
  poner('C:\\Windows\\Web\\Wallpaper\\Windows\\img0.jpg', binario(1520614));
}

function registroBase(eq) {
  const r = eq.registro;
  const valores = (ruta, lista) => { r.crear(ruta); for (const [nombre, dato, tipo = 'String'] of lista) r.ponerValor(ruta, { nombre, dato, tipo }); };
  valores('HKLM:\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion', [['SystemRoot', 'C:\\WINDOWS'], ['BuildBranch', 'ge_release'],
    ['CurrentBuild', '26100'], ['CurrentBuildNumber', '26100'], ['CurrentMajorVersionNumber', 10, 'DWord'], ['CurrentMinorVersionNumber', 0, 'DWord'],
    ['CurrentType', 'Multiprocessor Free'], ['CurrentVersion', '6.3'], ['DisplayVersion', '24H2'], ['EditionID', 'Professional'],
    ['InstallationType', 'Client'], ['InstallDate', 1727774580, 'DWord'], ['PathName', 'C:\\WINDOWS'], ['ProductId', '00330-80000-00000-AA314'],
    ['ProductName', 'Windows 10 Pro'], ['RegisteredOrganization', ''], ['RegisteredOwner', eq.usuario], ['ReleaseId', '2009'], ['UBR', 2314, 'DWord']]);
  valores('HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', [['SecurityHealth', '%windir%\\system32\\SecurityHealthSystray.exe', 'ExpandString']]);
  r.crear('HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\RunOnce');
  const desinstalar = 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\';
  valores(desinstalar + 'Notepad++', [['DisplayName', 'Notepad++ (64-bit x64)'], ['DisplayVersion', '8.7.1'], ['Publisher', 'Notepad++ Team'],
    ['InstallLocation', 'C:\\Program Files\\Notepad++'], ['UninstallString', '"C:\\Program Files\\Notepad++\\uninstall.exe"']]);
  valores(desinstalar + '{1FC1A6C2-576E-489A-9B4A-92D21F542136}', [['DisplayName', 'Microsoft Update Health Tools'], ['DisplayVersion', '5.72.0.0'],
    ['Publisher', 'Microsoft Corporation'], ['UninstallString', 'MsiExec.exe /X{1FC1A6C2-576E-489A-9B4A-92D21F542136}']]);
  valores('HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Microsoft Edge', [['DisplayName', 'Microsoft Edge'],
    ['DisplayVersion', '131.0.2903.51'], ['Publisher', 'Microsoft Corporation']]);
  r.crear('HKLM:\\SOFTWARE\\Policies\\Microsoft\\Windows Defender');
  valores('HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Terminal Server', [['fDenyTSConnections', 1, 'DWord'], ['fSingleSessionPerUser', 1, 'DWord']]);
  valores('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run', [['OneDrive',
    '"' + eq.casa + '\\AppData\\Local\\Microsoft\\OneDrive\\OneDrive.exe" /background']]);
  r.crear('HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce');
  for (const c of ['AppDataLow', 'Classes', 'Policies']) r.crear('HKCU:\\Software\\' + c);
  valores('HKCU:\\Control Panel\\Desktop', [['WallPaper', 'C:\\Windows\\web\\wallpaper\\Windows\\img0.jpg'], ['WallpaperStyle', '10']]);
  valores('HKCU:\\Environment', [['Path', eq.casa + '\\AppData\\Local\\Microsoft\\WindowsApps;', 'ExpandString'],
    ['TEMP', '%USERPROFILE%\\AppData\\Local\\Temp', 'ExpandString'], ['TMP', '%USERPROFILE%\\AppData\\Local\\Temp', 'ExpandString']]);
}

function entornoBase(eq) {
  const c = eq.casa, local = c + '\\AppData\\Local';
  const lista = [['ALLUSERSPROFILE', 'C:\\ProgramData'], ['APPDATA', c + '\\AppData\\Roaming'], ['CommonProgramFiles', 'C:\\Program Files\\Common Files'],
    ['COMPUTERNAME', eq.equipo], ['ComSpec', 'C:\\WINDOWS\\system32\\cmd.exe'], ['HOMEDRIVE', 'C:'], ['HOMEPATH', '\\Users\\' + eq.usuario],
    ['LOCALAPPDATA', local], ['LOGONSERVER', '\\\\' + eq.equipo], ['NUMBER_OF_PROCESSORS', '8'], ['OS', 'Windows_NT'],
    ['Path', 'C:\\WINDOWS\\system32;C:\\WINDOWS;C:\\WINDOWS\\System32\\Wbem;C:\\WINDOWS\\System32\\WindowsPowerShell\\v1.0\\;C:\\WINDOWS\\System32\\OpenSSH\\;' +
      local + '\\Microsoft\\WindowsApps;'],
    ['PATHEXT', '.COM;.EXE;.BAT;.CMD;.VBS;.VBE;.JS;.JSE;.WSF;.WSH;.MSC;.CPL'], ['PROCESSOR_ARCHITECTURE', 'AMD64'], ['ProgramData', 'C:\\ProgramData'],
    ['ProgramFiles', 'C:\\Program Files'], ['ProgramFiles(x86)', 'C:\\Program Files (x86)'],
    ['PSModulePath', c + '\\Documents\\WindowsPowerShell\\Modules;C:\\Program Files\\WindowsPowerShell\\Modules;C:\\WINDOWS\\system32\\WindowsPowerShell\\v1.0\\Modules'],
    ['PUBLIC', 'C:\\Users\\Public'], ['SystemDrive', 'C:'], ['SystemRoot', 'C:\\WINDOWS'], ['TEMP', local + '\\Temp'], ['TMP', local + '\\Temp'],
    ['USERDOMAIN', eq.equipo], ['USERNAME', eq.usuario], ['USERPROFILE', c], ['windir', 'C:\\WINDOWS']];
  for (const [nombre, valor] of lista) eq.entorno.set(nombre.toLowerCase(), { nombre, valor });
}

// --- Eventos. hora: 'HH:MM:SS' del 16 de noviembre, o 'D HH:MM:SS' para otro día de noviembre.
function fechaEvento(hora) {
  const m = String(hora).match(/^(?:(\d+) )?(\d+):(\d+):(\d+)$/);
  return Fecha.de(2024, 11, m[1] ? Number(m[1]) : 16, Number(m[2]), Number(m[3]), Number(m[4])).ms;
}
function eventosBase(eq) {
  const sistema = ['S-1-5-18', eq.equipo + '$', 'WORKGROUP', '0x3E7'];
  const lista = [
    [7036, '01:02:05', { servicio: eq.t('Cliente DNS', 'DNS Client'), estado: 'Running' }],
    [7036, '01:02:06', { servicio: eq.t('Cola de impresión', 'Print Spooler'), estado: 'Running' }],
    [4624, '01:02:20', { sujeto: sistema, tipo: 5, sid: 'S-1-5-18', cuenta: 'SYSTEM', dominio: eq.t('NT AUTHORITY', 'NT AUTHORITY'),
      estacion: '-', ip: '-', proceso: 'Advapi  ', paquete: 'Negotiate' }],
    [4624, '01:03:10', { sujeto: sistema, tipo: 2, sid: eq.sidUsuario(), cuenta: eq.usuario, dominio: eq.equipo, estacion: eq.equipo,
      ip: '127.0.0.1', proceso: 'User32 ', paquete: 'Negotiate' }],
    [15, '01:03:30', { estado: 'SECURITY_PRODUCT_STATE_ON' }],
    [7040, '01:04:30', { servicio: eq.t('Servicio de transferencia inteligente en segundo plano (BITS)', 'Background Intelligent Transfer Service'),
      antes: 'Automatic', despues: 'Manual' }],
    [7036, '01:06:31', { servicio: eq.t('Servicio de transferencia inteligente en segundo plano (BITS)', 'Background Intelligent Transfer Service'),
      estado: 'Stopped' }]
  ];
  for (const [id, hora, datos] of lista) eq.evento(id, datos, fechaEvento(hora));
}

const NIVEL_ID = { 4625: 'fallo', 1116: 3, 1117: 4, 5001: 3 };
const metodos = {
  t(es, en) { return this.idioma === 'en' ? en : es; },
  ahora() { return new Fecha(this.reloj); },
  sidUsuario(nombre = this.usuario) { return this.usuarios.find(u => u.nombre.toLowerCase() === nombre.toLowerCase())?.sid; },
  principales() { return D.principales(this.idioma, this.equipo, this.usuario); },
  // Las identidades del token de la consola. Sin elevar, Administradores no cuenta (UAC).
  fichas() {
    const p = this.principales();
    const f = [p.yo, p.usuarios, p.autenticados, p.interactivo, p.todos];
    if (this.elevado) f.push(p.admins);
    return f.map(x => x.toLowerCase());
  },
  permiso(ruta, accion) {
    const proveedor = D.proveedor(ruta);
    if (proveedor === 'reg') return accion === 'leer' || /^HKCU:/i.test(ruta) || this.elevado;
    if (proveedor !== 'fs') return true;
    return this.disco.puede(ruta, accion, this.fichas());
  },
  buscarUsuario(nombre) {
    const n = String(nombre).replace(/^(\.|[^\\]+)\\/, '').toLowerCase();
    return this.usuarios.find(u => u.nombre.toLowerCase() === n) ?? null;
  },
  buscarGrupo(nombre) {
    const n = String(nombre).replace(/^builtin\\/i, '').toLowerCase();
    return this.grupos.find(g => g.nombre.toLowerCase() === n || g.sid.toLowerCase() === n) ?? null;
  },
  // Nombre completo de una cuenta o grupo, como lo escribe Windows («FARO7\marta», «BUILTIN\Usuarios»).
  principal(nombre) {
    const n = String(nombre).trim(), p = this.principales();
    const conocidos = [p.sistema, p.admins, p.usuarios, p.interactivo, p.autenticados, p.todos, 'NT SERVICE\\TrustedInstaller',
      'CREATOR OWNER', 'NT AUTHORITY\\SERVICE', 'NT AUTHORITY\\LOCAL SERVICE', 'NT AUTHORITY\\NETWORK SERVICE'];
    const directo = conocidos.find(x => x.toLowerCase() === n.toLowerCase() || x.split('\\').pop().toLowerCase() === n.toLowerCase());
    if (directo) return directo;
    const u = this.buscarUsuario(n);
    if (u) return this.equipo + '\\' + u.nombre;
    const g = this.buscarGrupo(n);
    if (g) return 'BUILTIN\\' + g.nombre;
    return null;
  },
  evento(id, datos, ms = this.reloj) {
    const proveedor = E.PROVEEDORES[id], registro = E.REGISTROS[proveedor];
    this.contadores[registro] = (this.contadores[registro] ?? 0) + 1;
    const nivel = NIVEL_ID[id] ?? (registro === 'Security' ? 'ok' : 4);
    this.eventos.push({ id, registro, proveedor, fecha: ms, nivel, nivelTexto: E.NIVELES[this.idioma][nivel],
      mensaje: E.MENSAJES[id](this.idioma, datos), registroId: this.contadores[registro], datos });
  },
  // Directiva de ejecución efectiva: la del primer ámbito que tenga una; si ninguno, Restricted (Windows de escritorio).
  politica() {
    for (const ambito of ['MachinePolicy', 'UserPolicy', 'Process', 'CurrentUser', 'LocalMachine'])
      if (this.politicas[ambito] !== 'Undefined') return this.politicas[ambito];
    return 'Restricted';
  },
  proceso(datos) {
    const p = E.proceso([datos.nombre, datos.id, datos.handles ?? 210, datos.npm ?? 12, datos.pm ?? 4096, datos.ws ?? 16384, datos.cpu ?? 0.05,
      datos.si ?? 1, datos.cuenta ?? '', datos.ruta ?? null], this.usuario);
    this.procesos.push({ ...p, inicio: datos.inicio ?? this.reloj });
    return p;
  }
};

// --- Lo que pide cada paso del curso.
function rutaCompleta(eq, ruta) { return /^[A-Za-z]:|^HK(LM|CU):/i.test(ruta) ? D.resolver(ruta, 'C:\\', eq.casa) : D.resolver(ruta, eq.casa, eq.casa); }
function crearCarpetas(eq, ruta) {
  const p = D.padre(ruta);
  if (p && !eq.disco.existe(p)) crearCarpetas(eq, p);
  if (!eq.disco.existe(ruta)) eq.disco.poner(ruta, carpeta({ fecha: ACTUALIZADO }));
}
function ponerArchivos(eq, archivos) {
  for (const [ruta, dato] of Object.entries(archivos)) {
    const completa = rutaCompleta(eq, ruta);
    crearCarpetas(eq, D.padre(completa));
    if (dato && dato.carpeta) { crearCarpetas(eq, completa); continue; }
    const extra = typeof dato === 'string' ? { contenido: dato } : { ...dato, contenido: dato.contenido ?? '' };
    eq.disco.poner(completa, archivo(extra.contenido, { fecha: ACTUALIZADO, creado: ACTUALIZADO, ...extra }));
  }
}
function ponerUsuarios(eq, lista) {
  let rid = Math.max(...eq.usuarios.map(u => u.rid)) + 1;
  for (const u of lista) {
    const nuevo = { nombre: u.nombre, habilitado: u.habilitado ?? true, rid, descripcion: u.descripcion ?? '', nombreCompleto: u.nombreCompleto ?? '',
      contrasena: true, sid: E.SID_EQUIPO + '-' + rid++ };
    eq.usuarios.push(nuevo);
    for (const g of u.grupos || [eq.t('Usuarios', 'Users')]) eq.buscarGrupo(g)?.miembros.push(eq.equipo + '\\' + u.nombre);
  }
}
const ESCENARIOS = {
  // Proyecto final: alguien entró por Escritorio remoto y dejó un minero de criptomonedas.
  recepcion(eq) {
    const t = eq.t.bind(eq), publico = 'C:\\Users\\Public\\winupdater.exe';
    const cuenta = t('soporte', 'support');
    ponerUsuarios(eq, [{ nombre: cuenta, descripcion: t('Soporte técnico', 'Tech support'), grupos: [t('Administradores', 'Administrators')] }]);
    eq.disco.poner(publico, binario(3483648, { fecha: Fecha.de(2024, 11, 16, 2, 44, 12).ms, creado: Fecha.de(2024, 11, 16, 2, 44, 12).ms }));
    eq.registro.ponerValor('HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run', { nombre: 'WinUpdater', dato: publico, tipo: 'String' });
    eq.registro.ponerValor('HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Terminal Server', { nombre: 'fDenyTSConnections', dato: 0, tipo: 'DWord' });
    eq.proceso({ nombre: 'winupdater', id: 6660, handles: 388, npm: 19, pm: 2215936, ws: 2241020, cpu: 4512.75, ruta: publico,
      inicio: Fecha.de(2024, 11, 16, 2, 45, 3).ms });
    eq.procesos.push(E.proceso(['svchost', 2044, 512, 17, 9216, 21504, 2.31, 0, 'NETWORK SERVICE', 'C:\\Windows\\System32\\svchost.exe'], eq.usuario));
    const rdp = eq.servicios.find(s => s.nombre === 'TermService');
    Object.assign(rdp, { estado: 'Running', inicio: 'Automatic' });
    eq.reglas.find(r => r.nombre === 'RemoteDesktop-UserMode-In-TCP').habilitada = true;
    eq.conexiones.push({ local: '0.0.0.0', puertoLocal: 3389, remota: '0.0.0.0', puertoRemoto: 0, estado: 'Listen', pid: 2044 },
      { local: '192.168.1.37', puertoLocal: 3389, remota: '203.0.113.50', puertoRemoto: 51234, estado: 'Established', pid: 2044 },
      { local: '192.168.1.37', puertoLocal: 50231, remota: '198.51.100.23', puertoRemoto: 3333, estado: 'Established', pid: 6660 });
    eq.defender.tiempoReal = false;
    eq.defender.pendientes.push({ ruta: publico, nombre: 'Trojan:Win32/CoinMiner', id: 2147735505 });
    ponerArchivos(eq, { [t('Desktop\\aviso.txt', 'Desktop\\notice.txt')]: t(
      'AVISO DE RECEPCIÓN\nEl equipo va muy lento desde anoche y el ventilador no para.\nEl antivirus no ha dicho nada.\n' +
      'Nadie de soporte ha entrado a distancia, que sepamos.\n',
      'FRONT DESK NOTICE\nThe computer has been very slow since last night and the fan never stops.\nThe antivirus has said nothing.\n' +
      'Nobody from support has connected remotely, as far as we know.\n') });
    const sistema = ['S-1-5-18', eq.equipo + '$', 'WORKGROUP', '0x3E7'], intruso = [eq.sidUsuario(), eq.usuario, eq.equipo, '0x8A21F3'];
    const servicio = t('Servicios de Escritorio remoto', 'Remote Desktop Services');
    eq.evento(7040, { servicio, antes: 'Manual', despues: 'Automatic' }, fechaEvento('15 23:50:12'));
    eq.evento(7036, { servicio, estado: 'Running' }, fechaEvento('15 23:50:13'));
    const fallo = (hora, cuenta) => eq.evento(4625, { tipo: 10, cuenta, dominio: eq.equipo, estacion: 'KALI', ip: '203.0.113.50' }, fechaEvento(hora));
    ['02:31:07', '02:31:19', '02:32:02'].forEach(h => fallo(h, t('administrador', 'administrator')));
    ['02:33:41', '02:34:10', '02:35:27', '02:36:55', '02:38:03'].forEach(h => fallo(h, eq.usuario));
    eq.evento(4624, { sujeto: sistema, tipo: 10, sid: eq.sidUsuario(), cuenta: eq.usuario, dominio: eq.equipo, estacion: 'KALI', ip: '203.0.113.50',
      proceso: 'User32 ', paquete: 'Negotiate' }, fechaEvento('02:39:12'));
    const soporte = eq.sidUsuario(cuenta);
    eq.evento(4720, { sujeto: intruso, sid: soporte, cuenta, dominio: eq.equipo }, fechaEvento('02:41:05'));
    eq.evento(4722, { sujeto: intruso, sid: soporte, cuenta, dominio: eq.equipo }, fechaEvento('02:41:05'));
    eq.evento(4732, { sujeto: intruso, sid: soporte, sidGrupo: 'S-1-5-32-544', grupo: t('Administradores', 'Administrators') }, fechaEvento('02:41:30'));
    eq.evento(5001, {}, fechaEvento('02:43:40'));
  }
};
function aplicar(eq, o) {
  if (o.usuarios) ponerUsuarios(eq, o.usuarios);
  if (o.escenario) ESCENARIOS[o.escenario](eq);
  if (o.archivos) ponerArchivos(eq, o.archivos);
  for (const p of o.procesos || []) eq.proceso(p);
  for (const [ruta, lista] of Object.entries(o.registro || {}))
    for (const [nombre, dato] of Object.entries(lista)) eq.registro.ponerValor(ruta, { nombre, dato, tipo: typeof dato === 'number' ? 'DWord' : 'String' });
  for (const ev of o.eventos || []) {
    const { id, hora, ...datos } = ev;
    eq.evento(id, { sujeto: ['S-1-0-0', '-', '-', '0x0'], dominio: eq.equipo, estacion: '-', ip: '-', proceso: 'User32 ', paquete: 'Negotiate',
      sid: eq.sidUsuario(datos.cuenta ?? eq.usuario) ?? 'S-1-0-0', ...datos }, fechaEvento(hora));
  }
  for (const [nombre, cambios] of Object.entries(o.servicios || {})) Object.assign(eq.servicios.find(s => s.nombre === nombre), cambios);
  if (o.defender) Object.assign(eq.defender, o.defender);
  if (o.politica) eq.politicas.LocalMachine = o.politica;
  if (o.instalados) eq.instalados.push(...o.instalados);
  if (o.conexiones) eq.conexiones.push(...o.conexiones);
  eq.inicio = o.carpeta ? rutaCompleta(eq, o.carpeta) : eq.casa;
}

function crear(opciones = {}, idioma = 'es') {
  const { usuario, equipo } = E.IDENTIDAD[idioma];
  const eq = Object.assign(Object.create(metodos), {
    idioma, usuario, equipo, casa: 'C:\\Users\\' + usuario, elevado: Boolean(opciones.admin), reloj: E.AHORA.ms,
    disco: new D.Disco(), registro: new D.Registro(), entorno: new Map(), eventos: [],
    contadores: { System: 2871, Security: 18420, Application: 1530, 'Microsoft-Windows-Windows Defender/Operational': 312 },
    usuarios: E.usuarios(idioma), grupos: E.grupos(idioma), procesos: E.procesos(idioma), servicios: E.servicios(idioma),
    reglas: E.reglas(idioma), conexiones: E.conexiones(), instalados: [...E.INSTALADOS], siguienteId: 7900,
    perfiles: ['Domain', 'Private', 'Public'].map(nombre => ({ nombre, habilitado: true })),
    politicas: { MachinePolicy: 'Undefined', UserPolicy: 'Undefined', Process: 'Undefined', CurrentUser: 'Undefined', LocalMachine: 'Undefined' },
    defender: { tiempoReal: true, comportamiento: true, ioav: true, firmas: '1.421.1590.0', motor: '1.1.24090.11',
      firmasFecha: Fecha.de(2024, 11, 15, 22, 5, 11).ms, ultimoRapido: Fecha.de(2024, 11, 15, 13, 0, 4).ms, pendientes: [], amenazas: [] }
  });
  discoBase(eq);
  registroBase(eq);
  entornoBase(eq);
  eventosBase(eq);
  aplicar(eq, opciones);
  return eq;
}

// --- Variables automáticas ($HOME, $PWD, $PSVersionTable…).
const version = (texto, partes) => new Obj('System.Version', partes, { texto, vista: 'version' });
function automatica(n, s) {
  const eq = s.eq;
  switch (n) {
    case 'home': return eq.casa;
    case 'pwd': return new Obj('System.Management.Automation.PathInfo', { Drive: s.cwd[0], Provider: 'Microsoft.PowerShell.Core\\FileSystem',
      ProviderPath: s.cwd, Path: s.cwd }, { texto: s.cwd, vista: 'ruta' });
    case 'pshome': return 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0';
    case 'pid': return 7748;
    case 'erroractionpreference': return 'Continue';
    case 'error': return s.errores.slice().reverse();
    case '?': return s.exito !== false;
    case 'lastexitcode': return s.codigoSalida ?? null;
    case 'profile': return eq.casa + '\\Documents\\WindowsPowerShell\\Microsoft.PowerShell_profile.ps1';
    case 'args': return [];
    case 'host': return new Obj('System.Management.Automation.Internal.Host.InternalHost', { Name: 'ConsoleHost',
      Version: version('5.1.26100.2161', { Major: 5, Minor: 1, Build: 26100, Revision: 2161 }), InstanceId: '7f3a9c21-0b5e-4d8f-9a61-31415926535b',
      CurrentCulture: eq.t('es-ES', 'en-US'), CurrentUICulture: eq.t('es-ES', 'en-US') });
    case 'psversiontable': {
      const t = new Tabla(true);
      t.poner('PSVersion', version('5.1.26100.2161', { Major: 5, Minor: 1, Build: 26100, Revision: 2161 }));
      t.poner('PSEdition', 'Desktop');
      t.poner('PSCompatibleVersions', ['1.0', '2.0', '3.0', '4.0', '5.0', '5.1.26100.2161'].map(v => version(v, {})));
      t.poner('BuildVersion', version('10.0.26100.2161', { Major: 10, Minor: 0, Build: 26100, Revision: 2161 }));
      t.poner('CLRVersion', version('4.0.30319.42000', { Major: 4, Minor: 0, Build: 30319, Revision: 42000 }));
      t.poner('WSManStackVersion', version('3.0', { Major: 3, Minor: 0, Build: -1, Revision: -1 }));
      t.poner('PSRemotingProtocolVersion', version('2.3', { Major: 2, Minor: 3, Build: -1, Revision: -1 }));
      t.poner('SerializationVersion', version('1.1.0.1', { Major: 1, Minor: 1, Build: 0, Revision: 1 }));
      return t;
    }
  }
  return undefined;
}

PS.Equipo = { crear, automatica, fechaEvento };
if (typeof module !== 'undefined') module.exports = PS.Equipo;
})(globalThis.CR = globalThis.CR || {});
