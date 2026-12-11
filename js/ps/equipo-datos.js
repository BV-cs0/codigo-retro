(function (CR) {
'use strict';
// PowerShell simulado: lo que trae de fábrica el Windows 11 del curso. Nombres y textos copiados de un Windows 11
// en español y de uno en inglés (cuentas, grupos, servicios, reglas del cortafuegos y mensajes de los eventos).
const PS = CR.PS = CR.PS || {};
const V = PS.Valores || (typeof module !== 'undefined' ? require('./valores') : null);
const { Fecha } = V;

const SID_EQUIPO = 'S-1-5-21-3141592653-5897932384-6264338327';
const IDENTIDAD = { es: { usuario: 'aprendiz', equipo: 'FARO7' }, en: { usuario: 'apprentice', equipo: 'BEACON7' } };
const AHORA = Fecha.de(2024, 11, 16, 3, 14, 0);
const ARRANQUE = Fecha.de(2024, 11, 16, 1, 2, 0);
const elegir = idioma => (es, en) => idioma === 'en' ? en : es;

function usuarios(idioma) {
  const t = elegir(idioma), yo = IDENTIDAD[idioma].usuario;
  return [
    { nombre: t('Administrador', 'Administrator'), habilitado: false, rid: 500,
      descripcion: t('Cuenta integrada para la administración del equipo o dominio', 'Built-in account for administering the computer/domain') },
    { nombre: yo, habilitado: true, rid: 1001, descripcion: '', nombreCompleto: '', ultimoInicio: ARRANQUE.sumar(70000) },
    { nombre: 'DefaultAccount', habilitado: false, rid: 503, descripcion: t('Cuenta de usuario administrada por el sistema.', 'A user account managed by the system.') },
    { nombre: t('Invitado', 'Guest'), habilitado: false, rid: 501,
      descripcion: t('Cuenta integrada para el acceso como invitado al equipo o dominio', 'Built-in account for guest access to the computer/domain') },
    { nombre: 'WDAGUtilityAccount', habilitado: false, rid: 504,
      descripcion: t('Una cuenta de usuario que el sistema administra y usa para escenarios de Protección de aplicaciones de Windows Defender.',
        'A user account managed and used by the system for Windows Defender Application Guard scenarios.') }
  ].map(u => ({ nombreCompleto: '', contrasena: true, ...u, sid: SID_EQUIPO + '-' + u.rid }));
}
function grupos(idioma) {
  const t = elegir(idioma), { usuario, equipo } = IDENTIDAD[idioma];
  const local = n => equipo + '\\' + n;
  return [
    { nombre: t('Administradores', 'Administrators'), rid: 544, miembros: [local(t('Administrador', 'Administrator')), local(usuario)],
      descripcion: t('Los administradores tienen acceso completo y sin restricciones al equipo o dominio', 'Administrators have complete and unrestricted access to the computer/domain') },
    { nombre: t('Invitados', 'Guests'), rid: 546, miembros: [local(t('Invitado', 'Guest'))],
      descripcion: t('De forma predeterminada, los invitados tienen el mismo acceso que los miembros del grupo Usuarios, excepto la cuenta de invitado que tiene más restricciones',
        'Guests have the same access as members of the Users group by default, except for the Guest account which is further restricted') },
    { nombre: t('Lectores del registro de eventos', 'Event Log Readers'), rid: 573, miembros: [],
      descripcion: t('Los miembros de este grupo pueden leer registros de eventos del equipo local.', 'Members of this group can read event logs from local machine') },
    { nombre: t('Usuarios', 'Users'), rid: 545,
      miembros: ['NT AUTHORITY\\INTERACTIVE', t('NT AUTHORITY\\Usuarios autentificados', 'NT AUTHORITY\\Authenticated Users'), local(usuario)],
      descripcion: t('Los usuarios no pueden hacer cambios accidentales o intencionados en el sistema y pueden ejecutar la mayoría de aplicaciones',
        'Users are prevented from making accidental or intentional system-wide changes and can run most applications') },
    { nombre: t('Usuarios avanzados', 'Power Users'), rid: 547, miembros: [],
      descripcion: t('Los usuarios avanzados se incluyen para la compatibilidad con versiones anteriores y poseen derechos administrativos limitados',
        'Power Users are included for backwards compatibility and possess limited administrative powers') },
    { nombre: t('Usuarios de escritorio remoto', 'Remote Desktop Users'), rid: 555, miembros: [],
      descripcion: t('A los miembros de este grupo se les concede el derecho de iniciar sesión remotamente', 'Members in this group are granted the right to logon remotely') }
  ].map(g => ({ ...g, sid: 'S-1-5-32-' + g.rid }));
}

// Procesos: [nombre, Id, Handles, NPM(K), PM(K), WS(K), CPU(s), SI, cuenta, ruta]. Sin elevar, los de otras cuentas no
// enseñan CPU ni ruta, como en Windows.
const SISTEMA = 'SYSTEM', RED = 'NETWORK SERVICE', LOCAL = 'LOCAL SERVICE', YO = '';
const APP = 'C:\\Windows\\SystemApps\\';
const PROCESOS = [
  ['ApplicationFrameHost', 7212, 412, 21, 8040, 31216, 0.42, 1, YO, 'C:\\Windows\\system32\\ApplicationFrameHost.exe'],
  ['conhost', 7756, 246, 13, 6812, 17388, 0.09, 1, YO, 'C:\\Windows\\system32\\conhost.exe'],
  ['csrss', 612, 598, 24, 1908, 5412, 2.11, 0, SISTEMA, 'C:\\Windows\\system32\\csrss.exe'],
  ['csrss', 704, 742, 31, 2384, 6064, 9.3, 1, SISTEMA, 'C:\\Windows\\system32\\csrss.exe'],
  ['ctfmon', 5932, 487, 18, 3592, 17440, 1.11, 1, YO, 'C:\\Windows\\system32\\ctfmon.exe'],
  ['dwm', 1180, 1205, 52, 86120, 118344, 64.06, 1, 'DWM-1', 'C:\\Windows\\system32\\dwm.exe'],
  ['explorer', 5136, 2894, 112, 61292, 182660, 48.91, 1, YO, 'C:\\Windows\\Explorer.EXE'],
  ['fontdrvhost', 884, 39, 6, 1460, 3200, 0.02, 0, 'UMFD-0', 'C:\\Windows\\system32\\fontdrvhost.exe'],
  ['fontdrvhost', 892, 39, 7, 2648, 5124, 0.31, 1, 'UMFD-1', 'C:\\Windows\\system32\\fontdrvhost.exe'],
  ['Idle', 0, 0, 0, 60, 8, null, 0, SISTEMA, null],
  ['lsass', 768, 1561, 27, 7856, 23312, 3.89, 0, SISTEMA, 'C:\\Windows\\system32\\lsass.exe'],
  ['msedge', 8124, 1680, 58, 89344, 162820, 21.67, 1, YO, 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
  ['msedge', 8360, 264, 14, 10652, 24048, 0.2, 1, YO, 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
  ['msedge', 9044, 512, 36, 210400, 238112, 35.84, 1, YO, 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
  ['MsMpEng', 3416, 980, 118, 274312, 214560, 96.25, 0, SISTEMA, 'C:\\ProgramData\\Microsoft\\Windows Defender\\Platform\\4.18.24090.11-0\\MsMpEng.exe'],
  ['Notepad', 6620, 280, 15, 3420, 19608, 0.17, 1, YO, 'C:\\Program Files\\WindowsApps\\Microsoft.WindowsNotepad_11.2410.21.0_x64__8wekyb3d8bbwe\\Notepad\\Notepad.exe'],
  ['powershell', 7748, 612, 33, 58920, 72116, 1.34, 1, YO, 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe'],
  ['Registry', 100, 0, 0, 4024, 48512, 0.77, 0, SISTEMA, null],
  ['RuntimeBroker', 6012, 389, 17, 5268, 24612, 0.38, 1, YO, 'C:\\Windows\\System32\\RuntimeBroker.exe'],
  ['SearchHost', 6488, 1006, 71, 95744, 132220, 3.05, 1, YO, APP + 'MicrosoftWindows.Client.CBS_cw5n1h2txyewy\\SearchHost.exe'],
  ['SecurityHealthService', 4712, 402, 15, 4124, 15872, 0.27, 0, SISTEMA, 'C:\\Windows\\system32\\SecurityHealthService.exe'],
  ['services', 744, 832, 15, 6040, 11328, 4.13, 0, SISTEMA, 'C:\\Windows\\system32\\services.exe'],
  ['sihost', 4380, 680, 29, 6912, 30176, 0.92, 1, YO, 'C:\\Windows\\system32\\sihost.exe'],
  ['smss', 404, 57, 3, 1080, 1252, 0.06, 0, SISTEMA, 'C:\\Windows\\System32\\smss.exe'],
  ['spoolsv', 2964, 498, 30, 6824, 17660, 0.28, 0, SISTEMA, 'C:\\Windows\\System32\\spoolsv.exe'],
  ['StartMenuExperienceHost', 6340, 820, 42, 38320, 76840, 1.78, 1, YO, APP + 'Microsoft.Windows.StartMenuExperienceHost_cw5n1h2txyewy\\StartMenuExperienceHost.exe'],
  ['svchost', 908, 1388, 21, 11420, 31876, 7.45, 0, SISTEMA, 'C:\\Windows\\system32\\svchost.exe'],
  ['svchost', 1004, 1246, 18, 8064, 17592, 3.52, 0, RED, 'C:\\Windows\\system32\\svchost.exe'],
  ['svchost', 1376, 412, 14, 3640, 11904, 0.59, 0, LOCAL, 'C:\\Windows\\system32\\svchost.exe'],
  ['svchost', 4428, 466, 20, 7364, 28372, 0.83, 1, YO, 'C:\\Windows\\system32\\svchost.exe'],
  ['System', 4, 3971, 0, 44, 2392, 112.5, 0, SISTEMA, null],
  ['taskhostw', 4504, 372, 16, 9036, 21440, 0.33, 1, YO, 'C:\\Windows\\system32\\taskhostw.exe'],
  ['TextInputHost', 7020, 690, 35, 23004, 58436, 0.56, 1, YO, APP + 'MicrosoftWindows.Client.CBS_cw5n1h2txyewy\\TextInputHost.exe'],
  ['wininit', 692, 168, 11, 1556, 6952, 0.05, 0, SISTEMA, 'C:\\Windows\\system32\\wininit.exe'],
  ['winlogon', 828, 290, 12, 2932, 11760, 0.14, 1, SISTEMA, 'C:\\Windows\\system32\\winlogon.exe'],
  ['WmiPrvSE', 3780, 361, 16, 9420, 19364, 1.02, 0, RED, 'C:\\Windows\\system32\\wbem\\wmiprvse.exe']
];
const proceso = ([nombre, id, handles, npm, pm, ws, cpu, si, cuenta, ruta], usuario) =>
  ({ nombre, id, handles, npm: npm * 1024, pm: pm * 1024, ws: ws * 1024, cpu, si, cuenta: cuenta || usuario, ruta, inicio: ARRANQUE });
const procesos = idioma => PROCESOS.map(p => proceso(p, IDENTIDAD[idioma].usuario));

// Servicios: [nombre, nombre en español, en inglés, estado, inicio, proceso que lo aloja].
const SERVICIOS = [
  ['Audiosrv', 'Audio de Windows', 'Windows Audio', 'Running', 'Automatic'],
  ['BITS', 'Servicio de transferencia inteligente en segundo plano (BITS)', 'Background Intelligent Transfer Service', 'Stopped', 'Manual'],
  ['Dhcp', 'Cliente DHCP', 'DHCP Client', 'Running', 'Automatic'],
  ['Dnscache', 'Cliente DNS', 'DNS Client', 'Running', 'Automatic'],
  ['EventLog', 'Registro de eventos de Windows', 'Windows Event Log', 'Running', 'Automatic'],
  ['LanmanServer', 'Servidor', 'Server', 'Running', 'Automatic'],
  ['LanmanWorkstation', 'Estación de trabajo', 'Workstation', 'Running', 'Automatic'],
  ['mpssvc', 'Firewall de Windows Defender', 'Windows Defender Firewall', 'Running', 'Automatic'],
  ['RemoteRegistry', 'Registro remoto', 'Remote Registry', 'Stopped', 'Disabled'],
  ['Schedule', 'Programador de tareas', 'Task Scheduler', 'Running', 'Automatic'],
  ['SecurityHealthService', 'Servicio Seguridad de Windows', 'Windows Security Service', 'Running', 'Manual'],
  ['Spooler', 'Cola de impresión', 'Print Spooler', 'Running', 'Automatic'],
  ['TermService', 'Servicios de Escritorio remoto', 'Remote Desktop Services', 'Stopped', 'Manual'],
  ['Themes', 'Temas', 'Themes', 'Running', 'Automatic'],
  ['W32Time', 'Hora de Windows', 'Windows Time', 'Stopped', 'Manual'],
  ['WinDefend', 'Servicio Antivirus de Microsoft Defender', 'Microsoft Defender Antivirus Service', 'Running', 'Automatic'],
  ['WinRM', 'Administración remota de Windows (WS-Management)', 'Windows Remote Management (WS-Management)', 'Stopped', 'Manual'],
  ['WSearch', 'Windows Search', 'Windows Search', 'Running', 'Automatic'],
  ['wuauserv', 'Windows Update', 'Windows Update', 'Running', 'Manual']
];
const DEPENDENCIAS = { Spooler: ['RPCSS', 'http'], LanmanServer: ['SamSS', 'Srv2'], Dnscache: ['nsi', 'Tdx'], WinRM: ['RPCSS', 'HTTP'] };
const servicios = idioma => SERVICIOS.map(([nombre, es, en, estado, inicio]) =>
  ({ nombre, mostrar: idioma === 'en' ? en : es, estado, inicio, depende: DEPENDENCIAS[nombre] || [] }));

// Reglas del cortafuegos que trae Windows (las que usa el curso).
const REGLAS = [
  ['RemoteDesktop-UserMode-In-TCP', 'Escritorio remoto - Modo usuario (TCP de entrada)', 'Remote Desktop - User Mode (TCP-In)',
    'Escritorio remoto', 'Remote Desktop', 'TCP', '3389', 'Any',
    'Regla de entrada del servicio Escritorio remoto para permitir el tráfico RDP. [TCP 3389]', 'Inbound rule for the Remote Desktop service to allow RDP traffic. [TCP 3389]'],
  ['RemoteDesktop-UserMode-In-UDP', 'Escritorio remoto - Modo usuario (UDP de entrada)', 'Remote Desktop - User Mode (UDP-In)',
    'Escritorio remoto', 'Remote Desktop', 'UDP', '3389', 'Any',
    'Regla de entrada del servicio Escritorio remoto para permitir el tráfico RDP. [UDP 3389]', 'Inbound rule for the Remote Desktop service to allow RDP traffic. [UDP 3389]'],
  ['FPS-ICMP4-ERQ-In', 'Archivos e impresoras compartidos (petición eco: ICMPv4 de entrada)', 'File and Printer Sharing (Echo Request - ICMPv4-In)',
    'Compartir archivos e impresoras', 'File and Printer Sharing', 'ICMPv4', 'Any', 'Private, Public',
    'Los mensajes de petición de eco se envían como solicitudes de ping a otros nodos.', 'Echo Request messages are sent as ping requests to other nodes.'],
  ['FPS-SMB-In-TCP', 'Compartir archivos e impresoras (SMB de entrada)', 'File and Printer Sharing (SMB-In)',
    'Compartir archivos e impresoras', 'File and Printer Sharing', 'TCP', '445', 'Private, Public',
    'Regla de entrada de Compartir archivos e impresoras para permitir la transmisión y recepción de bloques de mensajes del servidor a través de canalizaciones con nombre. [TCP 445]',
    'Inbound rule for File and Printer Sharing to allow Server Message Block transmission and reception via Named Pipes. [TCP 445]'],
  ['WINRM-HTTP-In-TCP', 'Administración remota de Windows (HTTP de entrada)', 'Windows Remote Management (HTTP-In)',
    'Administración remota de Windows', 'Windows Remote Management', 'TCP', '5985', 'Public',
    'Regla de entrada de Administración remota de Windows mediante WS-Management. [TCP 5985]', 'Inbound rule for Windows Remote Management via WS-Management. [TCP 5985]']
];
const reglas = idioma => REGLAS.map(([nombre, es, en, grupoEs, grupoEn, protocolo, puerto, perfil, descEs, descEn]) => ({
  nombre, mostrar: idioma === 'en' ? en : es, grupo: idioma === 'en' ? grupoEn : grupoEs, protocolo, puerto, perfil,
  descripcion: idioma === 'en' ? descEn : descEs, habilitada: false, direccion: 'Inbound', accion: 'Allow', propia: false }));

// Puertos a la escucha: [dirección, puerto, Id del proceso].
const ESCUCHA = [['0.0.0.0', 135, 1004], ['0.0.0.0', 445, 4], ['0.0.0.0', 5040, 4428], ['0.0.0.0', 49664, 768],
  ['0.0.0.0', 49665, 692], ['192.168.1.37', 139, 4]];
const conexiones = () => [
  ...ESCUCHA.map(([local, puerto, pid]) => ({ local, puertoLocal: puerto, remota: '0.0.0.0', puertoRemoto: 0, estado: 'Listen', pid })),
  { local: '192.168.1.37', puertoLocal: 50112, remota: '13.107.246.73', puertoRemoto: 443, estado: 'Established', pid: 8124 },
  { local: '192.168.1.37', puertoLocal: 50118, remota: '20.42.65.90', puertoRemoto: 443, estado: 'Established', pid: 3416 }
];

// Catálogo de winget: [Id, nombre, versión, tamaño en MB, editor, comando que instala].
const CATALOGO = [
  ['7zip.7zip', '7-Zip', '24.08', 1.6, 'Igor Pavlov'],
  ['Git.Git', 'Git', '2.47.0', 65.1, 'The Git Development Community'],
  ['Mozilla.Firefox', 'Mozilla Firefox (es-ES)', '132.0.2', 64.2, 'Mozilla'],
  ['Notepad++.Notepad++', 'Notepad++', '8.7.1', 4.6, 'Notepad++ Team'],
  ['Python.Python.3.13', 'Python 3.13', '3.13.0', 27.3, 'Python Software Foundation'],
  ['VideoLAN.VLC', 'VLC media player', '3.0.21', 40.0, 'VideoLAN'],
  ['WiresharkFoundation.Wireshark', 'Wireshark', '4.4.2', 83.4, 'The Wireshark developer community']
].map(([id, nombre, version, mb, editor]) => ({ id, nombre, version, mb, editor }));
const INSTALADOS = ['Notepad++.Notepad++'];

const HOTFIX = [['KB5044033', 'Update', '11/10/2024'], ['KB5043080', 'Update', '11/10/2024'], ['KB5046617', 'Security Update', '11/13/2024']];

// --- Mensajes de los eventos, con el texto de Windows en cada idioma.
const SUJETO = { es: ['Sujeto:', 'Id. de seguridad:\t\t', 'Nombre de cuenta:\t\t', 'Dominio de cuenta:\t\t', 'Id. de inicio de sesión:\t\t'],
  en: ['Subject:', 'Security ID:\t\t', 'Account Name:\t\t', 'Account Domain:\t\t', 'Logon ID:\t\t'] };
function sujeto(idioma, [sid, cuenta, dominio, id], titulo) {
  const s = SUJETO[idioma];
  return (titulo ?? s[0]) + '\n\t' + s[1] + sid + '\n\t' + s[2] + cuenta + '\n\t' + s[3] + dominio + '\n\t' + s[4] + id;
}
const MENSAJES = {
  4624: (i, d) => i === 'en' ?
    `An account was successfully logged on.\n\n${sujeto(i, d.sujeto)}\n\nLogon Information:\n\tLogon Type:\t\t${d.tipo}\n\nNew Logon:\n\tSecurity ID:\t\t${d.sid}\n\tAccount Name:\t\t${d.cuenta}\n\tAccount Domain:\t\t${d.dominio}\n\tLogon ID:\t\t0x51E3A\n\nProcess Information:\n\tProcess ID:\t\t0x0\n\tProcess Name:\t\t-\n\nNetwork Information:\n\tWorkstation Name:\t${d.estacion}\n\tSource Network Address:\t${d.ip}\n\tSource Port:\t\t0\n\nDetailed Authentication Information:\n\tLogon Process:\t\t${d.proceso}\n\tAuthentication Package:\t${d.paquete}` :
    `Se inició sesión correctamente en una cuenta.\n\n${sujeto(i, d.sujeto, 'Firmante:')}\n\nTipo de inicio de sesión:\t\t\t${d.tipo}\n\nNuevo inicio de sesión:\n\tId. de seguridad:\t\t${d.sid}\n\tNombre de cuenta:\t\t${d.cuenta}\n\tDominio de cuenta:\t\t${d.dominio}\n\tId. de inicio de sesión:\t\t0x51E3A\n\nInformación de proceso:\n\tId. de proceso:\t\t0x0\n\tNombre de proceso:\t\t-\n\nInformación de red:\n\tNombre de estación de trabajo:\t${d.estacion}\n\tDirección de red de origen:\t${d.ip}\n\tPuerto de origen:\t\t0\n\nInformación de autenticación detallada:\n\tProceso de inicio de sesión:\t\t${d.proceso}\n\tPaquete de autenticación:\t${d.paquete}`,
  4625: (i, d) => i === 'en' ?
    `An account failed to log on.\n\n${sujeto(i, ['S-1-0-0', '-', '-', '0x0'])}\n\nLogon Type:\t\t\t${d.tipo}\n\nAccount For Which Logon Failed:\n\tSecurity ID:\t\tS-1-0-0\n\tAccount Name:\t\t${d.cuenta}\n\tAccount Domain:\t\t${d.dominio}\n\nFailure Information:\n\tFailure Reason:\t\tUnknown user name or bad password.\n\tStatus:\t\t\t0xC000006D\n\tSub Status:\t\t0xC000006A\n\nNetwork Information:\n\tWorkstation Name:\t${d.estacion}\n\tSource Network Address:\t${d.ip}\n\tSource Port:\t\t0` :
    `Error de una cuenta al iniciar sesión.\n\n${sujeto(i, ['S-1-0-0', '-', '-', '0x0'])}\n\nTipo de inicio de sesión:\t\t\t${d.tipo}\n\nCuenta con error de inicio de sesión: \n\tId. de seguridad:\t\tS-1-0-0\n\tNombre de cuenta:\t\t${d.cuenta}\n\tDominio de cuenta:\t\t${d.dominio}\n\nInformación de error:\n\tMotivo del error:\t\tNombre de usuario desconocido o contraseña incorrecta.\n\tEstado:\t\t\t0xC000006D\n\tSubestado:\t\t0xC000006A\n\nInformación de red:\n\tNombre de estación de trabajo:\t${d.estacion}\n\tDirección de red de origen:\t${d.ip}\n\tPuerto de origen:\t\t0`,
  4720: (i, d) => cuentaDestino(i, d, ['Se creó una cuenta de usuario.', 'A user account was created.'], ['Nueva cuenta:', 'New Account:']),
  4722: (i, d) => cuentaDestino(i, d, ['Se habilitó una cuenta de usuario.', 'A user account was enabled.']),
  4725: (i, d) => cuentaDestino(i, d, ['Se deshabilitó una cuenta de usuario.', 'A user account was disabled.']),
  4726: (i, d) => cuentaDestino(i, d, ['Se eliminó una cuenta de usuario.', 'A user account was deleted.']),
  4732: (i, d) => miembroGrupo(i, d, ['Se agregó un miembro a un grupo local con seguridad habilitada.', 'A member was added to a security-enabled local group.']),
  4733: (i, d) => miembroGrupo(i, d, ['Se quitó un miembro de un grupo local con seguridad habilitada.', 'A member was removed from a security-enabled local group.']),
  6013: (i, d) => i === 'en' ? `The system uptime is ${d.segundos} seconds.` : `El tiempo límite del sistema es de ${d.segundos} segundos.`,
  7036: (i, d) => i === 'en' ? `The ${d.servicio} service entered the ${d.estado === 'Running' ? 'running' : 'stopped'} state.` :
    `El servicio ${d.servicio} entró en estado ${d.estado === 'Running' ? 'en ejecución' : 'detenido'}.`,
  7040: (i, d) => {
    const tipo = { Automatic: ['inicio automático', 'auto start'], Manual: ['inicio por solicitud', 'demand start'], Disabled: ['deshabilitado', 'disabled'] };
    const k = i === 'en' ? 1 : 0;
    return i === 'en' ? `The start type of the ${d.servicio} service was changed from ${tipo[d.antes][k]} to ${tipo[d.despues][k]}.` :
      `El tipo de inicio del servicio ${d.servicio} se cambió de ${tipo[d.antes][k]} a ${tipo[d.despues][k]}.`;
  },
  7045: (i, d) => i === 'en' ?
    `A service was installed in the system.\n\nService Name:  ${d.servicio}\nService File Name:  ${d.ruta}\nService Type:  user mode service\nService Start Type:  auto start\nService Account:  LocalSystem` :
    `Se instaló un servicio en el sistema.\n\nNombre del servicio:  ${d.servicio}\nNombre del archivo del servicio:  ${d.ruta}\nTipo de servicio:  servicio de modo usuario\nTipo de inicio de servicio:  inicio automático\nCuenta de servicio:  LocalSystem`,
  15: (i, d) => i === 'en' ? `Updated Windows Defender status successfully to ${d.estado}.` : `Se actualizó correctamente el estado de Windows Defender a ${d.estado}.`,
  1116: (i, d) => defensa(i, d, ['%1 detectó malware u otro software potencialmente no deseado.', '%1 has detected malware or other potentially unwanted software.']),
  1117: (i, d) => defensa(i, d, ['%1 ha tomado medidas para proteger este equipo contra malware u otro software potencialmente no deseado.',
    '%1 has taken action to protect this machine from malware or other potentially unwanted software.']),
  5000: i => i === 'en' ? 'Microsoft Defender Antivirus Real-time Protection scanning for malware and other potentially unwanted software was enabled.' :
    'Se habilitó el examen de Protección en tiempo real de Antivirus de Microsoft Defender para detectar malware y otro software potencialmente no deseado.',
  5001: i => i === 'en' ? 'Microsoft Defender Antivirus Real-time Protection scanning for malware and other potentially unwanted software was disabled.' :
    'Se deshabilitó el examen de Protección en tiempo real de Antivirus de Microsoft Defender para detectar malware y otro software potencialmente no deseado.'
};
function cuentaDestino(i, d, [es, en], [destinoEs, destinoEn] = ['Cuenta de destino:', 'Target Account:']) {
  const s = SUJETO[i];
  return (i === 'en' ? en : es) + '\n\n' + sujeto(i, d.sujeto) + '\n\n' + (i === 'en' ? destinoEn : destinoEs) + '\n\t' + s[1] + d.sid +
    '\n\t' + s[2] + d.cuenta + '\n\t' + s[3] + d.dominio;
}
function miembroGrupo(i, d, [es, en]) {
  const en_ = i === 'en';
  return (en_ ? en : es) + '\n\n' + sujeto(i, d.sujeto) + '\n\n' + (en_ ? 'Member:\n\tSecurity ID:\t\t' : 'Miembro:\n\tId. de seguridad:\t\t') + d.sid +
    '\n\t' + (en_ ? 'Account Name:\t\t' : 'Nombre de cuenta:\t\t') + '-\n\n' + (en_ ? 'Group:\n\tSecurity ID:\t\t' : 'Grupo:\n\tId. de seguridad:\t\t') +
    d.sidGrupo + '\n\t' + (en_ ? 'Group Name:\t\t' : 'Nombre de grupo:\t\t') + d.grupo + '\n\t' + (en_ ? 'Group Domain:\t\t' : 'Dominio de grupo:\t\t') + 'Builtin';
}
function defensa(i, d, [es, en]) {
  const antivirus = i === 'en' ? 'Microsoft Defender Antivirus' : 'Antivirus de Microsoft Defender';
  const campos = i === 'en' ? ['Name', 'ID', 'Severity', 'Category', 'Path', 'Detection Origin', 'Detection Type', 'User', 'Process Name'] :
    ['Nombre', 'Id.', 'Gravedad', 'Categoría', 'Ruta de acceso', 'Origen de detección', 'Tipo de detección', 'Usuario', 'Nombre de proceso'];
  const valores = [d.amenaza, d.id, i === 'en' ? 'Severe' : 'Grave', 'Trojan', 'file:_' + d.ruta, i === 'en' ? 'Local machine' : 'Equipo local',
    i === 'en' ? 'Concrete' : 'Concreto', d.usuario, 'Unknown'];
  return (i === 'en' ? en : es).replace('%1', antivirus) + '\n ' + (i === 'en' ? 'For more information please see the following:' : 'Para más información, consulta lo siguiente:') +
    '\nhttps://go.microsoft.com/fwlink/?linkid=37020&name=' + d.amenaza + '&threatid=' + d.id + '\n' + campos.map((c, k) => ' \t' + c + ': ' + valores[k]).join('\n');
}
const NIVELES = { es: { 2: 'Error', 3: 'Advertencia', 4: 'Información', 0: 'Información', ok: 'Auditoría correcta', fallo: 'Error de auditoría' },
  en: { 2: 'Error', 3: 'Warning', 4: 'Information', 0: 'Information', ok: 'Audit Success', fallo: 'Audit Failure' } };
const PROVEEDORES = { 4624: 'Microsoft-Windows-Security-Auditing', 4625: 'Microsoft-Windows-Security-Auditing', 4720: 'Microsoft-Windows-Security-Auditing',
  4722: 'Microsoft-Windows-Security-Auditing', 4725: 'Microsoft-Windows-Security-Auditing', 4726: 'Microsoft-Windows-Security-Auditing',
  4732: 'Microsoft-Windows-Security-Auditing', 4733: 'Microsoft-Windows-Security-Auditing', 6013: 'EventLog', 7036: 'Service Control Manager',
  7040: 'Service Control Manager', 7045: 'Service Control Manager', 15: 'SecurityCenter', 1116: 'Microsoft-Windows-Windows Defender',
  1117: 'Microsoft-Windows-Windows Defender', 5000: 'Microsoft-Windows-Windows Defender', 5001: 'Microsoft-Windows-Windows Defender' };
const REGISTROS = { 'Microsoft-Windows-Security-Auditing': 'Security', EventLog: 'System', 'Service Control Manager': 'System',
  SecurityCenter: 'Application', 'Microsoft-Windows-Windows Defender': 'Microsoft-Windows-Windows Defender/Operational' };

PS.EquipoDatos = { SID_EQUIPO, IDENTIDAD, AHORA, ARRANQUE, usuarios, grupos, procesos, proceso, servicios, reglas, conexiones, CATALOGO,
  INSTALADOS, HOTFIX, MENSAJES, NIVELES, PROVEEDORES, REGISTROS };
if (typeof module !== 'undefined') module.exports = PS.EquipoDatos;
})(globalThis.CR = globalThis.CR || {});
