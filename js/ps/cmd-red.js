(function (CR) {
'use strict';
// PowerShell simulado: la red (ipconfig, ping, conexiones), el cortafuegos de Windows y Microsoft Defender.
const PS = CR.PS = CR.PS || {};
if (typeof module !== 'undefined') { require('./interprete'); require('./cmd-sistema'); }
const { definir, nativo } = PS.Comandos;
const V = PS.Valores;
const { Obj, Fecha, aTexto, aNumero, aBool, comodin, tieneComodin, lista } = V;

const IP = '192.168.1.37', PUERTA = '192.168.1.1', IPV6 = 'fe80::5d1c:3e9a:7b21:4c08%12', MAC = '00-D8-61-3A-7C-21';
const salir = (c, codigo, texto) => { c.s.codigoSalida = codigo; if (codigo) c.s.exito = false; return texto.split('\n'); };

// --- ipconfig.exe
// La etiqueta se rellena con «. » hasta su columna; los puntos van siempre en las columnas pares, como en Windows.
function puntos(etiqueta, ancho) {
  let t = etiqueta;
  for (let i = etiqueta.length; i < ancho; i++) t += i % 2 === 0 ? '.' : ' ';
  return '   ' + t + ': ';
}
nativo('ipconfig', c => {
  const en = c.idioma === 'en', todo = c.p.args.some(a => /^[/-]all$/i.test(a));
  const extra = c.p.args.find(a => !/^[/-]all$/i.test(a));
  if (extra) {
    return salir(c, 1, c.t(`\nError: no se reconoce o no está completa la opción de la línea de comandos ${extra}.\n\nUSO:\n    ipconfig [/allcompartments] [/? | /all |\n                                 /renew [adaptador] | /release [adaptador] |\n                                 /flushdns | /displaydns | /registerdns ]`,
      `\nError: unrecognized or incomplete command line.\n\nUSAGE:\n    ipconfig [/allcompartments] [/? | /all |\n                                 /renew [adapter] | /release [adapter] |\n                                 /flushdns | /displaydns | /registerdns ]`));
  }
  const L = en ? { titulo: 'Windows IP Configuration', host: 'Host Name', sufijo: 'Primary Dns Suffix ', nodo: 'Node Type', ruta: 'IP Routing Enabled',
    wins: 'WINS Proxy Enabled', adaptador: 'Ethernet adapter Ethernet:', dns: 'Connection-specific DNS Suffix ', desc: 'Description', mac: 'Physical Address',
    dhcp: 'DHCP Enabled', auto: 'Autoconfiguration Enabled', v6: 'Link-local IPv6 Address', v4: 'IPv4 Address', mascara: 'Subnet Mask',
    obtenida: 'Lease Obtained', expira: 'Lease Expires', puerta: 'Default Gateway', servidor: 'DHCP Server', servidores: 'DNS Servers', netbios: 'NetBIOS over Tcpip',
    ancho: 34, cabecera: 34, si: 'Yes', no: 'No', hibrido: 'Hybrid', habilitado: 'Enabled', preferido: '(Preferred)' } :
    { titulo: 'Configuración IP de Windows', host: 'Nombre de host', sufijo: 'Sufijo DNS principal ', nodo: 'Tipo de nodo', ruta: 'Enrutamiento IP habilitado',
      wins: 'Proxy WINS habilitado', adaptador: 'Adaptador de Ethernet Ethernet:', dns: 'Sufijo DNS específico para la conexión', desc: 'Descripción',
      mac: 'Dirección física', dhcp: 'DHCP habilitado', auto: 'Configuración automática habilitada', v6: 'Vínculo: dirección IPv6 local', v4: 'Dirección IPv4',
      mascara: 'Máscara de subred', obtenida: 'Concesión obtenida', expira: 'La concesión expira', puerta: 'Puerta de enlace predeterminada',
      servidor: 'Servidor DHCP', servidores: 'Servidores DNS', netbios: 'NetBIOS sobre TCP/IP', ancho: 42, cabecera: 32, si: 'sí', no: 'no', hibrido: 'híbrido',
      habilitado: 'habilitado', preferido: '(Preferido)' };
  const fila = (etiqueta, valor, ancho = L.ancho) => (puntos(etiqueta, ancho) + valor).trimEnd();
  const lineas = ['', L.titulo, ''];
  if (todo) {
    lineas.push(fila(L.host, c.eq.equipo, L.cabecera), fila(L.sufijo, '', L.cabecera), fila(L.nodo, L.hibrido, L.cabecera),
      fila(L.ruta, L.no, L.cabecera), fila(L.wins, L.no, L.cabecera), '');
  } else lineas.push('');
  lineas.push(L.adaptador, '', fila(L.dns, ''));
  if (todo) lineas.push(fila(L.desc, 'Realtek PCIe GbE Family Controller'), fila(L.mac, MAC), fila(L.dhcp, L.si), fila(L.auto, L.si));
  const arranque = new Fecha(PS.EquipoDatos.ARRANQUE.ms + 31000), manana = arranque.sumar(86400000);
  const fecha = f => V.fechas.larga(f, c.idioma) + ' ' + V.fechas.hora(f, c.idioma);
  // En español, esta etiqueta es más corta que su columna: Windows la escribe así.
  const v6 = en ? fila(L.v6, IPV6 + (todo ? L.preferido : '')) : ('   Vínculo: dirección IPv6 local. . . : ' + IPV6 + (todo ? L.preferido : ''));
  lineas.push(v6, fila(L.v4, IP + (todo ? L.preferido : '')), fila(L.mascara, '255.255.255.0'));
  if (todo) lineas.push(fila(L.obtenida, fecha(arranque)), fila(L.expira, fecha(manana)));
  lineas.push(fila(L.puerta, PUERTA));
  if (todo) lineas.push(fila(L.servidor, PUERTA), fila(L.servidores, PUERTA), fila(L.netbios, L.habilitado));
  return salir(c, 0, lineas.join('\n'));
});

// --- ping.exe y Test-Connection: quién contesta y cuánto tarda.
const NOMBRES = { localhost: '::1', 'google.com': '142.250.184.174', 'www.google.com': '142.250.184.164', 'example.com': '93.184.215.14',
  'one.one.one.one': '1.1.1.1', router: PUERTA };
function destino(eq, texto) {
  const t = texto.toLowerCase();
  if (/^\d+\.\d+\.\d+\.\d+$/.test(t)) return { ip: t, nombre: null };
  if (t === eq.equipo.toLowerCase()) return { ip: IP, nombre: eq.equipo };
  if (NOMBRES[t]) return { ip: NOMBRES[t], nombre: t === 'localhost' ? eq.equipo : texto };
  return null;
}
// Tiempo de respuesta en ms (0 = menos de 1 ms) y TTL; null si no contesta.
function respuesta(ip) {
  if (ip === '127.0.0.1' || ip === '::1' || ip === IP) return { ms: 0, ttl: 128 };
  if (ip === PUERTA) return { ms: 1, ttl: 64 };
  if (/^192\.168\.1\./.test(ip)) return null;
  if (/^(203\.0\.113|198\.51\.100|192\.0\.2)\./.test(ip)) return null;
  if (/^(10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)) return null;
  if (ip === '8.8.8.8' || ip === '8.8.4.4') return { ms: 14, ttl: 117 };
  if (ip === '1.1.1.1') return { ms: 12, ttl: 58 };
  return { ms: 18, ttl: 116 };
}
nativo('ping', c => {
  const en = c.idioma === 'en', args = c.p.args;
  let cuenta = 4, objetivo = null;
  for (let k = 0; k < args.length; k++) {
    if (/^[-/]n$/i.test(args[k])) cuenta = Math.max(1, Math.min(20, Number(args[++k]) || 4));
    else if (/^[-/]t$/i.test(args[k])) cuenta = 4;
    else if (!/^[-/]/.test(args[k])) objetivo = args[k];
  }
  if (!objetivo) return salir(c, 1, c.t('\nUso: ping [-t] [-a] [-n cuenta] [-l tamaño] [-f] [-i TTL] [-v TOS]\n            [-r cuenta] [-s cuenta] [[-j lista-host] | [-k lista-host]]\n            [-w tiempo de espera] [-R] [-S srcaddr] [-c compartimiento] [-p]\n            [-4] [-6] nombre_destino',
    '\nUsage: ping [-t] [-a] [-n count] [-l size] [-f] [-i TTL] [-v TOS]\n            [-r count] [-s count] [[-j host-list] | [-k host-list]]\n            [-w timeout] [-R] [-S srcaddr] [-c compartment] [-p]\n            [-4] [-6] target_name'));
  const d = destino(c.eq, objetivo);
  if (!d) return salir(c, 1, c.t(`La solicitud de ping no pudo encontrar el host ${objetivo}. Compruebe el nombre y vuelva a intentarlo.`,
    `Ping request could not find host ${objetivo}. Please check the name and try again.`));
  const r = respuesta(d.ip), v6 = d.ip.includes(':');
  const lineas = ['', d.nombre ? c.t(`Haciendo ping a ${d.nombre} [${d.ip}] con 32 bytes de datos:`, `Pinging ${d.nombre} [${d.ip}] with 32 bytes of data:`) :
    c.t(`Haciendo ping a ${d.ip} con 32 bytes de datos:`, `Pinging ${d.ip} with 32 bytes of data:`)];
  const tiempos = [];
  for (let i = 0; i < cuenta; i++) {
    if (!r) { lineas.push(c.t('Tiempo de espera agotado para esta solicitud.', 'Request timed out.')); continue; }
    const ms = r.ms === 0 ? 0 : r.ms + (i % 3 === 1 ? 1 : 0);
    tiempos.push(ms);
    const tiempo = ms === 0 ? c.t('tiempo<1m', 'time<1ms') : c.t(`tiempo=${ms}ms`, `time=${ms}ms`);
    lineas.push(v6 ? c.t(`Respuesta desde ${d.ip}: ${tiempo}`, `Reply from ${d.ip}: ${tiempo}`) :
      c.t(`Respuesta desde ${d.ip}: bytes=32 ${tiempo} TTL=${r.ttl}`, `Reply from ${d.ip}: bytes=32 ${tiempo} TTL=${r.ttl}`));
  }
  const recibidos = tiempos.length, perdidos = cuenta - recibidos, porcentaje = Math.round(perdidos * 100 / cuenta);
  lineas.push('', c.t(`Estadísticas de ping para ${d.ip}:`, `Ping statistics for ${d.ip}:`));
  lineas.push(en ? `    Packets: Sent = ${cuenta}, Received = ${recibidos}, Lost = ${perdidos} (${porcentaje}% loss),` :
    `    Paquetes: enviados = ${cuenta}, recibidos = ${recibidos}, perdidos = ${perdidos}\n    (${porcentaje}% perdidos),`);
  if (recibidos) {
    const min = Math.min(...tiempos), max = Math.max(...tiempos), media = Math.round(tiempos.reduce((a, b) => a + b, 0) / recibidos);
    lineas.push(c.t('Tiempos aproximados de ida y vuelta en milisegundos:', 'Approximate round trip times in milli-seconds:'),
      en ? `    Minimum = ${min}ms, Maximum = ${max}ms, Average = ${media}ms` : `    Mínimo = ${min}ms, Máximo = ${max}ms, Media = ${media}ms`);
  }
  return salir(c, recibidos ? 0 : 1, lineas.join('\n'));
});
definir('Test-Connection', {
  parametros: [['ComputerName', { tipo: 'lista', pos: 0, obligatorio: true, alias: ['CN', 'IPAddress', '__SERVER', 'Server', 'Destination'] }],
    ['Count', 'numero'], ['Quiet', 'switch'], ['BufferSize', 'numero']],
  ejecutar(c) {
    const fuera = [];
    for (const n of c.p.ComputerName) {
      const d = destino(c.eq, n), r = d && respuesta(d.ip);
      if (c.p.Quiet) { fuera.push(Boolean(r)); continue; }
      if (!r) {
        c.error({ mensaje: d ? c.t(`Error en la prueba de conexión con el equipo '${n}': Error debido a la falta de recursos`, `Testing connection to computer '${n}' failed: Error due to lack of resources`) :
          c.t(`Error en la prueba de conexión con el equipo '${n}': No se conoce este host`, `Testing connection to computer '${n}' failed: No such host is known`),
        categoria: 'ResourceUnavailable', objetivo: n, excepcion: 'PingException', id: 'TestConnectionException' });
        continue;
      }
      for (let i = 0; i < (c.p.Count ?? 4); i++) {
        fuera.push(new Obj('System.Management.ManagementObject#root\\cimv2\\Win32_PingStatus', { Source: c.eq.equipo, Destination: n,
          IPV4Address: d.ip.includes(':') ? IP : d.ip, IPV6Address: d.ip.includes(':') ? d.ip : '', Bytes: 32, 'Time(ms)': r.ms + (i % 3 === 1 && r.ms ? 1 : 0),
          ResponseTime: r.ms, StatusCode: 0, Address: n }, { vista: 'ping' }));
      }
    }
    return fuera;
  } });

// --- Conexiones TCP: Get-NetTCPConnection y netstat.
const RED_TCP = { tipoComando: 'Function', modulo: 'NetTCPIP', version: '1.0.0.0' };
const ESTADOS = ['Closed', 'Listen', 'SynSent', 'SynReceived', 'Established', 'FinWait1', 'FinWait2', 'CloseWait', 'Closing', 'LastAck', 'TimeWait', 'DeleteTCB', 'Bound'];
function sinCoincidencias(c, clase, propiedad, valor) {
  c.error({ mensaje: c.t(`No se encontraron objetos ${clase} coincidentes por la propiedad '${propiedad}' con el valor '${valor}'. Compruebe el valor de la propiedad y vuelva a intentarlo.`,
    `No ${clase} objects found with property '${propiedad}' equal to '${valor}'.  Verify the value of the property and retry.`),
  categoria: 'ObjectNotFound', objetivo: aTexto(valor), excepcion: 'CimJobException', id: 'CmdletizationQuery_NotFound_' + propiedad });
}
definir('Get-NetTCPConnection', { ...RED_TCP, clase: 'Get-NetTCPConnection',
  parametros: [['LocalAddress', { tipo: 'lista', pos: 0 }], ['LocalPort', { tipo: 'listaValores', pos: 1 }], ['RemoteAddress', 'lista'], ['RemotePort', 'listaValores'],
    ['State', { tipo: 'conjunto', lista: true, valores: ESTADOS }], ['OwningProcess', 'listaValores']],
  ejecutar(c) {
    let filas = c.eq.conexiones.slice();
    const filtros = [['LocalAddress', 'local', aTexto], ['LocalPort', 'puertoLocal', aNumero], ['RemoteAddress', 'remota', aTexto], ['RemotePort', 'puertoRemoto', aNumero],
      ['State', 'estado', aTexto], ['OwningProcess', 'pid', aNumero]];
    for (const [param, campo, conv] of filtros) {
      if (c.p[param] === undefined) continue;
      const valores = lista(c.p[param]).map(conv);
      filas = filas.filter(f => valores.some(v => typeof v === 'number' ? f[campo] === v : comodin(v).test(String(f[campo]))));
      if (!filas.length) { sinCoincidencias(c, 'MSFT_NetTCPConnection', param, valores.join(', ')); return []; }
    }
    return filas.sort((a, b) => b.local.localeCompare(a.local) || a.puertoLocal - b.puertoLocal).map(f =>
      new Obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/StandardCimv2/MSFT_NetTCPConnection', { LocalAddress: f.local, LocalPort: f.puertoLocal,
        RemoteAddress: f.remota, RemotePort: f.puertoRemoto, State: f.estado, AppliedSetting: f.estado === 'Established' ? 'Internet' : null,
        OwningProcess: f.pid, CreationTime: new Fecha(PS.EquipoDatos.ARRANQUE.ms), OffloadState: 'InHost' }, { vista: 'tcp' }));
  } });
