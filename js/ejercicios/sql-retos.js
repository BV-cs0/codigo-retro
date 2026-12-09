(function (CR) {
'use strict';
const bd = {
  tablas: {
    juegos: {
      columnas: [
        { nombre: 'id', tipo: 'INTEGER', pk: true },
        { nombre: 'titulo', tipo: 'TEXT' },
        { nombre: 'genero', tipo: 'TEXT' },
        { nombre: 'lanzamiento', tipo: 'INTEGER' },
        { nombre: 'precio', tipo: 'REAL' }
      ],
      filas: [
        [1, 'Pac-Man', 'laberinto', 1980, 5],
        [2, 'Tetris', 'puzle', 1984, 3],
        [3, 'Galaga', 'disparos', 1981, 4.5],
        [4, 'Zelda', 'aventura', 1986, 8],
        [5, 'Lemmings', 'puzle', 1991, 6],
        [6, 'Contra', 'disparos', 1987, 7.5]
      ]
    },
    partidas: {
      columnas: [
        { nombre: 'id', tipo: 'INTEGER', pk: true },
        { nombre: 'juego_id', tipo: 'INTEGER' },
        { nombre: 'jugador', tipo: 'TEXT' },
        { nombre: 'puntos', tipo: 'INTEGER' }
      ],
      filas: [
        [1, 1, 'Ana', 1200],
        [2, 2, 'Leo', 3400],
        [3, 1, 'Leo', 800],
        [4, 3, 'Ana', 2500],
        [5, 2, 'Ana', 4100],
        [6, 5, 'Ivo', 900],
        [7, 4, 'Ivo', 1500]
      ]
    }
  }
};
const juegos = bd.tablas.juegos.filas;
const datos = [
  ['crea', 1, 'Todos los juegos', 'Muestra el título y el precio de todos los juegos.', '',
    'SELECT titulo, precio FROM juegos;',
    { casos: [{ resultado: { columnas: ['titulo', 'precio'], filas: juegos.map(j => [j[1], j[4]]) } }] }],
  ['completa', 1, 'Solo los puzles', 'Completa la condición para mostrar los títulos del género puzle.',
    'SELECT titulo FROM juegos WHERE genero = ___;',
    "SELECT titulo FROM juegos WHERE genero = 'puzle';",
    { requiere: ['where'], casos: [{ resultado: { columnas: ['titulo'], filas: [['Tetris'], ['Lemmings']] } }] }],
  ['arregla', 1, 'Comillas para el texto', 'Corrige la consulta para mostrar los juegos de disparos. Los textos van entre comillas simples.',
    'SELECT titulo FROM juegos WHERE genero = disparos;',
    "SELECT titulo FROM juegos WHERE genero = 'disparos';",
    { casos: [{ resultado: { columnas: ['titulo'], filas: [['Galaga'], ['Contra']] } }] }],
  ['crea', 2, 'Los tres más nuevos', 'Muestra el título de los tres juegos más recientes, del más nuevo al más antiguo.', '',
    'SELECT titulo FROM juegos ORDER BY lanzamiento DESC LIMIT 3;',
    { requiere: ['order', 'limit'], casos: [{ resultado: { columnas: ['titulo'], filas: [['Lemmings'], ['Contra'], ['Zelda']], orden: true } }] }],
  ['crea', 2, 'Entre dos años', 'Usa BETWEEN para mostrar los títulos de los juegos lanzados entre 1981 y 1986, ambos incluidos.', '',
    'SELECT titulo FROM juegos WHERE lanzamiento BETWEEN 1981 AND 1986;',
    { requiere: ['between'], casos: [{ resultado: { columnas: ['titulo'], filas: [['Tetris'], ['Galaga'], ['Zelda']] } }] }],
  ['crea', 2, 'Juegos por género', 'Cuenta los juegos de cada género. Muestra genero y el número con el alias total.', '',
    'SELECT genero, COUNT(*) AS total FROM juegos GROUP BY genero;',
    { requiere: ['group', 'count'], casos: [{ resultado: { columnas: ['genero', 'total'],
      filas: [['laberinto', 1], ['puzle', 2], ['disparos', 2], ['aventura', 1]] } }] }],
  ['crea', 3, 'Partidas con título', 'Une partidas con juegos. Muestra jugador, titulo y puntos de cada partida.', '',
    'SELECT p.jugador, j.titulo, p.puntos FROM partidas p JOIN juegos j ON p.juego_id = j.id;',
    { requiere: ['join'], casos: [{ resultado: { columnas: ['jugador', 'titulo', 'puntos'], filas: [
      ['Ana', 'Pac-Man', 1200], ['Leo', 'Tetris', 3400], ['Leo', 'Pac-Man', 800], ['Ana', 'Galaga', 2500],
      ['Ana', 'Tetris', 4100], ['Ivo', 'Lemmings', 900], ['Ivo', 'Zelda', 1500]] } }] }],
  ['crea', 3, 'Récord de cada jugador', 'Muestra cada jugador y su mayor puntuación con el alias record. Ordena de mayor a menor record.', '',
    'SELECT jugador, MAX(puntos) AS record FROM partidas GROUP BY jugador ORDER BY record DESC;',
    { requiere: ['group', 'order'], casos: [{ resultado: { columnas: ['jugador', 'record'],
      filas: [['Ana', 4100], ['Leo', 3400], ['Ivo', 1500]], orden: true } }] }],
  ['crea', 2, 'Un juego nuevo', 'Añade el juego Doom con id 7, género disparos, lanzado en 1993 y precio 9.', '',
    "INSERT INTO juegos VALUES (7, 'Doom', 'disparos', 1993, 9);",
    { requiere: ['insert'], casos: [{ tablas: { juegos: { filas: [...juegos, [7, 'Doom', 'disparos', 1993, 9]] } } }] }],
  ['crea', 2, 'Rebajas', 'Baja el precio de Zelda a 6.5 sin cambiar los demás juegos.', '',
    "UPDATE juegos SET precio = 6.5 WHERE titulo = 'Zelda';",
    { requiere: ['update', 'where'], casos: [{ tablas: { juegos: { filas: juegos.map(j => j[1] === 'Zelda' ? [...j.slice(0, 4), 6.5] : j) } } }] }]
];
const ejercicios = datos.map(([tipo, dificultad, titulo, texto, codigo, solucion, extra], i) => ({
  ...extra, id: 'sql-' + (i + 1), lenguaje: 'sql', tema: 'sql', tipo, dificultad, titulo,
  enunciado: [texto], codigo, solucion, bd,
  pistas: ['Pulsa Ejecutar con SELECT * FROM juegos; para ver los datos.', 'Revisa los nombres de las columnas y termina con punto y coma.']
}));
if (typeof module !== 'undefined') module.exports = ejercicios;
else (CR.Ejercicios ||= []).push(...ejercicios);
CR.EjerciciosSQL = ejercicios;
})(globalThis.CR = globalThis.CR || {});
