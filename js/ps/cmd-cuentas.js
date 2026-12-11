(function (CR) {
'use strict';
// PowerShell simulado: quién eres y qué puedes hacer. whoami, net user, las cuentas y grupos locales,
// los permisos NTFS con icacls y la directiva de ejecución de scripts.
const PS = CR.PS = CR.PS || {};
if (typeof module !== 'undefined') require('./interprete');
const { definir, nativo } = PS.Comandos;
const V = PS.Valores, D = PS.Disco;
const { Obj, Fecha, Secreto, aTexto, comodin, tieneComodin } = V;
const CUENTAS = { modulo: 'Microsoft.PowerShell.LocalAccounts', version: '1.0.0.0' };
const CONTRASENA_PUESTA = Fecha.de(2024, 10, 10, 18, 40, 12);
const SESION = Fecha.de(2024, 11, 16, 1, 3, 10);

const yo = eq => [eq.sidUsuario(), eq.usuario, eq.equipo, '0x51E3A'];
// Las órdenes de Windows escriben su salida tal cual; $LASTEXITCODE guarda cómo terminaron.
function salir(c, codigo, texto) {
  c.s.codigoSalida = codigo;
  if (codigo) c.s.exito = false;
  return texto === undefined ? [] : texto.split('\n');
}
const columnas = (filas) => {
  const anchos = filas[0].map((_, k) => Math.max(...filas.map(f => f[k].length)));
  return filas.map(f => f.map((t, k) => k === f.length - 1 ? t : t.padEnd(anchos[k])).join(' ').trimEnd());
};

// --- whoami.exe
const ATRIBUTOS = { es: 'Grupo obligatorio, Habilitado de manera predeterminada, Grupo habilitado', en: 'Mandatory group, Enabled by default, Enabled group' };
function gruposToken(eq) {
  const t = eq.t.bind(eq), normal = t(ATRIBUTOS.es, ATRIBUTOS.en), conocido = t('Grupo conocido', 'Well-known group');
  const soloDenegar = t('Grupo usado solo para denegar', 'Group used for deny only');
  const admin = eq.grupos.find(g => g.rid === 544).miembros.some(m => m.toLowerCase() === (eq.equipo + '\\' + eq.usuario).toLowerCase());
  const propietario = normal + t(', Propietario del grupo', ', Group owner');
  const filas = [
    [eq.elevado ? t('Etiqueta obligatoria\\Nivel obligatorio alto', 'Mandatory Label\\High Mandatory Level') :
      t('Etiqueta obligatoria\\Nivel obligatorio medio', 'Mandatory Label\\Medium Mandatory Level'), t('Etiqueta', 'Label'), eq.elevado ? 'S-1-16-12288' : 'S-1-16-8192', ''],
    [t('Todos', 'Everyone'), conocido, 'S-1-1-0', normal]
  ];
  if (admin) {
    filas.push([t('NT AUTHORITY\\Cuenta local y miembro del grupo de administradores', 'NT AUTHORITY\\Local account and member of Administrators group'),
      conocido, 'S-1-5-114', eq.elevado ? normal : soloDenegar]);
    filas.push([t('BUILTIN\\Administradores', 'BUILTIN\\Administrators'), 'Alias', 'S-1-5-32-544', eq.elevado ? propietario : soloDenegar]);
  }
  filas.push([t('BUILTIN\\Usuarios', 'BUILTIN\\Users'), 'Alias', 'S-1-5-32-545', normal],
    ['NT AUTHORITY\\INTERACTIVE', conocido, 'S-1-5-4', normal], ['CONSOLE LOGON', conocido, 'S-1-2-1', normal],
    [t('NT AUTHORITY\\Usuarios autentificados', 'NT AUTHORITY\\Authenticated Users'), conocido, 'S-1-5-11', normal],
    [t('NT AUTHORITY\\Esta compañía', 'NT AUTHORITY\\This Organization'), conocido, 'S-1-5-15', normal],
    [t('NT AUTHORITY\\Cuenta local', 'NT AUTHORITY\\Local account'), conocido, 'S-1-5-113', normal],
    ['LOCAL', conocido, 'S-1-2-0', normal], [t('NT AUTHORITY\\Autenticación NTLM', 'NT AUTHORITY\\NTLM Authentication'), conocido, 'S-1-5-64-10', normal]);
  return filas;
}
function tablaWhoami(titulo, cabeceras, filas) {
  const todas = [cabeceras, ...filas];
  const anchos = cabeceras.map((_, k) => Math.max(...todas.map(f => f[k].length)));
  const separador = anchos.map(w => '='.repeat(w));
  return ['', titulo, '-'.repeat(titulo.length), '', ...columnas([cabeceras, separador, ...filas])];
}
nativo('whoami', c => {
  const eq = c.eq, quien = (eq.equipo + '\\' + eq.usuario).toLowerCase();
  const opcion = (c.p.args[0] ?? '').toLowerCase();
  if (!opcion) return salir(c, 0, quien);
  if (opcion === '/user') {
    return salir(c, 0, tablaWhoami(c.t('INFORMACIÓN DE USUARIO', 'USER INFORMATION'), [c.t('Nombre de usuario', 'User Name'), 'SID'],
      [[quien, eq.sidUsuario()]]).join('\n'));
  }
  if (opcion === '/groups') {
    return salir(c, 0, tablaWhoami(c.t('INFORMACIÓN DE GRUPO', 'GROUP INFORMATION'), [c.t('Nombre de grupo', 'Group Name'), c.t('Tipo', 'Type'), 'SID',
      c.t('Atributos', 'Attributes')], gruposToken(eq)).join('\n'));
  }
  return salir(c, 1, c.t(`ERROR: Argumento u opción no válido: '${c.p.args[0]}'.\nEscriba "WHOAMI /?" para su uso.`,
    `ERROR: Invalid argument/option - '${c.p.args[0]}'.\nType "WHOAMI /?" for usage.`));
});
nativo('hostname', c => salir(c, 0, c.eq.equipo));

// --- Cuentas y grupos locales: lo que se ve de cada uno.
function objUsuario(eq, u) {
  return new Obj('Microsoft.PowerShell.Commands.LocalUser', { AccountExpires: null, Description: u.descripcion, Enabled: u.habilitado,
    FullName: u.nombreCompleto, PasswordChangeableDate: u.contrasena ? (u.cambiada ?? CONTRASENA_PUESTA) : null, PasswordExpires: null,
    UserMayChangePassword: true, PasswordRequired: Boolean(u.contrasena), PasswordLastSet: u.contrasena ? (u.cambiada ?? CONTRASENA_PUESTA) : null,
    LastLogon: u.ultimoInicio ?? (u.nombre === eq.usuario ? SESION : null), Name: u.nombre, SID: u.sid, PrincipalSource: 'Local',
    ObjectClass: eq.t('Usuario', 'User') }, { vista: 'usuario', texto: u.nombre });
}
function objGrupo(eq, g) {
  return new Obj('Microsoft.PowerShell.Commands.LocalGroup', { Description: g.descripcion, Name: g.nombre, SID: g.sid, PrincipalSource: 'Local',
    ObjectClass: eq.t('Grupo', 'Group') }, { vista: 'grupo', texto: g.nombre });
}
const CONOCIDOS = { 'nt authority\\interactive': 'S-1-5-4', 'nt authority\\usuarios autentificados': 'S-1-5-11', 'nt authority\\authenticated users': 'S-1-5-11',
  todos: 'S-1-1-0', everyone: 'S-1-1-0' };
function objMiembro(eq, nombre) {
  const u = eq.buscarUsuario(nombre.split('\\').pop());
  const local = u && nombre.toLowerCase().startsWith(eq.equipo.toLowerCase() + '\\');
  return new Obj('Microsoft.PowerShell.Commands.LocalPrincipal', { Name: nombre, SID: local ? u.sid : CONOCIDOS[nombre.toLowerCase()] ?? '',
    PrincipalSource: local ? 'Local' : 'Unknown', ObjectClass: local ? eq.t('Usuario', 'User') : eq.t('Grupo', 'Group') }, { vista: 'miembroGrupo', texto: nombre });
}
// Nombres pedidos: -Name, objetos por la tubería o lo que venga en -InputObject.
function nombresDe(c, campo = 'Name') {
  if (c.p[campo] !== undefined) return V.lista(c.p[campo]).map(x => x instanceof Obj ? aTexto(V.propiedad(x, 'Name')) : aTexto(x));
  return (c.p.InputObject !== undefined ? V.lista(c.p.InputObject) : c.entrada ?? []).map(x => x instanceof Obj ? aTexto(V.propiedad(x, 'Name')) : aTexto(x));
}
const clase = n => 'Microsoft.PowerShell.Commands.' + n.replace('-', '') + 'Command';
function sinPermiso(c, nombre, tipo) {
  c.error({ mensaje: c.t('Acceso denegado.', 'Access denied.'), categoria: 'PermissionDenied', objetivo: nombre, tipoObjetivo: tipo,
    excepcion: 'AccessDeniedException', id: 'AccessDenied' });
  return false;
}
const puedeCambiar = (c, nombre, tipo) => c.eq.elevado || sinPermiso(c, nombre, tipo);
function noHayUsuario(c, n) {
  c.error({ mensaje: c.t(`No se encontró el usuario ${n}.`, `User ${n} was not found.`), categoria: 'ObjectNotFound', objetivo: n,
    excepcion: 'UserNotFoundException', id: 'UserNotFound' });
}
function noHayGrupo(c, n) {
  c.error({ mensaje: c.t(`No se encontró el grupo ${n}.`, `Group ${n} was not found.`), categoria: 'ObjectNotFound', objetivo: n,
    excepcion: 'GroupNotFoundException', id: 'GroupNotFound' });
}
function usuariosPedidos(c) {
  const fuera = [];
  for (const n of nombresDe(c)) {
    const hallados = c.eq.usuarios.filter(u => comodin(n).test(u.nombre));
    if (!hallados.length && !tieneComodin(n)) noHayUsuario(c, n);
    fuera.push(...hallados);
  }
  return fuera;
}
function cambiarUsuario(eq, u, cambios) {
  const nuevo = { ...u, ...cambios };
  eq.usuarios = eq.usuarios.map(x => x === u ? nuevo : x);
  return nuevo;
}
const eventoCuenta = (eq, id, u) => eq.evento(id, { sujeto: yo(eq), sid: u.sid, cuenta: u.nombre, dominio: eq.equipo });

definir('Get-LocalUser', { ...CUENTAS, parametros: [['Name', { tipo: 'lista', pos: 0, tuberia: true }], ['SID', 'lista'], ['InputObject', { tipo: 'valor', tuberia: true }]],
  ejecutar(c) {
    if (c.p.SID) return c.p.SID.map(sid => c.eq.usuarios.find(u => u.sid.toLowerCase() === sid.toLowerCase())).filter(Boolean).map(u => objUsuario(c.eq, u));
    const pedidos = c.p.Name !== undefined || c.entrada?.length ? usuariosPedidos(c) : c.eq.usuarios;
    return pedidos.slice().sort((a, b) => pedidos === c.eq.usuarios ? a.nombre.localeCompare(b.nombre, 'en', { sensitivity: 'base' }) : 0).map(u => objUsuario(c.eq, u));
  } });
definir('New-LocalUser', { ...CUENTAS, cambia: true,
  parametros: [['Name', { pos: 0, obligatorio: true }], ['Password', { tipo: 'valor', tipoNet: 'System.Security.SecureString' }], ['NoPassword', 'switch'],
    ['Description', {}], ['FullName', {}], ['Disabled', 'switch'], ['AccountNeverExpires', 'switch'], ['PasswordNeverExpires', 'switch'],
    ['UserMayNotChangePassword', 'switch']],
  ejecutar(c) {
    const eq = c.eq, n = c.p.Name;
    if (c.p.Password === undefined && !c.p.NoPassword) {
      c.leer(c.t(`cmdlet New-LocalUser en la posición 1 de la canalización de comandos\nProporcione valores para los parámetros siguientes:\nPassword: `,
        `cmdlet New-LocalUser at command pipeline position 1\nSupply values for the following parameters:\nPassword: `), true);
    }
    if (!c.siDebe(c.t('Nuevo usuario local', 'New Local User'), n) || !puedeCambiar(c, n, 'LocalUser')) return [];
    if (eq.buscarUsuario(n) || eq.buscarGrupo(n)) {
      return c.error({ mensaje: c.t(`El usuario ${n} ya existe.`, `User ${n} already exists.`), categoria: 'ResourceExists', objetivo: n,
        tipoObjetivo: 'LocalUser', excepcion: 'UserExistsException', id: 'UserExists' });
    }
    const rid = Math.max(...eq.usuarios.map(u => u.rid)) + 1;
    const u = { nombre: n, habilitado: !c.p.Disabled, rid, sid: PS.EquipoDatos.SID_EQUIPO + '-' + rid, descripcion: c.p.Description ?? '',
      nombreCompleto: c.p.FullName ?? '', contrasena: !c.p.NoPassword, cambiada: eq.ahora() };
    eq.usuarios = [...eq.usuarios, u];
    eventoCuenta(eq, 4720, u);
    if (u.habilitado) eventoCuenta(eq, 4722, u);
    return [objUsuario(eq, u)];
  } });
function definirCambioUsuario(nombre, { operacion, cambios, evento, parametros = [] }) {
  definir(nombre, { ...CUENTAS, cambia: true,
    parametros: [['Name', { tipo: 'lista', pos: 0, tuberia: true }], ['SID', 'lista'], ['InputObject', { tipo: 'valor', tuberia: true }], ...parametros],
    ejecutar(c) {
      for (const u of usuariosPedidos(c)) {
        if (!c.siDebe(c.t(...operacion), u.nombre) || !puedeCambiar(c, u.nombre, 'LocalUser')) continue;
        const nuevo = cambios ? cambiarUsuario(c.eq, u, cambios(c, u)) : u;
        if (evento) evento(c, u, nuevo);
      }
      return [];
    } });
}
definirCambioUsuario('Enable-LocalUser', { operacion: ['Habilitar usuario local', 'Enable local user'], cambios: () => ({ habilitado: true }),
  evento: (c, antes, u) => { if (!antes.habilitado) eventoCuenta(c.eq, 4722, u); } });
definirCambioUsuario('Disable-LocalUser', { operacion: ['Deshabilitar usuario local', 'Disable local user'], cambios: () => ({ habilitado: false }),
  evento: (c, antes, u) => { if (antes.habilitado) eventoCuenta(c.eq, 4725, u); } });
definirCambioUsuario('Remove-LocalUser', { operacion: ['Quitar usuario local', 'Remove local user'],
  evento(c, u) {
    const eq = c.eq, completo = (eq.equipo + '\\' + u.nombre).toLowerCase();
    eq.usuarios = eq.usuarios.filter(x => x !== u);
    eq.grupos = eq.grupos.map(g => ({ ...g, miembros: g.miembros.filter(m => m.toLowerCase() !== completo) }));
    eventoCuenta(eq, 4726, u);
  } });
definirCambioUsuario('Set-LocalUser', { operacion: ['Modificar usuario local', 'Modify local user'],
  parametros: [['Description', {}], ['FullName', {}], ['Password', { tipo: 'valor', tipoNet: 'System.Security.SecureString' }], ['PasswordNeverExpires', 'valor'],
    ['AccountNeverExpires', 'switch'], ['UserMayChangePassword', 'valor']],
  cambios: (c, u) => ({ descripcion: c.p.Description ?? u.descripcion, nombreCompleto: c.p.FullName ?? u.nombreCompleto,
    ...(c.p.Password instanceof Secreto ? { contrasena: true, cambiada: c.eq.ahora() } : {}) }) });

// --- Grupos locales.
function gruposPedidos(c, campo) {
  const fuera = [];
  for (const n of nombresDe(c, campo)) {
    const hallados = c.eq.grupos.filter(g => comodin(n.replace(/^builtin\\/i, '')).test(g.nombre) || g.sid.toLowerCase() === n.toLowerCase());
    if (!hallados.length && !tieneComodin(n)) noHayGrupo(c, n);
    fuera.push(...hallados);
  }
  return fuera;
}
definir('Get-LocalGroup', { ...CUENTAS, parametros: [['Name', { tipo: 'lista', pos: 0, tuberia: true }], ['SID', 'lista']],
  ejecutar(c) {
    const pedidos = c.p.Name !== undefined || c.entrada?.length ? gruposPedidos(c) : c.eq.grupos;
    return pedidos.map(g => objGrupo(c.eq, g));
  } });
definir('Get-LocalGroupMember', { ...CUENTAS,
  parametros: [['Group', { tipo: 'valor', pos: 0, obligatorio: true, alias: ['Name'], tuberia: true }], ['Member', { pos: 1 }], ['SID', {}]],
  ejecutar(c) {
    const fuera = [];
    for (const g of gruposPedidos(c, 'Group')) {
      let miembros = g.miembros;
      if (c.p.Member !== undefined) {
        miembros = miembros.filter(m => comodin(c.p.Member).test(m) || comodin(c.p.Member).test(m.split('\\').pop()));
        if (!miembros.length && !tieneComodin(c.p.Member)) {
          c.error({ mensaje: c.t(`No se encontró el principal ${c.p.Member}.`, `Principal ${c.p.Member} was not found.`), categoria: 'ObjectNotFound',
            objetivo: c.p.Member, excepcion: 'PrincipalNotFoundException', id: 'PrincipalNotFound' });
        }
      }
      fuera.push(...miembros.map(m => objMiembro(c.eq, m)));
    }
    return fuera;
  } });
function cambiarMiembros(c, quitar) {
  const eq = c.eq, fuera = [];
  for (const g of gruposPedidos(c, 'Group')) {
    for (const m of V.lista(c.p.Member).map(x => x instanceof Obj ? aTexto(V.propiedad(x, 'Name')) : aTexto(x))) {
      const completo = eq.principal(m);
      if (!completo) {
        c.error({ mensaje: c.t(`No se encontró el principal ${m}.`, `Principal ${m} was not found.`), categoria: 'ObjectNotFound', objetivo: m,
          excepcion: 'PrincipalNotFoundException', id: 'PrincipalNotFound' });
        continue;
      }
      const operacion = quitar ? c.t('Quitar miembro', 'Remove member') : c.t('Agregar miembro', 'Add member');
      if (!c.siDebe(operacion, g.nombre) || !puedeCambiar(c, g.nombre, 'LocalGroup')) continue;
      const actual = eq.grupos.find(x => x.sid === g.sid), esta = actual.miembros.some(x => x.toLowerCase() === completo.toLowerCase());
      if (!quitar && esta) {
        c.error({ mensaje: c.t(`${completo} ya es miembro del grupo ${g.nombre}.`, `${completo} is already a member of group ${g.nombre}.`),
          categoria: 'ResourceExists', objetivo: completo, tipoObjetivo: 'LocalPrincipal', excepcion: 'MemberExistsException', id: 'MemberExists' });
        continue;
      }
      if (quitar && !esta) {
        c.error({ mensaje: c.t(`El miembro ${completo} no se encontró en el grupo ${g.nombre}.`, `Member ${completo} was not found in group ${g.nombre}.`),
          categoria: 'ObjectNotFound', objetivo: completo, tipoObjetivo: 'LocalPrincipal', excepcion: 'MemberNotFoundException', id: 'MemberNotFound' });
        continue;
      }
      const miembros = quitar ? actual.miembros.filter(x => x.toLowerCase() !== completo.toLowerCase()) : [...actual.miembros, completo];
      eq.grupos = eq.grupos.map(x => x === actual ? { ...actual, miembros } : x);
      const u = eq.buscarUsuario(completo.split('\\').pop());
      eq.evento(quitar ? 4733 : 4732, { sujeto: yo(eq), sid: u?.sid ?? CONOCIDOS[completo.toLowerCase()] ?? '', sidGrupo: g.sid, grupo: g.nombre });
    }
  }
  return fuera;
}
const parametrosMiembro = [['Group', { tipo: 'valor', pos: 0, obligatorio: true, alias: ['Name'] }], ['Member', { tipo: 'listaValores', pos: 1, obligatorio: true }],
  ['SID', {}]];
definir('Add-LocalGroupMember', { ...CUENTAS, cambia: true, parametros: parametrosMiembro, ejecutar: c => cambiarMiembros(c, false) });
definir('Remove-LocalGroupMember', { ...CUENTAS, cambia: true, parametros: parametrosMiembro, ejecutar: c => cambiarMiembros(c, true) });

// --- net.exe (user y localgroup), la forma clásica.
const LINEA = '-'.repeat(79);
const NET_OK = { es: 'Se ha completado el comando correctamente.', en: 'The command completed successfully.' };
function netError(c, codigo, es, en) {
  return salir(c, 2, c.t(`${es}\n\nPuede obtener más ayuda escribiendo NET HELPMSG ${codigo}.\n`, `${en}\n\nMore help is available by typing NET HELPMSG ${codigo}.\n`));
}
const netDenegado = c => salir(c, 2, c.t('Error de sistema 5.\n\nAcceso denegado.\n', 'System error 5 has occurred.\n\nAccess is denied.\n'));
const enColumnas = (nombres, ancho, porFila) => {
  const filas = [];
  for (let i = 0; i < nombres.length; i += porFila) filas.push(nombres.slice(i, i + porFila).map(n => n.padEnd(ancho)).join('').trimEnd());
  return filas;
};
function netUsuario(c, u) {
  const eq = c.eq, en = c.idioma === 'en', w = en ? 29 : 43;
  const si = en ? 'Yes' : 'Sí', fecha = f => f ? V.fechas.general(f, c.idioma) : (en ? 'Never' : 'Nunca');
  const grupos = eq.grupos.filter(g => g.miembros.some(m => m.toLowerCase() === (eq.equipo + '\\' + u.nombre).toLowerCase())).map(g => '*' + g.nombre);
  const o = objUsuario(eq, u).props;
  const filas = en ? [['User name', u.nombre], ['Full Name', u.nombreCompleto], ['Comment', u.descripcion], ["User's comment", ''],
    ['Country/region code', '000 (System Default)'], ['Account active', u.habilitado ? 'Yes' : 'No'], ['Account expires', 'Never'], null,
    ['Password last set', fecha(o.PasswordLastSet)], ['Password expires', 'Never'], ['Password changeable', fecha(o.PasswordChangeableDate)],
    ['Password required', o.PasswordRequired ? 'Yes' : 'No'], ['User may change password', 'Yes'], null, ['Workstations allowed', 'All'],
    ['Logon script', ''], ['User profile', ''], ['Home directory', ''], ['Last logon', fecha(o.LastLogon)], null, ['Logon hours allowed', 'All'], null] :
    [['Nombre de usuario', u.nombre], ['Nombre completo', u.nombreCompleto], ['Comentario', u.descripcion], ['Comentario del usuario', ''],
      ['Código de país o región', '000 (Predeterminado por el equipo)'], ['Cuenta activa', u.habilitado ? si : 'No'], ['La cuenta expira', 'Nunca'], null,
      ['Ultimo cambio de contraseña', fecha(o.PasswordLastSet)], ['La contraseña expira', 'Nunca'], ['Cambio de contraseña', fecha(o.PasswordChangeableDate)],
      ['Contraseña requerida', o.PasswordRequired ? si : 'No'], ['El usuario puede cambiar la contraseña', si], null,
      ['Estaciones de trabajo autorizadas', 'Todas'], ['Script de inicio de sesión', ''], ['Perfil de usuario', ''], ['Directorio principal', ''],
      ['Ultima sesión iniciada', fecha(o.LastLogon)], null, ['Horas de inicio de sesión autorizadas', 'Todas'], null];
  const lineas = filas.map(f => f ? (f[0].padEnd(w) + f[1]).trimEnd() : '');
  const locales = enColumnas(grupos.length ? grupos : [en ? '*None' : '*Ninguno'], 22, 2);
  lineas.push((en ? 'Local Group Memberships' : 'Miembros del grupo local').padEnd(w) + locales[0], ...locales.slice(1).map(l => ' '.repeat(w) + l));
  lineas.push(((en ? 'Global Group memberships' : 'Miembros del grupo global').padEnd(w) + (en ? '*None' : '*Ninguno')), NET_OK[c.idioma], '');
  return lineas.join('\n');
}
function netUser(c, args) {
  const eq = c.eq, opciones = args.filter(a => a.startsWith('/')).map(a => a.toLowerCase()), nombres = args.filter(a => !a.startsWith('/'));
  if (!nombres.length) {
    const lista = eq.usuarios.map(u => u.nombre).sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
    return salir(c, 0, ['', c.t(`Cuentas de usuario de \\\\${eq.equipo}`, `User accounts for \\\\${eq.equipo}`), '', LINEA, ...enColumnas(lista, 25, 3),
      NET_OK[c.idioma], ''].join('\n'));
  }
  const n = nombres[0], u = eq.buscarUsuario(n);
  if (opciones.includes('/add')) {
    if (!eq.elevado) return netDenegado(c);
    if (u) return netError(c, 2224, 'La cuenta ya existe.', 'The account already exists.');
    const rid = Math.max(...eq.usuarios.map(x => x.rid)) + 1;
    const nuevo = { nombre: n, habilitado: true, rid, sid: PS.EquipoDatos.SID_EQUIPO + '-' + rid, descripcion: '', nombreCompleto: '',
      contrasena: nombres.length > 1, cambiada: eq.ahora() };
    eq.usuarios = [...eq.usuarios, nuevo];
    const usuarios = eq.grupos.find(g => g.rid === 545);
    eq.grupos = eq.grupos.map(g => g === usuarios ? { ...g, miembros: [...g.miembros, eq.equipo + '\\' + n] } : g);
    eventoCuenta(eq, 4720, nuevo);
    eventoCuenta(eq, 4722, nuevo);
    return salir(c, 0, NET_OK[c.idioma] + '\n');
  }
  if (!u) return netError(c, 2221, 'No se encuentra el nombre de usuario.', 'The user name could not be found.');
  if (opciones.includes('/delete')) {
    if (!eq.elevado) return netDenegado(c);
    const completo = (eq.equipo + '\\' + u.nombre).toLowerCase();
    eq.usuarios = eq.usuarios.filter(x => x !== u);
    eq.grupos = eq.grupos.map(g => ({ ...g, miembros: g.miembros.filter(m => m.toLowerCase() !== completo) }));
    eventoCuenta(eq, 4726, u);
    return salir(c, 0, NET_OK[c.idioma] + '\n');
  }
  const activa = opciones.find(o => o.startsWith('/active:'));
  if (activa) {
    if (!eq.elevado) return netDenegado(c);
    const habilitado = /:(yes|si|sí)$/.test(activa);
    if (habilitado !== u.habilitado) eventoCuenta(eq, habilitado ? 4722 : 4725, cambiarUsuario(eq, u, { habilitado }));
    return salir(c, 0, NET_OK[c.idioma] + '\n');
  }
  return salir(c, 0, netUsuario(c, u));
}
function netLocalgroup(c, args) {
  const eq = c.eq, opciones = args.filter(a => a.startsWith('/')).map(a => a.toLowerCase()), nombres = args.filter(a => !a.startsWith('/'));
  if (!nombres.length) {
    return salir(c, 0, ['', c.t(`Alias para \\\\${eq.equipo}`, `Aliases for \\\\${eq.equipo}`), '', LINEA, ...eq.grupos.map(g => '*' + g.nombre),
      NET_OK[c.idioma], ''].join('\n'));
  }
  const g = eq.buscarGrupo(nombres[0]);
  if (!g) return netError(c, 3754, 'El grupo local especificado no existe.', 'The specified local group does not exist.');
  if (nombres.length > 1 && (opciones.includes('/add') || opciones.includes('/delete'))) {
    if (!eq.elevado) return netDenegado(c);
    const fallos = [];
    cambiarMiembros({ ...c, p: { Group: g.nombre, Member: nombres.slice(1) }, error: r => { fallos.push(r); } }, opciones.includes('/delete'));
    const fallo = fallos[0];
    if (fallo?.id === 'MemberExists') return netError(c, 1378, 'El nombre de cuenta especificado ya es miembro del grupo.', 'The specified account name is already a member of the group.');
    if (fallo?.id === 'MemberNotFound') return netError(c, 1377, 'El nombre de cuenta especificado no es miembro del grupo.', 'The specified account name is not a member of the group.');
    if (fallo) return salir(c, 2, c.t('Error de sistema 1332.\n\nAsignación entre nombres de cuenta e identificadores de seguridad no realizada.\n',
      'System error 1332 has occurred.\n\nNo mapping between account names and security IDs was done.\n'));
    return salir(c, 0, NET_OK[c.idioma] + '\n');
  }
  const corto = m => m.toLowerCase().startsWith(eq.equipo.toLowerCase() + '\\') ? m.split('\\').pop() : m;
  return salir(c, 0, [c.t('Nombre de alias', 'Alias name').padEnd(c.idioma === 'en' ? 15 : 20) + g.nombre,
    c.t('Comentario', 'Comment').padEnd(c.idioma === 'en' ? 15 : 20) + g.descripcion, '', c.t('Miembros', 'Members'), '', LINEA, ...g.miembros.map(corto),
    NET_OK[c.idioma], ''].join('\n'));
}
nativo('net', c => {
  const [orden = '', ...resto] = c.p.args;
  if (/^users?$/i.test(orden)) return netUser(c, resto);
  if (/^localgroup$/i.test(orden)) return netLocalgroup(c, resto);
  return salir(c, 1, c.t('La sintaxis de este comando es:\n\nNET\n    [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |\n      HELPMSG | LOCALGROUP | PAUSE | SESSION | SHARE | START |\n      STATISTICS | STOP | TIME | USE | USER | VIEW ]\n',
    'The syntax of this command is:\n\nNET\n    [ ACCOUNTS | COMPUTER | CONFIG | CONTINUE | FILE | GROUP | HELP |\n      HELPMSG | LOCALGROUP | PAUSE | SESSION | SHARE | START |\n      STATISTICS | STOP | TIME | USE | USER | VIEW ]\n'));
});

// --- icacls.exe: ver y cambiar los permisos NTFS.
const RESUMEN = (c, bien, mal) => c.t(`Se procesaron correctamente ${bien} archivos; error al procesar ${mal} archivos`,
  `Successfully processed ${bien} files; Failed processing ${mal} files`);
function textoAcl(c, texto, ruta) {
  const disco = c.eq.disco, carpeta = disco.obtener(ruta).tipo === 'carpeta';
  const entradas = disco.acl(ruta).map(e => e.quien + ':' + (e.heredada ? '(I)' : '') + (carpeta || !e.heredada ? e.herencia : '') + '(' + e.derechos + ')');
  if (!entradas.length) return texto;
  return entradas.map((e, k) => (k === 0 ? texto + ' ' : ' '.repeat(texto.length + 1)) + e).join('\n');
}
// El dueño siempre puede ver y cambiar los permisos, aunque no le quede ninguno. Lo de la carpeta
// personal es del usuario; lo demás, del sistema, salvo que el nodo diga otra cosa.
function esDueno(c, ruta) {
  const nodo = c.eq.disco.obtener(ruta), casa = c.eq.casa.toLowerCase() + '\\';
  const dueno = nodo?.propietario ?? (ruta.toLowerCase().startsWith(casa) ? c.eq.equipo + '\\' + c.eq.usuario : null);
  return Boolean(dueno) && c.eq.fichas().includes(dueno.toLowerCase());
}
// Cambiar la lista de permisos pide el derecho de control total, ser el dueño o ser administrador con la consola elevada.
function controlTotal(c, ruta) {
  return esDueno(c, ruta) ||
    c.eq.disco.acl(ruta).some(e => c.eq.fichas().includes(e.quien.toLowerCase()) && e.derechos === 'F' && !e.herencia.includes('(IO)'));
}
const PERMISO = /^(.+?):((?:\((?:OI|CI|IO|NP)\))*)\(?(F|M|RX|R|W|AD|D)\)?$/i;
function concesiones(c, texto) {
  const m = texto.match(PERMISO);
  if (!m) return null;
  const quien = c.eq.principal(m[1]);
  return { quien, nombre: m[1], herencia: m[2].toUpperCase(), derechos: m[3].toUpperCase() };
}
function cambiarAcl(c, ruta, opciones) {
  const disco = c.eq.disco, nodo = disco.obtener(ruta);
  let acl = nodo.acl || [], hereda = nodo.hereda !== false;
  for (const [orden, valor] of opciones) {
    if (orden === '/grant' || orden === '/grant:r') {
      const g = concesiones(c, valor);
      if (!g?.quien) return { error: 1332 };
      const herencia = nodo.tipo === 'carpeta' ? g.herencia : '';
      if (orden === '/grant:r') acl = acl.filter(e => e.quien.toLowerCase() !== g.quien.toLowerCase());
      acl = [...acl.filter(e => !(e.quien.toLowerCase() === g.quien.toLowerCase() && e.herencia === herencia)), { quien: g.quien, derechos: g.derechos, herencia }];
    } else if (orden === '/remove' || orden === '/remove:g') {
      const quien = c.eq.principal(valor);
      if (!quien) return { error: 1332 };
      acl = acl.filter(e => e.quien.toLowerCase() !== quien.toLowerCase());
    } else if (orden === '/inheritance:r') hereda = false;
    else if (orden === '/inheritance:d') {
      acl = [...acl, ...disco.acl(ruta).filter(e => e.heredada).map(({ quien, derechos, herencia }) => ({ quien, derechos, herencia }))];
      hereda = false;
    } else if (orden === '/inheritance:e') hereda = true;
  }
  disco.cambiar(ruta, { acl, hereda });
  return {};
}
const ORDENES_ICACLS = ['/grant', '/grant:r', '/remove', '/remove:g', '/inheritance:r', '/inheritance:d', '/inheritance:e'];
nativo('icacls', c => {
  const args = c.p.args;
  if (!args.length) return salir(c, 87, c.t('Parámetro no válido: ""', 'Invalid parameter ""'));
  const texto = args[0], ruta = D.resolver(texto, c.s.cwd, c.eq.casa), disco = c.eq.disco;
  const opciones = [];
  for (let k = 1; k < args.length; k++) {
    const orden = args[k].toLowerCase();
    if (!ORDENES_ICACLS.includes(orden)) return salir(c, 87, c.t(`Parámetro no válido: "${args[k]}"`, `Invalid parameter "${args[k]}"`));
    if (orden.startsWith('/inheritance')) opciones.push([orden]);
    else {
      if (k + 1 >= args.length) return salir(c, 87, c.t(`Falta un parámetro: "${args[k]}"`, `Missing parameter "${args[k]}"`));
      opciones.push([orden, args[++k]]);
    }
  }
  if (!disco.existe(ruta)) return salir(c, 2, `${texto}: ${c.t('El sistema no puede encontrar el archivo especificado.', 'The system cannot find the file specified.')}\n${RESUMEN(c, 0, 1)}`);
  if (!opciones.length) {
    if (!c.eq.permiso(ruta, 'leer') && !controlTotal(c, ruta)) return salir(c, 5, `${texto}: ${c.t('Acceso denegado.', 'Access is denied.')}\n${RESUMEN(c, 0, 1)}`);
    return salir(c, 0, `${textoAcl(c, texto, ruta)}\n\n${RESUMEN(c, 1, 0)}`);
  }
  if (!controlTotal(c, ruta)) return salir(c, 5, `${texto}: ${c.t('Acceso denegado.', 'Access is denied.')}\n${RESUMEN(c, 0, 1)}`);
  const r = cambiarAcl(c, ruta, opciones);
  if (r.error) {
    return salir(c, 1332, `${c.t('Asignación entre nombres de cuenta e identificadores de seguridad no realizada.', 'No mapping between account names and security IDs was done.')}\n${RESUMEN(c, 0, 1)}`);
  }
  return salir(c, 0, `${c.t('archivo procesado', 'processed file')}: ${texto}\n${RESUMEN(c, 1, 0)}`);
});

// --- La directiva de ejecución de scripts.
const POLITICAS = ['Unrestricted', 'RemoteSigned', 'AllSigned', 'Restricted', 'Default', 'Bypass', 'Undefined'];
const AMBITOS = ['MachinePolicy', 'UserPolicy', 'Process', 'CurrentUser', 'LocalMachine'];
const SEGURIDAD = { modulo: 'Microsoft.PowerShell.Security' };
definir('Get-ExecutionPolicy', { ...SEGURIDAD, parametros: [['Scope', { tipo: 'conjunto', pos: 0, valores: AMBITOS }], ['List', 'switch']],
  ejecutar(c) {
    if (c.p.List) {
      return AMBITOS.map(a => new Obj('System.Management.Automation.PSCustomObject', { Scope: a, ExecutionPolicy: c.eq.politicas[a] }, { vista: 'politica' }));
    }
    return [c.p.Scope ? c.eq.politicas[c.p.Scope] : c.eq.politica()];
  } });
definir('Set-ExecutionPolicy', { ...SEGURIDAD, cambia: true,
  parametros: [['ExecutionPolicy', { tipo: 'conjunto', pos: 0, obligatorio: true, valores: POLITICAS }], ['Scope', { tipo: 'conjunto', pos: 1, valores: AMBITOS }],
    ['Force', 'switch']],
  ejecutar(c) {
    const ambito = c.p.Scope ?? 'LocalMachine', politica = c.p.ExecutionPolicy === 'Default' ? 'Restricted' : c.p.ExecutionPolicy;
    if (['MachinePolicy', 'UserPolicy'].includes(ambito)) {
      return c.error({ mensaje: c.t('No se puede establecer la directiva de ejecución en los ámbitos MachinePolicy o UserPolicy. Estos ámbitos solo se pueden establecer mediante la directiva de grupo.',
        'Cannot set execution policy on the MachinePolicy or UserPolicy scopes. These scopes can only be set through Group Policy.'),
      categoria: 'InvalidOperation', excepcion: 'ArgumentException', id: 'CantSetGroupPolicy' });
    }
    if (!c.siDebe(c.t('Set-ExecutionPolicy', 'Set-ExecutionPolicy'), politica)) return [];
    if (!c.p.Force) {
      const mensaje = c.t('La directiva de ejecución te ayuda a protegerte de scripts en los que no confías. Si cambias dicha directiva, podrías exponerte a los riesgos de seguridad descritos en el tema de la Ayuda about_Execution_Policies en https:/go.microsoft.com/fwlink/?LinkID=135170. ¿Quieres cambiar la directiva de ejecución?',
        'The execution policy helps protect you from scripts that you do not trust. Changing the execution policy might expose you to the security risks described in the about_Execution_Policies help topic at https:/go.microsoft.com/fwlink/?LinkID=135170. Do you want to change the execution policy?');
      if (!c.confirmar(mensaje, false, c.t('Cambio de directiva de ejecución', 'Execution Policy Change'))) return [];
    }
    if (ambito === 'LocalMachine' && !c.eq.elevado) {
      return c.error({ mensaje: c.t('Se denegó el acceso a la clave de Registro \'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell\'. Para cambiar la directiva de ejecución para el ámbito predeterminado (LocalMachine), inicie Windows PowerShell con la opción "Ejecutar como administrador". Para cambiar la directiva de ejecución para el usuario actual, ejecute "Set-ExecutionPolicy -Scope CurrentUser".',
        'Access to the registry key \'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\PowerShell\\1\\ShellIds\\Microsoft.PowerShell\' is denied. To change the execution policy for the default (LocalMachine) scope, start Windows PowerShell with the "Run as administrator" option. To change the execution policy for the current user, run "Set-ExecutionPolicy -Scope CurrentUser".'),
      categoria: 'PermissionDenied', excepcion: 'UnauthorizedAccessException', id: 'System.UnauthorizedAccessException' });
    }
    c.eq.politicas = { ...c.eq.politicas, [ambito]: politica };
    return [];
  } });

PS.Cuentas = { objUsuario, objGrupo, gruposToken };
if (typeof module !== 'undefined') module.exports = PS.Cuentas;
})(globalThis.CR = globalThis.CR || {});
