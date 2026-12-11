// "Advanced Python" course. Same structure as avanzado-temas.js, which is the Spanish original.
(function () {
  'use strict';
  const { explica, reto, resumen } = typeof module !== 'undefined' ? require('./temas/formatos') : window.CR.FormatosCurso;
  const predice = (titulo, texto, codigo, opciones, explicacion, extras) => ({ tipo: 'predice', titulo, texto: [texto], codigo,
    opciones, correcta: 0, pregunta: 'What will you see in the console?', explicacion, ...extras });

  const comprensiones = { nombre: 'Comprehensions', frase: 'Build lists and dictionaries in a single line.', necesita: 'Loops, Lists', pasos: [
    explica('A list in one line', 'First with a loop, then with a comprehension: inside the brackets goes what you want to keep, and then the `for`. Change `n * 2` to `n * n`.',
      `doubles = []
for n in range(5):
    doubles.append(n * 2)
print(doubles)

doubles = [n * 2 for n in range(5)]
print(doubles)`),
    explica('Filter with if', 'Add an `if` at the end to keep only some items. Change the condition and run it again.',
      `numbers = [4, 7, 10, 13, 16]
even = [n for n in numbers if n % 2 == 0]
print(even)
big = [n for n in numbers if n > 9]
print(big)`),
    predice('Filter and transform', 'The `if` decides which items get in. The expression at the start decides what is kept.',
      'print([n * 10 for n in range(6) if n > 3])', ['[40, 50]', '[4, 5]', '[30, 40, 50]'],
      'Only 4 and 5 are greater than 3, and for each one `n * 10` is kept.'),
    explica('Pick one of two values', '`a if condition else b` gives one value or the other. Inside a comprehension it goes before the `for`.',
      `age = 20
print("adult" if age >= 18 else "minor")

marks = [8, 3, 6]
result = ["pass" if m >= 5 else "fail" for m in marks]
print(result)`),
    explica('Dictionaries too', 'With braces and `key: value` you build a dictionary. Try it with your own words.',
      `words = ["sun", "moon", "star"]
lengths = {w: len(w) for w in words}
print(lengths)
print(lengths["moon"])`),
    reto('Squares of the even ones', 'Store in `squares` the square of each even number in `numbers`, using a comprehension.',
      `numbers = [1, 2, 3, 4, 5, 6]
squares = []
print(squares)`,
      `numbers = [1, 2, 3, 4, 5, 6]
squares = [n * n for n in numbers if n % 2 == 0]
print(squares)`,
      ['The order is: [what to keep for n in numbers if condition].', 'A number is even when n % 2 == 0. Its square is n * n.'],
      { requiere: ['comprension'], salidaEsperada: '[4, 16, 36]\n' }),
    reto('Half price', 'Build `sale` with a comprehension: the same products, each one at half price.',
      `prices = {"cap": 10, "bag": 30}
sale = {}
print(sale)`,
      `prices = {"cap": 10, "bag": 30}
sale = {product: price // 2 for product, price in prices.items()}
print(sale)`,
      ['prices.items() gives you each product with its price.', '{product: price // 2 for product, price in prices.items()}'],
      { requiere: ['comprension'], salidaEsperada: "{'cap': 5, 'bag': 15}\n" }),
    resumen('Comprehensions cheat sheet', ['Now you can build lists and dictionaries without long loops.'], [
      ['[x * 2 for x in items]', 'Transforms each item.'], ['[x for x in items if x > 0]', 'Keeps the ones that match.'],
      ['"yes" if ok else "no"', 'Picks one of two values.'], ['{w: len(w) for w in words}', 'Builds a dictionary.'],
      ['{x % 3 for x in items}', 'Builds a set, with no repeats.']
    ])
  ] };

  const colecciones = { nombre: 'Tuples and sets', frase: 'Fixed data and collections with no repeats.', necesita: 'Lists, Dictionaries', pasos: [
    explica('The tuple', 'A tuple is like a list that cannot change. You write it with parentheses, and you can split its values into several variables.',
      `point = (3, 7)
print(point[0], len(point))
x, y = point
print("x is", x)
print("y is", y)`),
    explica('Several values at once', 'With tuples you can swap two variables in one line, and a function can return several results.',
      `a, b = "first", "second"
a, b = b, a
print(a, b)

def extremes(numbers):
    return min(numbers), max(numbers)

smallest, largest = extremes([8, 2, 11])
print(smallest, largest)`),
    predice('Can it change?', 'We try to change a tuple.',
      `point = (1, 2)
point[0] = 9
print(point)`, ['(9, 2)', '(1, 2)', 'TypeError'],
      'A tuple cannot be changed. If you need to change the data, use a list.', { correcta: 2, error: 'TypeError' }),
    explica('The set', 'A set, written with braces, keeps no repeats. `add()` adds an item and `in` asks whether something is there.',
      `visits = {"ana", "leo", "ana", "eva", "leo"}
print(len(visits))
visits.add("max")
visits.add("ana")
print(len(visits))
print("eva" in visits)
print(sorted(visits))`),
    explica('Compare sets', '`&` gives what is in both, `|` joins them, and `-` removes from the first what is in the second.',
      `monday = {"ana", "leo", "eva"}
tuesday = {"leo", "max"}
print(sorted(monday & tuesday))
print(sorted(monday | tuesday))
print(sorted(monday - tuesday))`),
    predice('How many are left?', 'We turn a list into a set.',
      `numbers = [5, 5, 5, 2, 2, 9]
print(len(set(numbers)))`, ['6', '2', '3'],
      'The set keeps 5, 2 and 9: a single copy of each one.', { correcta: 2 }),
    reto('No repeats', 'Write `unique(items)`: it returns a sorted list with no repeats.',
      `def unique(items):
    return items`,
      `def unique(items):
    return sorted(set(items))`,
      ['set(items) removes the repeats.', 'sorted() turns the set into a sorted list.'],
      { pruebas: [
        { codigo: 'print(unique([3, 1, 3, 2, 1]))', salida: '[1, 2, 3]' },
        { codigo: 'print(unique(["b", "a", "b"]))', salida: "['a', 'b']" }
      ] }),
    reto('In both lists', 'Write `common(a, b)`: it returns, sorted, the names that are in both lists.',
      `def common(a, b):
    return []`,
      `def common(a, b):
    return sorted(set(a) & set(b))`,
      ['Turn both lists into sets with set().', 'The & operator keeps only what is in both.'],
      { pruebas: [
        { codigo: 'print(common(["ana", "leo", "eva"], ["eva", "max", "ana"]))', salida: "['ana', 'eva']" },
        { codigo: 'print(common(["leo"], ["eva"]))', salida: '[]' }
      ] }),
    resumen('Tuples and sets cheat sheet', ['Use a tuple for fixed data and a set when you want no repeats.'], [
      ['(3, 7)', 'Tuple: it cannot change.'], ['x, y = point', 'Splits its values.'], ['a, b = b, a', 'Swaps them.'],
      ['{1, 2, 3}', 'Set: no repeats.'], ['set(items)', 'Removes the repeats.'], ['a & b', 'What is in both.'],
      ['a | b', 'Everything together.'], ['a - b', 'What is only in a.']
    ])
  ] };

  const lambdas = { nombre: 'Functions as values', frase: 'Pass functions to other functions with lambda.', necesita: 'Functions, Lists', pasos: [
    explica('A function is a value', 'You can store a function in a variable or hand it to another one. Without parentheses it does not run: it is only passed along.',
      `def shout(text):
    return text.upper() + "!"

voice = shout
print(voice("hello"))

def apply(function, data):
    return function(data)

print(apply(shout, "careful"))
print(apply(len, "careful"))`),
    explica('Functions in one line', '`lambda` makes a function with no name: the parameters go before the colon, and what it returns goes after it.',
      `double = lambda x: x * 2
print(double(5))

add = lambda a, b: a + b
print(add(3, 4))`),
    explica('Sort your way', '`sorted()` accepts `key`: a function that says what to sort by. With `reverse=True` it goes from largest to smallest.',
      `students = [("Ana", 7), ("Leo", 9), ("Eva", 5)]
print(sorted(students, key=lambda s: s[1]))
print(sorted(students, key=lambda s: s[1], reverse=True))
print(max(students, key=lambda s: s[1]))`),
    predice('Which order comes out?', '`key=len` sorts by length. If two are tied, they keep their order.',
      `words = ["four", "a", "five"]
print(sorted(words, key=len))`, ["['a', 'five', 'four']", "['a', 'four', 'five']", "['four', 'five', 'a']"],
      'The a is the shortest. four and five both have four letters, so they stay in the order they had.', { correcta: 1 }),
    explica('map and filter', '`map` applies a function to each item and `filter` lets through the ones that match. With `list()` you see the result.',
      `prices = [10, 25, 40]
with_shipping = list(map(lambda p: p + 5, prices))
print(with_shipping)
expensive = list(filter(lambda p: p > 20, prices))
print(expensive)`),
    reto('By the last letter', 'Store in `ordered` the words sorted by their last letter. Use `sorted` and a `lambda`.',
      `words = ["kiwi", "melon", "banana"]
ordered = words
print(ordered)`,
      `words = ["kiwi", "melon", "banana"]
ordered = sorted(words, key=lambda w: w[-1])
print(ordered)`,
      ['The last letter of w is w[-1].', 'sorted(words, key=lambda w: w[-1])'],
      { requiere: ['lambda'], salidaEsperada: "['banana', 'kiwi', 'melon']\n" }),
    reto('The most expensive', 'Write `most_expensive(products)`: it gets (name, price) tuples and returns the name of the priciest one.',
      `def most_expensive(products):
    return ""`,
      `def most_expensive(products):
    return max(products, key=lambda p: p[1])[0]`,
      ['max() accepts key, just like sorted().', 'max() returns the whole tuple: keep [0].'],
      { pruebas: [
        { codigo: 'print(most_expensive([("bread", 1), ("cheese", 8), ("honey", 5)]))', salida: 'cheese' },
        { codigo: 'print(most_expensive([("tea", 3)]))', salida: 'tea' }
      ] }),
    resumen('Lambda cheat sheet', ['Now you can tell a function how it should work.'], [
      ['lambda x: x * 2', 'A function in one line.'], ['sorted(l, key=len)', 'Sorts by a rule.'],
      ['sorted(l, reverse=True)', 'From largest to smallest.'], ['max(l, key=f)', 'The largest according to f.'],
      ['list(map(f, l))', 'Applies f to each item.'], ['list(filter(f, l))', 'Keeps the ones that match.']
    ])
  ] };

  const recorridos = { nombre: 'Loops with style', frase: 'enumerate, zip, any and all.', necesita: 'Loops, Comprehensions', pasos: [
    explica('Count as you go', '`enumerate` gives you the position and the item at once. With `start=1` it starts counting at one.',
      `tasks = ["study", "practice", "rest"]
for number, task in enumerate(tasks, start=1):
    print(number, task)`),
    explica('Two lists at once', '`zip` pairs the first of each list, then the second, and so on until the shortest one runs out.',
      `names = ["Ana", "Leo", "Eva"]
marks = [7, 9, 5]
for name, mark in zip(names, marks):
    print(f"{name}: {mark}")`),
    predice('Uneven lists', 'One list has three items and the other has two.',
      'print(list(zip([1, 2, 3], ["a", "b"])))', ['ValueError', "[(1, 'a'), (2, 'b'), (3, None)]", "[(1, 'a'), (2, 'b')]"],
      '`zip` stops when the shortest list runs out. The 3 has no partner and does not appear.', { correcta: 2 }),
    explica('Any? All?', '`any` says whether at least one matches, and `all` whether they all do. Inside goes a comprehension without brackets.',
      `marks = [7, 9, 4]
print(any(m < 5 for m in marks))
print(all(m >= 5 for m in marks))
print(sum(m for m in marks if m >= 5))`),
    reto('The podium', 'Print each name with its place: `1. Eva`, `2. Leo` and `3. Ana`. Use `enumerate`.',
      `podium = ["Eva", "Leo", "Ana"]
for name in podium:
    print(name)`,
      `podium = ["Eva", "Leo", "Ana"]
for place, name in enumerate(podium, start=1):
    print(f"{place}. {name}")`,
      ['enumerate(podium, start=1) gives the place and the name.', 'Use an f-string: f"{place}. {name}"'],
      { requiere: ['for'], salidaEsperada: '1. Eva\n2. Leo\n3. Ana\n' }),
    reto('Strong password?', 'Write `is_strong(password)`: True if it has 8 characters or more and one of them is a digit.',
      `def is_strong(password):
    return False`,
      `def is_strong(password):
    return len(password) >= 8 and any(c.isdigit() for c in password)`,
      ['c.isdigit() says whether a character is a digit.', 'Join len(password) >= 8 and any(c.isdigit() for c in password) with and.'],
      { pruebas: [
        { codigo: 'print(is_strong("python2026"), is_strong("short1"), is_strong("nodigitshere"))', salida: 'True False False' }
      ] }),
    resumen('Loops cheat sheet', ['With these four functions your loops get shorter and clearer.'], [
      ['enumerate(l)', 'Position and item.'], ['enumerate(l, start=1)', 'Counts from one.'], ['zip(a, b)', 'Pairs two lists.'],
      ['any(x > 0 for x in l)', 'True if one matches.'], ['all(x > 0 for x in l)', 'True if all match.'],
      ['sum(x for x in l)', 'Adds up without another list.']
    ])
  ] };

  const argumentos = { nombre: 'Flexible arguments', frase: 'Functions that take all the data you give them.', necesita: 'Functions, Dictionaries', pasos: [
    explica('One parameter for many', 'With one asterisk, the parameter collects in a tuple all the data that comes in.',
      `def add(*numbers):
    print(numbers)
    return sum(numbers)

print(add(1, 2))
print(add(5, 5, 5, 5))`),
    explica('Named data', 'With two asterisks, it collects in a dictionary the data that comes with a name.',
      `def card(name, **data):
    print("Card for", name)
    for key, value in data.items():
        print("-", key, value)

card("Ana", age=30, city="Lima")`),
    explica('Spread when calling', 'The asterisk also works the other way: it spreads a list into several arguments. Two asterisks spread a dictionary.',
      `def introduce(name, age):
    print(name, "is", age)

data = ["Leo", 25]
introduce(*data)

others = {"name": "Eva", "age": 31}
introduce(**others)`),
    predice('What does each one get?', 'The first value goes to `first` and the rest to `rest`.',
      `def split(first, *rest):
    print(first, rest)

split(1, 2, 3)`, ['1 (2, 3)', '1 [2, 3]', '1 2 3'],
      '`rest` collects the extra values in a tuple, which is why you see parentheses.'),
    reto('The average', 'Write `average(*marks)`: it returns the mean of the marks, or 0 if it gets none.',
      `def average(*marks):
    return 0`,
      `def average(*marks):
    if not marks:
        return 0
    return sum(marks) / len(marks)`,
      ['The mean is sum(marks) / len(marks).', 'If marks is empty, return 0 before dividing.'],
      { pruebas: [
        { codigo: 'print(average(6, 8, 10))', salida: '8.0' },
        { codigo: 'print(average())', salida: '0' }
      ] }),
    reto('A custom user', 'Write `create_user(name, **extras)`: it returns a dictionary with the key name plus all the extras.',
      `def create_user(name, **extras):
    return {}`,
      `def create_user(name, **extras):
    user = {"name": name}
    for key, value in extras.items():
        user[key] = value
    return user`,
      ['Start with user = {"name": name}.', 'Go through extras.items() and store each value in user[key].'],
      { pruebas: [
        { codigo: 'print(create_user("Ana", role="admin"))', salida: "{'name': 'Ana', 'role': 'admin'}" },
        { codigo: 'print(create_user("Leo"))', salida: "{'name': 'Leo'}" }
      ] }),
    resumen('Arguments cheat sheet', ['Your functions now adapt to whatever they get.'], [
      ['def f(*args):', 'Collects data in a tuple.'], ['def f(**kwargs):', 'Collects named data.'],
      ['f(*items)', 'Spreads a list.'], ['f(**data)', 'Spreads a dictionary.'], ['def f(a, b=2):', 'b already has a value.']
    ])
  ] };

  const clases = { nombre: 'Classes and objects', frase: 'Create your own data types.', necesita: 'Functions, Dictionaries', pasos: [
    explica('A mold', 'A class is a mold, and each thing made with it is an object. `__init__` runs when it is created, and `self` is the object itself.',
      `class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

toby = Dog("Toby", 3)
print(toby.name)
print(toby.age)`),
    explica('Each object, its own data', 'Each object keeps its own data: changing one does not touch the other.',
      `class Dog:
    def __init__(self, name, age):
        self.name = name
        self.age = age

toby = Dog("Toby", 3)
rex = Dog("Rex", 5)
toby.age = 4
print(toby.name, toby.age)
print(rex.name, rex.age)`),
    explica('Methods', 'A method is a function inside the class. It always gets `self`, but you do not write it when you call it.',
      `class Dog:
    def __init__(self, name):
        self.name = name
        self.energy = 3

    def bark(self):
        return self.name + " says woof"

    def run(self):
        self.energy -= 1

toby = Dog("Toby")
print(toby.bark())
toby.run()
print(toby.energy)`),
    predice('How much is there?', 'Look at which object each line uses.',
      `class PiggyBank:
    def __init__(self):
        self.money = 0

    def put(self, amount):
        self.money += amount

mine = PiggyBank()
yours = PiggyBank()
mine.put(10)
mine.put(5)
yours.put(2)
print(mine.money, yours.money)`, ['17 17', '10 2', '15 2'],
      'Each piggy bank keeps its own count: mine adds 10 and 5, yours only 2.', { correcta: 2 }),
    explica('Make it look good', 'If you write the `__str__` method, `print` shows the text it returns.',
      `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages

    def __str__(self):
        return f"{self.title} ({self.pages} pages)"

book = Book("Dune", 600)
print(book)`),
    explica('Lists of objects', 'Objects go into lists like any other data, and you can filter and sort them.',
      `class Student:
    def __init__(self, name, mark):
        self.name = name
        self.mark = mark

group = [Student("Ana", 7), Student("Leo", 4), Student("Eva", 9)]
print([s.name for s in group if s.mark >= 5])
best = max(group, key=lambda s: s.mark)
print(best.name)`),
    reto('A counter', 'Finish the `Counter` class: `total` starts at 0 and the `add()` method adds 1 to it.',
      `class Counter:
    pass`,
      `class Counter:
    def __init__(self):
        self.total = 0

    def add(self):
        self.total += 1`,
      ['In __init__, store self.total = 0.', 'The add(self) method does self.total += 1.'],
      { requiere: ['class'], pruebas: [
        { codigo: 'c = Counter()\nc.add()\nc.add()\nprint(c.total)', salida: '2' },
        { codigo: 'a = Counter()\nb = Counter()\na.add()\nprint(a.total, b.total)', salida: '1 0' }
      ] }),
    reto('The rectangle', 'Make `Rectangle` store `width` and `height`, and add the `area()` method.',
      `class Rectangle:
    def __init__(self, width, height):
        pass`,
      `class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height`,
      ['Store self.width and self.height in __init__.', 'area(self) returns self.width * self.height.'],
      { requiere: ['class'], pruebas: [
        { codigo: 'print(Rectangle(3, 4).area(), Rectangle(5, 5).area())', salida: '12 25' }
      ] }),
    resumen('Classes cheat sheet', ['Now you can keep data and actions in the same place.'], [
      ['class Dog:', 'Defines the mold.'], ['def __init__(self, name):', 'Sets up each new object.'],
      ['self.name = name', 'Stores data in the object.'], ['toby = Dog("Toby")', 'Creates an object.'],
      ['toby.bark()', 'Calls a method.'], ['def __str__(self):', 'Text that print shows.']
    ])
  ] };

  const herencia = { nombre: 'Inheritance', frase: 'Build classes from other classes.', necesita: 'Classes', pasos: [
    explica('Inherit', 'Put another class in parentheses and the new one gets all its methods. The original is the parent class and the new one, the child.',
      `class Animal:
    def __init__(self, name):
        self.name = name

    def sleep(self):
        return self.name + " sleeps"

class Cat(Animal):
    def meow(self):
        return "meow"

misu = Cat("Misu")
print(misu.sleep())
print(misu.meow())`),
    explica('Change what you inherit', 'If the child defines a method with the same name, its own one wins.',
      `class Animal:
    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "woof"

class Fish(Animal):
    pass

print(Dog().speak())
print(Fish().speak())`),
    predice('Which sound does it use?', 'The `introduce` method is in the parent class, but it calls `self.sound()`.',
      `class Animal:
    def introduce(self):
        return "I go " + self.sound()

    def sound(self):
        return "nothing"

class Cow(Animal):
    def sound(self):
        return "moo"

print(Cow().introduce())`, ['I go nothing', 'I go moo', 'AttributeError'],
      '`self` is a Cow, so `self.sound()` uses the Cow method.', { correcta: 1 }),
    explica('Reuse with super()', '`super()` calls the parent class version. That way you add data without repeating code.',
      `class Employee:
    def __init__(self, name):
        self.name = name

class Boss(Employee):
    def __init__(self, name, team):
        super().__init__(name)
        self.team = team

ana = Boss("Ana", 4)
print(ana.name, ana.team)`),
    explica('Which class is it?', '`isinstance` checks whether an object belongs to a class. An object of the child also counts for the parent.',
      `class Vehicle:
    pass

class Bike(Vehicle):
    pass

mine = Bike()
print(isinstance(mine, Bike))
print(isinstance(mine, Vehicle))
print(isinstance(Vehicle(), Bike))`),
    reto('The square', 'Make `Square` inherit from `Rectangle` and take only the side. Use `super().__init__`.',
      `class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

class Square:
    pass`,
      `class Rectangle:
    def __init__(self, width, height):
        self.width = width
        self.height = height

    def area(self):
        return self.width * self.height

class Square(Rectangle):
    def __init__(self, side):
        super().__init__(side, side)`,
      ['The first line is class Square(Rectangle):', 'In its __init__(self, side), call super().__init__(side, side).'],
      { pruebas: [
        { codigo: 'print(Square(4).area())', salida: '16' },
        { codigo: 'print(isinstance(Square(2), Rectangle))', salida: 'True' }
      ] }),
    reto('Each with its voice', 'Make `speak()` return woof in `Dog` and meow in `Cat`.',
      `class Animal:
    def speak(self):
        return "..."

class Dog(Animal):
    pass

class Cat(Animal):
    pass`,
      `class Animal:
    def speak(self):
        return "..."

class Dog(Animal):
    def speak(self):
        return "woof"

class Cat(Animal):
    def speak(self):
        return "meow"`,
      ['Define speak(self) inside each child class.', 'Use return "woof" in Dog and return "meow" in Cat.'],
      { pruebas: [{ codigo: 'for animal in [Dog(), Cat()]:\n    print(animal.speak())', salida: 'woof\nmeow' }] }),
    resumen('Inheritance cheat sheet', ['You write what they share once, and each child changes only its own part.'], [
      ['class Cat(Animal):', 'Cat inherits from Animal.'], ['def speak(self):', 'Replaces the inherited method.'],
      ['super().__init__(name)', 'Uses the parent __init__.'], ['isinstance(x, Animal)', 'Is it an Animal?'],
      ['pass', 'A class with nothing of its own.']
    ])
  ] };

  const generadores = { nombre: 'Generators', frase: 'Hand out values one by one with yield.', necesita: 'Functions, Loops', pasos: [
    explica('Little by little', 'A function with `yield` is a generator: it hands out a value, pauses, and carries on when you ask for another. Try it step by step.',
      `def countdown(n):
    while n > 0:
        yield n
        n -= 1

for number in countdown(3):
    print(number)`),
    explica('Ask one at a time', '`next()` asks for the next value. The generator carries on right where it stopped.',
      `def turns():
    print("getting ready")
    yield "Ana"
    yield "Leo"

queue = turns()
print("created")
print(next(queue))
print(next(queue))`),
    predice('When does it run?', 'We create the generator, but we do not ask it for any value.',
      `def notice():
    print("inside")
    yield 1

g = notice()
print("outside")`, ['outside', 'inside\noutside', 'outside\ninside'],
      'Creating a generator does not run its code. It starts when you ask for the first value.'),
    explica('No end', 'Because it only works out what you ask for, a generator can go on forever. You decide when to stop.',
      `def evens():
    n = 0
    while True:
        yield n
        n += 2

for number in evens():
    if number > 8:
        break
    print(number)`),
    reto('Only the positive ones', 'Turn `positive(numbers)` into a generator that hands out only the ones greater than zero.',
      `def positive(numbers):
    return numbers`,
      `def positive(numbers):
    for n in numbers:
        if n > 0:
            yield n`,
      ['Go through numbers with a for.', 'When n > 0, write yield n.'],
      { requiere: ['yield'], pruebas: [
        { codigo: 'print(list(positive([3, -1, 0, 5])))', salida: '[3, 5]' }
      ] }),
    reto('The times table', 'Make `table(n)` hand out n × 1, n × 2 and so on up to n × 5.',
      `def table(n):
    yield n`,
      `def table(n):
    for i in range(1, 6):
        yield n * i`,
      ['range(1, 6) goes from 1 to 5.', 'On each turn, yield n * i.'],
      { requiere: ['yield'], pruebas: [
        { codigo: 'print(list(table(3)))', salida: '[3, 6, 9, 12, 15]' }
      ] }),
    resumen('Generators cheat sheet', ['A generator makes each value right when it is needed.'], [
      ['yield x', 'Hands out a value and pauses.'], ['g = evens()', 'Creates the generator without running it.'],
      ['next(g)', 'Asks for the next one.'], ['for x in g:', 'Asks for them one after another.'], ['list(g)', 'Collects them in a list.'],
      ['(x * 2 for x in l)', 'A generator in one line.']
    ])
  ] };

  const decoradores = { nombre: 'Decorators', frase: 'Add something to a function without touching its code.', necesita: 'Functions, Flexible arguments', pasos: [
    explica('A function that makes another', 'A function can define another one inside and return it. The inner one remembers the data of the outer one.',
      `def multiplier(times):
    def multiply(n):
        return n * times
    return multiply

triple = multiplier(3)
print(triple(10))`),
    explica('Wrap a function', 'A decorator gets a function and returns another one that does something before or after.',
      `def announce(function):
    def wrapper():
        print("Starting")
        function()
        print("Done")
    return wrapper

def greet():
    print("Hi!")

greet = announce(greet)
greet()`),
    explica('The @ shortcut', 'Putting `@announce` above a function does the same as `add = announce(add)`. With `*args` it works for any function.',
      `def announce(function):
    def wrapper(*args):
        print("Called with", args)
        return function(*args)
    return wrapper

@announce
def add(a, b):
    return a + b

print(add(2, 3))`),
    predice('In which order?', 'Follow the wrapper line by line.',
      `def decorate(function):
    def wrapper():
        print("[")
        function()
        print("]")
    return wrapper

@decorate
def middle():
    print("x")

middle()`, ['x\n[\n]', '[\nx\n]', '[\n]\nx'],
      'The wrapper prints [, calls the original function, and then prints ].', { correcta: 1 }),
    reto('Twice', 'Change the `twice` decorator so the function runs two times.',
      `def twice(function):
    def wrapper():
        function()
    return wrapper

@twice
def clap():
    print("clap")

clap()`,
      `def twice(function):
    def wrapper():
        function()
        function()
    return wrapper

@twice
def clap():
    print("clap")

clap()`,
      ['wrapper is what really runs.', 'Call function() twice in a row.'],
      { requiere: ['decorador'], salidaEsperada: 'clap\nclap\n' }),
    reto('Shouting', 'Finish the `uppercase` decorator so it turns the text the function returns into capitals.',
      `def uppercase(function):
    return function

@uppercase
def greet(name):
    return "hi " + name

print(greet("ana"))`,
      `def uppercase(function):
    def wrapper(*args):
        return function(*args).upper()
    return wrapper

@uppercase
def greet(name):
    return "hi " + name

print(greet("ana"))`,
      ['Define a wrapper(*args) function inside.', 'The wrapper returns function(*args).upper(), and the decorator returns wrapper.'],
      { requiere: ['decorador'], salidaEsperada: 'HI ANA\n' }),
    resumen('Decorators cheat sheet', ['You write the extra once and put it on any function you like.'], [
      ['def decorator(f):', 'Gets a function.'], ['def wrapper(*args):', 'Does something before or after.'],
      ['return f(*args)', 'Calls the original.'], ['return wrapper', 'Hands back the new function.'],
      ['@decorator', 'Applies it when defining.']
    ])
  ] };

  const libro = `class Book:
    def __init__(self, title, pages):
        self.title = title
        self.pages = pages
        self.read = False`;
  const biblioteca = libro + `

class Library:
    def __init__(self):
        self.books = []

    def add(self, book):
        self.books.append(book)`;
  const conPendientes = biblioteca + `

    def unread(self):
        return [b.title for b in self.books if not b.read]`;
  const completa = conPendientes + `

    def by_pages(self):
        ordered = sorted(self.books, key=lambda b: b.pages)
        return [b.title for b in ordered]`;

  const proyecto = { nombre: 'Project: the library', frase: 'Bring it all together in a program of your own.', necesita: 'Classes, Comprehensions, Lambda', proyecto: true, pasos: [
    explica('The plan', 'You are going to program a library: books, a collection that keeps them, and two ways to look things up. Each step starts from your code in the one before.',
      `plan = ["Book", "Library", "unread", "by_pages"]
for number, part in enumerate(plan, start=1):
    print(number, part)`),
    reto('The Book class', 'Make `Book` store `title`, `pages` and `read`, which starts as False.',
      `class Book:
    pass`, libro,
      ['You need __init__(self, title, pages).', 'Store self.title, self.pages and self.read = False.'],
      { requiere: ['class'], pruebas: [
        { codigo: 'b = Book("Dune", 600)\nprint(b.title, b.pages, b.read)', salida: 'Dune 600 False' }
      ] }),
    reto('The library', 'Add the `Library` class, with a `books` list and the `add(book)` method.',
      'anterior', biblioteca,
      ['In __init__, create self.books = [].', 'add(self, book) does self.books.append(book).'],
      { pruebas: [
        { codigo: 'lib = Library()\nlib.add(Book("Dune", 600))\nlib.add(Book("Momo", 250))\nprint(len(lib.books))', salida: '2' }
      ] }),
    reto('The unread ones', 'Add to `Library` the `unread()` method: the titles not read yet. Use a comprehension.',
      'anterior', conPendientes,
      ['Go through self.books and keep the ones not read.', 'return [b.title for b in self.books if not b.read]'],
      { requiere: ['comprension'], pruebas: [
        { codigo: 'lib = Library()\nd = Book("Dune", 600)\nlib.add(d)\nlib.add(Book("Momo", 250))\nd.read = True\nprint(lib.unread())', salida: "['Momo']" }
      ] }),
    reto('Shortest to longest', 'Add `by_pages()`: the titles sorted from fewest to most pages. Use `sorted` with a `lambda`.',
      'anterior', completa,
      ['Sort self.books with key=lambda b: b.pages.', 'Then take the title of each one with a comprehension.'],
      { requiere: ['lambda'], pruebas: [
        { codigo: 'lib = Library()\nfor t, p in [("Dune", 600), ("Momo", 250), ("Emma", 400)]:\n    lib.add(Book(t, p))\nprint(lib.by_pages())', salida: "['Momo', 'Emma', 'Dune']" }
      ] }),
    resumen('Library finished', ['You wrote a program with two classes that work together. That is real Python now.'], [
      ['class Book:', 'Your own data.'], ['self.books = []', 'An object that keeps others.'],
      ['[b for b in l if not b.read]', 'Filters in one line.'], ['sorted(l, key=lambda b: b.pages)', 'Sorts objects.'],
      ['lib.add(book)', 'Objects work together.']
    ])
  ] };

  const temas = [comprensiones, colecciones, lambdas, recorridos, argumentos, clases, herencia, generadores, decoradores, proyecto];
  if (typeof module !== 'undefined') module.exports = temas;
  else (window.CR ||= {}).TemasAvanzadoEn = temas;
})();