nativo('netstat', c => {
  const banderas = c.p.args.filter(a => /^[-/]/.test(a)).map(a => a.slice(1).toLowerCase()).join('');
  if (/[^anoqb]/.test(banderas)) return salir(c, 1, c.t('\nMuestra estadísticas de protocolo y conexiones de red TCP/IP actuales.\n\nNETSTAT [-a] [-b] [-e] [-f] [-n] [-o] [-p proto] [-r] [-s] [-x] [-t] [intervalo]',
    '\nDisplays protocol statistics and current TCP/IP network connections.\n\nNETSTAT [-a] [-b] [-e] [-f] [-n] [-o] [-p proto] [-r] [-s] [-x] [-t] [interval]'));
  if (banderas.includes('b') && !c.eq.elevado) {
    return salir(c, 1, c.t('La operación solicitada requiere elevación.', 'The requested operation requires elevation.'));
  }
  const todas = banderas.includes('a'), pid = banderas.includes('o');
  const estado = { Listen: c.t('ESCUCHANDO', 'LISTENING'), Established: c.t('ESTABLECIDO', 'ESTABLISHED') };
  const cabecera = c.t('  Proto  Dirección local          Dirección remota        Estado', '  Proto  Local Address          Foreign Address        State');
  const filas = c.eq.conexiones.filter(f => todas || f.estado !== 'Listen')
    .sort((a, b) => a.local.localeCompare(b.local) || a.puertoLocal - b.puertoLocal)
    .map(f => {
      const remota = f.estado === 'Listen' ? (banderas.includes('n') ? '0.0.0.0:0' : c.eq.equipo + ':0') : `${f.remota}:${f.puertoRemoto}`;
      return ('  ' + 'TCP'.padEnd(7) + `${f.local}:${f.puertoLocal}`.padEnd(23) + remota.padEnd(23) + (pid ? estado[f.estado].padEnd(16) + f.pid : estado[f.estado])).trimEnd();
    });
  const lineas = ['', c.t('Conexiones activas', 'Active Connections'), '', cabecera + (pid ? c.t('           PID', '           PID') : ''), ...filas];
  if (banderas.includes('b')) {
    const nombre = p => c.eq.procesos.find(x => x.id === p)?.nombre;
    lineas.splice(4, filas.length, ...c.eq.conexiones.filter(f => todas || f.estado !== 'Listen').flatMap((f, k) => [filas[k], ` [${nombre(f.pid) ?? 'System'}${nombre(f.pid) && nombre(f.pid) !== 'System' ? '.exe' : ''}]`]));
  }
  return salir(c, 0, lineas.join('\n'));
});

