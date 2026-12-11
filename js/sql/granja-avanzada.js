(function (CR) {
  'use strict';
  // SQL avanzado usa la granja del curso básico y añade quién trabaja allí y quién manda a quién.
  const personas = [
    [1, 'Bina', null, 2400], [2, 'Teo', 1, 1900], [3, 'Rita', 1, 2100], [4, 'Gus', 2, 1500],
    [5, 'Lara', 2, 1450], [6, 'Pau', 4, 1200], [7, 'Eli', 5, 1200], [8, 'Noel', 6, 900]
  ];
  const puestos = {
    es: ['dueña', 'capataz', 'veterinaria', 'pastor', 'hortelana', 'ayudante', 'ayudante', 'aprendiz'],
    en: ['owner', 'foreman', 'vet', 'shepherd', 'gardener', 'helper', 'helper', 'apprentice']
  };
  const tablas = {
    es: { nombre: 'trabajadores', columnas: ['id', 'nombre', 'puesto', 'jefe_id', 'sueldo'] },
    en: { nombre: 'workers', columnas: ['id', 'name', 'role', 'boss_id', 'salary'] }
  };
  const tipos = ['INTEGER', 'TEXT', 'TEXT', 'INTEGER', 'REAL'];
  for (const idioma of ['es', 'en']) {
    const { nombre, columnas } = tablas[idioma];
    const extra = {
      columnas: columnas.map((c, i) => ({ nombre: c, tipo: tipos[i], ...(i === 0 ? { pk: true } : {}) })),
      filas: personas.map(([id, quien, jefe, sueldo], i) => [id, quien, puestos[idioma][i], jefe, sueldo])
    };
    const granja = CR.Contenido[idioma].sqlGranja;
    CR.Idioma.registrar(idioma, 'sqlGranjaAvanzada', { tablas: { ...granja.tablas, [nombre]: extra } });
  }
})(globalThis.CR);
