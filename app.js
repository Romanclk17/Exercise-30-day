/* Mi rutina equilibrada · lógica de la app.
   Los datos se guardan solo en este dispositivo (localStorage). */
(function () {
  'use strict';

  var KEY = 'rutinaEquilibrada30_v2';
  var OLD = 'rutinaEquilibrada30_v1';
  var TOTAL = 30;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ---------- Fechas ---------- */
  function parse(s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function key(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function fLong(d) { return cap(d.toLocaleDateString('es-AR', { weekday: 'long', day: 'numeric', month: 'long' })); }
  function fShort(d) { return d.getDate() + '/' + (d.getMonth() + 1); }

  /* ---------- Estado ---------- */
  var db = { start: PLAN.defaultStart, days: {}, shop: {}, reminder: { time: '18:00', rest: false } };
  var ui = { tab: 'hoy', day: 1, mdow: new Date().getDay(), armed: false, deferred: null };

  function dayDate(i) { return addDays(parse(db.start), i - 1); }
  function todayIdx() { return Math.round((parse(key(new Date())) - parse(db.start)) / 864e5) + 1; }
  function clampDay(n) { return Math.min(TOTAL, Math.max(1, n)); }

  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* sin almacenamiento */ } }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (/^\d{4}-\d{2}-\d{2}$/.test(o.start || '')) db.start = o.start;
          db.days = o.days && typeof o.days === 'object' ? o.days : {};
          db.shop = o.shop && typeof o.shop === 'object' ? o.shop : {};
          if (o.reminder && /^\d{2}:\d{2}$/.test(o.reminder.time || '')) db.reminder = { time: o.reminder.time, rest: !!o.reminder.rest };
        }
        return;
      }
    } catch (e) { /* datos dañados: se empieza de cero */ }
    migrate();
  }

  /* Pasa los registros de la versión anterior (un HTML suelto) a esta. */
  function migrate() {
    try {
      var raw = localStorage.getItem(OLD);
      if (!raw) return;
      var o = JSON.parse(raw);
      Object.keys(o).forEach(function (k) {
        var i = +k;
        if (!(i >= 1 && i <= TOTAL)) return;
        var d = o[k] || {}, c = d.checks || {};
        var yn = function (v) { return v ? 'yes' : 'no'; };
        db.days[key(dayDate(i))] = {
          move: yn(c.movement), food: yn(c.variety), water: yn(c.water),
          rest: yn(c.recovery), energy: yn(c.energy), notes: d.notes || ''
        };
      });
      save();
    } catch (e) { /* nada que migrar */ }
  }

  /* ---------- Registro ---------- */
  var HAB = [
    ['food', 'Comidas variadas', 'Incluí alimentos de distintos grupos.'],
    ['water', 'Hidratación regular', 'Tomaste líquidos a lo largo del día.'],
    ['rest', 'Descanso suficiente', 'Dormiste y te recuperaste lo necesario.'],
    ['energy', 'Bienestar y energía', 'Prestaste atención a cómo te sentías y adaptaste el día.']
  ];
  var OPT = [['yes', 'Sí'], ['part', 'Parcial'], ['no', 'No']];
  var LBL = { yes: 'Sí', part: 'Parcial', no: 'No' };

  function getE(i) { return db.days[key(dayDate(i))] || null; }
  function isLogged(e) { return !!e && (!!e.move || HAB.some(function (h) { return !!e[h[0]]; })); }

  /* Igual que el Excel: Sí = 1, Parcial = 0,5, sobre 4 hábitos. */
  function adh(e) {
    if (!e) return null;
    var a = 0, n = 0;
    HAB.forEach(function (h) {
      var v = e[h[0]];
      if (v) { n++; if (v === 'yes') a += 1; else if (v === 'part') a += 0.5; }
    });
    return n ? a / HAB.length : null;
  }

  function edit(i, fn) {
    var k = key(dayDate(i)), e = db.days[k] || {};
    fn(e);
    var empty = !e.move && !HAB.some(function (h) { return !!e[h[0]]; }) &&
      !(e.notes && e.notes.trim()) && !(e.ex && Object.keys(e.ex).length) && !e.vueltas;
    if (empty) delete db.days[k]; else db.days[k] = e;
    save();
  }

  function stats() {
    var logged = 0, sum = 0, n = 0, sess = 0, i;
    for (i = 1; i <= TOTAL; i++) {
      var e = getE(i);
      if (!isLogged(e)) continue;
      logged++;
      var a = adh(e);
      if (a != null) { sum += a; n++; }
      var r = PLAN.rutina[dayDate(i).getDay()];
      if (r.type !== 'descanso' && (e.move === 'yes' || e.move === 'part')) sess++;
    }
    var streak = 0, s = Math.min(Math.max(todayIdx(), 0), TOTAL);
    if (s >= 1 && !isLogged(getE(s))) s--;
    while (s >= 1 && isLogged(getE(s))) { streak++; s--; }
    return { logged: logged, avg: n ? sum / n : null, sess: sess, streak: streak };
  }

  /* ---------- Piezas de interfaz ---------- */
  function ring(p) {
    var R = 34, C = 2 * Math.PI * R, off = p == null ? C : C * (1 - p);
    var txt = p == null ? '—' : Math.round(p * 100) + '%';
    var aria = p == null ? 'Sin hábitos registrados en este día' : 'Hábitos de este día: ' + Math.round(p * 100) + ' por ciento';
    return '<svg class="ring" viewBox="0 0 84 84" width="88" height="88" role="img" aria-label="' + aria + '">' +
      '<circle cx="42" cy="42" r="' + R + '" class="ring-bg"/>' +
      '<circle cx="42" cy="42" r="' + R + '" class="ring-fg" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 42 42)"/>' +
      '<text x="42" y="48" text-anchor="middle" class="ring-t">' + txt + '</text></svg>';
  }

  function seg(k, v, label) {
    return '<div class="seg" role="group" aria-label="' + esc(label) + '">' + OPT.map(function (o) {
      return '<button type="button" class="seg-b' + (v === o[0] ? ' on ' + o[0] : '') + '" data-a="set" data-k="' + k + '" data-v="' + o[0] +
        '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  /* ---------- Vista: Hoy ---------- */
  function vHoy() {
    var i = ui.day, date = dayDate(i), dow = date.getDay(), r = PLAN.rutina[dow];
    var e = getE(i) || {}, a = adh(e), t = todayIdx();
    var st;
    if (i === t) st = 'Hoy';
    else if (i < t) st = 'Hace ' + plural(t - i, 'día', 'días');
    else st = 'Dentro de ' + plural(i - t, 'día', 'días');
    if (t > TOTAL && i === TOTAL) st += ' · ¡Completaste el plan!';
    var goToday = t >= 1 && t <= TOTAL && i !== t ? ' · <button type="button" class="link" data-a="today">Ir a hoy</button>' : '';

    var bar = '';
    for (var d = 1; d <= TOTAL; d++) {
      bar += '<span class="' + (d === i ? 'cur' : (isLogged(getE(d)) ? 'on' : '')) + '"></span>';
    }

    var work;
    if (r.checklist) {
      work = r.work.map(function (x, n) {
        return '<div class="exrow"><label><input type="checkbox" data-a="ex" data-i="' + n + '"' + (e.ex && e.ex[n] ? ' checked' : '') + '><span>' + esc(x) + '</span></label>' +
          '<button type="button" class="info" data-a="ficha" data-f="' + esc(x) + '" aria-label="Cómo se hace: ' + esc(x) + '">Cómo se hace</button></div>';
      }).join('');
    } else {
      work = '<p class="plain">' + esc(r.work[0]) + '</p>' +
        (r.ficha ? '<div class="row" style="margin-top:6px"><button type="button" class="btn" data-a="ficha" data-f="' + esc(r.ficha) + '">Cómo hacerlo</button></div>' : '');
    }
    var pills = '';
    if (r.mins) pills += '<span class="pill">' + r.mins + ' min</span>';
    if (r.series && r.series !== '—') pills += '<span class="pill">' + esc(r.series) + '</span>';
    if (r.pausa) pills += '<span class="pill">' + esc(r.pausa) + '</span>';

    var q = r.type === 'descanso' ? '¿Respetaste el descanso?' : '¿Cómo te fue con la sesión?';
    var meals = PLAN.comidas.map(function (n, k) {
      return '<div class="meal"><span>' + n + '</span><span>' + esc(PLAN.menu[dow][k]) + '</span></div>';
    }).join('');

    return '' +
      '<section class="hero">' +
        '<div class="hero-nav">' +
          '<button type="button" class="ico" data-a="prev" aria-label="Día anterior"' + (i <= 1 ? ' disabled' : '') + '>‹</button>' +
          '<div class="hero-day"><span>Día</span><b>' + i + '</b><span>de ' + TOTAL + '</span></div>' +
          '<button type="button" class="ico" data-a="next" aria-label="Día siguiente"' + (i >= TOTAL ? ' disabled' : '') + '>›</button>' +
        '</div>' +
        '<div class="hero-body"><div><h1>' + fLong(date) + '</h1><p>' + st + goToday + '</p></div>' + ring(a) + '</div>' +
        '<div class="days-bar" aria-hidden="true">' + bar + '</div>' +
      '</section>' +

      '<section class="card session t-' + r.type + '">' +
        '<span class="chip">' + PLAN.tipos[r.type] + '</span>' +
        '<h2>' + esc(r.name) + '</h2>' +
        work +
        (pills ? '<div class="pills">' + pills + '</div>' : '') +
        '<div class="sess-q"><b>' + q + '</b>' + seg('move', e.move, q) + '</div>' +
      '</section>' +

      vTimer(r, e) +

      '<section class="card"><h2>Hábitos del día</h2>' +
        '<p class="sub">Marcá cómo estuvo cada uno. El círculo de arriba se calcula solo.</p>' +
        HAB.map(function (h) {
          return '<div class="q"><div><b>' + h[1] + '</b><small>' + h[2] + '</small></div>' + seg(h[0], e[h[0]], h[1]) + '</div>';
        }).join('') +
      '</section>' +

      '<section class="card"><h2>Comidas de ' + PLAN.dias[dow].toLowerCase() + '</h2>' + meals +
        '<p class="alt"><b>Alternativa económica:</b> ' + esc(PLAN.menu[dow][4]) + '</p></section>' +

      '<section class="card"><h2>Notas</h2>' +
        '<div class="field"><label for="notes" class="sub">¿Cómo me sentí? ¿Qué quiero ajustar mañana?</label>' +
        '<textarea id="notes" placeholder="Escribí lo que quieras recordar">' + esc(e.notes || '') + '</textarea></div></section>' +

      '<p class="foot">Si estás cansado, con dolor o no te sentís bien, cambiá la sesión por descanso. ' + esc(PLAN.alarma) + '</p>';
  }

  /* ---------- Vista: Rutina ---------- */
  function vRutina() {
    var nowDow = new Date().getDay();
    var days = PLAN.orden.map(function (dow) {
      var r = PLAN.rutina[dow];
      var items = r.checklist
        ? '<ul class="ul lst">' + r.work.map(function (x) { return '<li><button type="button" class="linkb" data-a="ficha" data-f="' + esc(x) + '">' + esc(x) + '</button></li>'; }).join('') + '</ul>' +
          '<p class="sub">Tocá un ejercicio para ver cómo se hace.</p>'
        : '<p>' + esc(r.work[0]) + '</p>' +
          (r.ficha ? '<div class="row"><button type="button" class="btn" data-a="ficha" data-f="' + esc(r.ficha) + '">Cómo hacerlo</button></div>' : '');
      var pills = (r.series && r.series !== '—' ? '<span class="pill">' + esc(r.series) + '</span>' : '') +
        (r.pausa ? '<span class="pill">' + esc(r.pausa) + '</span>' : '');
      return '<details class="card day t-' + r.type + '"' + (dow === nowDow ? ' open' : '') + '>' +
        '<summary><span><b>' + PLAN.dias[dow] + (dow === nowDow ? '<span class="today-tag">hoy</span>' : '') + '</b><small>' + esc(r.name) + '</small></span>' +
        '<span class="chip">' + PLAN.tipos[r.type] + '</span></summary>' +
        '<div class="body">' + items + (pills ? '<div class="pills">' + pills + '</div>' : '') + '</div></details>';
    }).join('');

    return '' +
      '<section class="card"><h2>Reglas del plan</h2>' +
        PLAN.reglas.map(function (x) { return '<div class="rule"><b>' + x[0] + '</b><span>' + esc(x[1]) + '</span></div>'; }).join('') +
      '</section>' +
      '<section class="card alert"><h2>Frená si aparece esto</h2><p>' + esc(PLAN.alarma) + '</p></section>' +
      '<h2 class="sub" style="padding:4px 4px 0;font-size:.9rem;text-transform:uppercase;letter-spacing:.04em">Semana tipo</h2>' +
      days;
  }

  /* ---------- Vista: Comidas ---------- */
  function vComidas() {
    var nowDow = new Date().getDay(), dow = ui.mdow;
    var chips = PLAN.orden.map(function (d) {
      return '<button type="button" class="dchip' + (d === dow ? ' on' : '') + (d === nowDow ? ' now' : '') + '" data-a="mday" data-d="' + d + '" aria-pressed="' + (d === dow) + '">' + PLAN.diasCorto[d] + '</button>';
    }).join('');
    var meals = PLAN.comidas.map(function (n, k) {
      return '<div class="meal"><span>' + n + '</span><span>' + esc(PLAN.menu[dow][k]) + '</span></div>';
    }).join('');
    var shop = PLAN.compras.map(function (g) {
      return '<h3>' + g[0] + '</h3>' + g[1].map(function (it) {
        return '<label class="check"><input type="checkbox" data-a="shop" data-n="' + esc(it) + '"' + (db.shop[it] ? ' checked' : '') + '><span>' + esc(it) + '</span></label>';
      }).join('');
    }).join('');
    var n = Object.keys(db.shop).filter(function (k) { return db.shop[k]; }).length;

    return '' +
      '<section class="card"><h2>Menú semanal</h2><div class="chips" style="margin:10px 0 6px">' + chips + '</div>' +
        '<h3 style="margin:10px 0 0;font-size:1.15rem">' + PLAN.dias[dow] + '</h3>' + meals +
        '<p class="alt"><b>Alternativa económica:</b> ' + esc(PLAN.menu[dow][4]) + '</p></section>' +
      '<section class="card shop"><h2>Lista de compras</h2>' +
        '<p class="sub">Tildá lo que ya tenés o ya compraste.' + (n ? ' Marcados: ' + n + '.' : '') + '</p>' + shop +
        (n ? '<div class="row"><button type="button" class="btn" data-a="shopclear">Destildar todo</button></div>' : '') +
      '</section>' +
      '<p class="foot">' + esc(PLAN.seguridadNutri) + '</p>';
  }

  /* ---------- Vista: Progreso ---------- */
  function vProgreso() {
    var s = stats(), t = todayIdx(), cells = '', i;
    for (i = 1; i <= TOTAL; i++) {
      var e = getE(i), a = adh(e), d = dayDate(i);
      var cls = 'cell' + (a != null && a >= 0.5 ? ' hi' : '') + (a == null && isLogged(e) ? ' some' : '') + (i === t ? ' now' : '') + (i > t ? ' fut' : '');
      var lab = 'Día ' + i + ', ' + fLong(d) + ', ' + (a != null ? Math.round(a * 100) + ' por ciento' : (isLogged(e) ? 'registrado' : 'sin registro'));
      cells += '<button type="button" class="' + cls + '" style="--p:' + (a != null ? a.toFixed(2) : 0) + '" data-a="goday" data-i="' + i + '" aria-label="' + esc(lab) + '"><b>' + i + '</b><small>' + fShort(d) + '</small></button>';
    }

    var standalone = window.matchMedia && matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    var inst = '';
    if (!standalone) {
      inst = '<section class="card"><h2>Instalar en el celular</h2>' +
        (ui.deferred
          ? '<p class="sub">Agregala a tu pantalla de inicio y abrila como una app, incluso sin internet.</p><div class="row"><button type="button" class="btn primary" data-a="install">Instalar app</button></div>'
          : '<p class="sub">' + (ios
            ? 'En Safari tocá Compartir y elegí «Agregar a pantalla de inicio».'
            : 'En el menú del navegador elegí «Instalar app» o «Agregar a pantalla de inicio».') +
            ' Después se abre como una app, incluso sin internet.</p>') +
        '</section>';
    }

    return '' +
      '<section class="hero" style="gap:6px"><div class="hero-day"><span>Tu avance</span></div>' +
        '<h1>' + (s.logged ? plural(s.logged, 'día registrado', 'días registrados') + ' de ' + TOTAL : 'Todavía no hay registros') + '</h1>' +
        '<p>El porcentaje mide tus hábitos marcados, no tu valor ni tu rendimiento físico.</p></section>' +
      '<div class="tiles">' +
        '<div class="tile"><b>' + (s.avg == null ? '—' : Math.round(s.avg * 100) + '%') + '</b><span>Adherencia promedio</span></div>' +
        '<div class="tile"><b>' + s.sess + '</b><span>Sesiones hechas</span></div>' +
        '<div class="tile"><b>' + s.streak + '</b><span>' + (s.streak === 1 ? 'Día seguido' : 'Días seguidos') + '</span></div>' +
        '<div class="tile"><b>' + s.logged + '/' + TOTAL + '</b><span>Días con registro</span></div>' +
      '</div>' +
      '<section class="card"><h2>Los 30 días</h2><p class="sub">Tocá un día para verlo o completarlo.</p>' +
        '<div class="grid30">' + cells + '</div>' +
        '<div class="legend"><span>Menos</span><i></i><span>Más hábitos cumplidos</span></div></section>' +
      inst +
      '<section class="card"><h2>Recordatorios</h2>' +
        '<p class="sub">La app sola no puede avisarte con el celular bloqueado. Por eso genera un archivo para tu calendario, con un evento por día y un aviso a la hora que elijas.</p>' +
        '<div class="field"><label for="rtime">Hora del aviso</label><input type="time" id="rtime" value="' + esc(db.reminder.time) + '"></div>' +
        '<label class="check"><input type="checkbox" id="rrest"' + (db.reminder.rest ? ' checked' : '') + '><span>Incluir también los días de descanso</span></label>' +
        '<div class="row"><button type="button" class="btn primary" data-a="ics">Descargar recordatorios</button></div>' +
        '<p class="sub" style="margin-top:10px">Abrí el archivo descargado y elegí tu app de calendario (Google Calendar o Calendario del iPhone). Se crean eventos desde hoy hasta el día ' + TOTAL + '. Si cambiás la fecha de inicio, descargalo de nuevo.</p></section>' +
      '<section class="card"><h2>Tus datos</h2>' +
        '<p class="sub">Se guardan solo en este dispositivo y no se envían a ningún servidor. Si borrás los datos del navegador, podrías perderlos: descargá una copia de vez en cuando.</p>' +
        '<div class="field"><label for="start">Fecha del día 1</label><input type="date" id="start" value="' + db.start + '"></div>' +
        '<div class="row">' +
          '<button type="button" class="btn primary" data-a="csv">Exportar a CSV</button>' +
          '<button type="button" class="btn" data-a="backup">Descargar copia</button>' +
          '<button type="button" class="btn" data-a="restore">Restaurar copia</button>' +
          '<button type="button" class="btn danger' + (ui.armed ? ' armed' : '') + '" data-a="reset">' + (ui.armed ? 'Tocá otra vez para borrar todo' : 'Borrar registros') + '</button>' +
        '</div></section>';
  }

  /* ---------- Render ---------- */
  var VIEWS = { hoy: vHoy, rutina: vRutina, comidas: vComidas, progreso: vProgreso };

  function render(keepScroll) {
    var y = window.scrollY;
    document.querySelectorAll('.tab').forEach(function (b) {
      var on = b.dataset.t === ui.tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    $('#view').innerHTML = VIEWS[ui.tab]();
    window.scrollTo(0, keepScroll ? y : 0);
  }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  /* ---------- Exportar / importar ---------- */
  function download(text, name, type) {
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: type }));
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
      toast('Archivo listo: ' + name);
    } catch (e) {
      toast('No se pudo descargar el archivo en este navegador.');
    }
  }

  function csv() {
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var rows = [['Día', 'Fecha', 'Sesión prevista', 'Movimiento / sesión', 'Comidas variadas', 'Hidratación regular', 'Descanso suficiente', 'Bienestar / energía', 'Adherencia diaria', 'Notas']];
    for (var i = 1; i <= TOTAL; i++) {
      var d = dayDate(i), e = getE(i) || {}, a = adh(e);
      rows.push([i, key(d), PLAN.rutina[d.getDay()].name, LBL[e.move] || '', LBL[e.food] || '', LBL[e.water] || '', LBL[e.rest] || '', LBL[e.energy] || '',
        a == null ? '' : Math.round(a * 100) + '%', e.notes || '']);
    }
    return '\ufeff' + rows.map(function (r) { return r.map(q).join(';'); }).join('\r\n');
  }

  function restore(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var o = JSON.parse(fr.result);
        if (!o || typeof o.days !== 'object') throw new Error('formato');
        db = {
          start: /^\d{4}-\d{2}-\d{2}$/.test(o.start || '') ? o.start : PLAN.defaultStart,
          days: o.days, shop: o.shop && typeof o.shop === 'object' ? o.shop : {},
          reminder: o.reminder && /^\d{2}:\d{2}$/.test(o.reminder.time || '') ? { time: o.reminder.time, rest: !!o.reminder.rest } : { time: '18:00', rest: false }
        };
        save();
        ui.day = clampDay(todayIdx());
        render();
        toast('Copia restaurada.');
      } catch (e) {
        toast('Ese archivo no es una copia válida de esta app.');
      }
    };
    fr.readAsText(file);
  }

  /* ---------- Fichas de ejercicios ---------- */
  function openFicha(name) {
    var k = PLAN.alias[name] || name, f = PLAN.fichas[k];
    if (!f) { toast('Esta ficha todavía no está disponible.'); return; }
    var li = function (a) { return a.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join(''); };
    var q = encodeURIComponent(k + ' ejercicio técnica correcta');
    var sheet = $('#sheet');
    ui.lastFocus = document.activeElement;
    sheet.setAttribute('aria-label', 'Cómo se hace: ' + k);
    sheet.innerHTML = '<div class="sheet-bg" data-a="close"></div>' +
      '<div class="sheet-card t-' + f.t + '">' +
        '<div class="sheet-head"><div><span class="chip">' + esc(f.m) + '</span><h2>' + esc(k) + '</h2></div>' +
        '<button type="button" class="ico2" data-a="close" aria-label="Cerrar">✕</button></div>' +
        '<h3>Cómo se hace</h3><ol class="steps">' + li(f.pasos) + '</ol>' +
        '<h3>Errores comunes</h3><ul class="ul">' + li(f.errores) + '</ul>' +
        '<div class="vars"><div class="var easy"><b>Más fácil</b><span>' + esc(f.facil) + '</span></div>' +
        '<div class="var hard"><b>Más exigente</b><span>' + esc(f.dificil) + '</span></div></div>' +
        (f.nota ? '<p class="alt"><b>Ojo:</b> ' + esc(f.nota) + '</p>' : '') +
        '<p class="alt warn"><b>Frená si:</b> ' + esc(PLAN.frenaGeneral) + (f.frena ? ' ' + esc(f.frena) : '') + '</p>' +
        '<div class="row"><a class="btn" href="https://www.youtube.com/results?search_query=' + q + '" target="_blank" rel="noopener">Buscar un video de ejemplo</a></div>' +
        '<p class="foot">Guía general. Si algo te genera dudas, consultá a un profesional. El video necesita internet.</p>' +
      '</div>';
    sheet.hidden = false;
    document.body.classList.add('lock');
    var c = $('.ico2', sheet);
    if (c) c.focus();
  }

  function closeFicha() {
    var sheet = $('#sheet');
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    sheet.innerHTML = '';
    document.body.classList.remove('lock');
    try { if (ui.lastFocus && ui.lastFocus.focus) ui.lastFocus.focus(); } catch (e) { /* sin foco previo */ }
  }

  /* ---------- Cronómetro ---------- */
  var tm = { mode: 'rest', rest: 60, state: 'idle', left: 60, endAt: 0, base: 0, t0: 0 };
  var tmId = null, audio = null, lock = null;

  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec));
    var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(s).padStart(2, '0');
  }
  function tmRemain() { return tm.state === 'run' ? Math.max(0, (tm.endAt - Date.now()) / 1000) : tm.left; }
  function tmElapsed() { return (tm.base + (tm.state === 'run' ? Date.now() - tm.t0 : 0)) / 1000; }
  function tmShown() { return tm.mode === 'rest' ? Math.ceil(tmRemain()) : tmElapsed(); }
  function tmPct() { return tm.mode === 'rest' ? (1 - tmRemain() / tm.rest) * 100 : (tmElapsed() % 60) / 60 * 100; }

  function tmUpdate() {
    var el = $('#tm-time'), b = $('#tm-bar');
    if (el) el.textContent = fmt(tmShown());
    if (b) b.style.width = Math.max(0, Math.min(100, tmPct())) + '%';
  }

  function ensureAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!audio && AC) audio = new AC();
      if (audio && audio.state === 'suspended') audio.resume();
    } catch (e) { /* sin sonido */ }
  }
  function beep() {
    if (!audio) return;
    [0, 0.3, 0.6].forEach(function (d) {
      var t = audio.currentTime + d, o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(audio.destination);
      o.start(t); o.stop(t + 0.25);
    });
  }
  function wakeLock(on) {
    try {
      if (on && navigator.wakeLock) {
        navigator.wakeLock.request('screen').then(function (l) {
          lock = l;
          l.addEventListener('release', function () { lock = null; });
        }).catch(function () { /* no disponible */ });
      } else if (!on && lock) { lock.release(); lock = null; }
    } catch (e) { /* no disponible */ }
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && tm.state === 'run' && !lock) wakeLock(true);
  });

  function tmClear() { clearInterval(tmId); tmId = null; wakeLock(false); }
  function tmReset() { tmClear(); tm.state = 'idle'; tm.left = tm.rest; tm.base = 0; }
  function syncTimerMode() {
    if (tm.state === 'idle' || tm.state === 'done') {
      tmReset();
      tm.mode = PLAN.rutina[dayDate(ui.day).getDay()].checklist ? 'rest' : 'free';
    }
  }

  function tmFinish() {
    tmClear();
    tm.state = 'done'; tm.left = 0;
    beep();
    try { if (navigator.vibrate) navigator.vibrate([250, 120, 250, 120, 250]); } catch (e) { /* sin vibración */ }
    toast('Pausa terminada. ¡A la próxima serie!');
    render(true);
  }
  function tmTick() {
    if (tm.state === 'run' && tm.mode === 'rest' && tmRemain() <= 0) { tmFinish(); return; }
    tmUpdate();
  }
  function tmToggle() {
    if (tm.state === 'run') {
      if (tm.mode === 'rest') tm.left = Math.ceil(tmRemain()); else tm.base += Date.now() - tm.t0;
      tm.state = 'pause';
      tmClear();
      return;
    }
    ensureAudio();
    if (tm.mode === 'rest') {
      if (tm.state === 'done' || tm.left <= 0) tm.left = tm.rest;
      tm.endAt = Date.now() + tm.left * 1000;
    } else {
      tm.t0 = Date.now();
    }
    tm.state = 'run';
    tmClear();
    tmId = setInterval(tmTick, 250);
    wakeLock(true);
  }

  function vTimer(r, e) {
    if (r.type === 'descanso') return '';
    var rest = tm.mode === 'rest';
    var go = tm.state === 'run' ? 'Pausar' : tm.state === 'pause' ? 'Seguir' : (tm.state === 'done' && rest ? 'Otra pausa' : 'Iniciar');
    var modes = [['rest', 'Pausa entre series'], ['free', 'Cronómetro libre']].map(function (m) {
      return '<button type="button" class="mode' + (tm.mode === m[0] ? ' on' : '') + '" data-a="tmode" data-m="' + m[0] + '" aria-pressed="' + (tm.mode === m[0]) + '">' + m[1] + '</button>';
    }).join('');
    var chips = rest ? '<div class="tchips" role="group" aria-label="Duración de la pausa">' + [45, 60, 75, 90].map(function (s) {
      return '<button type="button" class="dchip' + (tm.rest === s ? ' on' : '') + '" data-a="trest" data-s="' + s + '" aria-pressed="' + (tm.rest === s) + '">' + s + ' s</button>';
    }).join('') + '</div>' : '';
    var laps = r.checklist
      ? '<div class="laps"><div><b>Vueltas completadas</b><small>' + esc(r.series.split(' · ')[0]) + ' en el plan</small></div>' +
        '<div class="step"><button type="button" data-a="lap" data-d="-1" aria-label="Restar una vuelta"' + (e.vueltas ? '' : ' disabled') + '>−</button>' +
        '<output aria-live="polite">' + (e.vueltas || 0) + '</output>' +
        '<button type="button" data-a="lap" data-d="1" aria-label="Sumar una vuelta">+</button></div></div>'
      : '';
    return '<section class="card timer"><h2>Cronómetro</h2>' +
      '<div class="modes" role="group" aria-label="Tipo de cronómetro">' + modes + '</div>' + chips +
      '<div class="tm-time' + (tm.state === 'done' ? ' done' : '') + '" id="tm-time" role="timer">' + fmt(tmShown()) + '</div>' +
      '<div class="bar"><i id="tm-bar" style="width:' + Math.max(0, Math.min(100, tmPct())).toFixed(1) + '%"></i></div>' +
      '<div class="row"><button type="button" class="btn primary" data-a="tgo">' + go + '</button>' +
      '<button type="button" class="btn" data-a="treset">Reiniciar</button></div>' + laps +
      '<p class="sub" style="margin-top:10px">Mientras corre, la pantalla se mantiene encendida si tu navegador lo permite. Al terminar la pausa suena un aviso y vibra.</p></section>';
  }

  /* ---------- Recordatorios (calendario) ---------- */
  function downloadIcs() {
    var rm = db.reminder, hm = (rm.time || '18:00').split(':').map(Number), today = key(new Date());
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var f = function (d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; };
    var tx = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
    var fold = function (l) {
      var out = [], s = l;
      while (s.length > 70) { out.push(s.slice(0, 70)); s = ' ' + s.slice(70); }
      out.push(s);
      return out.join('\r\n');
    };
    var stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mi rutina equilibrada//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Mi rutina equilibrada'], n = 0;
    for (var i = 1; i <= TOTAL; i++) {
      var d = dayDate(i);
      if (key(d) < today) continue;
      var r = PLAN.rutina[d.getDay()];
      if (r.type === 'descanso' && !rm.rest) continue;
      var s = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hm[0], hm[1]);
      var en = new Date(s.getTime() + (r.mins || 30) * 60000);
      var title = 'Día ' + i + ' · ' + r.name;
      var desc = r.work.join(', ') + (r.series && r.series !== '—' ? '\n' + r.series : '') + '\nAbrí la app para registrar tu día.';
      L.push('BEGIN:VEVENT', 'UID:rutina30-' + key(d) + '@mi-rutina-equilibrada', 'DTSTAMP:' + stamp,
        'DTSTART:' + f(s), 'DTEND:' + f(en), 'SUMMARY:' + tx(title), 'DESCRIPTION:' + tx(desc),
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + tx(title), 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
      n++;
    }
    L.push('END:VCALENDAR');
    if (!n) { toast('No quedan días por delante para crear recordatorios.'); return; }
    download(L.map(fold).join('\r\n') + '\r\n', 'recordatorios_rutina.ics', 'text/calendar;charset=utf-8');
  }

  /* ---------- Acciones ---------- */
  function act(a, ds) {
    switch (a) {
      case 'tab': ui.tab = ds.t; ui.armed = false; render(false); break;
      case 'prev': ui.day = clampDay(ui.day - 1); syncTimerMode(); render(true); break;
      case 'next': ui.day = clampDay(ui.day + 1); syncTimerMode(); render(true); break;
      case 'today': ui.day = clampDay(todayIdx()); syncTimerMode(); render(true); break;
      case 'goday': ui.day = +ds.i; ui.tab = 'hoy'; syncTimerMode(); render(false); break;
      case 'ficha': openFicha(ds.f); break;
      case 'close': closeFicha(); break;
      case 'tmode': tmReset(); tm.mode = ds.m; render(true); break;
      case 'trest': tmReset(); tm.rest = +ds.s; tm.left = tm.rest; render(true); break;
      case 'tgo': tmToggle(); render(true); break;
      case 'treset': tmReset(); render(true); break;
      case 'lap':
        edit(ui.day, function (e) { e.vueltas = Math.max(0, (e.vueltas || 0) + (+ds.d)); if (!e.vueltas) delete e.vueltas; });
        render(true); break;
      case 'ics': downloadIcs(); break;
      case 'set':
        edit(ui.day, function (e) { if (e[ds.k] === ds.v) delete e[ds.k]; else e[ds.k] = ds.v; });
        render(true); break;
      case 'ex':
        edit(ui.day, function (e) {
          var r = PLAN.rutina[dayDate(ui.day).getDay()];
          e.ex = e.ex || {};
          if (e.ex[ds.i]) delete e.ex[ds.i]; else e.ex[ds.i] = true;
          if (r.work.every(function (x, n) { return e.ex[n]; }) && !e.move) e.move = 'yes';
        });
        render(true); break;
      case 'mday': ui.mdow = +ds.d; render(true); break;
      case 'shop':
        if (db.shop[ds.n]) delete db.shop[ds.n]; else db.shop[ds.n] = true;
        save(); render(true); break;
      case 'shopclear': db.shop = {}; save(); render(true); break;
      case 'csv': download(csv(), 'mis_registros_30_dias.csv', 'text/csv;charset=utf-8'); break;
      case 'backup': download(JSON.stringify(db, null, 2), 'copia_rutina_30_dias.json', 'application/json'); break;
      case 'restore': $('#file').click(); break;
      case 'reset':
        if (!ui.armed) { ui.armed = true; render(true); setTimeout(function () { if (ui.armed) { ui.armed = false; if (ui.tab === 'progreso') render(true); } }, 4000); }
        else { db.days = {}; db.shop = {}; ui.armed = false; save(); render(true); toast('Registros borrados.'); }
        break;
      case 'install':
        if (ui.deferred) { ui.deferred.prompt(); ui.deferred.userChoice.finally(function () { ui.deferred = null; render(true); }); }
        break;
    }
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a]');
    if (!b || b.disabled) return;
    act(b.dataset.a, b.dataset);
  });
  document.addEventListener('input', function (ev) {
    if (ev.target.id === 'notes') edit(ui.day, function (e) { e.notes = ev.target.value; });
  });
  document.addEventListener('change', function (ev) {
    if (ev.target.id === 'start' && /^\d{4}-\d{2}-\d{2}$/.test(ev.target.value)) {
      db.start = ev.target.value; save();
      ui.day = clampDay(todayIdx()); render(true);
      toast('Fecha de inicio actualizada.');
    } else if (ev.target.id === 'file' && ev.target.files[0]) {
      restore(ev.target.files[0]); ev.target.value = '';
    } else if (ev.target.id === 'rtime' && /^\d{2}:\d{2}$/.test(ev.target.value)) {
      db.reminder.time = ev.target.value; save();
    } else if (ev.target.id === 'rrest') {
      db.reminder.rest = ev.target.checked; save();
    }
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') closeFicha(); });
  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault(); ui.deferred = ev;
    if (ui.tab === 'progreso') render(true);
  });

  /* ---------- Inicio ---------- */
  load();
  ui.day = clampDay(todayIdx());
  syncTimerMode();
  render(false);

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sin modo offline en este entorno */ });
    });
  }
})();