// --- El cortafuegos de Windows Defender.
const SEGURIDAD_RED = { tipoComando: 'Function', modulo: 'NetSecurity', version: '2.0.0.0' };
const GRUPOS = { 'RemoteDesktop-UserMode-In-TCP': '@FirewallAPI.dll,-28752', 'RemoteDesktop-UserMode-In-UDP': '@FirewallAPI.dll,-28752',
  'FPS-ICMP4-ERQ-In': '@FirewallAPI.dll,-28502', 'FPS-SMB-In-TCP': '@FirewallAPI.dll,-28502', 'WINRM-HTTP-In-TCP': '@FirewallAPI.dll,-30267' };
const VERDAD = ['True', 'False', 'NotConfigured'];
function denegadoCim(c, clase) {
  c.error({ mensaje: c.t('Acceso denegado. ', 'Access is denied. '), categoria: 'PermissionDenied', objetivo: clase,
    tipoObjetivo: 'root/standardcimv2/' + clase, excepcion: 'CimException', id: 'Windows System Error 5' });
  return false;
}
function objPerfil(eq, p) {
  const nc = 'NotConfigured';
  return new Obj('Microsoft.Management.Infrastructure.CimInstance#root/standardcimv2/MSFT_NetFirewallProfile', { Name: p.nombre, Enabled: p.habilitado,
    DefaultInboundAction: nc, DefaultOutboundAction: nc, AllowInboundRules: nc, AllowLocalFirewallRules: nc, AllowLocalIPsecRules: nc, AllowUserApps: nc,
    AllowUserPorts: nc, AllowUnicastResponseToMulticast: nc, NotifyOnListen: true, EnableStealthModeForIPsec: nc,
    LogFileName: '%systemroot%\\system32\\LogFiles\\Firewall\\pfirewall.log', LogMaxSizeKilobytes: 4096, LogAllowed: false, LogBlocked: false, LogIgnored: nc,
    DisabledInterfaceAliases: [nc] }, { vista: 'listaCompleta' });
}
function perfilesPedidos(c) {
  const nombres = lista(c.p.Name ?? c.p.Profile ?? '*').map(aTexto).flatMap(n => n.toLowerCase() === 'any' ? ['*'] : n.split(/\s*,\s*/));
  const fuera = c.eq.perfiles.filter(p => nombres.some(n => comodin(n).test(p.nombre)));
  for (const n of nombres) if (!tieneComodin(n) && !c.eq.perfiles.some(p => p.nombre.toLowerCase() === n.toLowerCase())) sinCoincidencias(c, 'MSFT_NetFirewallProfile', 'Name', n);
  return fuera;
}
definir('Get-NetFirewallProfile', { ...SEGURIDAD_RED, clase: 'Get-NetFirewallProfile',
  parametros: [['Name', { tipo: 'lista', pos: 0, alias: ['Profile'] }], ['All', 'switch'], ['PolicyStore', {}]],
  ejecutar: c => perfilesPedidos(c).map(p => objPerfil(c.eq, p)) });
