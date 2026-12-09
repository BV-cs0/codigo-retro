(function () {
  'use strict';
  const { explica, predice, reto, resumen } = typeof module !== 'undefined' ? require('./temas/formatos') : window.CR.FormatosCurso;

  const temaContrasenas = { nombre: 'Contraseñas y fuerza bruta', frase: 'Compara, mide y prueba contraseñas como un atacante.', necesita: 'Ningún paso previo.', pasos: [
    explica('Comparar contraseñas', '`==` compara dos valores. Una prueba de fuerza bruta compara una contraseña candidata contra la real, una y otra vez.',
      'clave = "hunter2"\nintento = "hunter2"\nprint(intento == clave)'),
    explica('Probar una lista de candidatas', 'Un atacante prueba contraseñas de una lista hasta encontrar la correcta. `break` detiene el bucle en cuanto hay coincidencia.',
      'usuarios = {"admin": "qwerty123", "root": "hunter2"}\nintentos = ["123456", "qwerty123", "letmein"]\nobjetivo = "admin"\nencontrada = False\nfor intento in intentos:\n    if intento == usuarios[objetivo]:\n        print(f"Contraseña encontrada: {intento}")\n        encontrada = True\n        break\nif not encontrada:\n    print("No se encontró la contraseña")'),
    predice('¿Se encuentra la contraseña?', '«hunter2» no aparece en esta lista de intentos.',
      'clave = "hunter2"\nintentos = ["123456", "password", "qwerty"]\nencontrada = False\nfor intento in intentos:\n    if intento == clave:\n        encontrada = True\n        break\nprint(encontrada)',
      ['False', 'True', 'Un error'], '`encontrada` empieza en `False` y solo cambia si hay una coincidencia exacta en la lista.'),
    explica('Medir la fortaleza de una contraseña', 'Una contraseña fuerte combina longitud, mayúsculas y números. Esta función aplica un criterio simple.',
      'def es_fuerte(clave):\n    tiene_mayuscula = clave.lower() != clave\n    tiene_numero = False\n    for c in clave:\n        if c.isdigit():\n            tiene_numero = True\n    return len(clave) >= 8 and tiene_mayuscula and tiene_numero\n\nprint(es_fuerte("Hunter22"))\nprint(es_fuerte("hunter2"))'),
    reto('Escribe es_fuerte(clave)', 'Define `es_fuerte(clave)` para que devuelva `True` si la contraseña tiene al menos 8 caracteres, alguna mayúscula y algún dígito, y `False` en caso contrario.',
      'def es_fuerte(clave):\n    pass',
      'def es_fuerte(clave):\n    tiene_mayuscula = clave.lower() != clave\n    tiene_numero = False\n    for c in clave:\n        if c.isdigit():\n            tiene_numero = True\n    return len(clave) >= 8 and tiene_mayuscula and tiene_numero',
      ['Usa `len(clave) >= 8` como primera condición.', '`clave.lower() != clave` te dice si hay alguna mayúscula.', 'Recorre la contraseña y usa `c.isdigit()` para detectar números.'],
      { requiere: ['def', 'return'], pruebas: [
        { codigo: 'print(es_fuerte("short1"))', salida: 'False' },
        { codigo: 'print(es_fuerte("alllowercase123"))', salida: 'False' },
        { codigo: 'print(es_fuerte("Hunter22"))', salida: 'True' }
      ] }),
    reto('Comprueba la contraseña del usuario', 'Pide una contraseña con `input()` e imprime «Fuerte» o «Débil» con el mismo criterio que `es_fuerte`.',
      'clave = input("Contraseña: ")\n',
      'def es_fuerte(clave):\n    tiene_mayuscula = clave.lower() != clave\n    tiene_numero = False\n    for c in clave:\n        if c.isdigit():\n            tiene_numero = True\n    return len(clave) >= 8 and tiene_mayuscula and tiene_numero\n\nclave = input("Contraseña: ")\nif es_fuerte(clave):\n    print("Fuerte")\nelse:\n    print("Débil")',
      ['Define primero `es_fuerte` y luego pide la contraseña.', 'Usa Comprobar para probar las dos contraseñas de ejemplo.'],
      { etiqueta: 'Combinación: input + condiciones', requiere: ['input', 'if'], casos: [
        { entradas: ['short1'], salida: 'Contraseña: Débil\n' },
        { entradas: ['Hunter22'], salida: 'Contraseña: Fuerte\n' }
      ] }),
    resumen('Chuleta de contraseñas', ['Guarda estos trucos para evaluar y probar contraseñas.'], [
      ['clave.lower() != clave', 'Hay alguna mayúscula en la contraseña.'],
      ['c.isdigit()', 'Comprueba si un carácter es un dígito.'],
      ['len(clave) >= 8', 'Exige una longitud mínima.'],
      ['break', 'Sale del bucle en cuanto hay una coincidencia.']
    ])
  ] };

  const temaCesar = { nombre: 'Cifrado César', frase: 'Cifra, descifra y rompe un cifrado clásico por fuerza bruta.', necesita: 'Contraseñas y fuerza bruta.', pasos: [
    explica('Letras como números', '`ord()` da el código numérico de un carácter. `chr()` hace lo contrario: convierte un número en su carácter.',
      'print(ord("a"))\nprint(chr(98))'),
    explica('Cifrar con un desplazamiento', 'El cifrado César suma un desplazamiento al código de cada letra, dando la vuelta al llegar a la «z». `% 26` hace esa vuelta.',
      'def cifrar(texto, desplazamiento):\n    resultado = ""\n    for c in texto:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            resultado += chr((ord(c) - base + desplazamiento) % 26 + base)\n        else:\n            resultado += c\n    return resultado\n\nprint(cifrar("ataque al amanecer", 3))'),
    explica('Descifrar invirtiendo el desplazamiento', 'La misma función descifra si le pasas el desplazamiento en negativo: deshace exactamente lo que hizo al cifrar.',
      'def cifrar(texto, desplazamiento):\n    resultado = ""\n    for c in texto:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            resultado += chr((ord(c) - base + desplazamiento) % 26 + base)\n        else:\n            resultado += c\n    return resultado\n\nmensaje = cifrar("ataque al amanecer", 3)\nprint(cifrar(mensaje, -3))'),
    predice('Cifrar una palabra corta', '«H» se desplaza una posición hasta «I», y así con cada letra.',
      'def cifrar(texto, desplazamiento):\n    resultado = ""\n    for c in texto:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            resultado += chr((ord(c) - base + desplazamiento) % 26 + base)\n        else:\n            resultado += c\n    return resultado\nprint(cifrar("Hola", 1))',
      ['Ipmb', 'Hola', 'Un error'], 'Cada letra se desplaza una posición: H→I, o→p, l→m, a→b.'),
    reto('Escribe cifrar(texto, desplazamiento)', 'Define `cifrar(texto, desplazamiento)` para cifrar letras con César y dejar igual cualquier otro carácter.',
      'def cifrar(texto, desplazamiento):\n    pass',
      'def cifrar(texto, desplazamiento):\n    resultado = ""\n    for c in texto:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            resultado += chr((ord(c) - base + desplazamiento) % 26 + base)\n        else:\n            resultado += c\n    return resultado',
      ['Separa la base de mayúsculas y minúsculas con `ord("A")` y `ord("a")`.', 'Dentro del bucle, deja igual los caracteres que no son letras.'],
      { requiere: ['def', 'for'], pruebas: [
        { codigo: 'print(cifrar("abc", 2))', salida: 'cde' },
        { codigo: 'print(cifrar("xyz", 3))', salida: 'abc' },
        { codigo: 'print(cifrar("Hola!", 1))', salida: 'Ipmb!' }
      ] }),
    reto('Fuerza bruta contra el César', 'No conoces el desplazamiento del mensaje cifrado. Prueba los 26 posibles con un bucle e imprime cada intento, uno por línea.',
      'mensaje = "dwdtxh do dpdqhfhu"\n',
      'def cifrar(texto, desplazamiento):\n    resultado = ""\n    for c in texto:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            resultado += chr((ord(c) - base + desplazamiento) % 26 + base)\n        else:\n            resultado += c\n    return resultado\n\nmensaje = "dwdtxh do dpdqhfhu"\nfor desplazamiento in range(26):\n    print(cifrar(mensaje, -desplazamiento))',
      ['Define `cifrar` como en los pasos anteriores.', 'Usa `range(26)` y prueba `-desplazamiento` en cada vuelta.'],
      { requiere: ['def', 'for'],
        salidaEsperada: 'dwdtxh do dpdqhfhu\ncvcswg cn cocpgegt\nbubrvf bm bnbofdfs\nataque al amanecer\nzszptd zk zlzmdbdq\nyryosc yj ykylcacp\nxqxnrb xi xjxkbzbo\nwpwmqa wh wiwjayan\nvovlpz vg vhvizxzm\nunukoy uf uguhywyl\ntmtjnx te tftgxvxk\nslsimw sd sesfwuwj\nrkrhlv rc rdrevtvi\nqjqgku qb qcqdusuh\npipfjt pa pbpctrtg\nohoeis oz oaobsqsf\nngndhr ny nznarpre\nmfmcgq mx mymzqoqd\nlelbfp lw lxlypnpc\nkdkaeo kv kwkxomob\njcjzdn ju jvjwnlna\nibiycm it iuivmkmz\nhahxbl hs hthuljly\ngzgwak gr gsgtkikx\nfyfvzj fq frfsjhjw\nexeuyi ep eqerigiv\n' }),
    resumen('Chuleta del César', ['Guarda estos trucos para cifrar, descifrar y romper un César.'], [
      ['ord(c) - ord("a")', 'La posición de una letra minúscula en el alfabeto.'],
      ['(n + d) % 26', 'Desplaza y da la vuelta al llegar a 26.'],
      ['cifrar(texto, -d)', 'La misma función descifra con el signo cambiado.'],
      ['for d in range(26)', 'Prueba los 26 desplazamientos posibles.']
    ])
  ] };

  const temaGeneracion = { nombre: 'Generación de contraseñas y diccionarios', frase: 'Genera claves al azar y listas de candidatas para un ataque de diccionario.', necesita: 'Cifrado César.', pasos: [
    explica('Elegir al azar', '`random.choice(secuencia)` elige un elemento cualquiera de una lista o un texto.',
      'import random\nprint(random.choice("abcdefghij"))\nprint(random.choice(["rojo", "verde", "azul"]))', { azar: true }),
    explica('Generar una contraseña aleatoria', 'Repite `random.choice` en un bucle para construir una contraseña carácter a carácter.',
      'import random\ndef generar_clave(longitud):\n    simbolos = "abcdefghijklmnopqrstuvwxyz0123456789"\n    clave = ""\n    for i in range(longitud):\n        clave += random.choice(simbolos)\n    return clave\n\nprint(generar_clave(8))', { azar: true }),
    predice('Cuántas candidatas se generan', 'Cada palabra base se combina con cada sufijo, uno por uno.',
      'base = ["root", "admin"]\nsufijos = ["1", "!"]\ncandidatos = []\nfor palabra in base:\n    for sufijo in sufijos:\n        candidatos.append(palabra + sufijo)\nprint(len(candidatos))',
      ['4', '2', '8'], 'Dos palabras por dos sufijos: 2 × 2 = 4 combinaciones.'),
    explica('Mutar una lista de palabras', 'Un diccionario de ataque combina palabras comunes con sufijos típicos, como años o símbolos.',
      'def mutar(base, sufijos):\n    candidatos = []\n    for palabra in base:\n        for sufijo in sufijos:\n            candidatos.append(palabra + sufijo)\n    return candidatos\n\nprint(mutar(["admin", "root"], ["123", "2024", "!"]))'),
    reto('Escribe generar_clave(longitud)', 'Genera una contraseña de `longitud` caracteres eligiendo cada uno al azar entre letras minúsculas y dígitos, e imprímela.',
      'import random\nlongitud = 6\nsimbolos = "abcdefghijklmnopqrstuvwxyz0123456789"\n',
      'import random\nlongitud = 6\nsimbolos = "abcdefghijklmnopqrstuvwxyz0123456789"\nclave = ""\nfor i in range(longitud):\n    clave += random.choice(simbolos)\nprint(clave)',
      ['Usa `random.choice(simbolos)` dentro de un bucle de `longitud` vueltas.', 'Usa Comprobar: la longitud del bloque de letras fijas decide el resultado.'],
      { etiqueta: 'Combinación: random + bucles', requiere: ['for', 'import'], casos: [
        { aleatorios: ['c', '0', 'x', '9', 'z', '1'], salida: 'c0x9z1\n' },
        { aleatorios: ['a', 'a', 'a', 'a', 'a', 'a'], salida: 'aaaaaa\n' }
      ] }),
    reto('Escribe mutar(base, sufijos)', 'Define `mutar(base, sufijos)` para devolver una lista con cada palabra de `base` seguida de cada sufijo de `sufijos`.',
      'def mutar(base, sufijos):\n    pass',
      'def mutar(base, sufijos):\n    candidatos = []\n    for palabra in base:\n        for sufijo in sufijos:\n            candidatos.append(palabra + sufijo)\n    return candidatos',
      ['Usa dos bucles `for` anidados.', 'Añade cada combinación a la lista con `.append(...)`.'],
      { requiere: ['def', 'for'], pruebas: [
        { codigo: 'print(mutar(["root"], ["1", "2"]))', salida: "['root1', 'root2']" },
        { codigo: 'print(mutar(["a", "b"], ["!"]))', salida: "['a!', 'b!']" }
      ] }),
    resumen('Chuleta de generación y diccionarios', ['Guarda estos trucos para generar claves y listas de candidatas.'], [
      ['random.choice(secuencia)', 'Elige un elemento al azar.'],
      ['clave += random.choice(s)', 'Construye una cadena carácter a carácter.'],
      ['candidatos.append(x)', 'Añade una combinación a la lista final.'],
      ['for a in base: for b in sufijos:', 'Combina cada palabra con cada sufijo.']
    ])
  ] };

  const temaProyecto = { nombre: 'Caja de herramientas ofensiva', frase: 'Combina contraseñas, César y fuerza bruta en un solo informe.', necesita: 'Todos los temas anteriores.', proyecto: true, pasos: [
    explica('Antes del informe', 'Vas a juntar `es_fuerte`, `cifrar` y una comparación de contraseñas en un solo script que imprime un pequeño informe de seguridad.',
      'print("=== Informe de seguridad ===")'),
    reto('Informe de seguridad', 'Escribe un script que, en este orden: 1) defina `es_fuerte` e imprima «Contraseña fuerte» o «Contraseña débil» para `clave = "Hunter22"`; 2) defina `cifrar` y descifre `mensaje_cifrado = "dwdtxh do dpdqhfhu"` con desplazamiento 3; 3) recorra una lista de candidatas y, si alguna coincide con `"Hunter22"`, imprima `Coincidencia: <candidata>`.',
      '# Define es_fuerte y cifrar, y escribe el informe',
      'def es_fuerte(clave):\n    tiene_mayuscula = clave.lower() != clave\n    tiene_numero = False\n    for c in clave:\n        if c.isdigit():\n            tiene_numero = True\n    return len(clave) >= 8 and tiene_mayuscula and tiene_numero\n\ndef cifrar(texto, desplazamiento):\n    resultado = ""\n    for c in texto:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            resultado += chr((ord(c) - base + desplazamiento) % 26 + base)\n        else:\n            resultado += c\n    return resultado\n\nclave = "Hunter22"\nif es_fuerte(clave):\n    print("Contraseña fuerte")\nelse:\n    print("Contraseña débil")\n\nmensaje_cifrado = "dwdtxh do dpdqhfhu"\nprint(cifrar(mensaje_cifrado, -3))\n\ncandidatos = ["letmein", "Hunter22", "123456"]\nobjetivo = "Hunter22"\nfor c in candidatos:\n    if c == objetivo:\n        print(f"Coincidencia: {c}")\n        break',
      ['Reutiliza `es_fuerte` y `cifrar` tal como los escribiste en los temas anteriores.', 'El desplazamiento para descifrar es el negativo del que se usó para cifrar.'],
      { requiere: ['def', 'for', 'if'],
        salidaEsperada: 'Contraseña fuerte\nataque al amanecer\nCoincidencia: Hunter22\n' }),
    resumen('Chuleta de la caja de herramientas', ['El informe completo en un vistazo: contraseñas, César y fuerza bruta, uno detrás de otro.'], [
      ['es_fuerte(clave)', 'Evalúa longitud, mayúsculas y dígitos.'],
      ['cifrar(texto, -d)', 'Descifra invirtiendo el desplazamiento.'],
      ['for c in candidatos: if c == objetivo: break', 'Fuerza bruta clásica con salida temprana.']
    ])
  ] };

  const temaRegistros = { nombre: 'Caza en los registros', frase: 'Encuentra en un registro quién está intentando entrar.', necesita: 'Contraseñas y fuerza bruta.', pasos: [
    explica('Partir una línea', 'Cada línea de un registro trae una dirección IP, un resultado y un usuario. `split()` la parte por los espacios.',
      'linea = "10.0.0.9 FALLO root"\npartes = linea.split()\nprint(partes[0])\nprint(partes[1])'),
    explica('Quedarte con los fallos', 'Recorre las líneas y mira el segundo trozo de cada una. Solo te interesan los intentos que fallaron.',
      'registro = ["10.0.0.9 FALLO root", "10.0.0.4 OK ana", "10.0.0.9 FALLO admin"]\nfor linea in registro:\n    partes = linea.split()\n    if partes[1] == "FALLO":\n        print(partes[0], partes[2])'),
    explica('Contar con un diccionario', '`cuenta.get(ip, 0)` da lo que llevas contado de esa IP, o 0 si es la primera vez que aparece.',
      'ips = ["10.0.0.9", "10.0.0.4", "10.0.0.9"]\ncuenta = {}\nfor ip in ips:\n    cuenta[ip] = cuenta.get(ip, 0) + 1\nprint(cuenta)'),
    predice('La primera vez', 'El diccionario todavía está vacío.',
      'cuenta = {}\nprint(cuenta.get("10.0.0.9", 0))',
      ['0', 'None', 'KeyError'], '`get` devuelve su segundo valor cuando la clave no existe, así que no hay error.'),
    reto('Escribe contar_fallos(registro)', 'Define `contar_fallos(registro)` para que devuelva un diccionario con cuántas líneas FALLO tiene cada IP.',
      'def contar_fallos(registro):\n    pass',
      'def contar_fallos(registro):\n    cuenta = {}\n    for linea in registro:\n        partes = linea.split()\n        if partes[1] == "FALLO":\n            cuenta[partes[0]] = cuenta.get(partes[0], 0) + 1\n    return cuenta',
      ['Empieza con un diccionario vacío y devuélvelo al final.', 'Parte cada línea con `split()` y suma solo si el segundo trozo es "FALLO".'],
      { requiere: ['def', 'for', 'if'], pruebas: [
        { codigo: 'print(contar_fallos(["1.1.1.1 FALLO a", "1.1.1.1 FALLO b", "2.2.2.2 OK c", "3.3.3.3 FALLO d"]))', salida: "{'1.1.1.1': 2, '3.3.3.3': 1}" },
        { codigo: 'print(contar_fallos(["2.2.2.2 OK c"]))', salida: '{}' }
      ] }),
    reto('Señala a quién bloquear', 'Imprime `Bloquear <ip>` para cada IP de `fallos` que tenga 3 fallos o más.',
      'fallos = {"10.0.0.9": 5, "10.0.0.4": 1, "10.0.0.7": 3}\n',
      'fallos = {"10.0.0.9": 5, "10.0.0.4": 1, "10.0.0.7": 3}\nfor ip in fallos:\n    if fallos[ip] >= 3:\n        print(f"Bloquear {ip}")',
      ['Recorre el diccionario con `for ip in fallos`.', '`fallos[ip] >= 3` te dice si hay que bloquearla.'],
      { requiere: ['for', 'if'], salidaEsperada: 'Bloquear 10.0.0.9\nBloquear 10.0.0.7\n' }),
    resumen('Chuleta de caza en registros', ['Así se detecta un ataque de fuerza bruta: muchos fallos desde la misma IP. Para frenarlo, limita los intentos y usa doble factor.'], [
      ['linea.split()', 'Parte la línea por los espacios.'],
      ['cuenta.get(ip, 0) + 1', 'Suma uno, empezando desde cero.'],
      ['for ip in fallos', 'Recorre las claves del diccionario.'],
      ['if fallos[ip] >= 3', 'Filtra las que pasan del límite.']
    ])
  ] };

  const TemasPyCiber = [temaContrasenas, temaCesar, temaGeneracion, temaProyecto, temaRegistros];
  if (typeof module !== 'undefined') module.exports = TemasPyCiber;
  else window.CR.TemasPyCiber = TemasPyCiber;
})();
