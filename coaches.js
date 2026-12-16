/* Página personal de coaches (docs/COACHES.md). Pinta lo que regresan coachEntrar y coachSemana.
   Reglas (guarda un pase): solo textContent y createElement, nunca HTML; del almacenamiento solo toca su propia
   llave, hera_coach_pase. Los nombres de las alumnas no se guardan en el teléfono. En *.localhost habla con el servidor local. */
(function () {
  'use strict';
  var LLAVE = 'hera_coach_pase', $ = function (id) { return document.getElementById(id); };
  var pase = null, semana = null, turno = 0, leida = 0, abiertas = {}, marcas = {};
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var ERRORES = { correo: 'Revisa tu correo.', pin: 'Tu PIN son 6 números.', verificacion: 'El correo o el PIN no coinciden.',
    agotado: 'Fueron muchos intentos por hoy. Pide ayuda en recepción.', demasiadas: 'Fueron muchos intentos. Espera 15 minutos.' };
  var SIN_RED = 'No pudimos cargar tus clases. Revisa tu internet e intenta otra vez.';

  function guardar(v) { pase = v; try { if (v) localStorage.setItem(LLAVE, v); else localStorage.removeItem(LLAVE); } catch (_) {} }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = String(txt); return e; }
  function vaciar(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function fecha(y) { return new Date(y + 'T12:00:00Z'); }
  function hora(h) { var n = +h.slice(0, 2); return (n % 12 || 12) + h.slice(2); }
  function ampm(h) { return +h.slice(0, 2) < 12 ? 'a. m.' : 'p. m.'; }
  function may(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function diaDe(y, hoy) { var d = fecha(y), dif = Math.round((d - fecha(hoy)) / 864e5); return dif === 0 ? 'hoy' : dif === 1 ? 'mañana' : DIAS[d.getUTCDay()] + ' ' + d.getUTCDate(); }

  function pedir(accion, datos) {
    var url = /\.?localhost$/.test(location.hostname) ? '/api' : 'https://www.herazenter.com/_functions/checkinApi';
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 25000);
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ accion: accion }, datos)), signal: c.signal })
      .then(function (r) { return r.json(); }).finally(function () { clearTimeout(t); });
  }

  function flechita() {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', 'm5 9 7 7 7-7'); s.appendChild(p); return s;
  }
  // Los mismos símbolos del Mostrador. Llegan después que los nombres: se ponen en su lugar, sin volver a pintar la lista.
  var ICONOS = { primera: ['🌱', 'Primera clase o clase de prueba'], regreso: ['👋', 'Regresa después de varias semanas'], cumple: ['🎂', 'Hoy es su cumpleaños'] };
  function simbolo(caja, icono, nombre, txt) {
    var s = el('span', 'sim'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', nombre); s.title = nombre;
    s.appendChild(icono === 'laurel' ? el('span', 'laurel') : document.createTextNode(icono)); if (txt) s.appendChild(el('small', '', txt)); caja.appendChild(s);
  }
  function simbolos(caja, lista) {
    vaciar(caja);
    (lista || []).forEach(function (m) {
      var p = String(m).split(':');
      if (p[0] === 'miembro') simbolo(caja, 'laurel', 'Miembro');
      else if (p[0] === 'market') simbolo(caja, '🎟️', 'Viene por ' + p[1], p[1]);
      else if (p[0] === 'hito') simbolo(caja, '⭐', 'Hoy es su clase número ' + p[1], p[1]);
      else if (Object.prototype.hasOwnProperty.call(ICONOS, p[0])) simbolo(caja, ICONOS[p[0]][0], ICONOS[p[0]][1]);
    });
  }
  function pedirMarcas(mio, desde, vuelta) {
    pedir('coachMarcas', { pase: pase, desde: desde }).then(function (d) {
      if (mio !== turno || !d.ok) return;
      for (var k in d.marcas) if (Object.prototype.hasOwnProperty.call(d.marcas, k)) marcas[k] = d.marcas[k];
      document.querySelectorAll('[data-k]').forEach(function (n) { simbolos(n, marcas[n.getAttribute('data-k')]); });
      if (d.faltan && vuelta < 4) pedirMarcas(mio, desde, vuelta + 1);
    }).catch(function () {});   // sin símbolos la lista sirve igual
  }
  function alumnas(c) {
    var caja = el('div');
    if (!c.alumnas.length) caja.appendChild(el('p', 'vacia', c.paso ? 'Nadie se registró.' : 'Todavía no hay nadie registrado.'));
    else {
      var ul = el('ul');
      c.alumnas.forEach(function (a) {
        var li = el('li'), n = el('span', 'quien', a.nombre + (a.lugares > 1 ? ' · ' + a.lugares + ' lugares' : '')), s = el('span', 'sims');
        if (a.market) simbolo(s, '🎟️', 'Viene por ' + a.nombre); else if (a.k) { s.setAttribute('data-k', a.k); simbolos(s, marcas[a.k]); }
        n.appendChild(s); li.appendChild(n);
        if (a.estado !== 'reservada') li.appendChild(el('i', a.estado === 'llegó' ? 'si' : 'no', a.estado));
        ul.appendChild(li);
      });
      caja.appendChild(ul);
    }
    if (c.espera > 0 && !c.paso) caja.appendChild(el('p', 'esp', c.espera + ' en lista de espera'));
    return caja;
  }
  var conCupo = function (c) { return c.cupo != null ? c.van + '/' + c.cupo : String(c.van); };
  var lugares = function (c) { return c.cupo != null ? 'van ' + c.van + ' de ' + c.cupo + ' lugares' : 'van ' + c.van; };

  function pintarProta(d) {
    var p = $('prota'), c = d.clases.filter(function (x) { return !x.paso; })[0];
    vaciar(p); p.hidden = !c; if (p.hidden) return;
    var ya = c.dia + 'T' + c.hora <= d.ahora;
    p.appendChild(el('p', 'kicker', ya ? 'En este momento' : 'Tu siguiente clase'));
    var fila = el('div', 'fila'), izq = el('div'), h = el('h2', '', c.disciplina + ' ');
    if (c.estilo) h.appendChild(el('em', '', c.estilo.toLowerCase()));
    izq.appendChild(h); izq.appendChild(el('p', 'cuando', may(diaDe(c.dia, d.hoy)) + ', ' + hora(c.hora) + ' ' + ampm(c.hora)));
    var n = el('p', 'cifra', c.van); if (c.cupo != null) n.appendChild(el('small', '', '/' + c.cupo)); n.setAttribute('aria-label', lugares(c)); n.setAttribute('role', 'img');
    fila.appendChild(izq); fila.appendChild(n); p.appendChild(fila); p.appendChild(alumnas(c));
  }
  function tarjeta(c) {
    var k = c.dia + c.hora, d = el('details', 'clase' + (c.paso ? ' paso' : '')), s = el('summary'), t = el('time', '', hora(c.hora)), m = el('div');
    d.setAttribute('data-d', c.disciplina); d.open = !!abiertas[k];
    d.addEventListener('toggle', function () { abiertas[k] = d.open; });
    t.appendChild(el('small', '', ampm(c.hora))); m.appendChild(el('strong', '', c.disciplina)); if (c.estilo) m.appendChild(el('span', '', c.estilo));
    var v = el('span', 'van' + (c.cupo != null && c.van >= c.cupo && !c.paso ? ' ll' : ''), conCupo(c)); v.setAttribute('role', 'img'); v.setAttribute('aria-label', lugares(c));
    s.appendChild(t); s.appendChild(m); s.appendChild(v); s.appendChild(flechita());
    var cu = alumnas(c); cu.className = 'cuerpo'; d.appendChild(s); d.appendChild(cu); return d;
  }
  function pintar(d) {
    $('nombre').textContent = d.nombre;
    if (d.desde <= d.hoy && d.hoy <= d.hasta) pintarProta(d);
    var r = $('rango'), a = fecha(d.desde), b = fecha(d.hasta), lu = d.clases.length; vaciar(r);
    r.appendChild(el('b', '', a.getUTCDate())); r.appendChild(document.createTextNode(a.getUTCMonth() === b.getUTCMonth() ? ' al ' : ' de ' + MESES[a.getUTCMonth()] + ' al '));
    r.appendChild(el('b', '', b.getUTCDate())); r.appendChild(document.createTextNode(' de ' + MESES[b.getUTCMonth()]));
    r.appendChild(el('small', '', lu === 1 ? '1 clase' : lu + ' clases'));
    $('antes').disabled = !d.antes; $('despues').disabled = !d.despues;
    var L = $('lista'); vaciar(L);
    if (!lu) L.appendChild(el('p', 'nota', 'No tienes clases esta semana.'));
    // Lo que sigue va primero; lo que ya pasó se guarda abajo. En una semana toda pasada, van a la vista.
    var ya = d.clases.filter(function (c) { return c.paso; }), sigue = d.clases.filter(function (c) { return !c.paso; });
    if (!sigue.length) return dias(L, ya, d);
    dias(L, sigue, d);
    if (ya.length) {
      var p = el('details', 'pasadas'), s = el('summary', '', 'Ya pasaron'), q = el('div', 'grupo');
      s.appendChild(el('small', '', ya.length === 1 ? '1 clase' : ya.length + ' clases')); s.appendChild(flechita());
      p.open = !!abiertas.ya; p.addEventListener('toggle', function () { abiertas.ya = p.open; });
      p.appendChild(s); p.appendChild(q); dias(q, ya, d); L.appendChild(p);
    }
  }
  function dias(caja, clases, d) {
    var dia = null, rej = null;
    clases.forEach(function (c) {
      if (c.dia !== dia) {
        dia = c.dia; var s = el('section', 'dia' + (dia === d.hoy ? ' hoy' : '')); rej = el('div', 'rej');
        s.appendChild(el('h3', '', may(diaDe(dia, d.hoy)))); s.appendChild(rej); caja.appendChild(s);
      }
      rej.appendChild(tarjeta(c));
    });
  }
  function ver(dentro) { $('dentro').hidden = !dentro; $('puerta').hidden = dentro; $('salir').hidden = !dentro; }
  function decir(id, txt) { $(id).textContent = txt || ''; $(id).hidden = !txt; }
  function salir(txt) { turno++; guardar(null); semana = null; abiertas = {}; marcas = {}; ['prota', 'lista', 'nombre', 'rango'].forEach(function (i) { vaciar($(i)); }); ver(false); decir('aviso', txt); }

  function cargar(desde) {
    var mio = ++turno; $('dentro').setAttribute('aria-busy', 'true');
    return pedir('coachSemana', { pase: pase, desde: desde || null }).then(function (d) {
      if (mio !== turno) return;
      if (!d.ok && d.error === 'pase') return salir('Vuelve a entrar con tu correo y tu PIN.');
      if (!d.ok) throw new Error(d.error);
      guardar(d.pase); semana = d; leida = Date.now(); decir('error'); ver(true); pintar(d);
      if (d.clases.some(function (c) { return c.alumnas.length && (!c.paso || c.dia === d.hoy); })) pedirMarcas(mio, d.desde, 1);
    }).catch(function () { if (mio === turno) { ver(true); decir('error', SIN_RED); } })
      .finally(function () { if (mio === turno) $('dentro').removeAttribute('aria-busy'); });
  }

  $('f').addEventListener('submit', function (e) {
    e.preventDefault(); var b = $('entrar'); if (b.disabled) return;
    b.disabled = true; b.textContent = 'Entrando…'; decir('aviso');
    pedir('coachEntrar', { email: $('email').value, pin: $('pin').value }).then(function (d) {
      $('pin').value = '';
      if (!d.ok) return decir('aviso', ERRORES[d.error] || SIN_RED);
      guardar(d.pase); return cargar();
    }).catch(function () { decir('aviso', SIN_RED); }).finally(function () { b.disabled = false; b.textContent = 'Entrar'; });
  });
  $('pin').addEventListener('input', function () { this.value = this.value.replace(/\D/g, ''); });
  $('salir').addEventListener('click', function () { salir(''); });
  $('antes').addEventListener('click', function () { if (semana && semana.antes) cargar(semana.antes); });
  $('despues').addEventListener('click', function () { if (semana && semana.despues) cargar(semana.despues); });
  // Al volver a la página se actualiza sola: la abre antes de cada clase.
  document.addEventListener('visibilitychange', function () { if (!document.hidden && pase && Date.now() - leida > 45000) cargar(semana && semana.desde); });

  try { pase = localStorage.getItem(LLAVE); } catch (_) {}
  if (pase) cargar(); else ver(false);
})();