definir('Set-NetFirewallProfile', { ...SEGURIDAD_RED, clase: 'Set-NetFirewallProfile', cambia: true,
  parametros: [['Name', { tipo: 'lista', pos: 0, alias: ['Profile'] }], ['Enabled', { tipo: 'conjunto', valores: VERDAD }], ['All', 'switch'],
    ['DefaultInboundAction', {}], ['DefaultOutboundAction', {}], ['PassThru', 'switch']],
  ejecutar(c) {
    const pedidos = perfilesPedidos(c);
    if (!c.siDebe('Set', pedidos.map(p => p.nombre).join(', ')) || !c.eq.elevado && !denegadoCim(c, 'MSFT_NetFirewallProfile')) return [];
    if (c.p.Enabled && c.p.Enabled !== 'NotConfigured') {
      const habilitado = c.p.Enabled === 'True';
      c.eq.perfiles = c.eq.perfiles.map(p => pedidos.includes(p) ? { ...p, habilitado } : p);
    }
    return c.p.PassThru ? perfilesPedidos(c).map(p => objPerfil(c.eq, p)) : [];
  } });
function objRegla(eq, r) {
  return new Obj('Microsoft.Management.Infrastructure.CimInstance#root/standardcimv2/MSFT_NetFirewallRule', { Name: r.nombre, DisplayName: r.mostrar,
    Description: r.descripcion, DisplayGroup: r.grupo, Group: r.propia ? r.grupo : GRUPOS[r.nombre] ?? '', Enabled: r.habilitada, Profile: r.perfil, Platform: [],
    Direction: r.direccion, Action: r.accion, EdgeTraversalPolicy: 'Block', LooseSourceMapping: false, LocalOnlyMapping: false, Owner: '', PrimaryStatus: 'OK',
    Status: eq.t('Se analizó la regla correctamente desde el almacén. (65536)', 'The rule was parsed successfully from the store. (65536)'),
    EnforcementStatus: 'NotApplicable', PolicyStoreSource: 'PersistentStore', PolicyStoreSourceType: 'Local', RemoteDynamicKeywordAddresses: [],
    PolicyAppId: '', PackageFamilyName: '' }, { vista: 'listaCompleta', ref: { regla: r.nombre } });
}
function reglasPedidas(c) {
  const eq = c.eq;
  const entrada = c.p.Name === undefined && c.p.DisplayName === undefined && c.p.DisplayGroup === undefined && c.p.Group === undefined ? (c.p.InputObject !== undefined ? lista(c.p.InputObject) : c.entrada ?? []) : [];
  if (entrada.length) return entrada.map(o => eq.reglas.find(r => r.nombre === (o instanceof Obj ? o.ref?.regla ?? V.propiedad(o, 'Name') : aTexto(o)))).filter(Boolean);
  let fuera = eq.reglas;
  for (const [param, campo] of [['Name', 'nombre'], ['DisplayName', 'mostrar'], ['DisplayGroup', 'grupo'], ['Group', 'grupo']]) {
    if (c.p[param] === undefined) continue;
    const valores = lista(c.p[param]).map(aTexto);
    fuera = fuera.filter(r => valores.some(v => comodin(v).test(r[campo]) || (param === 'Group' && GRUPOS[r.nombre] === v)));
    if (!fuera.length) { sinCoincidencias(c, 'MSFT_NetFirewallRule', param, valores.join(', ')); return []; }
  }
  for (const [param, campo] of [['Enabled', 'habilitada'], ['Direction', 'direccion'], ['Action', 'accion']]) {
    if (c.p[param] === undefined) continue;
    fuera = fuera.filter(r => String(r[campo]).toLowerCase() === aTexto(c.p[param]).toLowerCase());
  }
  return fuera;
}
const PARAMETROS_REGLA = [['Name', { tipo: 'lista', pos: 0, alias: ['ID'] }], ['DisplayName', 'lista'], ['DisplayGroup', 'lista'], ['Group', 'lista'],
  ['InputObject', { tipo: 'valor', tuberia: true }]];
