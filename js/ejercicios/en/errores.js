(function (CR) {
'use strict';
const ejercicios = [
  {
    "id": "errores-1",
    "tema": "errores",
    "tipo": "disena",
    "dificultad": 1,
    "titulo": "Safe division",
    "enunciado": [
      "Design safe_divide(a, b). Use try and return a / b, or None if b is zero."
    ],
    "codigo": "",
    "solucion": "def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None",
    "pruebas": [
      {
        "llamada": "safe_divide(8, 2)",
        "salida": "4.0",
        "codigo": "print(safe_divide(8, 2))",
        "tipo": "float"
      },
      {
        "llamada": "safe_divide(1, 0)",
        "salida": "None",
        "codigo": "print(safe_divide(1, 0))",
        "tipo": "NoneType"
      },
      {
        "llamada": "safe_divide(0, 4)",
        "salida": "0.0",
        "codigo": "print(safe_divide(0, 4))",
        "tipo": "float"
      },
      {
        "llamada": "safe_divide(3, -2)",
        "salida": "-1.5",
        "codigo": "print(safe_divide(3, -2))",
        "tipo": "float"
      }
    ],
    "pistas": [
      "Put the division inside try.",
      "Catch ZeroDivisionError."
    ],
    "requiere": [
      "try"
    ],
    "ejemplo": "safe_divide(1, 0) → None"
  },
  {
    "id": "errores-2",
    "tema": "errores",
    "tipo": "disena",
    "dificultad": 2,
    "titulo": "A valid age",
    "enunciado": [
      "Design read_age(text). Return the integer in text. If it is negative, raise ValueError(\"Negative age\"). Let int reject invalid text."
    ],
    "codigo": "",
    "solucion": "def read_age(text):\n    age = int(text)\n    if age < 0:\n        raise ValueError(\"Negative age\")\n    return age",
    "pruebas": [
      {
        "llamada": "read_age(\"25\")",
        "salida": "25",
        "codigo": "print(read_age(\"25\"))",
        "tipo": "int"
      },
      {
        "llamada": "read_age(\"0\")",
        "salida": "0",
        "codigo": "print(read_age(\"0\"))",
        "tipo": "int"
      },
      {
        "llamada": "read_age(\" 7 \")",
        "salida": "7",
        "codigo": "print(read_age(\" 7 \"))",
        "tipo": "int"
      },
      {
        "llamada": "read_age(\"-1\")",
        "salida": "Negative age",
        "codigo": "try:\n    read_age(\"-1\")\nexcept ValueError as e:\n    print(str(e))\nelse:\n    print(\"ValueError was not raised\")"
      },
      {
        "llamada": "read_age(\"no\")",
        "salida": "invalid literal for int() with base 10: 'no'",
        "codigo": "try:\n    read_age(\"no\")\nexcept ValueError as e:\n    print(str(e))\nelse:\n    print(\"ValueError was not raised\")"
      }
    ],
    "pistas": [
      "Convert the text before you compare.",
      "Use raise with the exact message."
    ],
    "ejemplo": "read_age(\"-1\") → ValueError(\"Negative age\")"
  },
  {
    "id": "errores-3",
    "tema": "errores",
    "tipo": "arregla",
    "dificultad": 2,
    "titulo": "An except that catches too much",
    "enunciado": [
      "Fix the variable name and catch only ValueError. Print the integer or Invalid amount. Keep the first line."
    ],
    "codigo": "amount = \"12\"\ntry:\n    print(int(amoun))\nexcept:\n    print(\"Invalid amount\")",
    "solucion": "amount = \"12\"\ntry:\n    print(int(amount))\nexcept ValueError:\n    print(\"Invalid amount\")",
    "salidaEsperada": "12",
    "datos": [
      {
        "linea": "amount = \"error\"",
        "salida": "Invalid amount"
      }
    ],
    "pistas": [
      "Check the name you pass to int.",
      "int raises ValueError when the text is invalid."
    ],
    "requiere": [
      "except-ValueError"
    ],
    "prohibe": [
      "except-general"
    ],
    "ejemplo": "\"12\" → 12. \"error\" → Invalid amount"
  },
  {
    "id": "errores-4",
    "tema": "errores",
    "tipo": "crea",
    "dificultad": 2,
    "titulo": "Add the valid numbers",
    "enunciado": [
      "Convert each item in strings to an integer and add the valid ones. Use try and skip items that raise ValueError. Keep the first line."
    ],
    "codigo": "strings = [\"4\", \"error\", \"-2\", \"7\"]",
    "solucion": "strings = [\"4\", \"error\", \"-2\", \"7\"]\ntotal = 0\nfor text in strings:\n    try:\n        total += int(text)\n    except ValueError:\n        pass\nprint(total)",
    "salidaEsperada": "9",
    "datos": [
      {
        "linea": "strings = [\"bad\", \"1.5\", \"\"]",
        "salida": "0"
      },
      {
        "linea": "strings = []",
        "salida": "0"
      }
    ],
    "pistas": [
      "Try to convert one item each time through the loop.",
      "If int fails, continue with the next string."
    ],
    "requiere": [
      "try"
    ],
    "ejemplo": "[\"4\", \"error\", \"-2\", \"7\"] → 9"
  },
  {
    "id": "errores-5",
    "tema": "errores",
    "tipo": "disena",
    "dificultad": 1,
    "titulo": "Safe square root",
    "enunciado": [
      "Design safe_sqrt(n). If n is negative, raise ValueError(\"Negative number\"). Otherwise, return its square root."
    ],
    "codigo": "",
    "solucion": "import math\ndef safe_sqrt(n):\n    if n < 0:\n        raise ValueError(\"Negative number\")\n    return math.sqrt(n)",
    "pruebas": [
      {
        "llamada": "safe_sqrt(9)",
        "salida": "3.0",
        "codigo": "print(safe_sqrt(9))",
        "tipo": "float"
      },
      {
        "llamada": "safe_sqrt(0)",
        "salida": "0.0",
        "codigo": "print(safe_sqrt(0))",
        "tipo": "float"
      },
      {
        "llamada": "safe_sqrt(-4)",
        "salida": "Negative number",
        "codigo": "try:\n    safe_sqrt(-4)\nexcept ValueError as e:\n    print(str(e))\nelse:\n    print(\"ValueError was not raised\")"
      }
    ],
    "pistas": [
      "Check the sign before computing the root.",
      "Use raise with the exact message."
    ],
    "ejemplo": "safe_sqrt(-4) → ValueError(\"Negative number\")"
  },
  {
    "id": "errores-6",
    "tema": "errores",
    "tipo": "crea",
    "dificultad": 2,
    "titulo": "Grades within range",
    "enunciado": [
      "Convert each text in grades to float and add only the ones from 0 to 10 inclusive, skipping the ones that fail with ValueError. Keep the first line."
    ],
    "codigo": "grades = [\"8\", \"12\", \"bad\", \"5.5\"]",
    "solucion": "grades = [\"8\", \"12\", \"bad\", \"5.5\"]\ntotal = 0\nfor text in grades:\n    try:\n        value = float(text)\n    except ValueError:\n        continue\n    if 0 <= value <= 10:\n        total += value\nprint(total)",
    "salidaEsperada": "13.5",
    "requiere": [
      "try"
    ],
    "datos": [
      {
        "linea": "grades = [\"20\", \"-1\", \"3\"]",
        "salida": "3.0"
      }
    ],
    "pistas": [
      "Use try around the conversion.",
      "Check the range before adding."
    ],
    "ejemplo": "[\"8\", \"12\", \"bad\", \"5.5\"] → 13.5"
  }
];
if (typeof module !== 'undefined') module.exports = ejercicios;
else (CR.EjerciciosEn ||= []).push(...ejercicios);
})(globalThis.CR ||= {});
