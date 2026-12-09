(function () {
  'use strict';
  const P = typeof module !== 'undefined' ? require('../comun/progreso') : window.CR.Progreso;
  const Idioma = typeof module !== 'undefined' ? require('../comun/idioma').Idioma : window.CR.Idioma;
  const Temas = typeof module !== 'undefined' ? require('./pyciber-temas') : window.CR.TemasPyCiber;
  const demo = 'pyciber';
  const borrador = Idioma.actual() === 'en' ? 'pyciber-en' : 'pyciber';
  const id = (tema, paso) => tema + '-' + paso;
  const pasos = Temas.map(t => t.pasos.length);
  const ProgresoPyCiber = {
    completo: (tema, paso) => P.estrellas(demo, id(tema, paso)) > 0,
    completar: (tema, paso) => P.guardarEstrellas(demo, id(tema, paso), 1),
    codigo: (tema, paso) => P.codigo(borrador, id(tema, paso)),
    guardarCodigo: (tema, paso, codigo) => P.guardarCodigo(borrador, id(tema, paso), codigo),
    aprobado: (tema, paso) => P.codigo(borrador, 'aprobado-' + id(tema, paso)),
    guardarAprobado: (tema, paso, codigo) => P.guardarCodigo(borrador, 'aprobado-' + id(tema, paso), codigo),
    inicio: (tema, paso) => P.codigo(borrador, 'inicio-' + id(tema, paso)),
    guardarInicio: (tema, paso, codigo) => P.guardarCodigo(borrador, 'inicio-' + id(tema, paso), codigo),
    cantidad: pasos.reduce((total, n) => total + n, 0),
    visitar: (tema, paso) => P.guardarCodigo(demo, 'ultimo', id(tema, paso)),
    ultimo: () => (P.codigo(demo, 'ultimo') || '0-0').split('-').map(Number),
    total() {
      let n = 0;
      for (const [tema, cantidad] of pasos.entries()) {
        for (let paso = 0; paso < cantidad; paso++) n += Number(this.completo(tema, paso));
      }
      return n;
    }
  };
  if (typeof module !== 'undefined') module.exports = ProgresoPyCiber;
  else window.CR.ProgresoPyCiber = ProgresoPyCiber;
})();