definir('Get-NetFirewallRule', { ...SEGURIDAD_RED, clase: 'Get-NetFirewallRule',
  parametros: [...PARAMETROS_REGLA, ['Enabled', { tipo: 'conjunto', valores: VERDAD }], ['Direction', { tipo: 'conjunto', valores: ['Inbound', 'Outbound'] }],
    ['Action', { tipo: 'conjunto', valores: ['Allow', 'Block', 'NotConfigured'] }], ['PolicyStore', {}], ['All', 'switch']],
  ejecutar: c => reglasPedidas(c).map(r => objRegla(c.eq, r)) });
definir('Get-NetFirewallPortFilter', { ...SEGURIDAD_RED, clase: 'Get-NetFirewallPortFilter', parametros: [['AssociatedNetFirewallRule', { tipo: 'valor', tuberia: true }], ['All', 'switch']],
  ejecutar(c) {
    const reglas = c.p.All ? c.eq.reglas : reglasPedidas({ ...c, p: { InputObject: c.p.AssociatedNetFirewallRule } });
    return reglas.map(r => new Obj('Microsoft.Management.Infrastructure.CimInstance#root/standardcimv2/MSFT_NetProtocolPortFilter', { Protocol: r.protocolo,
      LocalPort: r.puerto, RemotePort: 'Any', IcmpType: 'Any', DynamicTarget: 'Any' }, { vista: 'listaCompleta' }));
  } });
