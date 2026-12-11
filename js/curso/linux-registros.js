(function (CR) {
'use strict';
// Registros del tema «Registros a fondo» de Linux desde cero. Van igual en los dos idiomas,
// como en un Ubuntu de verdad: nginx y dpkg siempre escriben en inglés.
// La historia: 203.0.113.9 escanea la web a las 02:31 con Nikto y a las 02:40 prueba
// contraseñas por SSH (esas líneas ya están en el auth.log del sistema simulado).
const navegador = 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64) Firefox/132.0';
const movil = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) Safari/604.1';
const nikto = 'Mozilla/5.00 (Nikto/2.5.0) (Evasions:None) (Test:000123)';
// Formato «combined» de nginx: IP, fecha, petición, código, bytes, de dónde viene y user agent.
const visita = ([ip, hora, ruta, codigo, bytes, agente]) =>
  ip + ' - - [16/Nov/2024:' + hora + ' +0000] "GET ' + ruta + ' HTTP/1.1" ' + codigo + ' ' + bytes + ' "-" "' + agente + '"\n';
const visitas = lista => lista.map(visita).join('');
const acceso = visitas([
  ['10.7.0.20', '01:15:42', '/', 200, 210, navegador], ['10.7.0.20', '01:15:43', '/favicon.ico', 404, 162, navegador],
  ['198.51.100.23', '02:12:05', '/', 200, 210, movil], ['198.51.100.23', '02:12:06', '/favicon.ico', 404, 162, movil],
  ['203.0.113.9', '02:31:07', '/', 200, 210, nikto], ['203.0.113.9', '02:31:07', '/.env', 404, 162, nikto],
  ['203.0.113.9', '02:31:08', '/.git/config', 404, 162, nikto], ['203.0.113.9', '02:31:08', '/wp-login.php', 404, 162, nikto],
  ['203.0.113.9', '02:31:09', '/phpmyadmin/', 404, 162, nikto], ['203.0.113.9', '02:31:09', '/admin/', 404, 162, nikto],
  ['203.0.113.9', '02:31:10', '/backup.zip', 404, 162, nikto], ['203.0.113.9', '02:31:11', '/../../etc/passwd', 400, 166, nikto],
  ['10.7.0.20', '03:02:11', '/', 304, 0, navegador]
]);
// Otro día, para comprobar que la solución de un reto no se sabe la respuesta de memoria.
const otroDia = visitas([
  ['203.0.113.9', '04:10:00', '/', 200, 210, navegador], ['198.51.100.23', '04:10:02', '/.env', 404, 162, movil],
  ['198.51.100.23', '04:10:03', '/admin/', 404, 162, movil], ['203.0.113.9', '04:10:05', '/.git/config', 404, 162, navegador],
  ['198.51.100.23', '04:10:06', '/backup.zip', 404, 162, movil], ['10.7.0.20', '04:12:00', '/', 200, 210, navegador]
]);
const fallo = ([hora, conexion, ruta, ip]) => '2024/11/16 ' + hora + ' [error] 1203#1203: *' + conexion + ' open() "/var/www/html' +
  ruta + '" failed (2: No such file or directory), client: ' + ip + ', server: _, request: "GET ' + ruta + ' HTTP/1.1", host: "10.7.0.5"\n';
const errores = [['01:15:43', 2, '/favicon.ico', '10.7.0.20'], ['02:12:06', 4, '/favicon.ico', '198.51.100.23'],
  ['02:31:07', 6, '/.env', '203.0.113.9'], ['02:31:08', 7, '/.git/config', '203.0.113.9']].map(fallo).join('');
const paquetes = '2024-11-15 18:20:31 startup archives unpack\n' +
  '2024-11-15 18:20:31 install nginx-common:all <none> 1.24.0-2ubuntu7.1\n' +
  '2024-11-15 18:20:32 install nginx:amd64 <none> 1.24.0-2ubuntu7.1\n' +
  '2024-11-15 18:20:33 status installed nginx-common:all 1.24.0-2ubuntu7.1\n' +
  '2024-11-15 18:20:33 status installed nginx:amd64 1.24.0-2ubuntu7.1\n' +
  '2024-11-16 00:05:10 upgrade curl:amd64 8.5.0-2ubuntu10.4 8.5.0-2ubuntu10.5\n' +
  '2024-11-16 00:05:11 status installed curl:amd64 8.5.0-2ubuntu10.5\n';
// Dueños y permisos de Ubuntu: la carpeta es de root y del grupo adm; los registros de nginx, de www-data.
const deNginx = contenido => ({ contenido, dueno: 'www-data', grupo: 'adm', permisos: 'rw-r-----' });
const archivos = registro => ({
  '/var/log/nginx/': { dueno: 'root', grupo: 'adm', permisos: 'rwxr-xr-x' },
  '/var/log/nginx/access.log': deNginx(registro), '/var/log/nginx/error.log': deNginx(errores),
  '/var/log/dpkg.log': { contenido: paquetes, dueno: 'root', grupo: 'root', permisos: 'rw-r--r--' }
});
const sistema = { instalados: ['nginx'] };
CR.RegistrosLinux = {
  web: { sistema, fs: archivos(acceso) },
  otroDia: { sistema, fs: archivos(otroDia) }
};
if (typeof module !== 'undefined') module.exports = CR.RegistrosLinux;
})(globalThis.CR = globalThis.CR || {});
