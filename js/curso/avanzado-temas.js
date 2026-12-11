// Curso «Python avanzado». Su traducción está en avanzado-temas-en.js, con la misma estructura.
(function () {
  'use strict';
  const { explica, predice, reto, resumen } = typeof module !== 'undefined' ? require('./temas/formatos') : window.CR.FormatosCurso;

  const comprensiones = { nombre: 'Comprensiones', frase: 'Crea listas y diccionarios en una sola línea.', necesita: 'Bucles, listas', pasos: [
    explica('Una lista en una línea', 'Primero se hace con un bucle y luego con una comprensión: dentro de los corchetes va qué quieres guardar y después el `for`. Cambia `n * 2` por `n * n`.',
      `dobles = []
for n in range(5):
    dobles.append(n * 2)
print(dobles)

dobles = [n * 2 for n in range(5)]
print(dobles)`),
    explica('Filtrar con if', 'Añade un `if` al final para quedarte solo con algunos elementos. Cambia la condición y vuelve a ejecutar.',
      `numeros = [4, 7, 10, 13, 16]
pares = [n for n in numeros if n % 2 == 0]
print(pares)
grandes = [n for n in numeros if n > 9]
print(grandes)`),
    predice('Filtra y transforma', 'El `if` decide qué elementos entran. La expresión del principio decide qué se guarda.',
      'print([n * 10 for n in range(6) if n > 3])', ['[40, 50]', '[4, 5]', '[30, 40, 50]'],
      'Solo 4 y 5 son mayores que 3, y de cada uno se guarda `n * 10`.'),
    explica('Elegir entre dos valores', '`a if condición else b` da un valor u otro. Dentro de una comprensión va delante del `for`.',
      `edad = 20
print("adulto" if edad >= 18 else "menor")

notas = [8, 3, 6]
resultado = ["apto" if n >= 5 else "no apto" for n in notas]
print(resultado)`),
    explica('También diccionarios', 'Con llaves y `clave: valor` creas un diccionario. Prueba con tus propias palabras.',
      `palabras = ["sol", "luna", "estrella"]
largos = {p: len(p) for p in palabras}
print(largos)
print(largos["luna"])`),
    reto('Cuadrados de los pares', 'Guarda en `cuadrados` el cuadrado de cada número par de `numeros`, usando una comprensión.',
      `numeros = [1, 2, 3, 4, 5, 6]
cuadrados = []
print(cuadrados)`,
      `numeros = [1, 2, 3, 4, 5, 6]
cuadrados = [n * n for n in numeros if n % 2 == 0]
print(cuadrados)`,
      ['El orden es: [qué guardar for n in numeros if condición].', 'Un número es par cuando n % 2 == 0. Su cuadrado es n * n.'],
      { requiere: ['comprension'], salidaEsperada: '[4, 16, 36]\n' }),
    reto('Mitad de precio', 'Crea `rebajados` con una comprensión: los mismos productos, cada uno a mitad de precio.',
      `precios = {"gorra": 10, "bolso": 30}
rebajados = {}
print(rebajados)`,
      `precios = {"gorra": 10, "bolso": 30}
rebajados = {producto: precio // 2 for producto, precio in precios.items()}
print(rebajados)`,
      ['precios.items() te da cada producto con su precio.', '{producto: precio // 2 for producto, precio in precios.items()}'],
      { requiere: ['comprension'], salidaEsperada: "{'gorra': 5, 'bolso': 15}\n" }),
    resumen('Chuleta de comprensiones', ['Ya puedes crear listas y diccionarios sin escribir bucles largos.'], [
      ['[x * 2 for x in lista]', 'Transforma cada elemento.'], ['[x for x in lista if x > 0]', 'Se queda con los que cumplen.'],
      ['"si" if ok else "no"', 'Elige entre dos valores.'], ['{p: len(p) for p in palabras}', 'Crea un diccionario.'],
      ['{x % 3 for x in lista}', 'Crea un conjunto, sin repetidos.']
    ])
  ] };

  const colecciones = { nombre: 'Tuplas y conjuntos', frase: 'Datos fijos y colecciones sin repetidos.', necesita: 'Listas, diccionarios', pasos: [
    explica('La tupla', 'Una tupla es como una lista que no se puede cambiar. Se escribe con paréntesis y puedes repartir sus valores en varias variables.',
      `punto = (3, 7)
print(punto[0], len(punto))
x, y = punto
print("x vale", x)
print("y vale", y)`),
    explica('Varios valores a la vez', 'Con tuplas puedes intercambiar dos variables en una línea, y una función puede devolver varios resultados.',
      `a, b = "primero", "segundo"
a, b = b, a
print(a, b)

def extremos(numeros):
    return min(numeros), max(numeros)

menor, mayor = extremos([8, 2, 11])
print(menor, mayor)`),
    predice('¿Se puede cambiar?', 'Intentamos modificar una tupla.',
      `punto = (1, 2)
punto[0] = 9
print(punto)`, ['(9, 2)', '(1, 2)', 'TypeError'],
      'Una tupla no se puede modificar. Si necesitas cambiar los datos, usa una lista.', { correcta: 2, error: 'TypeError' }),
    explica('El conjunto', 'Un conjunto, entre llaves, no guarda repetidos. `add()` añade e `in` pregunta si algo está.',
      `visitas = {"ana", "leo", "ana", "eva", "leo"}
print(len(visitas))
visitas.add("max")
visitas.add("ana")
print(len(visitas))
print("eva" in visitas)
print(sorted(visitas))`),
    explica('Comparar conjuntos', '`&` da lo que está en los dos, `|` los junta y `-` quita del primero lo que está en el segundo.',
      `lunes = {"ana", "leo", "eva"}
martes = {"leo", "max"}
print(sorted(lunes & martes))
print(sorted(lunes | martes))
print(sorted(lunes - martes))`),
    predice('¿Cuántos quedan?', 'Convertimos una lista en conjunto.',
      `numeros = [5, 5, 5, 2, 2, 9]
print(len(set(numeros)))`, ['6', '2', '3'],
      'El conjunto se queda con 5, 2 y 9: una sola copia de cada uno.', { correcta: 2 }),
    reto('Sin repetidos', 'Escribe `unicos(lista)`: devuelve una lista ordenada y sin repetidos.',
      `def unicos(lista):
    return lista`,
      `def unicos(lista):
    return sorted(set(lista))`,
      ['set(lista) quita los repetidos.', 'sorted() convierte el conjunto en una lista ordenada.'],
      { pruebas: [
        { codigo: 'print(unicos([3, 1, 3, 2, 1]))', salida: '[1, 2, 3]' },
        { codigo: 'print(unicos(["b", "a", "b"]))', salida: "['a', 'b']" }
      ] }),
    reto('En las dos listas', 'Escribe `comunes(a, b)`: devuelve ordenados los nombres que están en las dos listas.',
      `def comunes(a, b):
    return []`,
      `def comunes(a, b):
    return sorted(set(a) & set(b))`,
      ['Convierte las dos listas con set().', 'El operador & deja solo lo que está en ambos.'],
      { pruebas: [
        { codigo: 'print(comunes(["ana", "leo", "eva"], ["eva", "max", "ana"]))', salida: "['ana', 'eva']" },
        { codigo: 'print(comunes(["leo"], ["eva"]))', salida: '[]' }
      ] }),
    resumen('Chuleta de tuplas y conjuntos', ['Usa una tupla para datos fijos y un conjunto cuando no quieras repetidos.'], [
      ['(3, 7)', 'Tupla: no se puede cambiar.'], ['x, y = punto', 'Reparte sus valores.'], ['a, b = b, a', 'Intercambia.'],
      ['{1, 2, 3}', 'Conjunto: sin repetidos.'], ['set(lista)', 'Quita los repetidos.'], ['a & b', 'Lo que está en los dos.'],
      ['a | b', 'Todo junto.'], ['a - b', 'Lo que solo está en a.']
    ])
  ] };

  const lambdas = { nombre: 'Funciones como valores', frase: 'Pasa funciones a otras funciones con lambda.', necesita: 'Funciones, listas', pasos: [
    explica('Una función es un valor', 'Puedes guardar una función en una variable o pasársela a otra. Sin paréntesis no se ejecuta: solo se entrega.',
      `def gritar(texto):
    return texto.upper() + "!"

voz = gritar
print(voz("hola"))

def aplicar(funcion, dato):
    return funcion(dato)

print(aplicar(gritar, "cuidado"))
print(aplicar(len, "cuidado"))`),
    explica('Funciones en una línea', '`lambda` crea una función sin nombre: antes de los dos puntos van los parámetros y después lo que devuelve.',
      `doble = lambda x: x * 2
print(doble(5))

sumar = lambda a, b: a + b
print(sumar(3, 4))`),
    explica('Ordenar a tu manera', '`sorted()` admite `key`: una función que dice según qué ordenar. Con `reverse=True` va de mayor a menor.',
      `alumnos = [("Ana", 7), ("Leo", 9), ("Eva", 5)]
print(sorted(alumnos, key=lambda a: a[1]))
print(sorted(alumnos, key=lambda a: a[1], reverse=True))
print(max(alumnos, key=lambda a: a[1]))`),
    predice('¿Qué orden sale?', '`key=len` ordena según la longitud. Si dos empatan, conservan su orden.',
      `palabras = ["tres", "a", "once"]
print(sorted(palabras, key=len))`, ["['a', 'once', 'tres']", "['a', 'tres', 'once']", "['tres', 'once', 'a']"],
      'La a es la más corta. tres y once miden cuatro, así que siguen en el orden en que estaban.', { correcta: 1 }),
    explica('map y filter', '`map` aplica una función a cada elemento y `filter` deja pasar los que cumplen. Con `list()` ves el resultado.',
      `precios = [10, 25, 40]
con_envio = list(map(lambda p: p + 5, precios))
print(con_envio)
caros = list(filter(lambda p: p > 20, precios))
print(caros)`),
    reto('Por la última letra', 'Guarda en `ordenadas` las palabras ordenadas según su última letra. Usa `sorted` y una `lambda`.',
      `palabras = ["kiwi", "melon", "pera"]
ordenadas = palabras
print(ordenadas)`,
      `palabras = ["kiwi", "melon", "pera"]
ordenadas = sorted(palabras, key=lambda p: p[-1])
print(ordenadas)`,
      ['La última letra de p es p[-1].', 'sorted(palabras, key=lambda p: p[-1])'],
      { requiere: ['lambda'], salidaEsperada: "['pera', 'kiwi', 'melon']\n" }),
    reto('El más caro', 'Escribe `mas_caro(productos)`: recibe tuplas (nombre, precio) y devuelve el nombre del más caro.',
      `def mas_caro(productos):
    return ""`,
      `def mas_caro(productos):
    return max(productos, key=lambda p: p[1])[0]`,
      ['max() admite key, igual que sorted().', 'max() devuelve la tupla entera: quédate con [0].'],
      { pruebas: [
        { codigo: 'print(mas_caro([("pan", 1), ("queso", 8), ("miel", 5)]))', salida: 'queso' },
        { codigo: 'print(mas_caro([("te", 3)]))', salida: 'te' }
      ] }),
    resumen('Chuleta de lambda', ['Ya sabes decirle a una función cómo debe trabajar.'], [
      ['lambda x: x * 2', 'Función en una línea.'], ['sorted(l, key=len)', 'Ordena según un criterio.'],
      ['sorted(l, reverse=True)', 'De mayor a menor.'], ['max(l, key=f)', 'El mayor según f.'],
      ['list(map(f, l))', 'Aplica f a cada elemento.'], ['list(filter(f, l))', 'Deja los que cumplen.']
    ])
  ] };

  const recorridos = { nombre: 'Bucles con estilo', frase: 'enumerate, zip, any y all.', necesita: 'Bucles, comprensiones', pasos: [
    explica('Contar mientras recorres', '`enumerate` te da la posición y el elemento a la vez. Con `start=1` empieza a contar en uno.',
      `tareas = ["estudiar", "practicar", "descansar"]
for numero, tarea in enumerate(tareas, start=1):
    print(numero, tarea)`),
    explica('Dos listas a la vez', '`zip` junta el primero de cada lista, luego el segundo, y así hasta que se acaba la más corta.',
      `nombres = ["Ana", "Leo", "Eva"]
notas = [7, 9, 5]
for nombre, nota in zip(nombres, notas):
    print(f"{nombre}: {nota}")`),
    predice('Listas desiguales', 'Una lista tiene tres elementos y la otra dos.',
      'print(list(zip([1, 2, 3], ["a", "b"])))', ['ValueError', "[(1, 'a'), (2, 'b'), (3, None)]", "[(1, 'a'), (2, 'b')]"],
      '`zip` para cuando se acaba la lista más corta. El 3 se queda sin pareja y no aparece.', { correcta: 2 }),
    explica('¿Alguno? ¿Todos?', '`any` responde si al menos uno cumple y `all` si cumplen todos. Dentro va una comprensión sin corchetes.',
      `notas = [7, 9, 4]
print(any(n < 5 for n in notas))
print(all(n >= 5 for n in notas))
print(sum(n for n in notas if n >= 5))`),
    reto('El podio', 'Imprime cada nombre con su puesto: `1. Eva`, `2. Leo` y `3. Ana`. Usa `enumerate`.',
      `podio = ["Eva", "Leo", "Ana"]
for nombre in podio:
    print(nombre)`,
      `podio = ["Eva", "Leo", "Ana"]
for puesto, nombre in enumerate(podio, start=1):
    print(f"{puesto}. {nombre}")`,
      ['enumerate(podio, start=1) da el puesto y el nombre.', 'Usa una f-string: f"{puesto}. {nombre}"'],
      { requiere: ['for'], salidaEsperada: '1. Eva\n2. Leo\n3. Ana\n' }),
    reto('¿Contraseña fuerte?', 'Escribe `es_fuerte(clave)`: True si tiene 8 caracteres o más y alguno es un número.',
      `def es_fuerte(clave):
    return False`,
      `def es_fuerte(clave):
    return len(clave) >= 8 and any(c.isdigit() for c in clave)`,
      ['c.isdigit() dice si un carácter es un número.', 'Une len(clave) >= 8 con any(c.isdigit() for c in clave) usando and.'],
      { pruebas: [
        { codigo: 'print(es_fuerte("python2026"), es_fuerte("corta1"), es_fuerte("sinnumeros"))', salida: 'True False False' }
      ] }),
    resumen('Chuleta de recorridos', ['Con estas cuatro funciones tus bucles quedan más cortos y claros.'], [
      ['enumerate(l)', 'Posición y elemento.'], ['enumerate(l, start=1)', 'Cuenta desde uno.'], ['zip(a, b)', 'Junta dos listas.'],
      ['any(x > 0 for x in l)', 'True si alguno cumple.'], ['all(x > 0 for x in l)', 'True si todos cumplen.'],
      ['sum(x for x in l)', 'Suma sin crear otra lista.']
    ])
  ] };

  const argumentos = { nombre: 'Argumentos flexibles', frase: 'Funciones que aceptan todos los datos que les des.', necesita: 'Funciones, diccionarios', pasos: [
    explica('Un parámetro para muchos', 'Con un asterisco, el parámetro recoge en una tupla todos los datos que lleguen.',
      `def sumar(*numeros):
    print(numeros)
    return sum(numeros)

print(sumar(1, 2))
print(sumar(5, 5, 5, 5))`),
    explica('Datos con nombre', 'Con dos asteriscos, recoge en un diccionario los datos que llevan nombre.',
      `def ficha(nombre, **datos):
    print("Ficha de", nombre)
    for clave, valor in datos.items():
        print("-", clave, valor)

ficha("Ana", edad=30, ciudad="Lima")`),
    explica('Repartir al llamar', 'El asterisco también funciona al revés: reparte una lista en varios argumentos. Dos asteriscos reparten un diccionario.',
      `def presentar(nombre, edad):
    print(nombre, "tiene", edad)

datos = ["Leo", 25]
presentar(*datos)

otros = {"nombre": "Eva", "edad": 31}
presentar(**otros)`),
    predice('¿Qué recoge cada uno?', 'El primer dato va a `primero` y los demás a `resto`.',
      `def partir(primero, *resto):
    print(primero, resto)

partir(1, 2, 3)`, ['1 (2, 3)', '1 [2, 3]', '1 2 3'],
      '`resto` recoge los datos sobrantes en una tupla, por eso se ve con paréntesis.'),
    reto('El promedio', 'Escribe `promedio(*notas)`: devuelve la media de las notas, o 0 si no recibe ninguna.',
      `def promedio(*notas):
    return 0`,
      `def promedio(*notas):
    if not notas:
        return 0
    return sum(notas) / len(notas)`,
      ['La media es sum(notas) / len(notas).', 'Si notas está vacía, devuelve 0 antes de dividir.'],
      { pruebas: [
        { codigo: 'print(promedio(6, 8, 10))', salida: '8.0' },
        { codigo: 'print(promedio())', salida: '0' }
      ] }),
    reto('Un usuario a medida', 'Escribe `crear_usuario(nombre, **extras)`: devuelve un diccionario con la clave nombre y además todos los extras.',
      `def crear_usuario(nombre, **extras):
    return {}`,
      `def crear_usuario(nombre, **extras):
    usuario = {"nombre": nombre}
    for clave, valor in extras.items():
        usuario[clave] = valor
    return usuario`,
      ['Empieza con usuario = {"nombre": nombre}.', 'Recorre extras.items() y guarda cada valor en usuario[clave].'],
      { pruebas: [
        { codigo: 'print(crear_usuario("Ana", rol="admin"))', salida: "{'nombre': 'Ana', 'rol': 'admin'}" },
        { codigo: 'print(crear_usuario("Leo"))', salida: "{'nombre': 'Leo'}" }
      ] }),
    resumen('Chuleta de argumentos', ['Tus funciones ya se adaptan a lo que reciban.'], [
      ['def f(*args):', 'Recoge datos en una tupla.'], ['def f(**kwargs):', 'Recoge datos con nombre.'],
      ['f(*lista)', 'Reparte una lista.'], ['f(**datos)', 'Reparte un diccionario.'], ['def f(a, b=2):', 'b ya tiene un valor.']
    ])
  ] };

  const clases = { nombre: 'Clases y objetos', frase: 'Crea tus propios tipos de datos.', necesita: 'Funciones, diccionarios', pasos: [
    explica('Un molde', 'Una clase es un molde y cada cosa creada con él es un objeto. `__init__` se ejecuta al crearlo y `self` es el propio objeto.',
      `class Perro:
    def __init__(self, nombre, edad):
        self.nombre = nombre
        self.edad = edad

toby = Perro("Toby", 3)
print(toby.nombre)
print(toby.edad)`),
    explica('Cada objeto, sus datos', 'Cada objeto guarda sus propios datos: cambiar uno no toca al otro.',
      `class Perro:
    def __init__(self, nombre, edad):
        self.nombre = nombre
        self.edad = edad

toby = Perro("Toby", 3)
rex = Perro("Rex", 5)
toby.edad = 4
print(toby.nombre, toby.edad)
print(rex.nombre, rex.edad)`),
    explica('Los métodos', 'Un método es una función dentro de la clase. Siempre recibe `self`, pero al llamarlo no lo escribes.',
      `class Perro:
    def __init__(self, nombre):
        self.nombre = nombre
        self.energia = 3

    def ladrar(self):
        return self.nombre + " dice guau"

    def correr(self):
        self.energia -= 1

toby = Perro("Toby")
print(toby.ladrar())
toby.correr()
print(toby.energia)`),
    predice('¿Cuánto hay?', 'Fíjate en qué objeto usa cada línea.',
      `class Hucha:
    def __init__(self):
        self.dinero = 0

    def meter(self, cantidad):
        self.dinero += cantidad

mia = Hucha()
tuya = Hucha()
mia.meter(10)
mia.meter(5)
tuya.meter(2)
print(mia.dinero, tuya.dinero)`, ['17 17', '10 2', '15 2'],
      'Cada hucha lleva su propia cuenta: la mía suma 10 y 5, la tuya solo 2.', { correcta: 2 }),
    explica('Que se vea bien', 'Si escribes el método `__str__`, `print` mostrará el texto que devuelva.',
      `class Libro:
    def __init__(self, titulo, paginas):
        self.titulo = titulo
        self.paginas = paginas

    def __str__(self):
        return f"{self.titulo} ({self.paginas} páginas)"

libro = Libro("Dune", 600)
print(libro)`),
    explica('Listas de objetos', 'Los objetos se guardan en listas como cualquier dato, y puedes filtrarlos y ordenarlos.',
      `class Alumno:
    def __init__(self, nombre, nota):
        self.nombre = nombre
        self.nota = nota

grupo = [Alumno("Ana", 7), Alumno("Leo", 4), Alumno("Eva", 9)]
print([a.nombre for a in grupo if a.nota >= 5])
mejor = max(grupo, key=lambda a: a.nota)
print(mejor.nombre)`),
    reto('Un contador', 'Completa la clase `Contador`: `total` empieza en 0 y el método `sumar()` le añade 1.',
      `class Contador:
    pass`,
      `class Contador:
    def __init__(self):
        self.total = 0

    def sumar(self):
        self.total += 1`,
      ['En __init__, guarda self.total = 0.', 'El método sumar(self) hace self.total += 1.'],
      { requiere: ['class'], pruebas: [
        { codigo: 'c = Contador()\nc.sumar()\nc.sumar()\nprint(c.total)', salida: '2' },
        { codigo: 'a = Contador()\nb = Contador()\na.sumar()\nprint(a.total, b.total)', salida: '1 0' }
      ] }),
    reto('El rectángulo', 'Haz que `Rectangulo` guarde `base` y `altura`, y añade el método `area()`.',
      `class Rectangulo:
    def __init__(self, base, altura):
        pass`,
      `class Rectangulo:
    def __init__(self, base, altura):
        self.base = base
        self.altura = altura

    def area(self):
        return self.base * self.altura`,
      ['Guarda self.base y self.altura en __init__.', 'area(self) devuelve self.base * self.altura.'],
      { requiere: ['class'], pruebas: [
        { codigo: 'print(Rectangulo(3, 4).area(), Rectangulo(5, 5).area())', salida: '12 25' }
      ] }),
    resumen('Chuleta de clases', ['Ya puedes juntar datos y acciones en un mismo sitio.'], [
      ['class Perro:', 'Define el molde.'], ['def __init__(self, nombre):', 'Prepara cada objeto nuevo.'],
      ['self.nombre = nombre', 'Guarda un dato en el objeto.'], ['toby = Perro("Toby")', 'Crea un objeto.'],
      ['toby.ladrar()', 'Llama a un método.'], ['def __str__(self):', 'Texto que muestra print.']
    ])
  ] };

  const herencia = { nombre: 'Herencia', frase: 'Crea clases a partir de otras.', necesita: 'Clases', pasos: [
    explica('Heredar', 'Pon otra clase entre paréntesis y la nueva recibe todos sus métodos. La original es la clase madre y la nueva, la hija.',
      `class Animal:
    def __init__(self, nombre):
        self.nombre = nombre

    def dormir(self):
        return self.nombre + " duerme"

class Gato(Animal):
    def maullar(self):
        return "miau"

misu = Gato("Misu")
print(misu.dormir())
print(misu.maullar())`),
    explica('Cambiar lo heredado', 'Si la hija define un método con el mismo nombre, manda el suyo.',
      `class Animal:
    def hablar(self):
        return "..."

class Perro(Animal):
    def hablar(self):
        return "guau"

class Pez(Animal):
    pass

print(Perro().hablar())
print(Pez().hablar())`),
    predice('¿Qué sonido usa?', 'El método `presentar` está en la clase madre, pero llama a `self.sonido()`.',
      `class Animal:
    def presentar(self):
        return "Yo hago " + self.sonido()

    def sonido(self):
        return "nada"

class Vaca(Animal):
    def sonido(self):
        return "muu"

print(Vaca().presentar())`, ['Yo hago nada', 'Yo hago muu', 'AttributeError'],
      '`self` es una Vaca, así que `self.sonido()` usa el método de Vaca.', { correcta: 1 }),
    explica('Aprovechar con super()', '`super()` llama a la versión de la clase madre. Así añades datos sin repetir código.',
      `class Empleado:
    def __init__(self, nombre):
        self.nombre = nombre

class Jefe(Empleado):
    def __init__(self, nombre, equipo):
        super().__init__(nombre)
        self.equipo = equipo

ana = Jefe("Ana", 4)
print(ana.nombre, ana.equipo)`),
    explica('¿De qué clase es?', '`isinstance` comprueba si un objeto es de una clase. Un objeto de la hija también cuenta para la madre.',
      `class Vehiculo:
    pass

class Moto(Vehiculo):
    pass

mia = Moto()
print(isinstance(mia, Moto))
print(isinstance(mia, Vehiculo))
print(isinstance(Vehiculo(), Moto))`),
    reto('El cuadrado', 'Haz que `Cuadrado` herede de `Rectangulo` y reciba solo el lado. Usa `super().__init__`.',
      `class Rectangulo:
    def __init__(self, base, altura):
        self.base = base
        self.altura = altura

    def area(self):
        return self.base * self.altura

class Cuadrado:
    pass`,
      `class Rectangulo:
    def __init__(self, base, altura):
        self.base = base
        self.altura = altura

    def area(self):
        return self.base * self.altura

class Cuadrado(Rectangulo):
    def __init__(self, lado):
        super().__init__(lado, lado)`,
      ['La primera línea es class Cuadrado(Rectangulo):', 'En su __init__(self, lado), llama a super().__init__(lado, lado).'],
      { pruebas: [
        { codigo: 'print(Cuadrado(4).area())', salida: '16' },
        { codigo: 'print(isinstance(Cuadrado(2), Rectangulo))', salida: 'True' }
      ] }),
    reto('Cada uno con su voz', 'Haz que `hablar()` devuelva guau en `Perro` y miau en `Gato`.',
      `class Animal:
    def hablar(self):
        return "..."

class Perro(Animal):
    pass

class Gato(Animal):
    pass`,
      `class Animal:
    def hablar(self):
        return "..."

class Perro(Animal):
    def hablar(self):
        return "guau"

class Gato(Animal):
    def hablar(self):
        return "miau"`,
      ['Define hablar(self) dentro de cada clase hija.', 'Usa return "guau" en Perro y return "miau" en Gato.'],
      { pruebas: [{ codigo: 'for animal in [Perro(), Gato()]:\n    print(animal.hablar())', salida: 'guau\nmiau' }] }),
    resumen('Chuleta de herencia', ['Escribes lo común una vez y cada hija cambia solo lo suyo.'], [
      ['class Gato(Animal):', 'Gato hereda de Animal.'], ['def hablar(self):', 'Sustituye al método heredado.'],
      ['super().__init__(nombre)', 'Usa el __init__ de la madre.'], ['isinstance(x, Animal)', '¿Es un Animal?'],
      ['pass', 'Una clase sin nada propio.']
    ])
  ] };

  const generadores = { nombre: 'Generadores', frase: 'Entrega valores de uno en uno con yield.', necesita: 'Funciones, bucles', pasos: [
    explica('Poco a poco', 'Una función con `yield` es un generador: entrega un valor, se queda en pausa y sigue cuando le piden otro. Pruébalo paso a paso.',
      `def cuenta_atras(n):
    while n > 0:
        yield n
        n -= 1

for numero in cuenta_atras(3):
    print(numero)`),
    explica('Pedir de uno en uno', '`next()` pide el siguiente valor. El generador continúa justo donde se quedó.',
      `def turnos():
    print("preparando")
    yield "Ana"
    yield "Leo"

cola = turnos()
print("creado")
print(next(cola))
print(next(cola))`),
    predice('¿Cuándo se ejecuta?', 'Creamos el generador, pero no le pedimos ningún valor.',
      `def aviso():
    print("dentro")
    yield 1

g = aviso()
print("fuera")`, ['fuera', 'dentro\nfuera', 'fuera\ndentro'],
      'Crear un generador no ejecuta su código. Empieza cuando le pides el primer valor.'),
    explica('Sin final', 'Como solo calcula lo que le pides, un generador puede no acabar nunca. Tú decides cuándo parar.',
      `def pares():
    n = 0
    while True:
        yield n
        n += 2

for numero in pares():
    if numero > 8:
        break
    print(numero)`),
    reto('Solo los positivos', 'Convierte `positivos(numeros)` en un generador que entregue solo los mayores que cero.',
      `def positivos(numeros):
    return numeros`,
      `def positivos(numeros):
    for n in numeros:
        if n > 0:
            yield n`,
      ['Recorre numeros con un for.', 'Cuando n > 0, escribe yield n.'],
      { requiere: ['yield'], pruebas: [
        { codigo: 'print(list(positivos([3, -1, 0, 5])))', salida: '[3, 5]' }
      ] }),
    reto('La tabla', 'Haz que `tabla(n)` entregue n × 1, n × 2 y así hasta n × 5.',
      `def tabla(n):
    yield n`,
      `def tabla(n):
    for i in range(1, 6):
        yield n * i`,
      ['range(1, 6) va del 1 al 5.', 'En cada vuelta, yield n * i.'],
      { requiere: ['yield'], pruebas: [
        { codigo: 'print(list(tabla(3)))', salida: '[3, 6, 9, 12, 15]' }
      ] }),
    resumen('Chuleta de generadores', ['Un generador produce cada valor justo cuando hace falta.'], [
      ['yield x', 'Entrega un valor y se pausa.'], ['g = pares()', 'Crea el generador sin ejecutarlo.'],
      ['next(g)', 'Pide el siguiente.'], ['for x in g:', 'Los pide uno tras otro.'], ['list(g)', 'Los junta en una lista.'],
      ['(x * 2 for x in l)', 'Generador en una línea.']
    ])
  ] };

  const decoradores = { nombre: 'Decoradores', frase: 'Añade algo a una función sin tocar su código.', necesita: 'Funciones, argumentos flexibles', pasos: [
    explica('Una función que crea otra', 'Una función puede definir otra dentro y devolverla. La de dentro recuerda los datos de la de fuera.',
      `def multiplicador(veces):
    def multiplicar(n):
        return n * veces
    return multiplicar

triple = multiplicador(3)
print(triple(10))`),
    explica('Envolver una función', 'Un decorador recibe una función y devuelve otra que hace algo antes o después.',
      `def anunciar(funcion):
    def envoltura():
        print("Empieza")
        funcion()
        print("Termina")
    return envoltura

def saludar():
    print("¡Hola!")

saludar = anunciar(saludar)
saludar()`),
    explica('El atajo @', 'Poner `@anunciar` encima de una función hace lo mismo que `sumar = anunciar(sumar)`. Con `*args` sirve para cualquier función.',
      `def anunciar(funcion):
    def envoltura(*args):
        print("Llamada con", args)
        return funcion(*args)
    return envoltura

@anunciar
def sumar(a, b):
    return a + b

print(sumar(2, 3))`),
    predice('¿En qué orden?', 'Sigue la envoltura línea a línea.',
      `def adornar(funcion):
    def envoltura():
        print("[")
        funcion()
        print("]")
    return envoltura

@adornar
def centro():
    print("x")

centro()`, ['x\n[\n]', '[\nx\n]', '[\n]\nx'],
      'La envoltura imprime [, llama a la función original y después imprime ].', { correcta: 1 }),
    reto('Dos veces', 'Cambia el decorador `doble` para que la función se ejecute dos veces.',
      `def doble(funcion):
    def envoltura():
        funcion()
    return envoltura

@doble
def aplaudir():
    print("plas")

aplaudir()`,
      `def doble(funcion):
    def envoltura():
        funcion()
        funcion()
    return envoltura

@doble
def aplaudir():
    print("plas")

aplaudir()`,
      ['envoltura es lo que se ejecuta de verdad.', 'Llama a funcion() dos veces seguidas.'],
      { requiere: ['decorador'], salidaEsperada: 'plas\nplas\n' }),
    reto('A gritos', 'Completa el decorador `mayusculas` para que pase a mayúsculas el texto que devuelva la función.',
      `def mayusculas(funcion):
    return funcion

@mayusculas
def saludar(nombre):
    return "hola " + nombre

print(saludar("ana"))`,
      `def mayusculas(funcion):
    def envoltura(*args):
        return funcion(*args).upper()
    return envoltura

@mayusculas
def saludar(nombre):
    return "hola " + nombre

print(saludar("ana"))`,
      ['Define dentro una función envoltura(*args).', 'La envoltura devuelve funcion(*args).upper(), y el decorador devuelve envoltura.'],
      { requiere: ['decorador'], salidaEsperada: 'HOLA ANA\n' }),
    resumen('Chuleta de decoradores', ['Escribes el extra una vez y lo pones en las funciones que quieras.'], [
      ['def decorador(f):', 'Recibe una función.'], ['def envoltura(*args):', 'Hace algo antes o después.'],
      ['return f(*args)', 'Llama a la original.'], ['return envoltura', 'Entrega la función nueva.'],
      ['@decorador', 'Lo aplica al definir.']
    ])
  ] };

  const libro = `class Libro:
    def __init__(self, titulo, paginas):
        self.titulo = titulo
        self.paginas = paginas
        self.leido = False`;
  const biblioteca = libro + `

class Biblioteca:
    def __init__(self):
        self.libros = []

    def agregar(self, libro):
        self.libros.append(libro)`;
  const conPendientes = biblioteca + `

    def pendientes(self):
        return [x.titulo for x in self.libros if not x.leido]`;
  const completa = conPendientes + `

    def por_paginas(self):
        ordenados = sorted(self.libros, key=lambda x: x.paginas)
        return [x.titulo for x in ordenados]`;

  const proyecto = { nombre: 'Proyecto: la biblioteca', frase: 'Junta todo en un programa tuyo.', necesita: 'Clases, comprensiones, lambda', proyecto: true, pasos: [
    explica('El plan', 'Vas a programar una biblioteca: libros, una colección que los guarda y dos formas de consultarla. Cada paso parte de tu código del anterior.',
      `plan = ["Libro", "Biblioteca", "pendientes", "por_paginas"]
for numero, parte in enumerate(plan, start=1):
    print(numero, parte)`),
    reto('La clase Libro', 'Haz que `Libro` guarde `titulo`, `paginas` y `leido`, que empieza en False.',
      `class Libro:
    pass`, libro,
      ['Necesitas __init__(self, titulo, paginas).', 'Guarda self.titulo, self.paginas y self.leido = False.'],
      { requiere: ['class'], pruebas: [
        { codigo: 'x = Libro("Dune", 600)\nprint(x.titulo, x.paginas, x.leido)', salida: 'Dune 600 False' }
      ] }),
    reto('La biblioteca', 'Añade la clase `Biblioteca`, con una lista `libros` y el método `agregar(libro)`.',
      'anterior', biblioteca,
      ['En __init__, crea self.libros = [].', 'agregar(self, libro) hace self.libros.append(libro).'],
      { pruebas: [
        { codigo: 'b = Biblioteca()\nb.agregar(Libro("Dune", 600))\nb.agregar(Libro("Momo", 250))\nprint(len(b.libros))', salida: '2' }
      ] }),
    reto('Los pendientes', 'Añade a `Biblioteca` el método `pendientes()`: los títulos sin leer. Usa una comprensión.',
      'anterior', conPendientes,
      ['Recorre self.libros y quédate con los que no estén leídos.', 'return [x.titulo for x in self.libros if not x.leido]'],
      { requiere: ['comprension'], pruebas: [
        { codigo: 'b = Biblioteca()\nd = Libro("Dune", 600)\nb.agregar(d)\nb.agregar(Libro("Momo", 250))\nd.leido = True\nprint(b.pendientes())', salida: "['Momo']" }
      ] }),
    reto('Del corto al largo', 'Añade `por_paginas()`: los títulos ordenados de menos a más páginas. Usa `sorted` con una `lambda`.',
      'anterior', completa,
      ['Ordena self.libros con key=lambda x: x.paginas.', 'Después saca el título de cada uno con una comprensión.'],
      { requiere: ['lambda'], pruebas: [
        { codigo: 'b = Biblioteca()\nfor t, p in [("Dune", 600), ("Momo", 250), ("Emma", 400)]:\n    b.agregar(Libro(t, p))\nprint(b.por_paginas())', salida: "['Momo', 'Emma', 'Dune']" }
      ] }),
    resumen('Biblioteca terminada', ['Has escrito un programa con dos clases que trabajan juntas. Eso ya es Python de verdad.'], [
      ['class Libro:', 'Tus propios datos.'], ['self.libros = []', 'Un objeto que guarda otros.'],
      ['[x for x in l if not x.leido]', 'Filtra en una línea.'], ['sorted(l, key=lambda x: x.paginas)', 'Ordena objetos.'],
      ['b.agregar(libro)', 'Los objetos colaboran.']
    ])
  ] };

  const temas = [comprensiones, colecciones, lambdas, recorridos, argumentos, clases, herencia, generadores, decoradores, proyecto];
  if (typeof module !== 'undefined') module.exports = temas;
  else (window.CR ||= {}).TemasAvanzado = temas;
})();