let contadorReglas = 0;
definir('New-NetFirewallRule', { ...SEGURIDAD_RED, clase: 'New-NetFirewallRule', cambia: true,
  parametros: [['DisplayName', { obligatorio: true }], ['Name', {}], ['Description', {}], ['Group', {}],
    ['Direction', { tipo: 'conjunto', valores: ['Inbound', 'Outbound'] }], ['Action', { tipo: 'conjunto', valores: ['Allow', 'Block', 'NotConfigured'] }],
    ['Protocol', {}], ['LocalPort', { tipo: 'lista' }], ['RemotePort', { tipo: 'lista' }], ['RemoteAddress', { tipo: 'lista' }], ['LocalAddress', { tipo: 'lista' }],
    ['Program', {}], ['Profile', { tipo: 'lista' }], ['Enabled', { tipo: 'conjunto', valores: VERDAD }]],
  ejecutar(c) {
    const eq = c.eq;
    if (!c.siDebe('New', c.p.DisplayName) || !eq.elevado && !denegadoCim(c, 'MSFT_NetFirewallRule')) return [];
    contadorReglas += 1;
    const regla = { nombre: c.p.Name ?? `{8f3d${String(contadorReglas).padStart(4, '0')}-4b1e-4c2a-9d6f-7a5e3c1b2d90}`, mostrar: c.p.DisplayName,
      grupo: c.p.Group ?? '', protocolo: c.p.Protocol ? aTexto(c.p.Protocol).toUpperCase() : 'Any', puerto: c.p.LocalPort ? c.p.LocalPort.join(',') : 'Any',
      remotas: c.p.RemoteAddress ?? ['Any'], perfil: c.p.Profile ? c.p.Profile.join(', ') : 'Any', descripcion: c.p.Description ?? '',
      habilitada: c.p.Enabled ? c.p.Enabled === 'True' : true, direccion: c.p.Direction ?? 'Inbound', accion: c.p.Action ?? 'Allow', propia: true };
    if (regla.protocolo === 'ANY') regla.protocolo = 'Any';
    eq.reglas = [...eq.reglas, regla];
    return [objRegla(eq, regla)];
  } });
function definirCambioRegla(nombre, operacion, cambios, parametros = []) {
  definir(nombre, { ...SEGURIDAD_RED, clase: nombre, cambia: true, parametros: [...PARAMETROS_REGLA, ['PassThru', 'switch'], ...parametros],
    ejecutar(c) {
      const eq = c.eq, pedidas = reglasPedidas(c);
      if (!pedidas.length || !c.siDebe(operacion, pedidas.map(r => r.mostrar).join(', '))) return [];
      if (!eq.elevado && !denegadoCim(c, 'MSFT_NetFirewallRule')) return [];
      if (cambios === null) { eq.reglas = eq.reglas.filter(r => !pedidas.includes(r)); return []; }
      eq.reglas = eq.reglas.map(r => pedidas.includes(r) ? { ...r, ...cambios(c, r) } : r);
      return c.p.PassThru ? eq.reglas.filter(r => pedidas.some(x => x.nombre === r.nombre)).map(r => objRegla(eq, r)) : [];
    } });
}
definirCambioRegla('Enable-NetFirewallRule', 'Enable', () => ({ habilitada: true }));
definirCambioRegla('Disable-NetFirewallRule', 'Disable', () => ({ habilitada: false }));
definirCambioRegla('Remove-NetFirewallRule', 'Delete', null);
definirCambioRegla('Set-NetFirewallRule', 'Set', (c, r) => ({ habilitada: c.p.Enabled ? c.p.Enabled === 'True' : r.habilitada, accion: c.p.Action ?? r.accion,
  mostrar: c.p.NewDisplayName ?? r.mostrar, perfil: c.p.Profile ? c.p.Profile.join(', ') : r.perfil, puerto: c.p.LocalPort ? c.p.LocalPort.join(',') : r.puerto }),
[['Enabled', { tipo: 'conjunto', valores: VERDAD }], ['Action', { tipo: 'conjunto', valores: ['Allow', 'Block', 'NotConfigured'] }], ['NewDisplayName', {}],
  ['Profile', { tipo: 'lista' }], ['LocalPort', { tipo: 'lista' }], ['Direction', {}], ['Protocol', {}]]);

