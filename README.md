# Código Retro

Juego retro de pixel art para aprender a programar en **Python**, usar la **terminal de Linux**, administrar **Windows** con PowerShell, escribir **scripts de Bash**, hacer **consultas SQL** y practicar **ciberseguridad** con retos CTF. Está pensado para personas de 15 años en adelante y adultos, y se puede jugar en español o en inglés.

**Juega en el navegador:** https://bv-cs0.github.io/codigo-retro/

Es gratis, sin anuncios y sin cuentas. Funciona entero en el navegador: no hace falta instalar nada y no envía tus datos a ningún sitio.

## Capturas

| Menú principal | Operación Atalaya |
|---|---|
| ![Menú principal con los cursos y los juegos](docs/capturas/menu.png) | ![Un reto CTF con su terminal simulada y la chuleta de comandos](docs/capturas/atalaya.png) |
| **Defensa SOC** | **Pico en la mina** |
| ![Curso de defensa: el script que lee las alertas y su salida en la consola](docs/capturas/defensa-soc.png) | ![Un robot recorre la mina siguiendo código Python](docs/capturas/juego.png) |

## Qué incluye

| Modo | Contenido |
|---|---|
| **Linux desde cero** | 13 temas y 116 pasos con Lumen en un Ubuntu 24.04 simulado: qué es Linux, el árbol de carpetas, archivos, `grep` y tuberías, usuarios y grupos, permisos, `sudo` y cuentas, instalar programas con `apt`, procesos y servicios con `systemctl`, registros con `journalctl`, los registros de nginx y dpkg analizados con `cut`, `sort` y `uniq`, red y cortafuegos con `ufw`, y un proyecto final: montar un servidor web con nginx. |
| **Windows desde cero** | 12 temas y 133 pasos con Lumen en un Windows 11 simulado con PowerShell 5.1: qué es Windows, sus carpetas, archivos, objetos y tuberías, usuarios y grupos, administrador y UAC, permisos NTFS con `icacls`, programas con `winget` y el registro, procesos y servicios, el Visor de eventos, red, cortafuegos y Defender, y un proyecto final: investigar un equipo atacado y cerrarle la puerta al intruso. |
| **Python básico** | 11 temas y 114 pasos: variables, condiciones, bucles, listas, funciones, textos, diccionarios, errores, `input()` y un proyecto final, *Adivina el número*. |
| **Python avanzado** | 10 temas y 76 pasos: comprensiones, tuplas y conjuntos, `lambda`, `enumerate` y `zip`, `*args` y `**kwargs`, clases, herencia, generadores, decoradores y un proyecto final, *La biblioteca*. Se abre desde la última tarjeta de Python básico. |
| **Bash básico** | 8 temas y 66 pasos: variables y comillas, argumentos, `if` y `case`, bucles, funciones, tuberías y un proyecto final, *el informe del faro*. |
| **Bash avanzado** | 11 temas y 100 pasos: expansiones de variables, arrays y arrays asociativos, `read`, `mapfile` y `<<<`, `printf`, aritmética con `(( ))`, expresiones regulares con `=~`, funciones recursivas, `set -euo pipefail` y `trap`, `getopts` y un proyecto final, *el analizador del faro*. Se abre desde la última tarjeta de Bash básico. |
| **SQL básico** | 8 temas y 66 pasos con Bina: selecciona, filtra, ordena, agrupa, une tablas y cambia datos en una granja simulada. Incluye consultas paso a paso, un informe de la granja y un tema de seguridad: la inyección SQL y cómo evitarla con parámetros. |
| **SQL avanzado** | 11 temas y 88 pasos: subconsultas, `WITH`, funciones de ventana, `UNION`, `INTERSECT` y `EXCEPT`, fechas, `CAST` y `GROUP_CONCAT`, vistas, transacciones, `CHECK` y `ON CONFLICT`, consultas recursivas y un proyecto final, *el informe de abril*. Se abre desde la última tarjeta de SQL básico. |
| **Taller de ejercicios** | 130 ejercicios (83 de Python, 31 de Bash y 16 de SQL), con un tema de ciberseguridad que mezcla los tres lenguajes, de tipo *crea*, *diseña*, *completa*, *ordena* y *arregla*. El juego te dice si tu solución está bien y por qué. |
| **El Faro** | Juego de terminal Linux con 12 capítulos y 60 misiones. La segunda temporada añade procesos, entorno, enlaces, espacio en disco y una red simulada. |
| **Laboratorio de redes** | 3 capítulos y 15 misiones con Lumen en una red simulada de siete equipos: `ip`, `ping`, `traceroute`, `dig`, `ss` y `nmap`. Direcciones y rutas, DNS y `/etc/hosts`, puertos abiertos y versiones de servicios. |
| **Operación Atalaya** | 32 retos CTF de ciberseguridad con la lechuza Nix: reconocimiento, criptografía, análisis de logs, permisos y escalada, web, forense e incidentes en Windows con PowerShell. Todo pasa en un sistema simulado, con aviso ético al empezar. |
| **El camino a la ciberseguridad** | 17 temas y 179 pasos con Nix para leer y contestar, sin consola: qué es la ciberseguridad, cómo es un ordenador por dentro, redes, direcciones IP, las capas, TCP, UDP y puertos, DNS y la web, criptografía, VPN, contraseñas, los ataques más comunes, cómo se defiende, hacking ético y la ley, los equipos rojo, azul y morado (cadena de ataque, MITRE ATT&CK, SOC, SIEM y EDR, ingeniería de detección), y las profesiones. Lleva 60 preguntas con su explicación y cuenta tus aciertos. |
| **Primeros pasos** | 6 temas y 44 pasos con Nix para empezar de cero en ciberseguridad: la terminal, buscar en registros, permisos, redes y puertos, para qué sirven nmap, Wireshark, John y Burp Suite, y cómo practicar de forma legal. |
| **Bash ofensivo** | 5 temas y 31 pasos con Nix: reconocimiento, permisos y escalada, ofuscación e integridad, un informe de auditoría y caza de ataques en registros. |
| **Python ofensivo** | 5 temas y 31 pasos con Nix: contraseñas y fuerza bruta, cifrado César, generación de listas de palabras, un proyecto final y caza de ataques en registros. |
| **Red ofensiva** | 4 temas y 24 pasos con Nix: reconocimiento de red, `curl`, acceso remoto con `ssh` y un informe final. |
| **Web ofensivo** | 4 temas y 24 pasos con Nix: cabeceras, cookies, IDOR y una auditoría de una web simulada, con la defensa de cada fallo. |
| **Defensa SOC** | 4 temas y 24 pasos con Nix: triaje de alertas, un correo de phishing, la reconstrucción de un ataque y el informe del incidente. |
| **Demos** | *Pico en la mina*, *El hechizo de Brasa* y *Granja de Bina*: guía a un personaje escribiendo Python. Cada demo tiene 5 niveles. |
| **Logros y perfil** | Tu rango, 24 logros y cómo vas en cada curso y juego, en una sola página. Aquí se entregan las banderas que dan los seis cursos de ciberseguridad al terminarlos. Se abre desde el menú, en «Tu progreso». |

