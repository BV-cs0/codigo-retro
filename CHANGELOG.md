# Novedades

## 1.14.0 (2026-12-12)

- Juego nuevo en Ciberseguridad, «Laboratorio de redes»: 3 capítulos y 15 misiones con Lumen en una red simulada de siete equipos. Enseña `ip addr` e `ip route`, `ping`, `traceroute`, `dig`, `/etc/hosts` y `/etc/resolv.conf`, `ss` y `nmap` (`-sn`, `-p` y `-sV`).
- Operación Atalaya suma 6 retos de «Incidentes en Windows» (32 en total): se investigan con PowerShell un proceso que gasta toda la CPU, un arranque escondido en el registro, un ataque de contraseñas en el Visor de eventos, un administrador de más, una conexión sospechosa y un servicio fantasma. La consola completa órdenes y rutas con Tab, y en el móvil sus tablas se desplazan de lado en vez de partirse.
- Banderas en los cursos de ciberseguridad: al terminar Primeros pasos, Bash ofensivo, Python ofensivo, Red ofensiva, Web ofensivo o Defensa SOC, su pantalla final da una bandera. Se entrega en «Logros y perfil», que cuenta las capturadas.
- Dos logros nuevos: «Cazabanderas» (las seis banderas) y «En la red» (terminar el laboratorio).
- La terminal simulada aprende `sed` (sustituir, borrar e imprimir líneas, rangos, `-n`, `-i` y `-E`) y `tar` (crear, listar y sacar paquetes con `-c`, `-t`, `-x`, `-v`, `-z`, `-f` y `-C`).
## 1.13.0 (2026-12-11)

- Página nueva, «Logros y perfil»: tu rango (de Aprendiz a Leyenda), 22 logros con su medalla y el progreso de cada curso y juego, con enlace a cada uno. Se abre desde «Tu progreso» en el menú. Los logros salen de tu progreso, así que la copia también los guarda.
- El camino a la ciberseguridad crece a 17 temas, 179 pasos y 60 preguntas. Temas nuevos: «VPN: túneles cifrados», «El equipo rojo» (reglas del encargo, cadena de ataque, MITRE ATT&CK e informe), «El equipo azul» (SOC, SIEM y EDR, indicadores, caza de amenazas y forense) y «El equipo morado» (ejercicios conjuntos, imitar a un grupo real e ingeniería de detección).
- Linux desde cero crece a 13 temas y 116 pasos con «Registros a fondo»: los registros de nginx y de dpkg, quién visita más con `cut`, `sort` y `uniq -c`, y cómo encontrar a quien ataca la web.
- El progreso de El camino y de los cursos con consola se guarda por tema y no por su posición, así que los temas nuevos no mueven lo que ya habías hecho.

## 1.12.0 (2026-12-11)

- Curso nuevo, «Linux desde cero»: 12 temas y 105 pasos en un Ubuntu 24.04 simulado, desde qué es Linux hasta montar un servidor web con nginx. Usa `sudo`, `apt`, `systemctl`, `journalctl`, `ufw` y las cuentas de usuario.
- Curso nuevo, «Windows desde cero»: 12 temas y 133 pasos en un Windows 11 simulado con PowerShell 5.1. Enseña carpetas, archivos, tuberías, usuarios, UAC, permisos NTFS, el registro, procesos y servicios, el Visor de eventos, el cortafuegos y Defender. Termina con un equipo atacado que hay que investigar y limpiar.
- Curso nuevo en Ciberseguridad, «El camino a la ciberseguridad»: 13 temas y 132 pasos para leer y contestar, con 44 preguntas, sobre redes, IP, puertos, DNS, criptografía, ataques, defensa, hacking ético y las profesiones.
- Python, SQL y Bash se dividen en básico y avanzado. Python avanzado tiene 10 temas y 76 pasos, SQL avanzado 11 temas y 88 pasos, y Bash avanzado 11 temas y 100 pasos. Cada avanzado se abre desde la última tarjeta de su básico.
- Terminal Linux pasa a la sección Aprende.
- El campo «Argumentos» solo aparece en los pasos que lo usan.

## 1.11.0 (2026-12-10)

- Curso nuevo en Ciberseguridad, «Primeros pasos», para empezar de cero: 6 temas y 44 pasos en español e inglés.
- Enseña la terminal, cómo buscar en los registros, los usuarios y permisos, las redes y los puertos, para qué sirven nmap, Wireshark, John y Burp Suite, y cómo practicar de forma legal.

## 1.10.0 (2026-12-10)

