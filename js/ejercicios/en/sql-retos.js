(function (CR) {
'use strict';
const bd = {
  tablas: {
    games: {
      columnas: [
        { nombre: 'id', tipo: 'INTEGER', pk: true },
        { nombre: 'title', tipo: 'TEXT' },
        { nombre: 'genre', tipo: 'TEXT' },
        { nombre: 'released', tipo: 'INTEGER' },
        { nombre: 'price', tipo: 'REAL' }
      ],
      filas: [
        [1, 'Pac-Man', 'maze', 1980, 5],
        [2, 'Tetris', 'puzzle', 1984, 3],
        [3, 'Galaga', 'shooter', 1981, 4.5],
        [4, 'Zelda', 'adventure', 1986, 8],
        [5, 'Lemmings', 'puzzle', 1991, 6],
        [6, 'Contra', 'shooter', 1987, 7.5]
      ]
    },
    plays: {
      columnas: [
        { nombre: 'id', tipo: 'INTEGER', pk: true },
        { nombre: 'game_id', tipo: 'INTEGER' },
        { nombre: 'player', tipo: 'TEXT' },
        { nombre: 'score', tipo: 'INTEGER' }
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
const games = bd.tablas.games.filas;
const datos = [
  ['crea', 1, 'Every game', 'Show the title and price of every game.', '',
    'SELECT title, price FROM games;',
    { casos: [{ resultado: { columnas: ['title', 'price'], filas: games.map(g => [g[1], g[4]]) } }] }],
  ['completa', 1, 'Puzzles only', 'Fill in the condition to show the titles in the puzzle genre.',
    'SELECT title FROM games WHERE genre = ___;',
    "SELECT title FROM games WHERE genre = 'puzzle';",
    { requiere: ['where'], casos: [{ resultado: { columnas: ['title'], filas: [['Tetris'], ['Lemmings']] } }] }],
  ['arregla', 1, 'Quotes around text', 'Fix the query to show the shooter games. Text goes inside single quotes.',
    'SELECT title FROM games WHERE genre = shooter;',
    "SELECT title FROM games WHERE genre = 'shooter';",
    { casos: [{ resultado: { columnas: ['title'], filas: [['Galaga'], ['Contra']] } }] }],
  ['crea', 2, 'The three newest', 'Show the titles of the three most recent games, from newest to oldest.', '',
    'SELECT title FROM games ORDER BY released DESC LIMIT 3;',
    { requiere: ['order', 'limit'], casos: [{ resultado: { columnas: ['title'], filas: [['Lemmings'], ['Contra'], ['Zelda']], orden: true } }] }],
  ['crea', 2, 'Between two years', 'Use BETWEEN to show the titles of games released from 1981 to 1986, both included.', '',
    'SELECT title FROM games WHERE released BETWEEN 1981 AND 1986;',
    { requiere: ['between'], casos: [{ resultado: { columnas: ['title'], filas: [['Tetris'], ['Galaga'], ['Zelda']] } }] }],
  ['crea', 2, 'Games by genre', 'Count the games in each genre. Show genre and the count with the alias total.', '',
    'SELECT genre, COUNT(*) AS total FROM games GROUP BY genre;',
    { requiere: ['group', 'count'], casos: [{ resultado: { columnas: ['genre', 'total'],
      filas: [['maze', 1], ['puzzle', 2], ['shooter', 2], ['adventure', 1]] } }] }],
  ['crea', 3, 'Plays with titles', 'Join plays with games. Show player, title, and score for each play.', '',
    'SELECT p.player, g.title, p.score FROM plays p JOIN games g ON p.game_id = g.id;',
    { requiere: ['join'], casos: [{ resultado: { columnas: ['player', 'title', 'score'], filas: [
      ['Ana', 'Pac-Man', 1200], ['Leo', 'Tetris', 3400], ['Leo', 'Pac-Man', 800], ['Ana', 'Galaga', 2500],
      ['Ana', 'Tetris', 4100], ['Ivo', 'Lemmings', 900], ['Ivo', 'Zelda', 1500]] } }] }],
  ['crea', 3, 'Best score per player', 'Show each player and their highest score with the alias record. Sort from highest to lowest record.', '',
    'SELECT player, MAX(score) AS record FROM plays GROUP BY player ORDER BY record DESC;',
    { requiere: ['group', 'order'], casos: [{ resultado: { columnas: ['player', 'record'],
      filas: [['Ana', 4100], ['Leo', 3400], ['Ivo', 1500]], orden: true } }] }],
  ['crea', 2, 'A new game', 'Add the game Doom with id 7, genre shooter, released in 1993, and price 9.', '',
    "INSERT INTO games VALUES (7, 'Doom', 'shooter', 1993, 9);",
    { requiere: ['insert'], casos: [{ tablas: { games: { filas: [...games, [7, 'Doom', 'shooter', 1993, 9]] } } }] }],
  ['crea', 2, 'On sale', 'Lower the price of Zelda to 6.5 without changing the other games.', '',
    "UPDATE games SET price = 6.5 WHERE title = 'Zelda';",
    { requiere: ['update', 'where'], casos: [{ tablas: { games: { filas: games.map(g => g[1] === 'Zelda' ? [...g.slice(0, 4), 6.5] : g) } } }] }]
];
const ejercicios = datos.map(([tipo, dificultad, titulo, texto, codigo, solucion, extra], i) => ({
  ...extra, id: 'sql-' + (i + 1), lenguaje: 'sql', tema: 'sql', tipo, dificultad, titulo,
  enunciado: [texto], codigo, solucion, bd,
  pistas: ['Click Run with SELECT * FROM games; to see the data.', 'Check the column names and end with a semicolon.']
}));
if (typeof module !== 'undefined') module.exports = ejercicios;
else (CR.EjerciciosEn ||= []).push(...ejercicios);
})(globalThis.CR = globalThis.CR || {});
