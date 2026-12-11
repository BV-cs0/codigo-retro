(function (CR) {
'use strict';
// Consola de PowerShell para los retos de Windows (categoría G). Usa el Windows simulado de js/ps y
// ofrece a la página lo mismo que la terminal de Bash: ejecutar, prompt, historial, entrega y Tab.
const PS = CR.PS;
const LIMPIAR = /^\s*(cls|clear|clear-host)\s*$/i;
const ENTREGA = /^\s*(enviar|submit)(?:\s+(\S+))?\s*$/i;

function nombres() {
  return [...PS.Comandos.cmdlets().map(d => d.nombre), ...PS.Comandos.alias().map(a => a.alias)];
}
// Tab completa el nombre de la orden (la primera palabra) o un archivo de la carpeta que se escribe.
function sugerir(s, linea, cursor) {
  const antes = linea.slice(0, cursor);
  const inicio = Math.max(antes.lastIndexOf(' '), antes.lastIndexOf('|')) + 1;
  const texto = antes.slice(inicio);
  const primera = !antes.slice(0, inicio).replace(/.*\|/, '').trim();
  let lista = [];
  if (primera && !/[\\:]/.test(texto)) {
    lista = nombres().filter(n => n.toLowerCase().startsWith(texto.toLowerCase()));
  } else {
    const corte = texto.lastIndexOf('\\') + 1;
    const prefijo = texto.slice(0, corte), parcial = texto.slice(corte).toLowerCase();
    const carpeta = PS.Disco.resolver(prefijo || '.', s.cwd, s.eq.casa);
    // Las carpetas terminan en \ para poder seguir escribiendo dentro.
    lista = s.fs.hijos(carpeta).filter(r => PS.Disco.nombre(r).toLowerCase().startsWith(parcial))
      .map(r => prefijo + PS.Disco.nombre(r) + (s.fs.obtener(r).tipo === 'carpeta' ? '\\' : ''));
  }
  lista = [...new Set(lista)].sort((a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' }));
  if (!lista.length) return { lista };
  let comun = lista[0];
  for (const item of lista) while (!item.toLowerCase().startsWith(comun.toLowerCase())) comun = comun.slice(0, -1);
  if (comun.length < texto.length) comun = texto;
  if (lista.length === 1) {
    const [unico] = lista;
    // Las rutas con espacios van entre comillas, como en la consola de verdad.
    comun = /\s/.test(unico) ? "'" + unico + "'" : unico;
    if (!unico.endsWith('\\')) comun += ' ';
  }
  return { lista, nuevo: antes.slice(0, inicio) + comun + linea.slice(cursor), cursor: inicio + comun.length };
}

function sesionWindows(reto, idioma) {
  const s = new PS.Interprete.Sesion({ ...(reto.equipo || {}), idioma });
  const sesion = {
    reto, idioma, windows: true, historial: [], entrega: { correcta: false }, pendiente: false, columnas: 80,
    get cwd() { return s.cwd; },
    prompt: () => s.prompt.trimEnd(),
    cancelar() {},
    sugerir: (linea, cursor) => sugerir(s, linea, cursor),
    ejecutar(linea) {
      if (linea.trim()) sesion.historial.push(linea);
      if (LIMPIAR.test(linea)) return { eventos: [{ estilo: 'limpiar' }], salida: '', error: '', codigo: 0 };
      const envio = linea.match(ENTREGA);
      if (envio) {
        const { ok, mensaje } = CR.Shell.entregarBandera(sesion, envio[2] ?? null);
        const evento = { texto: mensaje + '\n', estilo: ok ? '' : 'error' };
        return { eventos: [evento], salida: ok ? evento.texto : '', error: ok ? '' : evento.texto, codigo: ok ? 0 : 1 };
      }
      const antes = { eventos: s.resultado.eventos.length, salida: s.resultado.salida.length, error: s.resultado.error.length };
      s.pasos = 0;
      try { PS.Interprete.correrEn(s, linea); } catch (e) {
        // Read-Host y lo que la consola no sabe hacer no deben romper la página.
        s.escribirError(String(e?.message ?? e) + '\n');
      }
      const eventos = s.resultado.eventos.slice(antes.eventos).filter(e => e.estilo !== 'eco');
      const error = s.resultado.error.slice(antes.error);
      return { eventos, salida: s.resultado.salida.slice(antes.salida), error, codigo: error ? 1 : 0 };
    }
  };
  return sesion;
}
CR.Atalaya.sesionWindows = sesionWindows;
})(globalThis.CR);