En cada paso puedes:

- cambiar el código y ejecutarlo;
- avanzar **paso a paso** para ver cómo cambian las variables;
- leer mensajes de error claros, en español.

## Cómo jugar sin internet

- **En el móvil:** abre la [versión online](https://bv-cs0.github.io/codigo-retro/) y elige **Añadir a pantalla de inicio** (en Android, en el menú ⋮ de Chrome; en iPhone, en el botón Compartir de Safari). Se abre como una app y, tras la primera visita, funciona sin conexión.
- **En Windows:** descarga `CodigoRetro.exe` desde la última [Release](https://github.com/BV-cs0/codigo-retro/releases/latest). Junto a él está su `.sha256` para comprobar la descarga. Como no está firmado, Windows puede avisar con «Windows protegió su PC»: pulsa *Más información* → *Ejecutar de todas formas*. Si hay una versión nueva, el pie del menú lo avisa con el enlace para descargarla. Nunca descarga nada por su cuenta.
- **Desde el código:** descarga el repositorio (**Code → Download ZIP**), descomprímelo y abre `index.html` con doble clic.

Tu progreso se guarda en el navegador con `localStorage`. En el menú, **Descargar copia** lo guarda en un archivo y **Recuperar copia** lo vuelve a cargar, también en otro equipo. Algunos navegadores no guardan el progreso si abres el juego desde un archivo local. Si te pasa, usa la versión online.

## Cómo funciona

- HTML, CSS y JavaScript puros, sin dependencias ni paso de compilación.
- El Python del curso lo ejecuta un intérprete propio escrito en JavaScript. Sus mensajes de error siguen los de CPython 3.14.
- La terminal y Bash funcionan sobre un sistema de archivos simulado. Las salidas se han comparado con Bash real usando `LC_ALL=C`.
- PowerShell tiene su propio intérprete en JavaScript, con un Windows 11 simulado: disco, registro, cuentas, procesos, servicios, eventos, red y Defender. Sus salidas siguen las de Windows PowerShell 5.1 en español y en inglés.
- Si algo no está soportado en el simulador, el juego lo avisa en vez de inventar una salida.
- Los gráficos son pixel art original, dibujado en `<canvas>` con código.

Los documentos de diseño de cada parte están en [`docs/especificaciones`](docs/especificaciones). El `.exe` para Windows se crea con Neutralino desde [`escritorio/`](escritorio/LEEME.md), y GitHub Actions lo genera y lo publica solo en cada versión.

## Pruebas

Con Node.js 18 o posterior, desde la carpeta del proyecto:

```
node pruebas/ejecutar.js
```

Comprueba las demos, los intérpretes de Python y Bash, todos los pasos y ejercicios, las pantallas y la codificación de los archivos.

Para comparar con los programas reales:

- `node pruebas/exportar-fragmentos.js` exporta fragmentos de Python para ejecutarlos con CPython 3.14.
- `node pruebas/exportar-terminal.js` exporta órdenes de terminal para ejecutarlas con Bash.
  Usa `LC_ALL=C`. Los casos de la segunda temporada indican en `bash` los ajustes necesarios.
  En Git Bash, los enlaces usan `MSYS=winsymlinks:lnk` y los alias en scripts usan `shopt -s expand_aliases`.
  Para `which`, compara sustituyendo la carpeta real de prueba por `cwd`. Para `ls -l`, compara permisos,
  número de enlaces, tamaño y `nombre -> destino`, omitiendo los campos locales de propietario, grupo y fecha.
- `node pruebas/exportar-bash.js` exporta scripts para ejecutarlos con Bash.
- `node pruebas/exportar-sql.js --idioma es > casos.json` exporta las consultas del motor y del curso de SQL. Compáralas con SQLite usando `python pruebas/comparar-sql.py casos.json`.
- `node pruebas/exportar-bash.js --idioma en` exporta los casos en inglés del curso y del Taller. Los campos `cwd` y `home` son rutas relativas a la raíz de cada caso. Usa `archivo` como nombre del script si el caso lo indica. El nombre por defecto es `script.sh`.

## Versionado de archivos

Al publicar una actualización, cambia `CR.VERSION` en `js/comun/idioma.js` y pon ese mismo número en el parámetro `?v=` de todos los scripts y hojas de estilo locales de todos los HTML. Publica los HTML y los recursos juntos. Ejecuta `node pruebas/ejecutar.js` para comprobar que todas las referencias usan la misma versión.

GitHub Pages guarda el HTML en caché hasta 10 minutos. Si una página antigua recibe ya los archivos nuevos, `idioma.js` lo detecta porque su `?v=` no coincide con `CR.VERSION`, y recarga la página una sola vez. Así nadie juega con una mezcla de versiones ni tiene que recargar a mano.

La versión se ve en el pie del menú. Las novedades de cada versión están en [CHANGELOG.md](CHANGELOG.md).

## Seguridad

Consulta [SECURITY.md](SECURITY.md) para saber cómo avisar de un problema.

## Autor

Hecho por **Bryan Valenzuela** ([@BV-cs0](https://github.com/BV-cs0)). Si te gusta, dale una estrella ⭐ o cuéntame tus ideas en [Issues](https://github.com/BV-cs0/codigo-retro/issues).

## Licencia

[MIT](LICENSE)
