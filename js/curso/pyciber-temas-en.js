(function () {
  'use strict';
  const { explica, predice, reto, resumen } = typeof module !== 'undefined' ? require('./temas/formatos') : window.CR.FormatosCurso;

  const temaPasswords = { nombre: 'Passwords and brute force', frase: 'Compare, measure and test passwords like an attacker.', necesita: 'No previous step.', pasos: [
    explica('Comparing passwords', '`==` compares two values. A brute-force attack compares a candidate password against the real one, over and over.',
      'password = "hunter2"\nattempt = "hunter2"\nprint(attempt == password)'),
    explica('Trying a list of candidates', 'An attacker tries passwords from a list until one matches. `break` stops the loop as soon as there is a match.',
      'users = {"admin": "qwerty123", "root": "hunter2"}\nattempts = ["123456", "qwerty123", "letmein"]\ntarget = "admin"\nfound = False\nfor attempt in attempts:\n    if attempt == users[target]:\n        print(f"Password found: {attempt}")\n        found = True\n        break\nif not found:\n    print("Password not found")'),
    predice('Is the password found?', '«hunter2» does not appear in this list of attempts.',
      'password = "hunter2"\nattempts = ["123456", "password", "qwerty"]\nfound = False\nfor attempt in attempts:\n    if attempt == password:\n        found = True\n        break\nprint(found)',
      ['False', 'True', 'An error'], '`found` starts out `False` and only changes if there is an exact match in the list.', { pregunta: 'What will you see in the console?' }),
    explica('Measuring password strength', 'A strong password combines length, uppercase letters and numbers. This function applies a simple rule.',
      'def is_strong(password):\n    has_upper = password.lower() != password\n    has_digit = False\n    for c in password:\n        if c.isdigit():\n            has_digit = True\n    return len(password) >= 8 and has_upper and has_digit\n\nprint(is_strong("Hunter22"))\nprint(is_strong("hunter2"))'),
    reto('Write is_strong(password)', 'Define `is_strong(password)` so it returns `True` if the password has at least 8 characters, some uppercase letter and some digit, and `False` otherwise.',
      'def is_strong(password):\n    pass',
      'def is_strong(password):\n    has_upper = password.lower() != password\n    has_digit = False\n    for c in password:\n        if c.isdigit():\n            has_digit = True\n    return len(password) >= 8 and has_upper and has_digit',
      ['Use `len(password) >= 8` as the first condition.', '`password.lower() != password` tells you whether there is an uppercase letter.', 'Loop over the password and use `c.isdigit()` to detect digits.'],
      { requiere: ['def', 'return'], pruebas: [
        { codigo: 'print(is_strong("short1"))', salida: 'False' },
        { codigo: 'print(is_strong("alllowercase123"))', salida: 'False' },
        { codigo: 'print(is_strong("Hunter22"))', salida: 'True' }
      ] }),
    reto('Check the user\'s password', 'Ask for a password with `input()` and print «Strong» or «Weak» using the same rule as `is_strong`.',
      'password = input("Password: ")\n',
      'def is_strong(password):\n    has_upper = password.lower() != password\n    has_digit = False\n    for c in password:\n        if c.isdigit():\n            has_digit = True\n    return len(password) >= 8 and has_upper and has_digit\n\npassword = input("Password: ")\nif is_strong(password):\n    print("Strong")\nelse:\n    print("Weak")',
      ['Define `is_strong` first, then ask for the password.', 'Use Check to test the two example passwords.'],
      { etiqueta: 'Combination: input + conditions', requiere: ['input', 'if'], casos: [
        { entradas: ['short1'], salida: 'Password: Weak\n' },
        { entradas: ['Hunter22'], salida: 'Password: Strong\n' }
      ] }),
    resumen('Password cheat sheet', ['Keep these tricks for evaluating and testing passwords.'], [
      ['password.lower() != password', 'There is some uppercase letter in the password.'],
      ['c.isdigit()', 'Checks whether a character is a digit.'],
      ['len(password) >= 8', 'Requires a minimum length.'],
      ['break', 'Exits the loop as soon as there is a match.']
    ])
  ] };

  const temaCaesar = { nombre: 'Caesar cipher', frase: 'Encrypt, decrypt and break a classic cipher by brute force.', necesita: 'Passwords and brute force.', pasos: [
    explica('Letters as numbers', '`ord()` gives the numeric code of a character. `chr()` does the opposite: it turns a number into its character.',
      'print(ord("a"))\nprint(chr(98))'),
    explica('Encrypting with a shift', 'The Caesar cipher adds a shift to each letter\'s code, wrapping around when it reaches "z". `% 26` does that wraparound.',
      'def encrypt(text, shift):\n    result = ""\n    for c in text:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            result += chr((ord(c) - base + shift) % 26 + base)\n        else:\n            result += c\n    return result\n\nprint(encrypt("attack at dawn", 3))'),
    explica('Decrypting by reversing the shift', 'The same function decrypts if you pass it the shift as a negative number: it undoes exactly what it did when encrypting.',
      'def encrypt(text, shift):\n    result = ""\n    for c in text:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            result += chr((ord(c) - base + shift) % 26 + base)\n        else:\n            result += c\n    return result\n\nmessage = encrypt("attack at dawn", 3)\nprint(encrypt(message, -3))'),
    predice('Encrypting a short word', '«H» shifts one position to «I», and so on with every letter.',
      'def encrypt(text, shift):\n    result = ""\n    for c in text:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            result += chr((ord(c) - base + shift) % 26 + base)\n        else:\n            result += c\n    return result\nprint(encrypt("Hello", 1))',
      ['Ifmmp', 'Hello', 'An error'], 'Every letter shifts one position: H→I, e→f, l→m, l→m, o→p.', { pregunta: 'What will you see in the console?' }),
    reto('Write encrypt(text, shift)', 'Define `encrypt(text, shift)` to Caesar-encrypt letters and leave any other character unchanged.',
      'def encrypt(text, shift):\n    pass',
      'def encrypt(text, shift):\n    result = ""\n    for c in text:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            result += chr((ord(c) - base + shift) % 26 + base)\n        else:\n            result += c\n    return result',
      ['Separate the base for uppercase and lowercase with `ord("A")` and `ord("a")`.', 'Inside the loop, leave non-letter characters unchanged.'],
      { requiere: ['def', 'for'], pruebas: [
        { codigo: 'print(encrypt("abc", 2))', salida: 'cde' },
        { codigo: 'print(encrypt("xyz", 3))', salida: 'abc' },
        { codigo: 'print(encrypt("Hello!", 1))', salida: 'Ifmmp!' }
      ] }),
    reto('Brute-force the Caesar cipher', 'You don\'t know the shift used on the encrypted message. Try all 26 possibilities with a loop and print each attempt, one per line.',
      'message = "dwwdfn dw gdzq"\n',
      'def encrypt(text, shift):\n    result = ""\n    for c in text:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            result += chr((ord(c) - base + shift) % 26 + base)\n        else:\n            result += c\n    return result\n\nmessage = "dwwdfn dw gdzq"\nfor shift in range(26):\n    print(encrypt(message, -shift))',
      ['Define `encrypt` as in the previous steps.', 'Use `range(26)` and try `-shift` on each pass.'],
      { requiere: ['def', 'for'],
        salidaEsperada: 'dwwdfn dw gdzq\ncvvcem cv fcyp\nbuubdl bu ebxo\nattack at dawn\nzsszbj zs czvm\nyrryai yr byul\nxqqxzh xq axtk\nwppwyg wp zwsj\nvoovxf vo yvri\nunnuwe un xuqh\ntmmtvd tm wtpg\nsllsuc sl vsof\nrkkrtb rk urne\nqjjqsa qj tqmd\npiiprz pi splc\nohhoqy oh rokb\nnggnpx ng qnja\nmffmow mf pmiz\nleelnv le olhy\nkddkmu kd nkgx\njccjlt jc mjfw\nibbiks ib liev\nhaahjr ha khdu\ngzzgiq gz jgct\nfyyfhp fy ifbs\nexxego ex hear\n' }),
    resumen('Caesar cheat sheet', ['Keep these tricks for encrypting, decrypting and breaking a Caesar cipher.'], [
      ['ord(c) - ord("a")', 'A lowercase letter\'s position in the alphabet.'],
      ['(n + d) % 26', 'Shifts and wraps around at 26.'],
      ['encrypt(text, -d)', 'The same function decrypts with the sign flipped.'],
      ['for d in range(26)', 'Tries all 26 possible shifts.']
    ])
  ] };

  const temaGeneration = { nombre: 'Password generation and wordlists', frase: 'Generate random keys and candidate lists for a dictionary attack.', necesita: 'Caesar cipher.', pasos: [
    explica('Picking at random', '`random.choice(sequence)` picks any one element from a list or text.',
      'import random\nprint(random.choice("abcdefghij"))\nprint(random.choice(["red", "green", "blue"]))', { azar: true }),
    explica('Generating a random password', 'Repeat `random.choice` in a loop to build a password character by character.',
      'import random\ndef generate_password(length):\n    symbols = "abcdefghijklmnopqrstuvwxyz0123456789"\n    password = ""\n    for i in range(length):\n        password += random.choice(symbols)\n    return password\n\nprint(generate_password(8))', { azar: true }),
    predice('How many candidates are generated', 'Each base word is combined with each suffix, one by one.',
      'words = ["root", "admin"]\nsuffixes = ["1", "!"]\ncandidates = []\nfor word in words:\n    for suffix in suffixes:\n        candidates.append(word + suffix)\nprint(len(candidates))',
      ['4', '2', '8'], 'Two words by two suffixes: 2 × 2 = 4 combinations.', { pregunta: 'What will you see in the console?' }),
    explica('Mutating a wordlist', 'A dictionary attack combines common words with typical suffixes, like years or symbols.',
      'def mutate(words, suffixes):\n    candidates = []\n    for word in words:\n        for suffix in suffixes:\n            candidates.append(word + suffix)\n    return candidates\n\nprint(mutate(["admin", "root"], ["123", "2024", "!"]))'),
    reto('Write generate_password(length)', 'Generate a password of `length` characters, picking each one at random from lowercase letters and digits, and print it.',
      'import random\nlength = 6\nsymbols = "abcdefghijklmnopqrstuvwxyz0123456789"\n',
      'import random\nlength = 6\nsymbols = "abcdefghijklmnopqrstuvwxyz0123456789"\npassword = ""\nfor i in range(length):\n    password += random.choice(symbols)\nprint(password)',
      ['Use `random.choice(symbols)` inside a loop of `length` turns.', 'Use Check: the length of the fixed letter block decides the result.'],
      { etiqueta: 'Combination: random + loops', requiere: ['for', 'import'], casos: [
        { aleatorios: ['c', '0', 'x', '9', 'z', '1'], salida: 'c0x9z1\n' },
        { aleatorios: ['a', 'a', 'a', 'a', 'a', 'a'], salida: 'aaaaaa\n' }
      ] }),
    reto('Write mutate(words, suffixes)', 'Define `mutate(words, suffixes)` to return a list with every word from `words` followed by every suffix from `suffixes`.',
      'def mutate(words, suffixes):\n    pass',
      'def mutate(words, suffixes):\n    candidates = []\n    for word in words:\n        for suffix in suffixes:\n            candidates.append(word + suffix)\n    return candidates',
      ['Use two nested `for` loops.', 'Add each combination to the list with `.append(...)`.'],
      { requiere: ['def', 'for'], pruebas: [
        { codigo: 'print(mutate(["root"], ["1", "2"]))', salida: "['root1', 'root2']" },
        { codigo: 'print(mutate(["a", "b"], ["!"]))', salida: "['a!', 'b!']" }
      ] }),
    resumen('Generation and wordlists cheat sheet', ['Keep these tricks for generating passwords and candidate lists.'], [
      ['random.choice(sequence)', 'Picks a random element.'],
      ['password += random.choice(s)', 'Builds a string one character at a time.'],
      ['candidates.append(x)', 'Adds a combination to the final list.'],
      ['for a in words: for b in suffixes:', 'Combines every word with every suffix.']
    ])
  ] };

  const temaProject = { nombre: 'Offensive toolkit', frase: 'Combine passwords, Caesar and brute force into a single report.', necesita: 'All of the previous topics.', proyecto: true, pasos: [
    explica('Before the report', 'You are going to bring `is_strong`, `encrypt` and a password comparison together in a single script that prints a small security report.',
      'print("=== Security report ===")'),
    reto('Security report', 'Write a script that, in this order: 1) defines `is_strong` and prints «Strong password» or «Weak password» for `password = "Hunter22"`; 2) defines `encrypt` and decrypts `encrypted_message = "dwwdfn dw gdzq"` with shift 3; 3) loops over a list of candidates and, if one matches `"Hunter22"`, prints `Match: <candidate>`.',
      '# Define is_strong and encrypt, and write the report',
      'def is_strong(password):\n    has_upper = password.lower() != password\n    has_digit = False\n    for c in password:\n        if c.isdigit():\n            has_digit = True\n    return len(password) >= 8 and has_upper and has_digit\n\ndef encrypt(text, shift):\n    result = ""\n    for c in text:\n        if c.isalpha():\n            base = ord("a")\n            if c.isupper():\n                base = ord("A")\n            result += chr((ord(c) - base + shift) % 26 + base)\n        else:\n            result += c\n    return result\n\npassword = "Hunter22"\nif is_strong(password):\n    print("Strong password")\nelse:\n    print("Weak password")\n\nencrypted_message = "dwwdfn dw gdzq"\nprint(encrypt(encrypted_message, -3))\n\ncandidates = ["letmein", "Hunter22", "123456"]\ntarget = "Hunter22"\nfor c in candidates:\n    if c == target:\n        print(f"Match: {c}")\n        break',
      ['Reuse `is_strong` and `encrypt` exactly as you wrote them in the previous topics.', 'The shift used to decrypt is the negative of the one used to encrypt.'],
      { requiere: ['def', 'for', 'if'],
        salidaEsperada: 'Strong password\nattack at dawn\nMatch: Hunter22\n' }),
    resumen('Toolkit cheat sheet', ['The full report at a glance: passwords, Caesar and brute force, one after another.'], [
      ['is_strong(password)', 'Evaluates length, uppercase and digits.'],
      ['encrypt(text, -d)', 'Decrypts by reversing the shift.'],
      ['for c in candidates: if c == target: break', 'Classic brute force with an early exit.']
    ])
  ] };

  const temaLogs = { nombre: 'Hunting in the logs', frase: 'Search a log for who is trying to get in.', necesita: 'Passwords and brute force.', pasos: [
    explica('Split a line', 'Each line of a log holds an IP address, a result and a user. `split()` breaks it apart on the spaces.',
      'line = "10.0.0.9 FAIL root"\nparts = line.split()\nprint(parts[0])\nprint(parts[1])'),
    explica('Keep the failures', 'Go through the lines and look at the second piece of each one. You only care about the attempts that failed.',
      'log = ["10.0.0.9 FAIL root", "10.0.0.4 OK ana", "10.0.0.9 FAIL admin"]\nfor line in log:\n    parts = line.split()\n    if parts[1] == "FAIL":\n        print(parts[0], parts[2])'),
    explica('Count with a dictionary', '`count.get(ip, 0)` gives what you have counted so far for that IP, or 0 the first time it shows up.',
      'ips = ["10.0.0.9", "10.0.0.4", "10.0.0.9"]\ncount = {}\nfor ip in ips:\n    count[ip] = count.get(ip, 0) + 1\nprint(count)'),
    predice('The first time', 'The dictionary is still empty.',
      'count = {}\nprint(count.get("10.0.0.9", 0))',
      ['0', 'None', 'KeyError'], '`get` returns its second value when the key does not exist, so there is no error.',
      { pregunta: 'What will you see in the console?' }),
    reto('Write count_failures(log)', 'Define `count_failures(log)` so it returns a dictionary with how many FAIL lines each IP has.',
      'def count_failures(log):\n    pass',
      'def count_failures(log):\n    count = {}\n    for line in log:\n        parts = line.split()\n        if parts[1] == "FAIL":\n            count[parts[0]] = count.get(parts[0], 0) + 1\n    return count',
      ['Start with an empty dictionary and return it at the end.', 'Split each line with `split()` and add only if the second piece is "FAIL".'],
      { requiere: ['def', 'for', 'if'], pruebas: [
        { codigo: 'print(count_failures(["1.1.1.1 FAIL a", "1.1.1.1 FAIL b", "2.2.2.2 OK c", "3.3.3.3 FAIL d"]))', salida: "{'1.1.1.1': 2, '3.3.3.3': 1}" },
        { codigo: 'print(count_failures(["2.2.2.2 OK c"]))', salida: '{}' }
      ] }),
    reto('Pick who to block', 'Print `Block <ip>` for every IP in `failures` with 3 failures or more.',
      'failures = {"10.0.0.9": 5, "10.0.0.4": 1, "10.0.0.7": 3}\n',
      'failures = {"10.0.0.9": 5, "10.0.0.4": 1, "10.0.0.7": 3}\nfor ip in failures:\n    if failures[ip] >= 3:\n        print(f"Block {ip}")',
      ['Go through the dictionary with `for ip in failures`.', '`failures[ip] >= 3` tells you whether to block it.'],
      { requiere: ['for', 'if'], salidaEsperada: 'Block 10.0.0.9\nBlock 10.0.0.7\n' }),
    resumen('Log hunting cheat sheet', ['This is how a brute-force attack shows up: many failures from the same IP. To stop it, limit attempts and use two-factor login.'], [
      ['line.split()', 'Splits the line on the spaces.'],
      ['count.get(ip, 0) + 1', 'Adds one, starting from zero.'],
      ['for ip in failures', 'Goes through the dictionary keys.'],
      ['if failures[ip] >= 3', 'Keeps the ones over the limit.']
    ])
  ] };

  const TemasPyCiberEn = [temaPasswords, temaCaesar, temaGeneration, temaProject, temaLogs];
  if (typeof module !== 'undefined') module.exports = TemasPyCiberEn;
  else window.CR.TemasPyCiberEn = TemasPyCiberEn;
})();
