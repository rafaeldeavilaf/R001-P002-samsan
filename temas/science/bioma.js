/* ============================================================
   SAMSAN — BIOMA DE SCIENCE (minimo, sin arte)
   Solo existe para que tools/build.py arme los bocetos de Science
   (exige temas/<materia>/bioma.js). No dibuja nada: los bocetos
   grises usan cajas y colores planos. El arte del bioma de Science
   llega solo si un boceto pasa la prueba de Rafael
   (docs/temas/science-y2-body-parts.md, seccion 6).
   ============================================================ */
(function (BIOMAS) {
  'use strict';
  BIOMAS.science = {
    nombre: 'Science',
    arte: false,
    cargar: function () { return Promise.resolve(); }
  };
})(window.SAMSAN_BIOMAS = window.SAMSAN_BIOMAS || {});
