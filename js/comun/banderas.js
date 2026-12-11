// Banderas de los cursos de ciberseguridad: al terminar un curso, su pantalla final enseña una
// bandera que se entrega en «Logros y perfil». Las capturadas se guardan aparte, en 'cr-banderas',
// así la copia del menú también las lleva.
(function (CR) {
  'use strict';
  const CLAVE = 'cr-banderas';
  // id del curso (el de CR.Perfil.CURSOS) → bandera. Iguales en los dos idiomas.
  const BANDERAS = {
    ciberinicio: 'FLAG{primeros_pasos_4e1a9c07b2d3}',
    ciberbash: 'FLAG{bash_ofensivo_7c2f81e0d94a}',
    pyciber: 'FLAG{python_ofensivo_b83d06a1e57f}',
    ciberred: 'FLAG{red_ofensiva_0a9e5c3f71b8}',
    ciberweb: 'FLAG{web_ofensivo_d61b2e98c40f}',
    cibersoc: 'FLAG{defensa_soc_5f07a4c2e19d}'
  };
  const CURSOS = Object.keys(BANDERAS);

  function leer(almacen) {
    try {
      const lista = JSON.parse(almacen.getItem(CLAVE) || '[]');
      return new Set(Array.isArray(lista) ? lista.filter(id => CURSOS.includes(id)) : []);
    } catch { return new Set(); }
  }
  // El curso al que pertenece una bandera, o null. Admite espacios alrededor y la palabra en minúsculas.
  function curso(texto) {
    const limpia = String(texto ?? '').trim().replace(/^flag\{/i, 'FLAG{');
    return CURSOS.find(id => BANDERAS[id] === limpia) ?? null;
  }
  // Devuelve { curso, nueva } si la bandera es buena; null si no lo es.
  function capturar(texto, almacen = globalThis.localStorage) {
    const id = curso(texto);
    if (!id) return null;
    const capturadas = leer(almacen);
    const nueva = !capturadas.has(id);
    if (nueva) {
      try { almacen.setItem(CLAVE, JSON.stringify([...capturadas, id])); } catch {}
    }
    return { curso: id, nueva };
  }
  const capturadas = (almacen = globalThis.localStorage) => leer(almacen);

  // En la pantalla final de un curso: la bandera, solo si el curso está completo.
  function mostrar(id, completo, documento = globalThis.document) {
    const ancla = documento.getElementById('progreso-final');
    if (!ancla) return;
    let caja = documento.getElementById('bandera-final');
    if (!caja) {
      caja = documento.createElement('p');
      caja.id = 'bandera-final';
      caja.className = 'bandera-final';
      ancla.after(caja);
    }
    caja.hidden = !completo;
    if (!completo) return;
    const codigo = documento.createElement('code');
    codigo.textContent = BANDERAS[id];
    const enlace = documento.createElement('a');
    enlace.href = CR.Idioma?.actual() === 'en' ? 'perfil.html?lang=en' : 'perfil.html';
    enlace.textContent = CR.t('banderas.entregala');
    caja.replaceChildren(CR.t('banderas.tu_bandera') + ' ', codigo, ' ', enlace);
  }

  CR.Banderas = { CURSOS, curso, capturar, capturadas, mostrar };
  if (typeof module !== 'undefined') module.exports = CR.Banderas;
})(globalThis.CR ||= {});