// --- Microsoft Defender.
const DEFENDER = { tipoComando: 'Function', modulo: 'ConfigDefender', version: '1.0' };
function estadoDefender(eq) {
  const d = eq.defender;
  return { AMEngineVersion: d.motor, AMProductVersion: '4.18.24090.11', AMRunningMode: 'Normal', AMServiceEnabled: true, AMServiceVersion: '4.18.24090.11',
    AntispywareEnabled: true, AntispywareSignatureLastUpdated: new Fecha(d.firmasFecha), AntispywareSignatureVersion: d.firmas, AntivirusEnabled: true,
    AntivirusSignatureLastUpdated: new Fecha(d.firmasFecha), AntivirusSignatureVersion: d.firmas, BehaviorMonitorEnabled: d.comportamiento,
    ComputerID: '6B1F0C7E-3D24-4A8B-9E51-2C7D8F0A4B13', ComputerState: d.amenazas.some(a => a.activa) ? 2 : 0, FullScanAge: 4294967295,
    FullScanEndTime: null, IoavProtectionEnabled: d.ioav, IsTamperProtected: false, NISEnabled: true, OnAccessProtectionEnabled: d.tiempoReal,
    QuickScanAge: d.ultimoRapido >= eq.reloj - 86400000 ? 0 : 1, QuickScanEndTime: new Fecha(d.ultimoRapido), RealTimeProtectionEnabled: d.tiempoReal, PSComputerName: '' };
}
definir('Get-MpComputerStatus', { ...DEFENDER, clase: 'Get-MpComputerStatus', parametros: [],
  ejecutar: c => [new Obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Defender/MSFT_MpComputerStatus', estadoDefender(c.eq), { vista: 'listaCompleta' })] });
definir('Get-MpPreference', { ...DEFENDER, clase: 'Get-MpPreference', parametros: [],
  ejecutar(c) {
    const d = c.eq.defender, exclusiones = c.eq.elevado ? (d.exclusiones?.length ? d.exclusiones : null) : ['N/A: Must be an administrator to view exclusions'];
    return [new Obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Defender/MSFT_MpPreference', { CheckForSignaturesBeforeRunningScan: false,
      DisableBehaviorMonitoring: !d.comportamiento, DisableIOAVProtection: !d.ioav, DisableRealtimeMonitoring: !d.tiempoReal, DisableScanningNetworkFiles: false,
      ExclusionExtension: c.eq.elevado ? null : exclusiones, ExclusionPath: exclusiones, ExclusionProcess: c.eq.elevado ? null : exclusiones,
      MAPSReporting: 2, PUAProtection: 0, QuarantinePurgeItemsAfterDelay: 90, ScanAvgCPULoadFactor: 50, ScanScheduleDay: 0, ScanScheduleQuickScanTime: '00:00:00',
      SignatureUpdateInterval: 0, SubmitSamplesConsent: 1, PSComputerName: '' }, { vista: 'listaCompleta' })];
  } });
definir('Set-MpPreference', { ...DEFENDER, clase: 'Set-MpPreference', cambia: true,
  parametros: [['DisableRealtimeMonitoring', 'valor'], ['DisableBehaviorMonitoring', 'valor'], ['DisableIOAVProtection', 'valor'], ['ExclusionPath', 'lista'],
    ['Force', 'switch']],
  ejecutar(c) {
    const eq = c.eq;
    if (!c.siDebe('Set-MpPreference', 'MSFT_MpPreference')) return [];
    if (!eq.elevado) {
      return c.error({ mensaje: c.t('No tienes permisos suficientes para realizar la operación solicitada.', "You don't have enough permissions to perform the requested operation."),
        categoria: 'PermissionDenied', objetivo: 'MSFT_MpPreference', tipoObjetivo: 'root\\Microsoft\\...FT_MpPreference', excepcion: 'CimException', id: 'HRESULT 0xc0000142' });
    }
    const d = eq.defender;
    if (c.p.DisableRealtimeMonitoring !== undefined) {
      const tiempoReal = !aBool(c.p.DisableRealtimeMonitoring);
      if (tiempoReal !== d.tiempoReal) eq.evento(tiempoReal ? 5000 : 5001, {});
      d.tiempoReal = tiempoReal;
    }
    if (c.p.DisableBehaviorMonitoring !== undefined) d.comportamiento = !aBool(c.p.DisableBehaviorMonitoring);
    if (c.p.DisableIOAVProtection !== undefined) d.ioav = !aBool(c.p.DisableIOAVProtection);
    if (c.p.ExclusionPath) d.exclusiones = c.p.ExclusionPath;
    return [];
  } });
// Un examen busca los archivos maliciosos que hay en el disco y los deja como amenazas activas.
definir('Start-MpScan', { ...DEFENDER, clase: 'Start-MpScan',
  parametros: [['ScanType', { tipo: 'conjunto', valores: ['QuickScan', 'FullScan', 'CustomScan'] }], ['ScanPath', {}], ['AsJob', 'switch']],
  ejecutar(c) {
    const eq = c.eq, d = eq.defender;
    const dentro = ruta => !c.p.ScanPath || ruta.toLowerCase().startsWith(PS.Disco.resolver(c.p.ScanPath, c.s.cwd, eq.casa).toLowerCase());
    for (const p of d.pendientes.filter(x => eq.disco.existe(x.ruta) && dentro(x.ruta))) {
      d.pendientes = d.pendientes.filter(x => x !== p);
      d.amenazas = [...d.amenazas, { ...p, activa: true, detectada: eq.reloj }];
      eq.evento(1116, { amenaza: p.nombre, id: p.id, ruta: p.ruta, usuario: eq.equipo + '\\' + eq.usuario });
    }
    if ((c.p.ScanType ?? 'QuickScan') === 'QuickScan') d.ultimoRapido = eq.reloj;
    return [];
  } });
function objAmenaza(a) {
  return new Obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Defender/MSFT_MpThreat', { CategoryID: 8, DidThreatExecute: true,
    IsActive: a.activa, Resources: ['file:_' + a.ruta], RollupStatus: a.activa ? 33 : 1, SchemaVersion: '1.0.0.0', SeverityID: 5, ThreatID: a.id,
    ThreatName: a.nombre, TypeID: 0, PSComputerName: '' }, { vista: 'listaCompleta' });
}
definir('Get-MpThreat', { ...DEFENDER, clase: 'Get-MpThreat', parametros: [['ThreatID', 'listaValores']],
  ejecutar: c => c.eq.defender.amenazas.filter(a => !c.p.ThreatID || c.p.ThreatID.map(x => aNumero(x)).includes(a.id)).map(objAmenaza) });