- Bash más real: los scripts empiezan con `#!/bin/bash` y un ejercicio no se da por bueno sin esa primera línea. Vale para los dos cursos de Bash y para el Taller.
- El curso de Bash explica desde la primera lección que un script es un archivo `.sh` que empieza con `#!/bin/bash`.
- Cursos: los pasos se hacen en orden. Para abrir uno hay que completar los anteriores, y desaparece «Saltar paso».
- Operación Atalaya: cada bandera que sale en la terminal tiene un botón «Copiar», para no tener que seleccionarla con el dedo.

## 1.9.0 (2026-12-10)

- Copia de tu progreso: descárgala desde el menú y recupérala cuando quieras, también en otro equipo.
- Instálalo en el móvil como una app, desde «Añadir a pantalla de inicio», y juega sin internet.
- Operación Atalaya en el móvil: la lista de retos va plegada, así que el reto y la terminal se ven sin tener que bajar varias pantallas.
- Operación Atalaya: el botón del idioma elegido vuelve a leerse.

## 1.8.0 (2026-12-10)

- Operación Atalaya: las banderas escondidas ahora son largas, así que no se pueden adivinar. Hay que encontrarlas y copiarlas.
- Operación Atalaya: campo nuevo en cada reto para pegar la bandera. La orden `enviar` sigue funcionando.

## 1.7.0 (2026-12-10)

- Defensa SOC: curso nuevo de 4 temas y 24 pasos con Nix, en español e inglés. Triaje de alertas, análisis de un correo de phishing, reconstrucción de un ataque con los registros y el informe del incidente.

## 1.6.0 (2026-12-10)

- Red ofensiva: curso nuevo de 4 temas y 24 pasos, en español e inglés. Reconocimiento de red, peticiones con `curl`, acceso remoto con `ssh` y un informe final.
- Web ofensivo: curso nuevo de 4 temas y 24 pasos, en español e inglés. Cabeceras, cookies, IDOR y una auditoría final de una web simulada, con la forma de arreglar cada fallo.
- Bash ofensivo y Python ofensivo: tema nuevo, «Caza en los registros», para encontrar un ataque de fuerza bruta. Ahora tienen 31 pasos; el progreso que ya tenías se conserva.

## 1.5.0 (2026-12-09)

- Bash ofensivo: 4 temas y 24 pasos con Nix, en español e inglés. Reconocimiento, permisos y escalada, ofuscación e integridad, y un informe de auditoría final.
- Python ofensivo: 4 temas y 24 pasos con Nix, en español e inglés. Contraseñas y fuerza bruta, cifrado César, generación de contraseñas y listas de palabras, y un proyecto final.
- Taller de ejercicios: 60 ejercicios nuevos (28 de Python, 16 de Bash y 16 de SQL), incluido un tema de ciberseguridad que combina los tres lenguajes.
- Operación Atalaya: 6 retos nuevos de forense (categoría F).

## 1.4.0 (2026-11-27)

- Consultas con SQL: 8 temas y 66 pasos con Bina en español e inglés. Incluye un motor SQL simulado, resultados en tablas, consultas paso a paso y un informe de la granja.
- Tema 8, seguridad: ves cómo funciona la inyección SQL en una tienda simulada (comillas, `--`, `OR '1'='1'` y `UNION`) y la arreglas con consultas con parámetros.
- Las preguntas de «¿qué pasará?» explican la respuesta al acertar.

## 1.3.0 (2026-11-26)

- Operación Atalaya: 20 retos CTF de ciberseguridad con la lechuza Nix, en 5 categorías: reconocimiento, criptografía, análisis de logs, permisos y escalada, y web. El último reto abre la pantalla final.
- Comandos nuevos en el simulador: `base64`, `xxd`, `md5sum`, `sha256sum`, `curl -b`, `find -perm` / `-user`, `sudo -l` / `sudo RUTA` y `enviar` / `submit`.
- En los retos, `sudo` ejecuta de verdad como root el script permitido, dentro del sistema simulado.
- La versión se ve en el pie del menú.
- El `.exe` avisa en el pie del menú si hay una versión nueva, con el enlace para descargarla. No descarga nada por su cuenta.
- Si GitHub Pages sirve una página antigua junto a archivos nuevos, se recarga sola una vez.

## 1.2.0

- El Faro, temporada 2: capítulos 9 a 12 (procesos, entorno, enlaces y disco, y red con ssh). Ahora hay 60 misiones.
- La contraseña de `ssh` ya no se ve al escribirla.

## 1.1.0

- Todo el juego en español e inglés. El idioma se elige con `?lang=`, se recuerda y, si no, se usa el del navegador.
- Los archivos llevan `?v=VERSIÓN` para que nadie se quede con una versión vieja en caché.

## 1.0.0

- Primera versión publicada: demos, curso de Python, Taller, El Faro (40 misiones) y curso de Bash.
- Versión para Windows en un solo `.exe`.
