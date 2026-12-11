(function () {
  'use strict';
  // date(), time(), datetime(), julianday(), unixepoch() y strftime() como en SQLite.
  // Por dentro una fecha es un número de milisegundos desde el día juliano 0, como iJD en SQLite.
  const I = CR.sqlInterno;
  const { nulo, real, entero, texto, numero, comoTexto } = I;
  const DIA = 86400000;
  const UNIX = 210866760000000;
  const MAXIMO = 464269060799999;
  const dosCifras = n => String(n).padStart(2, '0');

  function desdePartes(anio, mes, dia, ms) {
    const d = new Date(0);
    d.setUTCFullYear(anio, mes - 1, dia);
    return d.getTime() + UNIX + ms;
  }
  function partes(jd) {
    const d = new Date(jd - UNIX);
    return { anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate(),
      hora: d.getUTCHours(), minuto: d.getUTCMinutes(), ms: d.getUTCSeconds() * 1000 + d.getUTCMilliseconds() };
  }
  // Milisegundos desde medianoche (el día juliano empieza a mediodía).
  const deDia = jd => (((jd + DIA / 2) % DIA) + DIA) % DIA;
  // SQLite deja como máximo tres decimales en los segundos y redondea al milisegundo.
  const milisegundos = (h, mi, se, fraccion) =>
    (h * 60 + mi) * 60000 + Math.round((se + Math.min(0.999, fraccion ? Number('0' + fraccion) : 0)) * 1000);

  // HH:MM[:SS[.fff]] seguido, si acaso, de una zona horaria (Z o ±HH:MM). Devuelve { ms, zona } o null.
  function leerHora(s) {
    const m = s.match(/^(\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?\s*(?:([zZ])|([+-])(\d\d):(\d\d))?\s*$/);
    if (!m) return null;
    const [h, mi, se] = [m[1], m[2], m[3] || '0'].map(Number);
    if (h > 24 || mi > 59 || se > 59) return null;
    let ms = milisegundos(h, mi, se, m[4]);
    if (m[6]) {
      const zh = Number(m[7]), zm = Number(m[8]);
      if (zh > 14 || zm > 59) return null;
      ms -= (m[6] === '-' ? -1 : 1) * (zh * 60 + zm) * 60000;
    }
    return { ms, zona: Boolean(m[5] || m[6]) };
  }
  // Sin modificadores, SQLite repite la hora tal cual: '2026-04-01 24:00' sale con 24:00:00.
  function conLiteral(anio, mes, dia, hora) {
    const jd = desdePartes(anio, mes, dia, hora.ms);
    return hora.ms >= DIA && !hora.zona ? { jd, literal: { anio, mes, dia, ms: hora.ms } } : { jd };
  }
  function leerFecha(s) {
    const m = s.match(/^(-?)(\d{4})-(\d\d)-(\d\d)(.*)$/s);
    if (!m) {
      const hora = leerHora(s);
      return hora && conLiteral(2000, 1, 1, hora);
    }
    const anio = Number(m[2]) * (m[1] ? -1 : 1), mes = Number(m[3]), dia = Number(m[4]);
    if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
    const resto = m[5].replace(/^[\sT]+/, '');
    const hora = resto === '' ? { ms: 0 } : leerHora(resto);
    return hora && conLiteral(anio, mes, dia, hora);
  }
  // El primer argumento: texto con fecha, 'now' o un número de día juliano.
  function inicial(x) {
    if (x.tipo === 'integer' || x.tipo === 'real') return { jd: Math.round(x.valor * DIA), numero: x.valor };
    const s = comoTexto(x);
    if (I.ascii(s) === 'now') return { jd: Date.now() + UNIX };
    const fecha = leerFecha(s);
    if (fecha) return fecha;
    const n = numero(x, true);
    if (n.tipo === 'text') return null;
    return { jd: Math.round(n.valor * DIA), numero: n.valor };
  }
  const UNIDADES = { day: DIA, hour: 3600000, minute: 60000, second: 1000 };
  function sumarMeses(jd, meses) {
    const p = partes(jd);
    const total = p.anio * 12 + (p.mes - 1) + meses;
    const anio = Math.floor(total / 12);
    return desdePartes(anio, total - anio * 12 + 1, p.dia, deDia(jd));
  }
  // '+1 day', '-3 months', '+1.5 days', '+01:30'… Devuelve el nuevo instante o null.
  function desplazar(jd, mod) {
    const m = mod.match(/^([+-]?)(\d+(?:\.\d*)?|\.\d+)\s*(days?|hours?|minutes?|seconds?|months?|years?)?$/i);
    if (!m) return null;
    const signo = m[1] === '-' ? -1 : 1, cantidad = Number(m[2]) * signo;
    const unidad = (m[3] || '').toLowerCase().replace(/s$/, '');
    if (!unidad) return null;
    if (unidad === 'month' || unidad === 'year') {
      const entera = Math.trunc(cantidad);
      const nuevo = sumarMeses(jd, unidad === 'year' ? entera * 12 : entera);
      const fraccion = cantidad - entera;
      return nuevo + Math.round(fraccion * (unidad === 'year' ? 365 : 30) * DIA);
    }
    return jd + Math.round(cantidad * UNIDADES[unidad]);
  }
  function horaRelativa(jd, mod) {
    const m = mod.match(/^([+-]?)(\d\d):(\d\d)(?::(\d\d)(\.\d+)?)?$/);
    if (!m) return null;
    const [h, mi, se] = [m[2], m[3], m[4] || '0'].map(Number);
    if (h > 24 || mi > 59 || se > 59) return null;
    const ms = milisegundos(h, mi, se, m[5]);
    return jd + (m[1] === '-' ? -ms : ms);
  }
  function modificar(estado, original, n) {
    const mod = I.ascii(original);
    const jd = estado.jd;
    if (mod === 'start of day') return jd - deDia(jd);
    if (mod === 'start of month' || mod === 'start of year') {
      const p = partes(jd);
      return desdePartes(p.anio, mod === 'start of year' ? 1 : p.mes, 1, 0);
    }
    const semana = mod.match(/^weekday (.*)$/s);
    if (semana) {
      const objetivo = semana[1].trim() === '' ? NaN : Number(semana[1]);
      if (!(objetivo >= 0 && objetivo < 7) || !Number.isInteger(objetivo)) return null;
      let dia = Math.floor((jd + 129600000) / DIA) % 7;
      if (dia > objetivo) dia -= 7;
      return jd + (objetivo - dia) * DIA;
    }
    if (mod === 'unixepoch' && estado.numero !== undefined && n === 0) return Math.round(estado.numero * 1000) + UNIX;
    if (mod === 'julianday' && estado.numero !== undefined && n === 0) return jd;
    if (mod === 'subsec' || mod === 'subsecond') { estado.subsec = true; return jd; }
    if (mod === 'localtime' || mod === 'utc') I.fallo(mod, null, 'noSoportado', ["'" + mod + "'"]);
    if (/^[+-]?\d\d:/.test(mod)) return horaRelativa(jd, mod);
    return desplazar(jd, mod);
  }
  // Calcula el instante a partir de los argumentos; null si alguno no vale.
  function instante(args) {
    if (args.includes(nulo)) return null;
    const estado = args.length ? inicial(args[0]) : { jd: Date.now() + UNIX };
    if (!estado) return null;
    if (args.length > 1) delete estado.literal;
    for (const [i, x] of args.slice(1).entries()) {
      const jd = modificar(estado, comoTexto(x), i);
      if (jd === null || !Number.isFinite(jd)) return null;
      estado.jd = jd;
    }
    return estado.jd < 0 || estado.jd > MAXIMO ? null : estado;
  }
  function textoFecha(p) {
    const anio = p.anio < 0 ? '-' + String(-p.anio).padStart(4, '0') : String(p.anio).padStart(4, '0');
    return anio + '-' + dosCifras(p.mes) + '-' + dosCifras(p.dia);
  }
  function textoHora(p, subsec) {
    const segundos = subsec ? (p.ms / 1000).toFixed(3).padStart(6, '0') : dosCifras(Math.floor(p.ms / 1000));
    return dosCifras(p.hora) + ':' + dosCifras(p.minuto) + ':' + segundos;
  }
  const segundosUnix = jd => Math.floor(jd / 1000) - UNIX / 1000;
  function diaDelAnio(jd, p) {
    return Math.round((jd - deDia(jd) - desdePartes(p.anio, 1, 1, 0)) / DIA);
  }
  function semanaIso(jd) {
    const jueves = jd - deDia(jd) + (3 - (Math.floor((jd + 43200000) / DIA) % 7)) * DIA;
    const p = partes(jueves);
    return { anio: p.anio, semana: Math.floor(diaDelAnio(jueves, p) / 7) + 1 };
  }
  function campos(estado) {
    const p = partes(estado.jd), l = estado.literal;
    if (!l) return p;
    const fecha = l.dia <= 28 ? { anio: l.anio, mes: l.mes, dia: l.dia } : {};
    return { ...p, ...fecha, hora: Math.floor(l.ms / 3600000), minuto: Math.floor(l.ms / 60000) % 60, ms: l.ms % 60000 };
  }
  function formato(fmt, estado) {
    const jd = estado.jd, p = campos(estado);
    const dia = diaDelAnio(jd, p);
    const lunes = Math.floor((jd + 43200000) / DIA) % 7;
    const domingo = Math.floor((jd + 129600000) / DIA) % 7;
    const hora12 = p.hora % 12 || 12;
    const codigos = {
      d: () => dosCifras(p.dia), e: () => String(p.dia).padStart(2, ' '), f: () => (Math.min(p.ms, 59999) / 1000).toFixed(3).padStart(6, '0'),
      F: () => textoFecha(p), H: () => dosCifras(p.hora), I: () => dosCifras(hora12), j: () => String(dia + 1).padStart(3, '0'),
      J: () => String(Number((jd / DIA).toPrecision(16))), k: () => String(p.hora).padStart(2, ' '), l: () => String(hora12).padStart(2, ' '),
      m: () => dosCifras(p.mes), M: () => dosCifras(p.minuto), p: () => p.hora < 12 ? 'AM' : 'PM', P: () => p.hora < 12 ? 'am' : 'pm',
      R: () => dosCifras(p.hora) + ':' + dosCifras(p.minuto), s: () => String(segundosUnix(jd)), S: () => dosCifras(Math.floor(p.ms / 1000)),
      T: () => textoHora(p, false), u: () => String(lunes + 1), w: () => String(domingo),
      U: () => dosCifras(Math.floor((dia + 7 - domingo) / 7)), W: () => dosCifras(Math.floor((dia + 7 - lunes) / 7)),
      V: () => dosCifras(semanaIso(jd).semana), G: () => String(semanaIso(jd).anio).padStart(4, '0'),
      g: () => dosCifras(semanaIso(jd).anio % 100), Y: () => textoFecha(p).slice(0, -6), '%': () => '%'
    };
    let salida = '';
    for (let i = 0; i < fmt.length; i++) {
      if (fmt[i] !== '%') { salida += fmt[i]; continue; }
      const codigo = codigos[fmt[++i]];
      if (!codigo) return null;
      salida += codigo();
    }
    return salida;
  }
  function fecha(n, contexto) {
    const xs = n.args.map(a => I.evaluar(a, contexto));
    const formatoTexto = n.nombre === 'STRFTIME' ? xs.shift() : null;
    if (formatoTexto === nulo) return nulo;
    const estado = instante(xs);
    if (!estado) return nulo;
    const p = campos(estado);
    switch (n.nombre) {
      case 'DATE': return texto(textoFecha(p));
      case 'TIME': return texto(textoHora(p, estado.subsec));
      case 'DATETIME': return texto(textoFecha(p) + ' ' + textoHora(p, estado.subsec));
      case 'JULIANDAY': return real(estado.jd / DIA);
      case 'UNIXEPOCH': return estado.subsec ? real((estado.jd - UNIX) / 1000) : entero(segundosUnix(estado.jd));
      default: {
        const salida = formato(comoTexto(formatoTexto), estado);
        return salida === null ? nulo : texto(salida);
      }
    }
  }
  I.fecha = fecha;
})();
