(function (CR) {
'use strict';
// PowerShell simulado: lo que se ejecuta en el equipo. Procesos, servicios, el Visor de eventos,
// las actualizaciones instaladas, la información del sistema y los programas (winget).
const PS = CR.PS = CR.PS || {};
if (typeof module !== 'undefined') require('./interprete');
const { definir, nativo } = PS.Comandos;
const V = PS.Valores, E = PS.EquipoDatos;
const { Obj, Tabla, Fecha, aTexto, aNumero, comodin, tieneComodin, lista } = V;

const desde = (c, campo) => c.p[campo] !== undefined ? lista(c.p[campo]) : (c.p.InputObject !== undefined ? lista(c.p.InputObject) : c.entrada ?? []);
const MICROSOFT = /^C:\\(Windows|Program Files \(x86\)\\Microsoft|ProgramData\\Microsoft|Program Files\\WindowsApps)\\/i;

// --- Procesos.
const CUENTAS_SERVICIO = { SYSTEM: ['NT AUTHORITY\\SYSTEM', 'NT AUTHORITY\\SYSTEM'], 'NETWORK SERVICE': ['NT AUTHORITY\\Servicio de red', 'NT AUTHORITY\\NETWORK SERVICE'],
  'LOCAL SERVICE': ['NT AUTHORITY\\SERVICIO LOCAL', 'NT AUTHORITY\\LOCAL SERVICE'] };
function cuentaVisible(eq, p) {
  if (p.cuenta === eq.usuario) return eq.equipo + '\\' + p.cuenta;
  if (CUENTAS_SERVICIO[p.cuenta]) return eq.t(...CUENTAS_SERVICIO[p.cuenta]);
  if (/^DWM-/.test(p.cuenta)) return 'Window Manager\\' + p.cuenta;
  if (/^UMFD-/.test(p.cuenta)) return 'Font Driver Host\\' + p.cuenta;
  return p.cuenta;
}
const propio = (eq, p) => p.cuenta === eq.usuario;
function objProceso(eq, p, conUsuario) {
  const ve = eq.elevado || propio(eq, p);
  const props = { Name: p.nombre, Id: p.id, Handles: p.handles, VM: p.ws * 3 + 4194304, WS: p.ws, PM: p.pm, NPM: p.npm,
    Path: ve ? p.ruta : null, Company: ve && p.ruta ? (MICROSOFT.test(p.ruta) ? 'Microsoft Corporation' : /notepad\+\+/i.test(p.ruta) ? 'Don HO don.h@free.fr' : null) : null,
    CPU: ve ? p.cpu : null, StartTime: ve && p.ruta ? new Fecha(p.inicio?.ms ?? p.inicio) : null, ProcessName: p.nombre, SessionId: p.si, SI: p.si };
  if (conUsuario) props.UserName = cuentaVisible(eq, p);
  return new Obj('System.Diagnostics.Process', props, { vista: conUsuario ? 'procesoUsuario' : 'proceso', texto: `System.Diagnostics.Process (${p.nombre})`,
    ref: { id: p.id } });
}
const ordenProcesos = (a, b) => a.nombre.localeCompare(b.nombre, 'en', { sensitivity: 'base' }) || a.id - b.id;
function noHayProceso(c, n, porId) {
  c.error({ mensaje: porId ? c.t(`No se encuentra ningún proceso con el identificador ${n}.`, `Cannot find a process with the process identifier ${n}.`) :
    c.t(`No se encuentra ningún proceso con el nombre "${n}". Compruebe el nombre del proceso y ejecute de nuevo el cmdlet.`,
      `Cannot find a process with the name "${n}". Verify the process name and call the cmdlet again.`),
  categoria: 'ObjectNotFound', objetivo: n, tipoObjetivo: porId ? 'Int32' : 'String', excepcion: 'ProcessCommandException',
  id: porId ? 'NoProcessFoundForGivenId' : 'NoProcessFoundForGivenName' });
}
// Los procesos que se piden por nombre, por Id o por la tubería (objetos de Get-Process).
function procesosPedidos(c) {
  const eq = c.eq, fuera = [];
  if (c.p.Id !== undefined) {
    for (const id of lista(c.p.Id).map(x => aNumero(x))) {
      const p = eq.procesos.find(x => x.id === id);
      if (p) fuera.push(p); else noHayProceso(c, id, true);
    }
    return fuera;
  }
  const entrada = c.p.Name === undefined ? desde(c, 'InputObject') : [];
  if (entrada.length) return entrada.map(o => eq.procesos.find(x => x.id === (o instanceof Obj ? o.ref?.id ?? V.propiedad(o, 'Id') : aNumero(o)))).filter(Boolean);
  for (const n of lista(c.p.Name ?? '*').map(aTexto)) {
    const hallados = eq.procesos.filter(p => comodin(n).test(p.nombre));
    if (!hallados.length && !tieneComodin(n)) noHayProceso(c, n, false);
    fuera.push(...hallados);
  }
  return fuera;
}
definir('Get-Process', { alias: ['ps', 'gps'],
  parametros: [['Name', { tipo: 'lista', pos: 0, alias: ['ProcessName'] }], ['Id', { tipo: 'listaValores', alias: ['PID'] }], ['IncludeUserName', 'switch'],
    ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    if (c.p.IncludeUserName && !c.eq.elevado) {
      return c.fallar({ mensaje: c.t('El parámetro "IncludeUserName" requiere privilegios elevados de usuario. Intente de nuevo en una sesión de Windows PowerShell con privilegios elevados ("Ejecutar como administrador").',
        'The \'IncludeUserName\' parameter requires elevated user rights. Try running the command again in a session that has been opened with elevated user rights (that is, Run as Administrator).'),
      categoria: 'InvalidOperation', excepcion: 'InvalidOperationException', id: 'IncludeUserNameRequiresElevation' });
    }
    return [...new Set(procesosPedidos(c))].sort(ordenProcesos).map(p => objProceso(c.eq, p, c.p.IncludeUserName));
  } });
const CRITICOS = new Set([0, 4, 100, 404, 612, 692, 704, 744, 768, 828]);
function quitarProceso(eq, p) {
  eq.procesos = eq.procesos.filter(x => x !== p);
  eq.conexiones = eq.conexiones.filter(x => x.pid !== p.id);
}
definir('Stop-Process', { alias: ['kill', 'spps'], cambia: true,
  parametros: [['Id', { tipo: 'listaValores', pos: 0 }], ['Name', { tipo: 'lista', alias: ['ProcessName'] }], ['InputObject', { tipo: 'valor', tuberia: true }],
    ['Force', 'switch'], ['PassThru', 'switch']],
  ejecutar(c) {
    const eq = c.eq, fuera = [];
    for (const p of procesosPedidos(c)) {
      const destino = `${p.nombre} (${p.id})`;
      if (!c.siDebe('Stop-Process', destino)) continue;
      if (!propio(eq, p) && !c.p.Force && !c.confirmar(c.t('¿Está seguro de que desea realizar esta acción?\nSe está realizando la operación "Stop-Process" en el destino "' + destino + '".',
        'Are you sure you want to perform this action?\nPerforming the operation "Stop-Process" on target "' + destino + '".'))) continue;
      if (CRITICOS.has(p.id) || (!propio(eq, p) && !eq.elevado) || p.nombre === 'MsMpEng') {
        c.error({ mensaje: c.t(`No se puede detener el proceso "${destino}" debido al error siguiente: Acceso denegado`,
          `Cannot stop process "${destino}" because of the following error: Access is denied`), categoria: 'CloseError',
        objetivo: `System.Diagnostics.Process (${p.nombre})`, tipoObjetivo: 'Process', excepcion: 'ProcessCommandException', id: 'CouldNotStopProcess' });
        continue;
      }
      quitarProceso(eq, p);
      if (c.p.PassThru) fuera.push(objProceso(eq, p));
    }
    return fuera;
  } });
const PROGRAMAS = { notepad: ['Notepad', 'C:\\Program Files\\WindowsApps\\Microsoft.WindowsNotepad_11.2410.21.0_x64__8wekyb3d8bbwe\\Notepad\\Notepad.exe'],
  calc: ['CalculatorApp', 'C:\\Program Files\\WindowsApps\\Microsoft.WindowsCalculator_11.2410.0.0_x64__8wekyb3d8bbwe\\CalculatorApp.exe'],
  msedge: ['msedge', 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'], explorer: ['explorer', 'C:\\Windows\\explorer.exe'],
  'notepad++': ['notepad++', 'C:\\Program Files\\Notepad++\\notepad++.exe'], taskmgr: ['Taskmgr', 'C:\\Windows\\System32\\taskmgr.exe'],
  powershell: ['powershell', 'C:\\Windows\\System32\\WindowsPowerShell\\v1.0\\powershell.exe'], cmd: ['cmd', 'C:\\Windows\\System32\\cmd.exe'] };
definir('Start-Process', { alias: ['saps', 'start'],
  parametros: [['FilePath', { pos: 0, obligatorio: true }], ['ArgumentList', { tipo: 'lista', pos: 1 }], ['Verb', {}], ['PassThru', 'switch'], ['Wait', 'switch'],
    ['WindowStyle', {}], ['NoNewWindow', 'switch']],
  ejecutar(c) {
    const eq = c.eq, texto = c.p.FilePath, clave = texto.toLowerCase().replace(/\.exe$/, '');
    let programa = PROGRAMAS[clave];
    if (!programa && /[\\/]/.test(texto)) {
      const ruta = PS.Disco.resolver(texto, c.s.cwd, eq.casa), nodo = eq.disco.obtener(ruta);
      if (nodo?.tipo === 'archivo' && /\.exe$/i.test(ruta)) programa = [PS.Disco.nombre(ruta).replace(/\.exe$/i, ''), eq.disco.clave(ruta)];
    }
    if (!programa) {
      return c.error({ mensaje: c.t('Este comando no se puede ejecutar debido al error: El sistema no puede encontrar el archivo especificado.',
        'This command cannot be run due to the error: The system cannot find the file specified.'), categoria: 'InvalidOperation',
      excepcion: 'InvalidOperationException', id: 'InvalidOperationException' });
    }
    const p = eq.proceso({ nombre: programa[0], id: eq.siguienteId, ruta: programa[1], cpu: 0.03, ws: 18432, pm: 3840, handles: 240 });
    eq.siguienteId += 4;
    return c.p.PassThru ? [objProceso(eq, p)] : [];
  } });

// --- Servicios.
const TIPOS_SERVICIO = { Spooler: 'Win32OwnProcess, InteractiveProcess', WinDefend: 'Win32OwnProcess', MsMpEng: 'Win32OwnProcess' };
const PROTEGIDOS = new Set(['WinDefend', 'mpssvc', 'SecurityHealthService', 'EventLog']);
const PROCESO_SERVICIO = { Spooler: ['spoolsv', 2964, 'C:\\Windows\\System32\\spoolsv.exe', 'SYSTEM'],
  TermService: ['svchost', 2044, 'C:\\Windows\\System32\\svchost.exe', 'NETWORK SERVICE'] };
function objServicio(eq, s) {
  const dependientes = eq.servicios.filter(x => x.depende.includes(s.nombre)).map(x => x.nombre);
  return new Obj('System.ServiceProcess.ServiceController', { Name: s.nombre, DisplayName: s.mostrar, Status: s.estado, StartType: s.inicio,
    ServiceType: TIPOS_SERVICIO[s.nombre] ?? 'Win32ShareProcess', CanStop: s.estado === 'Running', CanPauseAndContinue: false, CanShutdown: s.estado === 'Running',
    DependentServices: dependientes, ServicesDependedOn: s.depende, RequiredServices: s.depende, ServiceName: s.nombre, MachineName: '.' },
  { vista: 'servicio', texto: 'System.ServiceProcess.ServiceController', ref: { servicio: s.nombre } });
}
function serviciosPedidos(c) {
  const eq = c.eq, fuera = [];
  const entrada = c.p.Name === undefined && c.p.DisplayName === undefined ? desde(c, 'InputObject') : [];
  if (entrada.length) {
    return entrada.map(o => eq.servicios.find(s => s.nombre.toLowerCase() === (o instanceof Obj ? aTexto(o.ref?.servicio ?? V.propiedad(o, 'Name')) : aTexto(o)).toLowerCase()))
      .filter(Boolean);
  }
  const porNombre = c.p.DisplayName === undefined;
  for (const n of lista(c.p.Name ?? c.p.DisplayName ?? '*').map(aTexto)) {
    const hallados = eq.servicios.filter(s => comodin(n).test(porNombre ? s.nombre : s.mostrar) || (porNombre && !tieneComodin(n) && s.mostrar.toLowerCase() === n.toLowerCase()));
    if (!hallados.length && !tieneComodin(n)) {
      c.error({ mensaje: porNombre ? c.t(`No se encuentra ningún servicio con el nombre '${n}'.`, `Cannot find any service with service name '${n}'.`) :
        c.t(`No se encuentra ningún servicio con el nombre para mostrar '${n}'.`, `Cannot find any service with display name '${n}'.`),
      categoria: 'ObjectNotFound', objetivo: n, excepcion: 'ServiceCommandException', id: porNombre ? 'NoServiceFoundForGivenName' : 'NoServiceFoundForGivenDisplayName' });
    }
    fuera.push(...hallados);
  }
  return [...new Set(fuera)].sort((a, b) => a.nombre.localeCompare(b.nombre, 'en', { sensitivity: 'base' }));
}
definir('Get-Service', { alias: ['gsv'],
  parametros: [['Name', { tipo: 'lista', pos: 0, alias: ['ServiceName'] }], ['DisplayName', 'lista'], ['InputObject', { tipo: 'valor', tuberia: true }],
    ['DependentServices', 'switch'], ['RequiredServices', 'switch']],
  ejecutar: c => serviciosPedidos(c).map(s => objServicio(c.eq, s)) });
function cambiarServicio(eq, s, cambios) {
  const nuevo = { ...s, ...cambios };
  eq.servicios = eq.servicios.map(x => x === s ? nuevo : x);
  return nuevo;
}
function ponerEstado(eq, s, estado) {
  if (s.estado === estado) return s;
  const nuevo = cambiarServicio(eq, s, { estado });
  const proceso = PROCESO_SERVICIO[s.nombre];
  if (proceso && estado === 'Stopped') { const p = eq.procesos.find(x => x.id === proceso[1]); if (p) quitarProceso(eq, p); }
  if (proceso && estado === 'Running' && !eq.procesos.some(x => x.id === proceso[1])) {
    eq.procesos.push({ ...E.proceso([proceso[0], proceso[1], 420, 16, 6400, 15360, 0.05, 0, proceso[3], proceso[2]], eq.usuario), inicio: eq.reloj });
  }
  eq.evento(7036, { servicio: s.mostrar, estado });
  return nuevo;
}
function falloServicio(c, s, que, porque) {
  const textos = {
    detener: [`No se puede detener el servicio '${s.mostrar} (${s.nombre})' debido al error siguiente: `, `Service '${s.mostrar} (${s.nombre})' cannot be stopped due to the following error: `, 'CloseError', 'CouldNotStopService'],
    iniciar: [`No se puede iniciar el servicio '${s.mostrar} (${s.nombre})' debido al error siguiente: `, `Service '${s.mostrar} (${s.nombre})' cannot be started due to the following error: `, 'OpenError', 'CouldNotStartService'],
    configurar: [`No se puede configurar el servicio '${s.mostrar} (${s.nombre})' debido al error siguiente: `, `Service '${s.mostrar} (${s.nombre})' cannot be configured due to the following error: `, 'PermissionDenied', 'CouldNotSetService']
  }[que];
  const motivo = { abrir: [`No se puede abrir el servicio ${s.nombre} en el equipo '.'.`, `Cannot open ${s.nombre} service on computer '.'.`],
    iniciar: [`No se puede iniciar el servicio ${s.nombre} en el equipo '.'.`, `Cannot start service ${s.nombre} on computer '.'.`],
    denegado: ['Acceso denegado', 'Access is denied'] }[porque];
  c.error({ mensaje: c.t(textos[0] + motivo[0], textos[1] + motivo[1]), categoria: textos[2], objetivo: 'System.ServiceProcess.ServiceController',
    tipoObjetivo: 'ServiceController', excepcion: 'ServiceCommandException', id: textos[3] });
}
function definirEstado(nombre, alias, operacion, hacer) {
  definir(nombre, { alias, cambia: true,
    parametros: [['Name', { tipo: 'lista', pos: 0, alias: ['ServiceName'] }], ['DisplayName', 'lista'], ['InputObject', { tipo: 'valor', tuberia: true }],
      ['Force', 'switch'], ['PassThru', 'switch'], ['NoWait', 'switch']],
    ejecutar(c) {
      const fuera = [];
      for (const s of serviciosPedidos(c)) {
        if (!c.siDebe(c.t(...operacion), `${s.mostrar} (${s.nombre})`)) continue;
        const nuevo = hacer(c, s);
        if (nuevo && c.p.PassThru) fuera.push(objServicio(c.eq, nuevo));
      }
      return fuera;
    } });
}
function detener(c, s) {
  if (!c.eq.elevado || PROTEGIDOS.has(s.nombre)) return falloServicio(c, s, 'detener', 'abrir');
  return ponerEstado(c.eq, s, 'Stopped');
}
function iniciar(c, s) {
  if (!c.eq.elevado) return falloServicio(c, s, 'iniciar', 'abrir');
  if (s.inicio === 'Disabled') return falloServicio(c, s, 'iniciar', 'iniciar');
  return ponerEstado(c.eq, s, 'Running');
}
definirEstado('Stop-Service', ['spsv'], ['Detener servicio', 'Stop-Service'], detener);
definirEstado('Start-Service', ['sasv'], ['Iniciar servicio', 'Start-Service'], iniciar);
definirEstado('Restart-Service', [], ['Reiniciar servicio', 'Restart-Service'], (c, s) => {
  const parado = s.estado === 'Running' ? detener(c, s) : s;
  return parado ? iniciar(c, parado) : undefined;
});
definir('Set-Service', { cambia: true,
  parametros: [['Name', { pos: 0, alias: ['ServiceName', 'SN'] }], ['InputObject', { tipo: 'valor', tuberia: true }], ['DisplayName', {}], ['Description', {}],
    ['StartupType', { tipo: 'conjunto', alias: ['StartMode', 'SM', 'ST'], valores: ['Automatic', 'Manual', 'Disabled', 'Boot', 'System'] }],
    ['Status', { tipo: 'conjunto', valores: ['Running', 'Stopped', 'Paused'] }], ['PassThru', 'switch']],
  ejecutar(c) {
    const eq = c.eq, pedidos = serviciosPedidos({ ...c, p: { ...c.p, DisplayName: undefined } }), fuera = [];
    for (let s of pedidos) {
      if (!c.siDebe('Set-Service', `${s.mostrar} (${s.nombre})`)) continue;
      if (!eq.elevado || PROTEGIDOS.has(s.nombre)) { falloServicio(c, s, 'configurar', 'denegado'); continue; }
      if (c.p.StartupType && c.p.StartupType !== s.inicio) {
        eq.evento(7040, { servicio: s.mostrar, antes: s.inicio, despues: c.p.StartupType });
        s = cambiarServicio(eq, s, { inicio: c.p.StartupType });
      }
      if (c.p.DisplayName) s = cambiarServicio(eq, s, { mostrar: c.p.DisplayName });
      if (c.p.Status === 'Stopped') s = ponerEstado(eq, s, 'Stopped');
      if (c.p.Status === 'Running') {
        if (s.inicio === 'Disabled') { falloServicio(c, s, 'iniciar', 'iniciar'); continue; }
        s = ponerEstado(eq, s, 'Running');
      }
      if (c.p.PassThru) fuera.push(objServicio(eq, s));
    }
    return fuera;
  } });

// --- El Visor de eventos.
const REGISTROS = [['Application', 20971520], ['HardwareEvents', 20971520], ['Internet Explorer', 1052672], ['Key Management Service', 20971520],
  ['Microsoft-Windows-Windows Defender/Operational', 16777216], ['Security', 20971520], ['Setup', 1052672], ['System', 20971520], ['Windows PowerShell', 15728640]];
const CUENTA_INICIAL = { HardwareEvents: 0, 'Internet Explorer': 0, 'Key Management Service': 0, Setup: 25, 'Windows PowerShell': 412 };
const denegadoSeguridad = c => c.error({ mensaje: c.t('Intento de realizar una operación no autorizada.', 'Attempted to perform an unauthorized operation.'),
  categoria: 'NotSpecified', excepcion: 'UnauthorizedAccessException', id: 'System.UnauthorizedAccessException' });
function registroPedido(c, n) {
  const hallados = REGISTROS.filter(([nombre]) => comodin(n).test(nombre));
  if (!hallados.length) {
    c.error({ mensaje: c.t(`No hay registros de eventos que coincidan con "${n}" en el equipo local.`, `There is not an event log on the localhost computer that matches "${n}".`),
      categoria: 'ObjectNotFound', objetivo: n, excepcion: 'Exception', id: 'NoMatchingLogsFound' });
  }
  return hallados;
}
// Los datos de cada evento en el orden de Windows, para $_.Properties[n].Value.
function propiedadesEvento(ev) {
  const d = ev.datos, valor = Value => new Obj('System.Diagnostics.Eventing.Reader.EventProperty', { Value }, { texto: aTexto(Value) });
  const sujeto = d.sujeto ?? ['S-1-0-0', '-', '-', '0x0'];
  if (ev.id === 4625) {
    return [...sujeto, 'S-1-0-0', d.cuenta, d.dominio, '0xc000006d', '%%2313', '0xc000006a', d.tipo, 'NtLmSsp ', 'NTLM', d.estacion, '-', '-', 0, '0x0', '-', d.ip, '0']
      .map(valor);
  }
  if (ev.id === 4624) {
    return [...sujeto, d.sid, d.cuenta, d.dominio, '0x51e3a', d.tipo, d.proceso, d.paquete, d.estacion, '{00000000-0000-0000-0000-000000000000}', '-', '-', 0,
      '0x0', '-', d.ip, '0'].map(valor);
  }
  if ([4720, 4722, 4725, 4726].includes(ev.id)) return [d.cuenta, d.dominio, d.sid, ...sujeto].map(valor);
  return Object.values(d).filter(x => typeof x !== 'object').map(valor);
}
function objEvento(eq, ev) {
  const auditoria = ev.nivel === 'ok' || ev.nivel === 'fallo';
  const niveles = E.NIVELES[eq.idioma];
  return new Obj('System.Diagnostics.Eventing.Reader.EventLogRecord', { Message: ev.mensaje, Id: ev.id, Version: 0, Level: auditoria ? 0 : ev.nivel,
    Task: 0, RecordId: ev.registroId, ProviderName: ev.proveedor, LogName: ev.registro, ProcessId: auditoria ? 772 : 1020, MachineName: eq.equipo,
    UserId: auditoria ? null : 'S-1-5-18', TimeCreated: new Fecha(ev.fecha), LevelDisplayName: auditoria ? niveles[0] : niveles[ev.nivel],
    KeywordsDisplayNames: auditoria ? [niveles[ev.nivel]] : [], Properties: propiedadesEvento(ev) },
  { vista: 'evento', texto: 'System.Diagnostics.Eventing.Reader.EventLogRecord' });
}
function filtroTabla(c, t) {
  const leer = (...claves) => { for (const k of claves) if (t.tiene(k)) return t.obtener(k); return undefined; };
  const ids = leer('Id', 'EventID');
  const nivel = leer('Level');
  const inicio = leer('StartTime'), fin = leer('EndTime');
  return { logs: lista(leer('LogName') ?? []).map(aTexto), proveedores: lista(leer('ProviderName') ?? []).map(aTexto),
    prueba: ev => (ids === undefined || lista(ids).map(x => aNumero(x)).includes(ev.id)) &&
      (nivel === undefined || lista(nivel).map(x => aNumero(x)).includes(ev.nivel === 'ok' || ev.nivel === 'fallo' ? 0 : ev.nivel)) &&
      (inicio === undefined || ev.fecha >= V.convertir('datetime', inicio).ms) && (fin === undefined || ev.fecha <= V.convertir('datetime', fin).ms) };
}
definir('Get-WinEvent', { modulo: 'Microsoft.PowerShell.Diagnostics',
  parametros: [['LogName', { tipo: 'lista', pos: 0 }], ['ListLog', 'lista'], ['ProviderName', 'lista'], ['MaxEvents', 'numero'], ['Oldest', 'switch'],
    ['FilterHashtable', { tipo: 'listaValores' }], ['ComputerName', {}], ['Force', 'switch']],
  ejecutar(c) {
    const eq = c.eq;
    if (c.p.ListLog) {
      const fuera = [];
      for (const n of c.p.ListLog) {
        for (const [nombre, tam] of registroPedido(c, n)) {
          if (nombre === 'Security' && !eq.elevado) { if (!tieneComodin(n)) denegadoSeguridad(c); continue; }
          fuera.push(new Obj('System.Diagnostics.Eventing.Reader.EventLogConfiguration', { LogMode: 'Circular', MaximumSizeInBytes: tam,
            RecordCount: eq.contadores[nombre] ?? CUENTA_INICIAL[nombre] ?? 0, LogName: nombre, IsEnabled: true, LogType: 'Administrative' }, { vista: 'registro' }));
        }
      }
      return fuera;
    }
    let logs = [], proveedores = c.p.ProviderName ?? [], prueba = () => true;
    if (c.p.FilterHashtable) {
      const t = c.p.FilterHashtable.find(x => x instanceof Tabla);
      if (!t) return c.fallar({ mensaje: c.t('No se puede convertir el valor en el tipo System.Collections.Hashtable.', 'Cannot convert the value to type System.Collections.Hashtable.'),
        categoria: 'InvalidArgument', excepcion: 'ParameterBindingException', id: 'CannotConvertArgumentNoMessage' });
      ({ logs, proveedores, prueba } = filtroTabla(c, t));
      if (!logs.length && !proveedores.length) {
        return c.fallar({ mensaje: c.t('Debe especificar al menos una de las claves LogName, ProviderName o Path en la tabla hash.',
          'You must specify at least one of the LogName, ProviderName or Path keys in the hashtable.'), categoria: 'InvalidArgument', excepcion: 'Exception', id: 'LogProviderOrPathKeyMissing' });
      }
    } else if (c.p.LogName) logs = c.p.LogName;
    else if (!proveedores.length) logs = ['*'];
    const nombres = new Set();
    for (const n of logs) {
      for (const [nombre] of registroPedido(c, n)) {
        if (nombre === 'Security' && !eq.elevado) { if (!tieneComodin(n)) { denegadoSeguridad(c); return []; } continue; }
        nombres.add(nombre);
      }
    }
    let eventos = eq.eventos.filter(ev => (nombres.has(ev.registro) || (proveedores.length && proveedores.some(p => comodin(p).test(ev.proveedor)))) && prueba(ev));
    if (proveedores.length && logs.length) eventos = eventos.filter(ev => proveedores.some(p => comodin(p).test(ev.proveedor)));
    if (!eventos.some(ev => ev.registro === 'Security') && proveedores.some(p => /security-auditing/i.test(p)) && !eq.elevado) { denegadoSeguridad(c); return []; }
    eventos = eventos.slice().sort((a, b) => (b.fecha - a.fecha) || (b.registroId - a.registroId));
    if (c.p.Oldest) eventos.reverse();
    if (c.p.MaxEvents !== undefined) eventos = eventos.slice(0, c.p.MaxEvents);
    if (!eventos.length) {
      return c.error({ mensaje: c.t('No se encontraron eventos que coincidan con los criterios de selección especificados.', 'No events were found that match the specified selection criteria.'),
        categoria: 'ObjectNotFound', excepcion: 'Exception', id: 'NoMatchingEventsFound' });
    }
    return eventos.map(ev => objEvento(eq, ev));
  } });

// --- Actualizaciones e información del sistema.
definir('Get-HotFix', { parametros: [['Id', { tipo: 'lista', pos: 0 }], ['Description', 'lista']],
  ejecutar(c) {
    let lista_ = E.HOTFIX;
    if (c.p.Id) lista_ = lista_.filter(([id]) => c.p.Id.some(x => comodin(x).test(id)));
    if (c.p.Description) lista_ = lista_.filter(([, d]) => c.p.Description.some(x => comodin(x).test(d)));
    return lista_.map(([id, descripcion, fecha]) => {
      const [m, d, a] = fecha.split('/').map(Number);
      return new Obj('System.Management.ManagementObject#root\\cimv2\\Win32_QuickFixEngineering', { Source: c.eq.equipo, Description: descripcion,
        HotFixID: id, InstalledBy: 'NT AUTHORITY\\SYSTEM', InstalledOn: Fecha.de(a, m, d) }, { vista: 'hotfix' });
    });
  } });
function informacionEquipo(eq) {
  const ram = 17179869184, arranque = E.ARRANQUE;
  return { WindowsBuildLabEx: '26100.1.amd64fre.ge_release.240331-1435', WindowsCurrentVersion: '6.3', WindowsEditionId: 'Professional',
    WindowsInstallationType: 'Client', WindowsInstallDateFromRegistry: Fecha.de(2024, 10, 1, 9, 23), WindowsProductName: 'Windows 10 Pro',
    WindowsRegisteredOwner: eq.usuario, WindowsSystemRoot: 'C:\\WINDOWS', WindowsVersion: '2009', BiosManufacturer: 'American Megatrends International, LLC.',
    BiosSMBIOSBIOSVersion: '1.17.0', CsDNSHostName: eq.equipo, CsDomain: 'WORKGROUP', CsManufacturer: 'Micro-Star International Co., Ltd.',
    CsModel: 'MS-7C91', CsName: eq.equipo, CsNumberOfLogicalProcessors: 8, CsNumberOfProcessors: 1, CsProcessors: ['AMD Ryzen 5 5600G with Radeon Graphics'],
    CsTotalPhysicalMemory: ram, CsUserName: eq.equipo + '\\' + eq.usuario, CsWorkgroup: 'WORKGROUP', OsName: eq.t('Microsoft Windows 11 Pro', 'Microsoft Windows 11 Pro'),
    OsType: 'WINNT', OsOperatingSystemSKU: 'ProfessionalEdition', OsVersion: '10.0.26100', OsBuildNumber: '26100', OsLocale: eq.t('es-ES', 'en-US'),
    OsLanguage: eq.t('es-ES', 'en-US'), OsLastBootUpTime: arranque, OsUptime: eq.t('02:12:00', '02:12:00'), OsArchitecture: eq.t('64 bits', '64-bit'),
    OsWindowsDirectory: 'C:\\WINDOWS', OsSystemDrive: 'C:', OsTotalVisibleMemorySize: ram / 1024, OsFreePhysicalMemory: 9411240,
    OsInstallDate: Fecha.de(2024, 10, 1, 9, 23), OsRegisteredUser: eq.usuario, TimeZone: eq.t('(UTC+01:00) Bruselas, Copenhague, Madrid, París', '(UTC+01:00) Brussels, Copenhagen, Madrid, Paris'),
    LogonServer: '\\\\' + eq.equipo, PowerPlatformRole: 'Desktop', HyperVisorPresent: false };
}
definir('Get-ComputerInfo', { parametros: [['Property', { tipo: 'lista', pos: 0 }]],
  ejecutar(c) {
    const todo = informacionEquipo(c.eq);
    if (!c.p.Property) return [new Obj('Microsoft.PowerShell.Commands.ComputerInfo', todo, { vista: 'listaCompleta' })];
    const elegidas = Object.keys(todo).filter(k => c.p.Property.some(x => comodin(x).test(k)));
    return [new Obj('Microsoft.PowerShell.Commands.ComputerInfo', Object.fromEntries(elegidas.map(k => [k, todo[k]])), { vista: elegidas.length > 4 ? 'listaCompleta' : undefined })];
  } });

// --- winget: instalar y quitar programas.
const DESCARGAS = { '7zip.7zip': 'https://www.7-zip.org/a/7z2408-x64.exe',
  'Git.Git': 'https://github.com/git-for-windows/git/releases/download/v2.47.0.windows.1/Git-2.47.0-64-bit.exe',
  'Mozilla.Firefox': 'https://download-installer.cdn.mozilla.net/pub/firefox/releases/132.0.2/win64/es-ES/Firefox%20Setup%20132.0.2.exe',
  'Notepad++.Notepad++': 'https://github.com/notepad-plus-plus/notepad-plus-plus/releases/download/v8.7.1/npp.8.7.1.Installer.x64.exe',
  'Python.Python.3.13': 'https://www.python.org/ftp/python/3.13.0/python-3.13.0-amd64.exe',
  'VideoLAN.VLC': 'https://get.videolan.org/vlc/3.0.21/win64/vlc-3.0.21-win64.exe',
  'WiresharkFoundation.Wireshark': 'https://2.na.dl.wireshark.org/win64/Wireshark-4.4.2-x64.exe' };
const DESINSTALAR = 'HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\';
const WINGET = {
  es: { nombre: 'Nombre', version: 'Versión', disponible: 'Disponible', origen: 'Origen', encontrado: 'Encontrado', versionDe: 'Versión',
    nada: 'No se encontró ningún paquete que coincida con los criterios de entrada.', varios: 'Varios paquetes coinciden con los criterios de entrada. Por favor refine la entrada.',
    licencia: 'La licencia de esta aplicación la concede su propietario.', terceros: 'Microsoft no es responsable de los paquetes de terceros y tampoco concede ninguna licencia para ellos.',
    descargando: 'Descargando', hash: 'El hash del instalador se verificó correctamente', instalando: 'Iniciando instalación del paquete...', instalado: 'Instalado correctamente',
    existe: 'Se encontró un paquete existente ya instalado. Intentando actualizar el paquete instalado...', sinActualizacion: 'No hay ninguna actualización disponible.',
    sinVersiones: 'No se encontraron versiones más recientes del paquete en los orígenes configurados.', desinstalando: 'Iniciando desinstalación del paquete...',
    desinstalado: 'Desinstalado correctamente', noInstalado: 'No se encontró ningún paquete instalado que coincida con los criterios de entrada.',
    uso: 'El Administrador de paquetes de Windows v1.9.25200\nCopyright (c) Microsoft Corporation. Todos los derechos reservados.\n\nUso: winget  [<comando>] [<opciones>]\n\nLos siguientes comandos están disponibles:\n  install    Instala el paquete dado\n  search     Buscar y mostrar información básica de los paquetes\n  list       Mostrar paquetes instalados\n  uninstall  Desinstala el paquete dado\n  upgrade    Muestra y realiza las actualizaciones disponibles\n' },
  en: { nombre: 'Name', version: 'Version', disponible: 'Available', origen: 'Source', encontrado: 'Found', versionDe: 'Version',
    nada: 'No package found matching input criteria.', varios: 'Multiple packages found matching input criteria. Please refine the input.',
    licencia: 'This application is licensed to you by its owner.', terceros: 'Microsoft is not responsible for, nor does it grant any licenses to, third-party packages.',
    descargando: 'Downloading', hash: 'Successfully verified installer hash', instalando: 'Starting package install...', instalado: 'Successfully installed',
    existe: 'Found an existing package already installed. Trying to upgrade the installed package...', sinActualizacion: 'No available upgrade found.',
    sinVersiones: 'No newer package versions are available from the configured sources.', desinstalando: 'Starting package uninstall...',
    desinstalado: 'Successfully uninstalled', noInstalado: 'No installed package found matching input criteria.',
    uso: 'Windows Package Manager v1.9.25200\nCopyright (c) Microsoft Corporation. All rights reserved.\n\nusage: winget  [<command>] [<options>]\n\nThe following commands are available:\n  install    Installs the given package\n  search     Find and show basic info of packages\n  list       Display installed packages\n  uninstall  Uninstalls the given package\n  upgrade    Shows and performs available upgrades\n' }
};
const SIN_PAQUETE = -1978335212;
function tablaWinget(cabeceras, filas) {
  const anchos = cabeceras.map((h, k) => Math.max(h.length, ...filas.map(f => f[k].length)));
  const linea = f => f.map((t, k) => t.padEnd(anchos[k])).join(' ').trimEnd();
  const total = anchos.reduce((a, b) => a + b, 0) + anchos.length - 1;
  return [linea(cabeceras), '-'.repeat(total), ...filas.map(linea)].join('\n');
}
function buscarPaquetes(texto, exacto) {
  const t = texto.toLowerCase();
  if (exacto) return E.CATALOGO.filter(p => p.id === texto);
  const porId = E.CATALOGO.filter(p => p.id.toLowerCase() === t);
  return porId.length ? porId : E.CATALOGO.filter(p => p.id.toLowerCase().includes(t) || p.nombre.toLowerCase().includes(t));
}
function argumentosWinget(args) {
  const opciones = {}, libres = [];
  for (let k = 0; k < args.length; k++) {
    const a = args[k];
    if (/^--?(id|name|q|query)$/i.test(a)) { libres.push(args[++k] ?? ''); continue; }
    if (/^(-e|--exact)$/i.test(a)) { opciones.exacto = true; continue; }
    if (/^--?/.test(a)) { opciones[a.replace(/^-+/, '').toLowerCase()] = true; continue; }
    libres.push(a);
  }
  return { opciones, texto: libres.join(' ') };
}
const llaveDe = p => DESINSTALAR + p.id;
function instalar(c, p, w) {
  const eq = c.eq;
  const barra = '  ' + '\u2588'.repeat(30) + `  ${p.mb.toFixed(1)} MB / ${p.mb.toFixed(1)} MB`;
  eq.registro.crear(llaveDe(p));
  for (const [nombre, dato] of [['DisplayName', p.nombre], ['DisplayVersion', p.version], ['Publisher', p.editor],
    ['InstallLocation', 'C:\\Program Files\\' + p.nombre.replace(/ \(.*\)$/, '')]]) eq.registro.ponerValor(llaveDe(p), { nombre, dato, tipo: 'String' });
  const carpeta = 'C:\\Program Files\\' + p.nombre.replace(/ \(.*\)$/, '');
  if (!eq.disco.existe(carpeta)) eq.disco.poner(carpeta, { tipo: 'carpeta', fecha: eq.reloj });
  eq.instalados = [...eq.instalados, p.id];
  return [`${w.encontrado} ${p.nombre} [${p.id}] ${w.versionDe} ${p.version}`, w.licencia, w.terceros, `${w.descargando} ${DESCARGAS[p.id]}`, barra, w.hash,
    w.instalando, w.instalado];
}
function wingetInstall(c, args, w) {
  const { opciones, texto } = argumentosWinget(args), hallados = buscarPaquetes(texto, opciones.exacto);
  if (!texto || !hallados.length) { c.s.codigoSalida = SIN_PAQUETE; return [w.nada]; }
  if (hallados.length > 1) {
    c.s.codigoSalida = SIN_PAQUETE;
    return [w.varios, ...tablaWinget([w.nombre, 'Id', w.origen], hallados.map(p => [p.nombre, p.id, 'winget'])).split('\n')];
  }
  const p = hallados[0];
  if (c.eq.instalados.includes(p.id)) {
    c.s.codigoSalida = -1978335189;
    return [w.existe, w.sinActualizacion, w.sinVersiones];
  }
  c.s.codigoSalida = 0;
  return instalar(c, p, w);
}
function programasInstalados(eq) {
  const claves = [...eq.registro.hijos(DESINSTALAR), ...eq.registro.hijos('HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\')];
  return claves.map(k => {
    const valor = n => k.valores.find(v => v.nombre === n)?.dato ?? '';
    const enCatalogo = E.CATALOGO.find(p => p.id === k.ruta.split('\\').pop() || p.nombre === valor('DisplayName') || (p.id === 'Notepad++.Notepad++' && /^Notepad\+\+/.test(valor('DisplayName'))));
    const id = enCatalogo?.id ?? (/Edge$/.test(k.ruta) ? 'Microsoft.Edge' : 'ARP\\Machine\\X64\\' + k.ruta.split('\\').pop());
    return { nombre: aTexto(valor('DisplayName')), id, version: aTexto(valor('DisplayVersion')), origen: enCatalogo || id === 'Microsoft.Edge' ? 'winget' : '', clave: k.ruta };
  }).filter(x => x.nombre).sort((a, b) => a.nombre.localeCompare(b.nombre, 'en', { sensitivity: 'base' }));
}
function wingetUninstall(c, args, w) {
  const { texto } = argumentosWinget(args), t = texto.toLowerCase();
  const hallado = programasInstalados(c.eq).find(x => x.id.toLowerCase() === t || x.nombre.toLowerCase().includes(t));
  if (!texto || !hallado) { c.s.codigoSalida = SIN_PAQUETE; return [w.noInstalado]; }
  c.eq.registro.quitar(PS.Disco.corta(hallado.clave));
  c.eq.instalados = c.eq.instalados.filter(x => x !== hallado.id);
  c.s.codigoSalida = 0;
  return [`${w.encontrado} ${hallado.nombre} [${hallado.id}]`, w.desinstalando, w.desinstalado];
}
nativo('winget', c => {
  const [orden = '', ...resto] = c.p.args, w = WINGET[c.idioma === 'en' ? 'en' : 'es'];
  c.s.codigoSalida = 0;
  switch (orden.toLowerCase()) {
    case 'search': case 'find': {
      const { opciones, texto } = argumentosWinget(resto), hallados = buscarPaquetes(texto, opciones.exacto);
      if (!hallados.length) { c.s.codigoSalida = SIN_PAQUETE; return [w.nada]; }
      return tablaWinget([w.nombre, 'Id', w.version, w.origen], hallados.map(p => [p.nombre, p.id, p.version, 'winget'])).split('\n');
    }
    case 'list': case 'ls': {
      const { texto } = argumentosWinget(resto), t = texto.toLowerCase();
      const filas = programasInstalados(c.eq).filter(x => !t || x.nombre.toLowerCase().includes(t) || x.id.toLowerCase().includes(t));
      if (!filas.length) { c.s.codigoSalida = SIN_PAQUETE; return [w.noInstalado]; }
      return tablaWinget([w.nombre, 'Id', w.version, w.origen], filas.map(x => [x.nombre, x.id, x.version, x.origen])).split('\n');
    }
    case 'install': case 'add': return wingetInstall(c, resto, w);
    case 'uninstall': case 'remove': case 'rm': return wingetUninstall(c, resto, w);
    case '--version': case '-v': return ['v1.9.25200'];
    default: return w.uso.split('\n');
  }
});

PS.Sistema = { objProceso, objServicio, objEvento, quitarProceso };
if (typeof module !== 'undefined') module.exports = PS.Sistema;
})(globalThis.CR = globalThis.CR || {});