definir('Get-MpThreatDetection', { ...DEFENDER, clase: 'Get-MpThreatDetection', parametros: [['ThreatID', 'listaValores']],
  ejecutar: c => c.eq.defender.amenazas.map(a => new Obj('Microsoft.Management.Infrastructure.CimInstance#ROOT/Microsoft/Windows/Defender/MSFT_MpThreatDetection', {
    ActionSuccess: !a.activa, AMProductVersion: '4.18.24090.11', CleaningActionID: a.activa ? 0 : 2, CurrentThreatExecutionStatusID: 1,
    DetectionID: '{4C8E1A2B-7D3F-4E6A-9B0C-5F2D1E8A7B63}', DetectionSourceTypeID: 3, DomainUser: c.eq.equipo + '\\' + c.eq.usuario,
    InitialDetectionTime: new Fecha(a.detectada), LastThreatStatusChangeTime: new Fecha(a.cambio ?? a.detectada), ProcessName: 'Unknown',
    RemediationTime: a.activa ? null : new Fecha(a.cambio), Resources: ['file:_' + a.ruta], ThreatID: a.id, ThreatStatusErrorCode: 0,
    ThreatStatusID: a.activa ? 1 : 3, PSComputerName: '' }, { vista: 'listaCompleta' })) });
definir('Remove-MpThreat', { ...DEFENDER, clase: 'Remove-MpThreat', cambia: true, parametros: [],
  ejecutar(c) {
    const eq = c.eq, d = eq.defender;
    if (!c.siDebe('Remove-MpThreat', 'MSFT_MpThreat')) return [];
    if (!eq.elevado) {
      return c.error({ mensaje: c.t('No tienes permisos suficientes para realizar la operación solicitada.', "You don't have enough permissions to perform the requested operation."),
        categoria: 'PermissionDenied', objetivo: 'MSFT_MpThreat', tipoObjetivo: 'root\\Microsoft\\...MSFT_MpThreat', excepcion: 'CimException', id: 'HRESULT 0xc0000142' });
    }
    for (const a of d.amenazas.filter(x => x.activa)) {
      const proceso = eq.procesos.find(p => p.ruta && p.ruta.toLowerCase() === a.ruta.toLowerCase());
      if (proceso) PS.Sistema.quitarProceso(eq, proceso);
      eq.disco.quitar(a.ruta);
      eq.evento(1117, { amenaza: a.nombre, id: a.id, ruta: a.ruta, usuario: eq.equipo + '\\' + eq.usuario });
    }
    d.amenazas = d.amenazas.map(a => a.activa ? { ...a, activa: false, cambio: eq.reloj } : a);
    return [];
  } });

PS.Red = { destino, respuesta, objRegla };
if (typeof module !== 'undefined') module.exports = PS.Red;
})(globalThis.CR = globalThis.CR || {});
