(function (CR) {
'use strict';
// PowerShell simulado: Get-Help. La sintaxis sale de los parámetros de cada cmdlet; la sinopsis y los ejemplos, de aquí.
const PS = CR.PS = CR.PS || {};

// [sinopsis en español, sinopsis en inglés, ejemplos]
const TEMAS = {
  'Get-ChildItem': ['Obtiene los elementos y los elementos secundarios de una o varias ubicaciones.', 'Gets the items and child items in one or more specified locations.',
    ['Get-ChildItem C:\\Windows', 'Get-ChildItem -Path $HOME\\Documents -Filter *.txt -Recurse', 'Get-ChildItem C:\\ -Force']],
  'Get-Location': ['Obtiene información sobre la ubicación de trabajo actual.', 'Gets information about the current working location or a location stack.', ['Get-Location']],
  'Set-Location': ['Establece la ubicación de trabajo actual en una ubicación especificada.', 'Sets the current working location to a specified location.',
    ['Set-Location C:\\Windows', 'Set-Location ..', 'Set-Location HKLM:\\SOFTWARE']],
  'Get-Item': ['Obtiene el elemento de la ubicación especificada.', 'Gets the item at the specified location.', ['Get-Item C:\\Windows\\System32\\drivers\\etc\\hosts']],
  'Test-Path': ['Determina si existen todos los elementos de una ruta de acceso.', 'Determines whether all elements of a path exist.', ['Test-Path $HOME\\Documents\\notas.txt']],
  'New-Item': ['Crea un elemento nuevo.', 'Creates a new item.', ['New-Item -Path informe.txt -ItemType File', 'New-Item -Path Proyectos -ItemType Directory']],
  'Copy-Item': ['Copia un elemento de una ubicación en otra.', 'Copies an item from one location to another.', ['Copy-Item notas.txt notas-copia.txt', 'Copy-Item Fotos D:\\Copia -Recurse']],
  'Move-Item': ['Mueve un elemento de una ubicación a otra.', 'Moves an item from one location to another.', ['Move-Item informe.txt Documents\\']],
  'Rename-Item': ['Cambia el nombre de un elemento.', 'Renames an item in a PowerShell provider namespace.', ['Rename-Item notas.txt apuntes.txt']],
  'Remove-Item': ['Elimina los elementos especificados.', 'Deletes the specified items.', ['Remove-Item borrador.txt', 'Remove-Item Temporal -Recurse']],
  'Get-Content': ['Obtiene el contenido del elemento en la ubicación especificada.', 'Gets the content of the item at the specified location.',
    ['Get-Content notas.txt', 'Get-Content registro.log -Tail 5']],
  'Set-Content': ['Escribe contenido nuevo o reemplaza el contenido de un archivo.', 'Writes new content or replaces existing content in a file.', ['Set-Content saludo.txt "Hola"']],
  'Add-Content': ['Agrega contenido a los elementos especificados, como agregar palabras a un archivo.', 'Adds content to the specified items, such as adding words to a file.',
    ['Add-Content saludo.txt "Otra línea"']],
  'Out-File': ['Envía la salida a un archivo.', 'Sends output to a file.', ['Get-Process | Out-File procesos.txt']],
  'Get-FileHash': ['Calcula el valor hash de un archivo mediante el algoritmo hash especificado.', 'Computes the hash value for a file by using a specified hash algorithm.',
    ['Get-FileHash C:\\Users\\Public\\programa.exe']],
  'Get-ItemProperty': ['Obtiene las propiedades de un elemento especificado.', 'Gets the properties of a specified item.',
    ['Get-ItemProperty HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Run']],
  'New-ItemProperty': ['Crea una propiedad nueva para un elemento y establece su valor.', 'Creates a new property for an item and sets its value.',
    ['New-ItemProperty HKCU:\\Software\\Prueba -Name Color -Value Azul']],
  'Remove-ItemProperty': ['Elimina la propiedad y su valor de un elemento.', 'Deletes the property and its value from an item.',
    ['Remove-ItemProperty HKCU:\\Software\\Prueba -Name Color']],
  'Where-Object': ['Selecciona objetos de una colección en función de los valores de sus propiedades.', 'Selects objects from a collection based on their property values.',
    ['Get-Service | Where-Object Status -eq Running', 'Get-Process | Where-Object { $_.CPU -gt 100 }']],
  'ForEach-Object': ['Realiza una operación en cada elemento de una colección de objetos de entrada.', 'Performs an operation against each item in a collection of input objects.',
    ['1..3 | ForEach-Object { $_ * 2 }', 'Get-ChildItem | ForEach-Object Name']],
  'Select-Object': ['Selecciona objetos o propiedades de objetos.', 'Selects objects or object properties.',
    ['Get-Process | Select-Object Name, Id -First 5', 'Get-LocalUser | Select-Object -ExpandProperty Name']],
  'Sort-Object': ['Ordena los objetos por los valores de sus propiedades.', 'Sorts objects by property values.', ['Get-Process | Sort-Object CPU -Descending']],
  'Measure-Object': ['Calcula las propiedades numéricas de los objetos y cuenta caracteres, palabras y líneas.',
    'Calculates the numeric properties of objects, and the characters, words, and lines in string objects.',
    ['Get-ChildItem | Measure-Object', 'Get-ChildItem -File | Measure-Object Length -Sum']],
  'Group-Object': ['Agrupa los objetos que contienen el mismo valor en las propiedades especificadas.', 'Groups objects that contain the same value for specified properties.',
    ['Get-Service | Group-Object Status']],
  'Format-Table': ['Da formato de tabla a la salida.', 'Formats the output as a table.', ['Get-Process | Format-Table Name, Id']],
  'Format-List': ['Da formato de lista de propiedades a la salida, con cada propiedad en una línea.', 'Formats the output as a list of properties in which each property appears on a new line.',
    ['Get-LocalUser aprendiz | Format-List *']],
  'Select-String': ['Busca texto en cadenas y archivos.', 'Finds text in strings and files.', ['Select-String -Path *.log -Pattern error']],
  'Get-Member': ['Obtiene las propiedades y los métodos de los objetos.', 'Gets the properties and methods of objects.', ['Get-Process | Get-Member']],
  'Get-Command': ['Obtiene todos los comandos.', 'Gets all commands.', ['Get-Command -Verb Get -Noun *Service*', 'Get-Command *firewall*']],
  'Get-Alias': ['Obtiene los alias de la sesión actual.', 'Gets the aliases for the current session.', ['Get-Alias dir', 'Get-Alias -Definition Get-ChildItem']],
  'Get-Help': ['Muestra información sobre los comandos y conceptos de PowerShell.', 'Displays information about PowerShell commands and concepts.',
    ['Get-Help Get-Process', 'Get-Help Get-Process -Examples']],
  'Write-Output': ['Envía los objetos especificados al siguiente comando de la canalización.', 'Writes the specified objects to the pipeline.', ['Write-Output "Hola"']],
  'Write-Host': ['Escribe una salida personalizada en el host.', 'Writes customized output to a host.', ['Write-Host "Listo" -ForegroundColor Green']],
  'Read-Host': ['Lee una línea de entrada de la consola.', 'Reads a line of input from the console.', ['$nombre = Read-Host "¿Cómo te llamas?"']],
  'Get-Date': ['Obtiene la fecha y la hora actuales.', 'Gets the current date and time.', ['Get-Date', 'Get-Date -Format "yyyy-MM-dd"']],
  'Get-LocalUser': ['Obtiene las cuentas de usuario locales.', 'Gets local user accounts.', ['Get-LocalUser', 'Get-LocalUser -Name aprendiz']],
  'New-LocalUser': ['Crea una cuenta de usuario local.', 'Creates a local user account.', ['New-LocalUser -Name marta -NoPassword']],
  'Disable-LocalUser': ['Deshabilita una cuenta de usuario local.', 'Disables a local user account.', ['Disable-LocalUser -Name marta']],
  'Enable-LocalUser': ['Habilita una cuenta de usuario local.', 'Enables a local user account.', ['Enable-LocalUser -Name marta']],
  'Remove-LocalUser': ['Elimina las cuentas de usuario locales.', 'Deletes local user accounts.', ['Remove-LocalUser -Name marta']],
  'Get-LocalGroup': ['Obtiene los grupos de seguridad locales.', 'Gets the local security groups.', ['Get-LocalGroup']],
  'Get-LocalGroupMember': ['Obtiene los miembros de un grupo local.', 'Gets members from a local group.', ['Get-LocalGroupMember Administradores']],
  'Add-LocalGroupMember': ['Agrega miembros a un grupo local.', 'Adds members to a local group.', ['Add-LocalGroupMember -Group Usuarios -Member marta']],
  'Remove-LocalGroupMember': ['Quita miembros de un grupo local.', 'Removes members from a local group.', ['Remove-LocalGroupMember -Group Administradores -Member marta']],
  'Get-ExecutionPolicy': ['Obtiene las directivas de ejecución de la sesión actual.', 'Gets the execution policies for the current session.', ['Get-ExecutionPolicy -List']],
  'Set-ExecutionPolicy': ['Establece las directivas de ejecución de PowerShell.', 'Sets the PowerShell execution policies for Windows computers.',
    ['Set-ExecutionPolicy RemoteSigned -Scope CurrentUser']],
  'Get-Process': ['Obtiene los procesos que se ejecutan en el equipo.', 'Gets the processes that are running on the local computer.',
    ['Get-Process', 'Get-Process -Name msedge', 'Get-Process | Sort-Object CPU -Descending | Select-Object -First 5']],
  'Stop-Process': ['Detiene uno o varios procesos en ejecución.', 'Stops one or more running processes.', ['Stop-Process -Name notepad', 'Stop-Process -Id 6620']],
  'Start-Process': ['Inicia uno o varios procesos en el equipo.', 'Starts one or more processes on the local computer.', ['Start-Process notepad']],
  'Get-Service': ['Obtiene los servicios del equipo.', 'Gets the services on a local or remote computer.', ['Get-Service', 'Get-Service -Name Spooler']],
  'Start-Service': ['Inicia uno o varios servicios detenidos.', 'Starts one or more stopped services.', ['Start-Service -Name Spooler']],
  'Stop-Service': ['Detiene uno o varios servicios en ejecución.', 'Stops one or more running services.', ['Stop-Service -Name Spooler']],
  'Restart-Service': ['Detiene y luego inicia uno o varios servicios.', 'Stops and then starts one or more services.', ['Restart-Service -Name Spooler']],
  'Set-Service': ['Inicia, detiene y suspende un servicio, y cambia sus propiedades.', 'Starts, stops, and suspends a service, and changes its properties.',
    ['Set-Service -Name TermService -StartupType Disabled']],
  'Get-WinEvent': ['Obtiene eventos de los registros de eventos.', 'Gets events from event logs and event tracing log files on local and remote computers.',
    ['Get-WinEvent -ListLog *', 'Get-WinEvent -LogName System -MaxEvents 5', 'Get-WinEvent -FilterHashtable @{LogName="Security"; Id=4625}']],
  'Get-HotFix': ['Obtiene las revisiones instaladas en el equipo.', 'Gets the hotfixes that are installed on local or remote computers.', ['Get-HotFix']],
  'Get-ComputerInfo': ['Obtiene un objeto consolidado de las propiedades del sistema y del sistema operativo.', 'Gets a consolidated object of system and operating system properties.',
    ['Get-ComputerInfo -Property OsName, OsVersion']],
  'Test-Connection': ['Envía paquetes de solicitud de eco ICMP (pings) a uno o varios equipos.', 'Sends ICMP echo request packets, or pings, to one or more computers.',
    ['Test-Connection 192.168.1.1 -Count 2']],
  'Get-NetTCPConnection': ['Obtiene las conexiones TCP.', 'Gets TCP connections.', ['Get-NetTCPConnection -State Listen']],
  'Get-NetFirewallProfile': ['Muestra los perfiles del firewall.', 'Displays settings that apply to the per-profile configurations of the Windows Firewall with Advanced Security.',
    ['Get-NetFirewallProfile | Select-Object Name, Enabled']],
  'Get-NetFirewallRule': ['Obtiene las reglas del firewall.', 'Retrieves firewall rules from the target computer.', ['Get-NetFirewallRule -DisplayGroup "Escritorio remoto"']],
  'New-NetFirewallRule': ['Crea una regla de firewall de entrada o de salida.', 'Creates a new inbound or outbound firewall rule and adds the rule to the target computer.',
    ['New-NetFirewallRule -DisplayName "Bloquear RDP" -Direction Inbound -Protocol TCP -LocalPort 3389 -Action Block']],
  'Get-MpComputerStatus': ['Obtiene el estado del software antimalware del equipo.', 'Gets the status of antimalware software on the computer.', ['Get-MpComputerStatus']],
  'Set-MpPreference': ['Configura las preferencias de Windows Defender.', 'Configures preferences for Windows Defender scans and updates.',
    ['Set-MpPreference -DisableRealtimeMonitoring $false']],
  'Start-MpScan': ['Inicia un examen en un equipo.', 'Starts a scan on a computer.', ['Start-MpScan -ScanType QuickScan']],
  'Get-MpThreat': ['Obtiene el historial de amenazas detectadas en el equipo.', 'Gets the history of threats detected on the computer.', ['Get-MpThreat']],
  'Remove-MpThreat': ['Quita las amenazas activas del equipo.', 'Removes active threats from a computer.', ['Remove-MpThreat']]
};

const CORTOS = { texto: 'string', lista: 'string[]', numero: 'int', bloque: 'scriptblock', valor: 'Object', tabla: 'hashtable', listaValores: 'Object[]' };
function tipoDe(par) {
  if (par.tipo === 'conjunto') return '{' + par.valores.join(' | ') + '}';
  if (par.tipoNet) return par.tipoNet.replace(/^System\.(Security\.)?/, '').replace(/^SecureString$/, 'securestring');
  return CORTOS[par.tipo] ?? 'Object';
}
function sintaxis(d) {
  const posicionales = d.parametros.filter(x => x.pos !== undefined).sort((a, b) => a.pos - b.pos);
  const resto = d.parametros.filter(x => x.pos === undefined);
  const partes = [...posicionales, ...resto].map(par => {
    const nombre = par.pos !== undefined ? `[-${par.nombre}]` : '-' + par.nombre;
    const texto = par.tipo === 'switch' ? '-' + par.nombre : `${nombre} <${tipoDe(par)}>`.replace(/<\{/, '{').replace(/\}>$/, '}');
    return par.obligatorio ? texto : `[${texto}]`;
  });
  if (d.cambia) partes.push('[-WhatIf]', '[-Confirm]');
  return d.nombre + ' ' + [...partes, '[<CommonParameters>]'].join(' ');
}
const ROTULOS = {
  es: { nombre: 'NOMBRE', sinopsis: 'SINOPSIS', sintaxis: 'SINTAXIS', alias: 'ALIAS', notas: 'NOTAS', ejemplo: 'EJEMPLO', ninguno: 'Ninguno',
    ver: n => `    Para ver los ejemplos, escriba: "get-help ${n} -examples".\n    Para obtener más información, escriba: "get-help ${n} -detailed".\n` +
      `    Para obtener información técnica, escriba: "get-help ${n} -full".`,
    parcial: n => '    Get-Help no encuentra los archivos de Ayuda para este cmdlet en el equipo. Mostrará solo la Ayuda parcial.\n' +
      '        -- Para descargar e instalar los archivos de Ayuda para el módulo que incluye este cmdlet, use Update-Help.\n' +
      `        -- Para ver en línea el tema de Ayuda de este cmdlet, escriba: "Get-Help ${n} -Online".` },
  en: { nombre: 'NAME', sinopsis: 'SYNOPSIS', sintaxis: 'SYNTAX', alias: 'ALIASES', notas: 'REMARKS', ejemplo: 'EXAMPLE', ninguno: 'None',
    ver: n => `    To see the examples, type: "get-help ${n} -examples".\n    For more information, type: "get-help ${n} -detailed".\n` +
      `    For technical information, type: "get-help ${n} -full".`,
    parcial: n => '    Get-Help cannot find the Help files for this cmdlet on this computer. It is displaying only partial help.\n' +
      '        -- To download and install Help files for the module that includes this cmdlet, use Update-Help.\n' +
      `        -- To view the Help topic for this cmdlet online, type: "Get-Help ${n} -Online".` }
};
function texto(d, c) {
  const r = ROTULOS[c.idioma === 'en' ? 'en' : 'es'], tema = TEMAS[d.nombre];
  const alias = PS.Comandos.alias().filter(a => a.destino === d.nombre).map(a => a.alias);
  if (c.p.Examples && tema) {
    const ejemplos = tema[2].map((e, k) => `    ${'-'.repeat(26)} ${r.ejemplo} ${k + 1} ${'-'.repeat(26)}\n\n    PS C:\\> ${e}\n`);
    return `\n${r.nombre}\n    ${d.nombre}\n\n${r.sinopsis}\n    ${tema[c.idioma === 'en' ? 1 : 0]}\n\n${ejemplos.join('\n')}\n`;
  }
  let t = `\n${r.nombre}\n    ${d.nombre}\n\n`;
  if (tema) t += `${r.sinopsis}\n    ${tema[c.idioma === 'en' ? 1 : 0]}\n\n\n`;
  t += `${r.sintaxis}\n    ${sintaxis(d)}\n\n\n${r.alias}\n` + (alias.length ? alias.map(a => '    ' + a).join('\n') : '    ' + r.ninguno) + '\n\n\n';
  t += `${r.notas}\n` + (tema ? r.ver(d.nombre) : r.parcial(d.nombre)) + '\n';
  return t;
}
const general = {
  es: '\nTEMA\n    Sistema de Ayuda de Windows PowerShell\n\nDESCRIPCIÓN BREVE\n    Muestra Ayuda sobre los cmdlets y conceptos de Windows PowerShell.\n\n' +
    'DESCRIPCIÓN LARGA\n    Get-Help <nombre-del-cmdlet> muestra la Ayuda de un cmdlet.\n    Get-Help <nombre-del-cmdlet> -Examples muestra ejemplos de uso.\n' +
    '    Get-Command muestra todos los comandos; Get-Command *texto* busca por nombre.\n\n    Ejemplos:\n      Get-Help Get-Process\n      Get-Help Get-ChildItem -Examples\n',
  en: '\nTOPIC\n    Windows PowerShell Help System\n\nSHORT DESCRIPTION\n    Displays help about Windows PowerShell cmdlets and concepts.\n\n' +
    'LONG DESCRIPTION\n    Get-Help <cmdlet-name> displays help about a cmdlet.\n    Get-Help <cmdlet-name> -Examples displays usage examples.\n' +
    '    Get-Command lists every command; Get-Command *text* searches by name.\n\n    Examples:\n      Get-Help Get-Process\n      Get-Help Get-ChildItem -Examples\n'
};

PS.Ayuda = { sintaxis, texto, general, TEMAS };
if (typeof module !== 'undefined') module.exports = PS.Ayuda;
})(globalThis.CR = globalThis.CR || {});
