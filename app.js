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
  var DF_LONG = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
  var NF_KM = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
  function fLong(d) { return cap(DF_LONG.format(d)); }
  function fShort(d) { return d.getDate() + '/' + (d.getMonth() + 1); }
  function fRide(i) { var d = dayDate(i); return PLAN.diasCorto[d.getDay()] + ' ' + fShort(d); }

  /* ---------- Estado ---------- */
  var db = { start: PLAN.defaultStart, days: {}, shop: {}, reminder: { time: '18:00', rest: false, app: true }, block: 1, b1: '', seenWeek: 0, settings: { phrases: true, hold: {}, theme: 'auto', welcome: true }, body: { on: false, h: null, list: [] }, over: {}, ach: {}, rec: { hold: {}, pr: 0 }, log: {}, profile: { done: false, equip: 'light', days: 5, pains: [], since: '', skip: false } };
  var ui = { tab: 'hoy', day: 1, week: 1, mdow: new Date().getDay(), armed: false, deferred: null, pop: null, celebrate: false };
  var reduced = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };

  function dayDate(i) { return addDays(parse(db.start), i - 1); }
  function todayIdx() { return Math.round((parse(key(new Date())) - parse(db.start)) / 864e5) + 1; }
  function clampDay(n) { return Math.min(TOTAL, Math.max(1, n)); }

  function normSettings(o) {
    var h = {};
    if (o && o.hold && typeof o.hold === 'object') Object.keys(o.hold).forEach(function (k) { if (typeof o.hold[k] === 'number') h[k] = o.hold[k]; });
    var th = o && (o.theme === 'light' || o.theme === 'dark') ? o.theme : 'auto';
    var nm = o && typeof o.name === 'string' ? o.name.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24) : '';
    var ac = o && (o.accent === 'coral' || o.accent === 'navy') ? o.accent : 'teal';
    return {
      phrases: !(o && o.phrases === false), hold: h, theme: th, welcome: !(o && o.welcome === false),
      name: nm, intro: !!(o && o.intro), shareName: !!(o && o.shareName), shareKm: !!(o && o.shareKm), route: !!(o && o.route), blackLock: !(o && o.blackLock === false),
      warm: !(o && o.warm === false), cool: !(o && o.cool === false),
      voice: !!(o && o.voice === true), sound: !(o && o.sound === false), accent: ac
    };
  }

  function normProfile(o) {
    var p = { done: false, equip: 'light', days: 5, pains: [], since: '', skip: false };
    if (!o || typeof o !== 'object') return p;
    p.done = o.done === true; p.skip = o.skip === true;
    if (o.equip === 'none' || o.equip === 'gym') p.equip = o.equip;
    if (o.days === 3 || o.days === 4) p.days = o.days;
    if (Array.isArray(o.pains)) PLAN.adapt.orden.forEach(function (k) { if (o.pains.indexOf(k) >= 0) p.pains.push(k); });
    p.since = /^\d{4}-\d{2}-\d{2}$/.test(o.since || '') ? o.since : '';
    return p;
  }

  function normBody(o) {
    var b = { on: false, h: null, list: [] };
    if (!o || typeof o !== 'object') return b;
    b.on = o.on === true;
    if (+o.h >= 120 && +o.h <= 220) b.h = +o.h;
    if (Array.isArray(o.list)) o.list.forEach(function (x) {
      if (!x || !/^\d{4}-\d{2}-\d{2}$/.test(x.d || '')) return;
      var w = +x.w, c = +x.c;
      w = w >= 30 && w <= 250 ? w : null; c = c >= 40 && c <= 160 ? c : null;
      if (w || c) b.list.push({ d: x.d, w: w, c: c });
    });
    b.list.sort(function (a, z) { return a.d < z.d ? -1 : a.d > z.d ? 1 : 0; });
    return b;
  }

  var DKEY = /^\d{4}-\d{2}-\d{2}$/;
  function normOver(o) {
    var r = {};
    if (!o || typeof o !== 'object') return r;
    Object.keys(o).forEach(function (k) {
      var v = o[k];
      if (DKEY.test(k) && v && v.r >= 0 && v.r <= 6 && DKEY.test(v.w || '')) r[k] = { r: Math.floor(v.r), w: v.w };
    });
    Object.keys(r).forEach(function (k) { if (!r[r[k].w] || r[r[k].w].w !== k) delete r[k]; });
    return r;
  }
  function normAch(o) {
    var r = {};
    if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (DKEY.test(o[k] || '')) r[k] = o[k]; });
    return r;
  }
  function normRec(o) {
    var h = {};
    if (o && o.hold && typeof o.hold === 'object') Object.keys(o.hold).forEach(function (k) { if (+o.hold[k] > 0 && +o.hold[k] < 600) h[k] = +o.hold[k]; });
    return { hold: h, pr: Math.max(0, Math.min(9999, Math.floor(+(o && o.pr)) || 0)) };
  }

  /* Registro de repeticiones y peso: log[ejercicio][fecha] = { w: kg, r: repeticiones, s: series } (la mejor serie del día). */
  function normLog(o) {
    var r = {};
    if (!o || typeof o !== 'object') return r;
    Object.keys(o).slice(0, 120).forEach(function (k) {
      var d = o[k], out = {};
      if (!d || typeof d !== 'object') return;
      Object.keys(d).forEach(function (dk) {
        var v = d[dk], w = v ? +v.w : 0, n = v ? Math.floor(+v.r) : 0;
        if (DKEY.test(dk) && v && n >= 0 && n <= 500 && w >= 0 && w <= 1000 && (n > 0 || w > 0)) {
          out[dk] = { w: w > 0 ? Math.round(w * 2) / 2 : 0, r: n || 0, s: Math.max(1, Math.min(30, Math.floor(+v.s) || 1)) };
        }
      });
      var ks = Object.keys(out).sort();
      while (ks.length > 120) delete out[ks.shift()];
      if (ks.length) r[String(k).slice(0, 60)] = out;
    });
    return r;
  }
  function logBase(n) { return PLAN.alias[n] || n; }
  /* 'rp' = repeticiones y peso, 'r' = solo repeticiones, '' = no se anota */
  function regKind(n) {
    n = logBase(n);
    var R = PLAN.registro || {};
    return (R.peso || []).indexOf(n) >= 0 ? 'rp' : (R.reps || []).indexOf(n) >= 0 ? 'r' : '';
  }
  function logBetter(w, r, bw, br) { return w > bw || (w === bw && r > br); }
  function logDays(name) { var L = db.log[logBase(name)] || {}; return Object.keys(L).sort().map(function (d) { return { d: d, w: L[d].w, r: L[d].r, s: L[d].s }; }); }
  function logBest(name, except) {
    var b = null;
    logDays(name).forEach(function (x) { if (x.d !== except && (!b || logBetter(x.w, x.r, b.w, b.r))) b = x; });
    return b;
  }
  function logLast(name, except) {
    var a = logDays(name).filter(function (x) { return x.d !== except; });
    return a.length ? a[a.length - 1] : null;
  }
  /* Anota una serie. Devuelve true si supera la marca anterior. */
  function logAdd(name, w, r, d) {
    name = logBase(name); if (regKind(name) === 'r') w = 0;
    w = Math.max(0, Math.round((+w || 0) * 2) / 2); r = Math.max(0, Math.floor(+r || 0));
    if (!(w > 0 || r > 0) || r > 500 || w > 1000) return null;
    var prev = logBest(name, d), L = db.log[name] = db.log[name] || {}, cur = L[d];
    var e = cur ? { w: cur.w, r: cur.r, s: Math.min(30, cur.s + 1) } : { w: w, r: r, s: 1 };
    if (cur && logBetter(w, r, cur.w, cur.r)) { e.w = w; e.r = r; }
    L[d] = e;
    var ks = Object.keys(L).sort();
    while (ks.length > 120) delete L[ks.shift()];
    save();
    var isPr = !!(prev && logBetter(w, r, prev.w, prev.r));
    if (isPr && !(cur && prev && logBetter(cur.w, cur.r, prev.w, prev.r))) db.rec.pr = (db.rec.pr || 0) + 1;
    save();
    return isPr;
  }
  function logTxt(x) {
    if (!x) return '';
    return (x.r ? x.r + ' rep' : '') + (x.r && x.w ? ' · ' : '') + (x.w ? f1(x.w) + ' kg' : '');
  }

  var storageWarned = false;
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) {
      if (!storageWarned) { storageWarned = true; toast('No se pudieron guardar los cambios en este dispositivo. Liberá espacio o descargá una copia de seguridad.'); }
      return false;
    }
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (/^\d{4}-\d{2}-\d{2}$/.test(o.start || '')) db.start = o.start;
          db.days = o.days && typeof o.days === 'object' ? o.days : {};
          db.shop = o.shop && typeof o.shop === 'object' ? o.shop : {};
          if (o.reminder && /^\d{2}:\d{2}$/.test(o.reminder.time || '')) db.reminder = { time: o.reminder.time, rest: !!o.reminder.rest, app: o.reminder.app !== false };
          if (typeof o.seenWeek === 'number') db.seenWeek = o.seenWeek;
          db.settings = normSettings(o.settings);
          db.block = o.block === 2 ? 2 : 1; db.b1 = DKEY.test(o.b1 || '') ? o.b1 : '';
          db.body = normBody(o.body);
          db.over = normOver(o.over); db.ach = normAch(o.ach); db.rec = normRec(o.rec); db.log = normLog(o.log); db.profile = normProfile(o.profile);
        }
        return;
      }
    } catch (e) { /* datos dañados: se empieza de cero */ }
    /* Una instalación nueva comienza hoy. La migración antigua también usa esta fecha como día 1. */
    db.start = key(new Date());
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

  function dowFor(i) { var o = db.over[key(dayDate(i))]; return o ? o.r : dayDate(i).getDay(); }
  function blockRoutines() { return db.block === 2 && PLAN.rutina2 ? PLAN.rutina2 : PLAN.rutina; }
  /* ---------- Plan adaptable: equipamiento, días por semana y molestias ---------- */
  function weightEx(n) { return (PLAN.registro.peso || []).indexOf(n) >= 0; }
  function adaptRoutine(r, dow, p) {
    var A = PLAN.adapt;
    if (r.type !== 'descanso' && (A.diasOff[p.days] || []).indexOf(dow) >= 0) {
      var d = JSON.parse(JSON.stringify(PLAN.rutina[0])); d.adapted = true; return d;
    }
    if (!r.checklist) return r;
    var o = Object.assign({}, r), work = r.work.slice(), swaps = {}, stages = [], banned = [];
    p.pains.forEach(function (id) { banned = banned.concat(A.optOut[id] || []); });
    if (p.equip !== 'light' && A.equip[p.equip]) stages.push([A.equip[p.equip], p.equip]);
    A.orden.forEach(function (id) { if (p.pains.indexOf(id) >= 0) stages.push([A.pain[id], id]); });
    stages.forEach(function (st) {
      for (var j = 0; j < work.length; j++) {
        var x = work[j], opts = st[0][PLAN.alias[x] || x];
        if (!opts) continue;
        for (var q = 0; q < opts.length; q++) {
          var c = opts[q];
          if (work.indexOf(c) >= 0 || banned.indexOf(c) >= 0 || (p.equip === 'none' && weightEx(c))) continue;
          var prev = swaps[x]; delete swaps[x];
          swaps[c] = { from: prev ? prev.from : x, why: (prev ? prev.why : []).concat(st[1]) };
          work[j] = c;
          break;
        }
      }
    });
    o.work = work; o.swaps = swaps;
    return o;
  }
  var adCache = { k: '', v: null };
  function adaptSet() {
    var p = db.profile, k = db.block + '|' + p.equip + '|' + p.days + '|' + p.pains.join(',');
    if (adCache.v && adCache.k === k) return adCache.v;
    var base = blockRoutines(), out = {};
    Object.keys(base).forEach(function (d) { out[d] = adaptRoutine(base[d], +d, p); });
    adCache = { k: k, v: out };
    return out;
  }
  function profileOn(i) { var p = db.profile; return !!p && p.done && key(dayDate(i)) >= (p.since || ''); }
  function routineFor(i) { var dw = dowFor(i); return (profileOn(i) ? adaptSet() : blockRoutines())[dw]; }
  function planRoutines() { return db.profile.done ? adaptSet() : blockRoutines(); }
  function swapWhy(sw) { return sw.why.map(function (id) { return PLAN.adapt.porque[id]; }).join(' y '); }
  function swapTag(r, x) {
    var sw = r && r.swaps && r.swaps[x];
    return sw ? '<small class="sub adp">Adaptado (' + esc(swapWhy(sw)) + '): reemplaza a ' + esc(PLAN.alias[sw.from] || sw.from) + '</small>' : '';
  }
  function swapFor(name) {
    var rs = planRoutines(), ks = Object.keys(rs);
    for (var n = 0; n < ks.length; n++) { var sw = rs[ks[n]].swaps; if (sw && sw[name]) return sw[name]; }
    return null;
  }
  function optList() {
    var p = db.profile; if (!p.done) return PLAN.opcionales;
    var no = (p.equip === 'none' ? PLAN.adapt.optOut.none : []).slice();
    p.pains.forEach(function (id) { no = no.concat(PLAN.adapt.optOut[id] || []); });
    return PLAN.opcionales.filter(function (o) { return no.indexOf(o.n) < 0; });
  }
  function phaseList(src, type, extra) {
    var l = (src[type] || []).slice(), p = db.profile, out = [];
    (extra || []).forEach(function (id) { out = out.concat(PLAN.adapt.warmOut[id] || []); });
    if (!p.done) return l.filter(function (f) { return out.indexOf(f[0]) < 0; });
    p.pains.forEach(function (id) { out = out.concat(PLAN.adapt.warmOut[id] || []); });
    return l.filter(function (f) { return out.indexOf(f[0]) < 0; });
  }
  function idxOfKey(k) { for (var n = 1; n <= TOTAL; n++) if (key(dayDate(n)) === k) return n; return 0; }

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
      !(e.notes && e.notes.trim()) && !(e.ex && Object.keys(e.ex).length) && !e.vueltas && !(e.opt && e.opt.length) && e.sleep == null && !e.nrg && !e.dur && !e.km && !e.kmw && !e.mw;
    if (empty) delete db.days[k]; else db.days[k] = e;
    save();
    achCheck();
  }

  function stats() {
    var logged = 0, sum = 0, n = 0, sess = 0, i;
    for (i = 1; i <= TOTAL; i++) {
      var e = getE(i);
      if (!isLogged(e)) continue;
      logged++;
      var a = adh(e);
      if (a != null) { sum += a; n++; }
      var r = routineFor(i);
      if (r.type !== 'descanso' && (e.move === 'yes' || e.move === 'part')) sess++;
    }
    var streak = 0, s = Math.min(Math.max(todayIdx(), 0), TOTAL);
    if (s >= 1 && !isLogged(getE(s))) s--;
    while (s >= 1 && isLogged(getE(s))) { streak++; s--; }
    return { logged: logged, avg: n ? sum / n : null, sess: sess, streak: streak };
  }

  /* ---------- Piezas de interfaz ---------- */
  function ring(p, glow) {
    var R = 34, C = 2 * Math.PI * R, off = p == null ? C : C * (1 - p);
    var txt = p == null ? '—' : Math.round(p * 100) + '%';
    var aria = p == null ? 'Sin hábitos registrados en este día' : 'Hábitos de este día: ' + Math.round(p * 100) + ' por ciento';
    return '<svg class="ring' + (glow ? ' glow' : '') + '" viewBox="0 0 84 84" width="88" height="88" role="img" aria-label="' + aria + '">' +
      '<circle cx="42" cy="42" r="' + R + '" class="ring-bg"/>' +
      '<circle cx="42" cy="42" r="' + R + '" class="ring-fg" style="--c:' + C.toFixed(1) + '" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 42 42)"/>' +
      '<text x="42" y="48" text-anchor="middle" class="ring-t">' + txt + '</text></svg>';
  }

  function seg(k, v, label) {
    return '<div class="seg" role="group" aria-label="' + esc(label) + '">' + OPT.map(function (o) {
      return '<button type="button" class="seg-b' + (v === o[0] ? ' on ' + o[0] : '') + (ui.pop === k + ':' + o[0] ? ' pop' : '') + '" data-a="set" data-k="' + k + '" data-v="' + o[0] +
        '" aria-pressed="' + (v === o[0]) + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }

  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }

  /* ---------- Día difícil ---------- */
  function hardHtml() {
    var h = ui.hd, body, A = PLAN.adapt;
    if (h.step === 'menu') {
      body = '<p class="sub">Hay días así, y está bien. Contame qué te pasa y ajusto la sesión de hoy, sin culpa.</p>' +
        '<div class="pchoices">' +
        '<button type="button" class="pchoice" data-a="hshort"><b>Estoy sin energía o con poco tiempo</b><small>Versión corta de unos 10 minutos: una sola vuelta. Cuenta como sesión hecha.</small></button>' +
        '<button type="button" class="pchoice" data-a="hpainstep"><b>Me molesta algo, pero puedo moverme</b><small>Cambio los ejercicios que cargan esa zona, solo por hoy.</small></button>' +
        '<button type="button" class="pchoice" data-a="hhurt"><b>Siento dolor</b><small>Hoy toca descansar. Te cuento por qué.</small></button></div>';
    } else if (h.step === 'pain') {
      body = '<p class="sub">¿Qué zona te molesta? Podés elegir más de una. El cambio vale solo para la sesión de hoy.</p><div class="chipwrap">' +
        A.molestias.map(function (m) {
          var on = h.pains.indexOf(m.id) >= 0;
          return '<button type="button" class="optchip' + (on ? ' on' : '') + '" data-a="hpain" data-v="' + m.id + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '+ ') + esc(m.t) + '</button>';
        }).join('') + '</div>' +
        '<p class="alt">Si la molestia aparece mientras te movés, parás. Más vale una sesión corta que una lesión.</p>' +
        '<div class="row"><button type="button" class="btn primary go" data-a="hgo">Empezar sesión adaptada</button><button type="button" class="btn" data-a="hback">Volver</button></div>';
    } else {
      body = '<p>Con dolor no se entrena: no es un día para forzar. Descansar hoy también es parte del plan.</p>' +
        '<ul class="bm-notes"><li>Evitá los movimientos que lo despiertan y dejá que la zona se calme.</li><li>Si dura más de unos días, va en aumento o te limita en el día a día, consultá a un profesional de la salud.</li><li>Si el dolor es muy fuerte, aparece en el pecho, con falta de aire o mareos, o después de un golpe, pedí atención médica enseguida (en Argentina, 107).</li></ul>' +
        '<div class="row">' + (!getE(ui.day) ? '<button type="button" class="btn primary" data-a="mvopen">Mover la sesión a otro día</button>' : '') +
        '<button type="button" class="btn" data-a="hrest">Marcar descanso de hoy</button><button type="button" class="btn" data-a="close">Cerrar</button></div>';
    }
    return '<div class="sheet-bg" data-a="close"></div><div class="sheet-card plan-card">' +
      '<div class="sheet-head"><div><span class="chip">Día difícil</span><h2>' + (h.step === 'hurt' ? 'Hoy, descanso' : 'Hoy es un día difícil') + '</h2></div><button type="button" class="ico2" data-a="close" aria-label="Cerrar">✕</button></div>' + body + '</div>';
  }
  function hardRender() {
    var sheet = $('#sheet'), old = $('.sheet-card', sheet), top = old ? old.scrollTop : 0;
    sheet.setAttribute('aria-label', 'Día difícil');
    sheet.innerHTML = hardHtml();
    var c = $('.sheet-card', sheet); if (c) c.scrollTop = top;
  }
  function openHard(step) {
    ui.hd = { step: step || 'menu', pains: [] };
    ui.lastFocus = document.activeElement;
    hardRender();
    $('#sheet').hidden = false;
    document.body.classList.add('lock');
    var c = $('.ico2', $('#sheet')); if (c) c.focus({ preventScroll: true });
  }

  /* ---------- Kilómetros de ciclismo ---------- */
  function fKm(v) { return NF_KM.format(Math.round(v * 10) / 10); }
  function kmRow(id, lab, val, step, max, unit, dec) {
    return '<div class="dur-row"><label for="' + id + '">' + lab + '</label><div class="reg-in">' +
      (step ? '<button type="button" class="ico2" data-a="kmstep" data-f="' + id + '" data-s="-' + step + '" aria-label="Restar ' + step + ' ' + unit + '">−</button>' : '') +
      '<input type="number" id="' + id + '" inputmode="' + (dec ? 'decimal' : 'numeric') + '" min="0" max="' + max + '" step="' + (dec ? '0.1' : '1') + '" value="' + (val > 0 ? esc(String(val)) : '') + '" placeholder="0" aria-label="' + esc(lab) + '">' +
      (step ? '<button type="button" class="ico2" data-a="kmstep" data-f="' + id + '" data-s="' + step + '" aria-label="Sumar ' + step + ' ' + unit + '">+</button>' : '') +
      '</div><span class="sub">' + unit + '</span></div>';
  }
  function spdNote(km, min) { return km > 0 && min >= 10 ? '<span class="sub km-sp">' + fKm(km / (min / 60)) + ' km/h promedio</span>' : ''; }
  /* Paseos y kilómetros: bici o caminata, con GPS o a mano. No cambia la sesión del día. */
  function vPaseo(i, r, e) {
    e = e || {};
    var bici = r.type === 'bici', open = ui.kmOpen === i, hasB = e.km > 0, hasW = e.kmw > 0, rows = '';
    if (bici || open || hasB) rows += kmRow('km', '🚲 Bici', e.km, 1, 300, 'km', true) + spdNote(e.km, e.dur);
    if (open || hasW) rows += kmRow('kmw', '🚶 Caminata', e.kmw, 1, 300, 'km', true) + kmRow('mw', '🚶 Tiempo', e.mw, 5, 600, 'min', false) + spdNote(e.kmw, e.mw);
    return '<section class="card paseo"><h2>Paseos y kilómetros</h2>' +
      '<p class="sub">Bici o caminata, con GPS o anotados a mano. No cambia el estado de tu sesión.</p>' + rows +
      '<div class="row"><button type="button" class="btn primary" data-a="trkopen">Registrar con GPS</button>' +
      (open ? '' : '<button type="button" class="btn" data-a="kmopen">Anotar a mano</button>') + '</div></section>';
  }
  function setNum(i, f, v, max, dec) {
    v = dec ? Math.round((+v || 0) * 10) / 10 : Math.floor(+v || 0);
    edit(i, function (e) { if (v > 0) e[f] = Math.min(max, v); else delete e[f]; });
  }
  function setKm(i, v) { setNum(i, 'km', v, 300, true); }
  function kmStats(kf, mf) {
    var wk = [0, 0, 0, 0, 0], tot = 0, n = 0, best = 0, bestV = 0, rides = [], w, i;
    for (w = 1; w <= 5; w++) {
      var rg = weekRange(w);
      for (i = rg[0]; i <= rg[1]; i++) {
        var e = getE(i), k = e && e[kf];
        if (!(k > 0)) continue;
        wk[w - 1] += k; tot += k; n++;
        if (k > best) best = k;
        if (e[mf] >= 10) { var v = k / (e[mf] / 60); if (v <= 60) { rides.push({ i: i, v: v }); if (v > bestV) bestV = v; } }
      }
    }
    return { wk: wk, tot: tot, n: n, best: best, bestV: bestV, rides: rides };
  }
  /* Historial de salidas: barra de km, y al abrir cada una, sus números y su gráfico de ritmo. */
  function ridesList(kf, mf, best) {
    var spf = kf === 'km' ? 'sp' : 'spw', vxf = kf === 'km' ? 'vx' : 'vxw', rtf = kf === 'km' ? 'rt' : 'rtw', rows = [], i, n = 0;
    for (i = TOTAL; i >= 1 && n < 8; i--) {
      var e = getE(i);
      if (!e || !(e[kf] > 0)) continue;
      n++;
      var km = e[kf], mn = e[mf] || 0, v = mn >= 10 ? km / (mn / 60) : 0, sp = e[spf], vx = e[vxf];
      var tiles = '<div class="wk-tiles trk-tiles"><div><b>' + fKm(km) + '</b><small>km</small></div><div><b>' + (mn ? mn : '—') + '</b><small>minutos</small></div><div><b>' + (v ? fKm(v) : '—') + '</b><small>km/h prom.</small></div></div>';
      rows.push('<details class="ride"><summary><span class="rd-d">' + fRide(i) + '</span><span class="rd-bar"><i style="width:' + Math.max(6, Math.round(km / best * 100)) + '%"></i></span><b class="rd-km">' + fKm(km) + ' km</b></summary>' +
        '<div class="rd-body">' + tiles + (vx > 0 ? '<p class="sub" style="text-align:center;margin:0">Velocidad máxima: <b>' + Math.round(vx) + ' km/h</b></p>' : '') +
        routeSvg(e[rtf], v) + (sp && sp.length >= 3 ? paceSvg(sp, v, mn) : '<p class="sub" style="text-align:center">Esta salida no tiene gráfico de ritmo (se anotó a mano o es anterior a esta mejora).</p>') +
        '<button type="button" class="link" data-a="goday" data-i="' + i + '">Ver ese día</button></div></details>');
    }
    return rows.length ? '<h3 class="rides-h">Tus salidas</h3><div class="rides">' + rows.join('') + '</div>' : '';
  }
  function vKmCard(title, kf, mf, emptyTxt) {
    var m = kmStats(kf, mf), body;
    if (!m.n) {
      body = emptyArt('tiempo') + '<p class="sub" style="text-align:center">' + emptyTxt + '</p>';
    } else {
      var mx = Math.max.apply(null, m.wk) || 1, bars = '', cw = Math.max(1, Math.ceil(clampDay(todayIdx()) / 7));
      m.wk.forEach(function (v, k) {
        var h = Math.max(v ? 4 : 2, v / mx * 58), px = 14 + k * 56;
        bars += '<rect x="' + px + '" y="' + (70 - h).toFixed(1) + '" width="40" height="' + h.toFixed(1) + '" rx="5" class="lg-bar' + (k + 1 === cw ? ' last' : '') + '"/>' +
          '<text x="' + (px + 20) + '" y="' + (66 - h).toFixed(1) + '" text-anchor="middle" class="lg-v">' + (v ? fKm(v) : '') + '</text>' +
          '<text x="' + (px + 20) + '" y="86" text-anchor="middle" class="lg-d">Sem ' + (k + 1) + '</text>';
      });
      var cmp = '';
      if (cw > 1 && (m.wk[cw - 1] > 0 || m.wk[cw - 2] > 0)) {
        var df = m.wk[cw - 1] - m.wk[cw - 2];
        cmp = '<p class="sub km-cmp">Esta semana: <b>' + fKm(m.wk[cw - 1]) + ' km</b>' + (m.wk[cw - 2] > 0 ? ' · ' + (df >= 0 ? '+' : '−') + fKm(Math.abs(df)) + ' km respecto de la anterior.' : '.') + '</p>';
      }
      var line = '';
      if (m.rides.length >= 2) {
        var vs = m.rides.map(function (x) { return x.v; }), lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), sp = (hi - lo) || 1;
        var pts = vs.map(function (v, k) { return (14 + k * (272 / (vs.length - 1))).toFixed(1) + ',' + (60 - (v - lo) / sp * 44).toFixed(1); });
        line = '<figure class="lg-fig"><svg viewBox="0 0 300 74" role="img" aria-label="Velocidad promedio por salida"><polyline points="' + pts.join(' ') + '" class="lg-line" fill="none"/>' +
          pts.map(function (p) { var q = p.split(','); return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="3.5" class="lg-dot"/>'; }).join('') + '</svg><figcaption class="sub">Velocidad promedio por salida (km/h)</figcaption></figure>';
      }
      body = '<div class="reg-sum"><div><small>Total</small><b>' + fKm(m.tot) + ' km</b></div><div><small>Salidas</small><b>' + m.n + '</b></div><div><small>Más larga</small><b>' + fKm(m.best) + ' km</b></div>' + (m.bestV ? '<div><small>Mejor ritmo</small><b>' + fKm(m.bestV) + ' km/h</b></div>' : '') + '</div>' +
        '<figure class="lg-fig"><svg viewBox="0 0 300 96" role="img" aria-label="Kilómetros por semana">' + bars + '</svg><figcaption class="sub">Kilómetros por semana</figcaption></figure>' + cmp + line + ridesList(kf, mf, m.best || 1);
    }
    return '<section class="card tiempo"><h2>' + title + '</h2>' + body + '</section>';
  }
  function vCiclismo() { return vKmCard('Tu ciclismo', 'km', 'dur', 'Todavía no hay kilómetros. Anotalos en Hoy o registrá un paseo con GPS.'); }
  function vCaminatas() {
    if (!kmStats('kmw', 'mw').n) return '';
    return vKmCard('Tus caminatas', 'kmw', 'mw', '');
  }

  /* ---------- GPS opcional (solo con la pantalla encendida) ---------- */
  var gps = null;
  function gpsOk() { return !!(navigator.geolocation); }
  function hav(a, b) {
    var R = 6371000, r = Math.PI / 180, dp = (b.lat - a.lat) * r, dl = (b.lon - a.lon) * r;
    var x = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(x)));
  }
  /* Procesa una lectura: descarta las imprecisas, el ruido parado y los saltos imposibles. No guarda la ruta. */
  function gpsFix(c, t) {
    if (!gps) return;
    var g = gps;
    if (g.paused) return;
    g.acc = c.accuracy;
    if (!(c.accuracy <= 30)) { g.st = 'weak'; gpsPaint(); return; }
    var p = { lat: c.latitude, lon: c.longitude }, gap = g.fixT && (t - g.fixT) / 1000 > 30;
    g.fixT = t;
    if (!g.last || gap) { g.last = p; g.lastT = t; g.jump = 0; g.st = 'run'; gpsPaint(); return; }
    var d = hav(g.last, p), dt = (t - g.lastT) / 1000;
    if (dt <= 0) return;
    g.st = 'run';
    if (d >= 5) {
      if (d / dt > 20 && g.jump < 3) { g.jump++; }
      else { g.m += d; g.last = p; g.lastT = t; g.jump = 0; g.spd = Math.min(70, d / dt * 3.6); if (g.spd > g.vmax) g.vmax = g.spd; gpsPt(p, t, g.spd); }
    } else if (dt > 4) { g.spd = 0; }
    gpsPaint();
  }
  /* Silueta: solo mientras dura la salida se guardan puntos en memoria; al terminar queda una forma de ~40 puntos normalizada (0-100), sin coordenadas reales. */
  function gpsPt(p, t, v) {
    var g = gps;
    if (!db.settings.route) return;
    if (!g.rp) g.rp = [];
    var l = g.rp[g.rp.length - 1];
    if (l && t - l[3] < 8000 && hav({ lat: l[0], lon: l[1] }, p) < 15) return;
    g.rp.push([p.lat, p.lon, v, t]);
    if (g.rp.length > 1200) g.rp = g.rp.filter(function (q, k) { return k % 2 === 0; });
  }
  function routeShape(rp, km) {
    if (!rp || rp.length < 8 || !(km >= 0.3)) return null;
    var n = Math.min(40, rp.length), a = [], k, lat0 = rp[0][0] * Math.PI / 180, cl = Math.cos(lat0);
    for (k = 0; k < n; k++) a.push(rp[Math.round(k * (rp.length - 1) / (n - 1))]);
    var xs = a.map(function (q) { return q[1] * cl; }), ys = a.map(function (q) { return -q[0]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
    var sc = Math.max(x1 - x0, y1 - y0);
    if (!(sc > 0)) return null;
    var ox = (100 - (x1 - x0) / sc * 100) / 2, oy = (100 - (y1 - y0) / sc * 100) / 2, out = [];
    a.forEach(function (q, j) { out.push(Math.round(ox + (xs[j] - x0) / sc * 100), Math.round(oy + (ys[j] - y0) / sc * 100), Math.round(q[2])); });
    return out;
  }
  var rtN = 0;
  function routeSvg(rt, avg) {
    if (!Array.isArray(rt) || rt.length < 12 || rt.length % 3) return '';
    var pts = [], k, ok = true;
    for (k = 0; k < rt.length; k += 3) {
      var x = +rt[k], y = +rt[k + 1], v = +rt[k + 2];
      if (!(x >= 0 && x <= 100 && y >= 0 && y <= 100)) { ok = false; break; }
      pts.push([20 + x * 1.6, 20 + y * 1.6, v > 0 ? v : 0]);
    }
    if (!ok) return '';
    var vm = avg > 0 ? avg : (pts.reduce(function (s, q) { return s + q[2]; }, 0) / pts.length || 1), segs = '', id = 'rt' + (++rtN), j;
    for (j = 1; j < pts.length; j++) {
      var v = (pts[j][2] + pts[j - 1][2]) / 2, c = v >= vm * 1.15 ? 'f' : (v <= vm * 0.7 ? 's' : 'm');
      segs += '<line x1="' + pts[j - 1][0].toFixed(1) + '" y1="' + pts[j - 1][1].toFixed(1) + '" x2="' + pts[j][0].toFixed(1) + '" y2="' + pts[j][1].toFixed(1) + '" class="rt-' + c + '"/>';
    }
    var grid = '', cont = '';
    for (j = 1; j < 6; j++) grid += '<line x1="' + j * 50 + '" y1="0" x2="' + j * 50 + '" y2="200"/>' + (j < 4 ? '<line x1="0" y1="' + j * 50 + '" x2="300" y2="' + j * 50 + '"/>' : '');
    for (j = 0; j < 5; j++) cont += '<ellipse cx="150" cy="100" rx="' + (40 + j * 34) + '" ry="' + (28 + j * 24) + '"/>';
    var e = pts[pts.length - 1], s0 = pts[0];
    return '<figure class="lg-fig rt-fig"><svg viewBox="0 0 300 200" role="img" aria-label="Silueta del recorrido, sin mapa. Verde: ritmo normal, naranja: más rápido, rojo: más lento.">' +
      '<defs><clipPath id="' + id + '"><rect width="300" height="200" rx="14"/></clipPath></defs><g clip-path="url(#' + id + ')"><rect width="300" height="200" class="rt-bg"/>' +
      '<g class="rt-grid">' + grid + '</g><g class="rt-cont">' + cont + '</g></g>' +
      '<g class="rt-line" fill="none" stroke-linecap="round" stroke-linejoin="round">' + segs + '</g>' +
      '<circle cx="' + s0[0].toFixed(1) + '" cy="' + s0[1].toFixed(1) + '" r="6" class="rt-s"/><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="6" class="rt-e"/></svg>' +
      '<figcaption class="sub">Silueta del recorrido · <span class="rt-k m">ritmo normal</span> <span class="rt-k f">más rápido</span> <span class="rt-k s">más lento</span></figcaption></figure>';
  }
  function gpsWatch() {
    if (!gps || gps.paused || !gpsOk() || gps.id != null) return;
    try {
      gps.id = navigator.geolocation.watchPosition(function (pos) {
        if (gps && !gps.paused) gpsFix(pos.coords, pos.timestamp || Date.now());
      }, function (err) {
        if (!gps || gps.paused) return;
        gps.st = err && err.code === 1 ? 'denied' : (err && err.code === 3 ? 'wait' : 'err'); gpsPaint();
      }, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
    } catch (e) { gps.st = 'err'; }
  }
  function gpsStart() {
    if (gps || !gpsOk()) return;
    gps = { m: 0, last: null, lastT: 0, fixT: 0, spd: 0, st: 'wait', jump: 0, act: 0, segT: Date.now(), paused: false, hid: false, id: null, sp: [], sm: 0, smT: 0, vmax: 0, hit: false };
    gpsWatch(); wakeLock(true);
  }
  /* Una muestra de velocidad cada 30 s de movimiento activo. Solo se guardan velocidades, nunca la ubicación. */
  function gpsSample(fin) {
    var g = gps;
    if (!g || g.paused || g.sp.length >= 480) return;
    var ms = gpsMs(), dt = ms - g.smT;
    if (dt >= 30000 || (fin && dt >= 15000)) {
      g.sp.push(Math.round(Math.min(70, Math.max(0, (g.m - g.sm) / (dt / 1000) * 3.6)) * 10) / 10);
      g.sm = g.m; g.smT = ms;
    }
  }
  function gpsAvg() { var h = gpsMs() / 3600000; return gps && h > 0.0083 ? gps.m / 1000 / h : 0; }
  function gpsStop() {
    gpsSample(true);
    var out = gps ? { km: gps.m / 1000, st: gps.st, sp: gps.sp, vmax: gps.vmax, rt: routeShape(gps.rp, gps.m / 1000) } : null;
    if (gps && gps.id != null) { try { navigator.geolocation.clearWatch(gps.id); } catch (e) { /* sin GPS */ } }
    gps = null;
    return out;
  }
  function gpsMs() { return gps ? gps.act + (gps.paused ? 0 : Date.now() - gps.segT) : 0; }
  var RING_C = 2 * Math.PI * 92;
  function sparkPts(a, W, H, pad) {
    if (a.length < 2) return '0,' + H;
    var mx = Math.max.apply(null, a.concat([10]));
    return a.map(function (v, k) { return (pad + k * ((W - 2 * pad) / (a.length - 1))).toFixed(1) + ',' + (H - pad - v / mx * (H - 2 * pad)).toFixed(1); }).join(' ');
  }
  /* Gráfico de ritmo de una salida: velocidad (km/h) a lo largo del tiempo, con la línea del promedio. */
  var paceN = 0;
  function paceSvg(sp, avg, mins) {
    if (!sp || sp.length < 3) return '';
    var W = 300, H = 118, x0 = 14, x1 = 288, yb = 92, yt = 16, mx = Math.max.apply(null, sp) * 1.12 || 1, id = 'pg' + (++paceN);
    var pts = sp.map(function (v, k) { return [x0 + k * ((x1 - x0) / (sp.length - 1)), yb - v / mx * (yb - yt)]; });
    var line = pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    var area = 'M' + x0 + ',' + yb + ' L' + line.replace(/ /g, ' L') + ' L' + x1 + ',' + yb + ' Z';
    var ay = avg > 0 ? yb - Math.min(avg, mx) / mx * (yb - yt) : null, hi = sp.indexOf(Math.max.apply(null, sp));
    return '<figure class="lg-fig pace"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Ritmo durante la salida: velocidad en km/h a lo largo del tiempo">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".38"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>' +
      '<line x1="' + x0 + '" y1="' + yb + '" x2="' + x1 + '" y2="' + yb + '" class="pc-base"/>' +
      '<path d="' + area + '" fill="url(#' + id + ')"/><polyline points="' + line + '" class="lg-line" fill="none"/>' +
      (ay != null ? '<line x1="' + x0 + '" y1="' + ay.toFixed(1) + '" x2="' + x1 + '" y2="' + ay.toFixed(1) + '" class="pc-avg"/><text x="' + x1 + '" y="' + (ay - 5).toFixed(1) + '" text-anchor="end" class="lg-d">prom. ' + Math.round(avg) + ' km/h</text>' : '') +
      '<circle cx="' + pts[hi][0].toFixed(1) + '" cy="' + pts[hi][1].toFixed(1) + '" r="4" class="lg-dot"/><text x="' + Math.min(x1 - 14, Math.max(x0 + 14, pts[hi][0])).toFixed(1) + '" y="' + Math.max(11, pts[hi][1] - 7).toFixed(1) + '" text-anchor="middle" class="lg-v">' + Math.round(sp[hi]) + '</text>' +
      '<text x="' + x0 + '" y="' + (yb + 15) + '" class="lg-d">0 min</text><text x="' + x1 + '" y="' + (yb + 15) + '" text-anchor="end" class="lg-d">' + (mins || Math.round(sp.length / 2)) + ' min</text></svg>' +
      '<figcaption class="sub">Ritmo durante la salida (km/h)</figcaption></figure>';
  }
  var GPSMSG = {
    wait: 'Buscando señal GPS… mantené la pantalla encendida y, si podés, salí al aire libre.',
    weak: 'Señal débil (± poca precisión). Seguí rodando; los km se suman cuando mejora.',
    run: 'GPS activo · registrando',
    denied: 'Sin permiso de ubicación. Activá la ubicación para esta app en Ajustes del celular, o cargá los km a mano al terminar.',
    err: 'No se pudo usar el GPS (sensor o sistema). Cargá los km a mano al terminar la salida.',
    pause: 'Pausado: con la app en segundo plano no se suman kilómetros.'
  };
  function gpsPaint() {
    if (!gps) return;
    var km = fKm(gps.m / 1000), sp = Math.round(gps.spd || 0), el = fmt(Math.floor(gpsMs() / 1000));
    gpsSample(false);
    var st = GPSMSG[gps.st] || '', av = gpsAvg();
    if (tk && tk.goal > 0 && !gps.hit && gps.m / 1000 >= tk.goal) {
      gps.hit = true; toast('¡Meta alcanzada: ' + fKm(tk.goal) + ' km!'); say('Meta alcanzada');
      try { if (navigator.vibrate) navigator.vibrate([500, 150, 500, 150, 700]); } catch (e) { /* sin vibración */ }
    }
    if (gps.st === 'run' && gps.acc) st = 'GPS activo · ±' + Math.round(gps.acc) + ' m';
    if (gps.st === 'weak' && gps.acc) st = 'Señal débil · ±' + Math.round(gps.acc) + ' m. Seguí rodando.';
    var nodes = document.querySelectorAll('[data-gps]');
    for (var k = 0; k < nodes.length; k++) {
      var w = nodes[k].dataset.gps;
      if (w === 'ring') {
        var pr = tk && tk.goal > 0 ? Math.min(1, gps.m / 1000 / tk.goal) : (gpsMs() % 60000) / 60000;
        nodes[k].setAttribute('stroke-dashoffset', (RING_C * (1 - pr)).toFixed(1));
      } else if (w === 'spark') nodes[k].setAttribute('points', sparkPts(gps.sp.concat([gps.spd || 0]).slice(-40), 280, 44, 2));
      else nodes[k].textContent = w === 'km' ? km : w === 'spd' ? String(sp) : w === 'el' ? el : w === 'avg' ? String(Math.round(av)) : w === 'max' ? String(Math.round(gps.vmax || 0)) : st;
    }
  }
  function gpsPanel() {
    if (!gps) return '';
    return '<div class="gps-live"><div><b data-gps="km">0</b><small>km</small></div><div><b data-gps="spd">0</b><small>km/h ahora</small></div><div><b data-gps="avg">0</b><small>km/h prom.</small></div>' +
      '<button type="button" class="btn" data-a="gblack">Pantalla negra</button></div>' + lockSwitch() +
      '<p class="sub gps-st" data-gps="st"></p>' +
      '<p class="foot">El GPS solo funciona con la pantalla encendida. Si bloqueás el celular, los km se pausan.</p>';
  }
  function blackHtml() {
    var lk = db.settings.blackLock;
    return '<div class="blackout' + (lk ? ' locked' : '') + '"' + (lk ? ' data-lock="1"' : ' data-a="gblack"') + ' role="button" tabindex="0" aria-label="' + (lk ? 'Mantené apretado para volver a la pantalla normal' : 'Tocá para volver a la pantalla normal') + '"><div class="bo-in"><b><span data-gps="km">0</span> km</b>' +
      '<span><span data-gps="el">00:00</span> · <span data-gps="spd">0</span> km/h</span><small data-gps="st"></small><small>' + (lk ? '🔒 Mantené apretado para volver' : 'Tocá para volver') + '</small></div>' + (lk ? '<i class="bo-fill"></i>' : '') + '</div>';
  }
  function lockSwitch() {
    return '<label class="switch sw-mini"><input type="checkbox" data-a="sbl"' + (db.settings.blackLock ? ' checked' : '') + '><span>Bloquear el toque en la pantalla negra</span></label>';
  }
  document.addEventListener('visibilitychange', function () {
    if (!gps) return;
    if (document.hidden && !gps.paused) {
      /* En una PWA el navegador puede suspender geolocalización en segundo plano.
         Cerramos el tramo activo y detenemos watchPosition para no sumar saltos al volver. */
      gps.act += Math.max(0, Date.now() - gps.segT);
      gps.paused = true; gps.hid = true; gps.spd = 0; gps.st = 'pause';
      if (gps.id != null) { try { navigator.geolocation.clearWatch(gps.id); } catch (e) {} gps.id = null; }
      wakeLock(false); gpsPaint();
      if (tk) tk.st = 'pause';
    } else if (!document.hidden && gps.hid) {
      gps.hid = false; gps.last = null; gps.fixT = 0;
      if (!tk) { gps.paused = false; gps.segT = Date.now(); gps.st = 'wait'; gpsWatch(); wakeLock(true); }
      if (tk) trkRender();
      gpsPaint();
      toast(tk ? 'El GPS quedó en pausa al salir de la app. Tocá «Seguir» para reanudar el registro.' : 'Volvimos a buscar la señal GPS. Los km del rato que estuviste afuera no se suman.');
    }
  });

  /* Voz guiada: español rioplatense (es-AR) cuando el sistema lo ofrece. */
  var voiceAR = null, voicesReady = false;
  function pickVoice() {
    if (!('speechSynthesis' in window)) return null;
    try {
      var list = speechSynthesis.getVoices() || [], i, v, pref = null;
      for (i = 0; i < list.length; i++) {
        v = list[i];
        var lang = (v.lang || '').toLowerCase(), name = (v.name || '').toLowerCase();
        if (lang === 'es-ar' || lang.indexOf('es-ar') === 0) return v;
        if (!pref && (lang === 'es-uy' || lang.indexOf('es-uy') === 0)) pref = v;
        if (!pref && (name.indexOf('argentina') >= 0 || name.indexOf('rioplatense') >= 0 || name.indexOf('latam') >= 0)) pref = v;
        if (!pref && lang.indexOf('es-') === 0) pref = v;
        if (!pref && lang === 'es') pref = v;
      }
      return pref;
    } catch (e) { return null; }
  }
  if ('speechSynthesis' in window) {
    try {
      speechSynthesis.addEventListener('voiceschanged', function () { voiceAR = pickVoice(); voicesReady = true; });
      voiceAR = pickVoice();
    } catch (e) { /* sin voces */ }
  }
  function say(text) {
    if (!db.settings.voice || !text || !('speechSynthesis' in window)) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text));
      u.lang = 'es-AR';
      u.rate = 0.98;
      u.pitch = 1;
      if (!voiceAR) voiceAR = pickVoice();
      if (voiceAR) u.voice = voiceAR;
      speechSynthesis.speak(u);
    } catch (e) { /* sin voz */ }
  }

  /* ---------- Paseo libre con GPS (cronómetro suelto, bici o caminata) ---------- */
  var tk = null, tkId = null;
  function trkOpen() {
    if (!gpsOk()) { toast('Este dispositivo no tiene GPS disponible. Anotá los kilómetros a mano.'); return; }
    tk = { day: ui.day, act: 'bici', st: 'idle', black: false, armed: false, km: 0, min: 0, goal: 0, sp: [], vmax: 0 };
    ui.lastFocus = document.activeElement;
    document.body.classList.add('lock');
    $('#trk').hidden = false;
    trkRender();
  }
  function trkClose() {
    clearInterval(tkId); tkId = null;
    gpsStop();
    if (!gd) wakeLock(false);
    tk = null;
    var h = $('#trk'); h.hidden = true; h.innerHTML = '';
    if (!gd) document.body.classList.remove('lock');
    render(true);
  }
  function trkGo() {
    if (gps) return;
    gpsStart();
    tk.st = 'run'; tk.armed = false;
    tkId = setInterval(gpsPaint, 1000);
    trkRender();
  }
  function trkPause() {
    if (!gps) return;
    if (tk.st === 'run') {
      gps.act += Math.max(0, Date.now() - gps.segT); gps.paused = true; gps.spd = 0;
      if (gps.id != null) { try { navigator.geolocation.clearWatch(gps.id); } catch (e) {} gps.id = null; }
      tk.st = 'pause';
    } else {
      gps.paused = false; gps.segT = Date.now(); gps.last = null; gps.fixT = 0; gps.st = 'wait';
      gpsWatch(); wakeLock(true); tk.st = 'run';
    }
    trkRender();
  }
  function trkStop() {
    var ms = gpsMs(), g = gpsStop();
    clearInterval(tkId); tkId = null;
    if (!gd) wakeLock(false);
    tk.km = g ? Math.round(g.km * 10) / 10 : 0;
    tk.min = ms >= 30000 ? Math.max(1, Math.round(ms / 60000)) : 0;
    tk.rt = g ? g.rt : null; tk.sp = g ? g.sp : []; tk.vmax = g ? Math.round(g.vmax * 10) / 10 : 0;
    tk.prev = prevRide(tk.act === 'walk' ? 'kmw' : 'km', tk.act === 'walk' ? 'mw' : 'dur', tk.day);
    tk.st = 'done'; tk.armed = false;
    trkRender();
  }
  /* Última salida anterior a un día (para comparar). */
  function prevRide(kf, mf, day) {
    for (var i = day - 1; i >= 1; i--) {
      var e = getE(i);
      if (e && e[kf] > 0) return { i: i, km: e[kf], min: e[mf] || 0, v: e[mf] >= 10 ? e[kf] / (e[mf] / 60) : 0 };
    }
    return null;
  }
  function trkSave() {
    var km = Math.round((+tk.km || 0) * 10) / 10, min = tk.min, kf = tk.act === 'walk' ? 'kmw' : 'km', mf = tk.act === 'walk' ? 'mw' : 'dur', day = tk.day;
    if (km > 0 || min > 0) {
      edit(day, function (e) {
        if (km > 0) e[kf] = Math.min(300, Math.round(((+e[kf] || 0) + km) * 10) / 10);
        if (min > 0) e[mf] = Math.min(600, (+e[mf] || 0) + min);
        if (km > 0 && tk.sp && tk.sp.length >= 3) { e[tk.act === 'walk' ? 'spw' : 'sp'] = tk.sp.slice(0, 480); if (tk.vmax > 0) e[tk.act === 'walk' ? 'vxw' : 'vx'] = tk.vmax; }
        if (km > 0 && tk.rt) e[tk.act === 'walk' ? 'rtw' : 'rt'] = tk.rt;
      });
    }
    trkClose();
    toast(km > 0 ? 'Guardado: ' + fKm(km) + ' km.' : 'Guardado.');
  }
  function trkHtml() {
    var t = tk, w = t.act === 'walk', body = '';
    var head = '<div class="g-top"><button type="button" class="ico2" data-a="tx" aria-label="Salir"' + '>✕</button><div class="g-prog"><i style="width:' + (t.st === 'done' ? 100 : 0) + '%"></i></div><span class="g-count"></span></div>';
    var alert = t.armed ? '<div class="alt warn g-exit"><b>¿Salir del paseo?</b> Se pierde este registro.<div class="row"><button type="button" class="btn" data-a="tx">Seguir</button><button type="button" class="btn danger" data-a="tclose">Descartar</button></div></div>' : '';
    if (t.st === 'idle') {
      var goals = w ? [0, 2, 5, 8] : [0, 5, 10, 20];
      body = '<div class="g-body"><span class="chip">Paseo libre</span><h2 class="g-title">Registrar con GPS</h2>' +
        '<div class="tchips" role="group" aria-label="Tipo de paseo">' +
        ['bici', 'walk'].map(function (a) { return '<button type="button" class="dchip' + (t.act === a ? ' on' : '') + '" data-a="tact" data-v="' + a + '" aria-pressed="' + (t.act === a) + '">' + (a === 'bici' ? '🚲 Bici' : '🚶 Caminata') + '</button>'; }).join('') + '</div>' +
        '<h3 class="g-sub">Meta de la salida</h3><div class="tchips" role="group" aria-label="Meta de kilómetros">' +
        goals.map(function (gk) { return '<button type="button" class="dchip' + (t.goal === gk ? ' on' : '') + '" data-a="tgoal" data-v="' + gk + '" aria-pressed="' + (t.goal === gk) + '">' + (gk ? gk + ' km' : 'Libre') + '</button>'; }).join('') + '</div>' +
        '<p class="sub">Pide permiso de ubicación solo ahora. Dejá la pantalla encendida (podés usar la pantalla negra). No se guarda tu ruta: solo los kilómetros, el tiempo y tu ritmo.</p>' +
        '<div class="g-actions"><button type="button" class="g-big g-focus" data-a="tgo">Iniciar</button><button type="button" class="btn" data-a="tclose">Cancelar</button></div></div>';
    } else if (t.st === 'done') {
      var sp = t.min >= 1 && t.km > 0 ? t.km / (t.min / 60) : 0, pv = t.prev, badges = '', cmp = '';
      var kfD = w ? 'kmw' : 'km', mfD = w ? 'mw' : 'dur', ms0 = kmStats(kfD, mfD);
      if (t.km > 0) {
        if (!pv) badges += '<span class="badge-r">🎉 Tu primera salida registrada</span>';
        else {
          if (t.km > ms0.best) badges += '<span class="badge-r">🏅 Tu salida más larga</span>';
          if (sp > 0 && ms0.bestV > 0 && sp > ms0.bestV) badges += '<span class="badge-r">⚡ Tu mejor ritmo promedio</span>';
          var dk = t.km - pv.km, dv = sp && pv.v ? sp - pv.v : null;
          cmp = '<p class="sub trk-cmp">Respecto de tu salida anterior (' + fRide(pv.i) + ', ' + fKm(pv.km) + ' km): <b>' + (dk >= 0 ? '+' : '−') + fKm(Math.abs(dk)) + ' km</b>' + (dv != null ? ' y <b>' + (dv >= 0 ? '+' : '−') + fKm(Math.abs(dv)) + ' km/h</b> de promedio' : '') + '.</p>';
        }
      }
      body = '<div class="g-body g-done"><h2 class="g-title" style="text-align:center">' + (w ? 'Caminata terminada' : 'Paseo terminado') + '</h2>' + (badges ? '<div class="badges-r">' + badges + '</div>' : '') +
        '<div class="wk-tiles trk-tiles"><div><b>' + fKm(t.km) + '</b><small>km</small></div><div><b>' + t.min + '</b><small>minutos</small></div><div><b>' + (sp ? fKm(sp) : '—') + '</b><small>km/h promedio</small></div></div>' +
        (t.vmax > 0 ? '<p class="sub" style="text-align:center;margin:0">Velocidad máxima: <b>' + Math.round(t.vmax) + ' km/h</b></p>' : '') +
        routeSvg(t.rt, sp) + paceSvg(t.sp, sp, t.min) + cmp +
        '<div class="dur-row"><label for="trkkm">Kilómetros (podés corregirlos)</label><div class="reg-in"><input type="number" id="trkkm" inputmode="decimal" min="0" max="300" step="0.1" value="' + (t.km > 0 ? esc(String(t.km)) : '') + '" placeholder="0" aria-label="Kilómetros recorridos"></div><span class="sub">km</span></div>' +
        '<p class="sub" style="text-align:center">Se suma a tu ' + (w ? 'caminata' : 'ciclismo') + ' de hoy.</p>' +
        '<div class="g-actions"><button type="button" class="g-big g-focus" data-a="tsave">Guardar</button><button type="button" class="btn" data-a="tx">Descartar</button></div></div>';
    } else {
      body = '<div class="g-body g-rest trk-live"><span class="chip">' + (w ? '🚶 Caminata' : '🚲 Bici') + (t.st === 'pause' ? ' · En pausa' : '') + (t.goal > 0 ? ' · Meta ' + t.goal + ' km' : '') + '</span>' +
        '<div class="trk-ring' + (t.st === 'pause' ? ' paused' : '') + '"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="92" class="rg-track"/><circle cx="110" cy="110" r="92" class="rg-prog" data-gps="ring" stroke-dasharray="' + RING_C.toFixed(1) + '" stroke-dashoffset="' + RING_C.toFixed(1) + '" transform="rotate(-90 110 110)"/></svg>' +
        '<div class="rg-in"><b data-gps="km">0</b><small>km</small><span role="timer" data-gps="el">00:00</span></div></div>' +
        '<div class="gps-live trk-tiles3"><div><b data-gps="spd">0</b><small>km/h ahora</small></div><div><b data-gps="avg">0</b><small>km/h promedio</small></div><div><b data-gps="max">0</b><small>km/h máx.</small></div></div>' +
        '<svg class="live-spark" viewBox="0 0 280 44" aria-hidden="true"><polyline data-gps="spark" points="0,44" fill="none"/></svg>' +
        '<p class="sub gps-st" data-gps="st"></p>' +
        '<div class="g-actions"><div class="row2"><button type="button" class="btn" data-a="tpause">' + (t.st === 'run' ? 'Pausar' : 'Seguir') + '</button><button type="button" class="btn" data-a="gblack">Pantalla negra</button></div>' + lockSwitch() +
        '<button type="button" class="g-big g-focus" data-a="tstop">Terminar</button></div></div>';
    }
    return head + alert + body;
  }
  function trkRender() {
    var h = $('#trk');
    if (!tk) { h.hidden = true; h.innerHTML = ''; return; }
    h.innerHTML = trkHtml() + (tk.black && gps ? blackHtml() : '');
    gpsPaint();
    var f = $('.g-focus', h);
    if (f) f.focus({ preventScroll: true });
  }

  /* ---------- Armá tu plan ---------- */
  function planSummary() {
    var p = db.profile;
    if (!p.done) return 'Plan estándar: 5 días con mancuernas o botellas, sin molestias. Podés adaptarlo a tu equipamiento, tus días y tus molestias.';
    var eq = PLAN.adapt.equipos.filter(function (x) { return x.id === p.equip; })[0].t;
    return eq + ' · ' + p.days + ' días por semana' + (p.pains.length ? ' · cuidando ' + p.pains.map(function (id) { return PLAN.adapt.porque[id]; }).join(', ') : '');
  }
  function vPlanCard() {
    var p = db.profile;
    if (p.done) return '<p class="plan-line">Tu plan: <b>' + esc(planSummary()) + '</b> <button type="button" class="link" data-a="popen">Cambiar</button></p>';
    if (p.skip) return '';
    return '<section class="card plan-cta"><span class="chip">Nuevo</span><h2>Armá tu plan a medida</h2>' +
      '<p class="sub">Contanos qué tenés a mano, cuántos días querés entrenar y si hay alguna molestia. La app cambia los ejercicios por vos.</p>' +
      '<div class="row"><button type="button" class="btn primary go" data-a="popen">Personalizar</button><button type="button" class="btn" data-a="pskip">Ahora no</button></div></section>';
  }
  var DAYTXT = { 5: 'Fuerza tres días, ciclismo y recuperación activa. El sábado sigue siendo opcional.', 4: 'Se saca la recuperación activa del jueves y queda como descanso.', 3: 'Solo las tres sesiones de fuerza (lunes, miércoles y viernes). Martes y jueves son de descanso.' };
  function planHtml() {
    var d = ui.pd, A = PLAN.adapt, base = blockRoutines();
    var eq = A.equipos.map(function (x) {
      return '<button type="button" class="pchoice' + (d.equip === x.id ? ' on' : '') + '" data-a="peq" data-v="' + x.id + '" aria-pressed="' + (d.equip === x.id) + '"><b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></button>';
    }).join('');
    var dy = [3, 4, 5].map(function (n) {
      return '<button type="button" class="dchip' + (d.days === n ? ' on' : '') + '" data-a="pdays" data-v="' + n + '" aria-pressed="' + (d.days === n) + '">' + n + ' días</button>';
    }).join('');
    var pn = A.molestias.map(function (m) {
      var on = d.pains.indexOf(m.id) >= 0;
      return '<button type="button" class="optchip' + (on ? ' on' : '') + '" data-a="ppain" data-v="' + m.id + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '+ ') + esc(m.t) + '</button>';
    }).join('');
    var tips = A.molestias.filter(function (m) { return d.pains.indexOf(m.id) >= 0; }).map(function (m) { return '<p class="alt"><b>' + esc(m.t) + ':</b> ' + esc(m.tip) + '</p>'; }).join('');
    var week = PLAN.orden.map(function (dow) {
      var r = adaptRoutine(base[dow], dow, d), w = '';
      if (r.checklist) w = '<small class="sub">' + r.work.map(function (x) { return r.swaps && r.swaps[x] ? '<span class="sw">' + esc(x) + '</span>' : esc(x); }).join(' · ') + '</small>';
      return '<li><b>' + PLAN.diasCorto[dow] + '</b><span>' + esc(r.name) + w + '</span></li>';
    }).join('');
    var anyLogged = Object.keys(db.days).some(function (k) { return isLogged(db.days[k]); });
    return '<div class="sheet-bg" data-a="close"></div><div class="sheet-card plan-card">' +
      '<div class="sheet-head"><div><span class="chip">Plan a medida</span><h2>Armá tu plan</h2></div><button type="button" class="ico2" data-a="close" aria-label="Cerrar">✕</button></div>' +
      '<p class="sub">Se guarda solo en este dispositivo y lo podés cambiar cuando quieras.</p>' +
      '<h3>¿Con qué contás?</h3><div class="pchoices">' + eq + '</div>' +
      '<h3>¿Cuántos días por semana?</h3><div class="tchips three" role="group" aria-label="Días por semana">' + dy + '</div><p class="sub">' + DAYTXT[d.days] + '</p>' +
      '<h3>¿Alguna molestia habitual? <small>(opcional)</small></h3><div class="chipwrap">' + pn + '</div>' + tips +
      '<h3>Así queda tu semana</h3><ul class="pweek">' + week + '</ul><p class="sub">Lo marcado en color es un ejercicio cambiado.</p>' +
      '<p class="alt warn"><b>Ojo:</b> esto no es un diagnóstico ni reemplaza a un profesional. Si el dolor es fuerte, dura varios días o te despierta de noche, consultá antes de entrenar.</p>' +
      (anyLogged ? '<p class="sub">Los cambios valen desde hoy: los días que ya registraste quedan como estaban.</p>' : '') +
      '<div class="row"><button type="button" class="btn primary go" data-a="psave">Guardar mi plan</button>' +
      (d.first ? '<button type="button" class="btn" data-a="pskip">Seguir con el plan estándar</button>' : '<button type="button" class="btn" data-a="close">Cancelar</button>') + '</div></div>';
  }
  function planRender() {
    var sheet = $('#sheet'), old = $('.sheet-card', sheet), top = old ? old.scrollTop : 0;
    sheet.setAttribute('aria-label', 'Armá tu plan');
    sheet.innerHTML = planHtml();
    var c = $('.sheet-card', sheet); if (c) c.scrollTop = top;
  }
  function openPlan(first) {
    var p = db.profile;
    ui.pd = { equip: p.equip, days: p.days, pains: p.pains.slice(), first: !!first };
    ui.lastFocus = document.activeElement;
    planRender();
    $('#sheet').hidden = false;
    document.body.classList.add('lock');
    var c = $('.ico2', $('#sheet')); if (c) c.focus({ preventScroll: true });
  }
  function savePlan() {
    var d = ui.pd, p = db.profile, A = PLAN.adapt;
    var pains = A.orden.filter(function (id) { return d.pains.indexOf(id) >= 0; });
    var changed = !p.done || p.equip !== d.equip || p.days !== d.days || p.pains.join() !== pains.join();
    var anyLogged = Object.keys(db.days).some(function (k) { return isLogged(db.days[k]); });
    db.profile = { done: true, skip: false, equip: d.equip, days: d.days, pains: pains, since: changed ? (anyLogged ? key(new Date()) : db.start) : p.since };
    save(); achCheck();
    closeFicha();
    render(false);
    toast('Plan actualizado.');
  }

  /* ---------- Vista: Hoy ---------- */
  /* Aviso dentro de la app: si ya pasó la hora elegida y hoy no registraste nada. */
  function vRecordar(i, r, e) {
    var rm = db.reminder;
    if (rm.app === false || ui.remOff || i !== todayIdx() || isLogged(e)) return '';
    if (r.type === 'descanso' && !rm.rest) return '';
    var hm = (rm.time || '18:00').split(':').map(Number), now = new Date();
    if (now.getHours() * 60 + now.getMinutes() < hm[0] * 60 + hm[1]) return '';
    return '<section class="card remind" role="status"><div><b>Todavía no registraste hoy</b>' +
      '<p class="sub">' + (r.type === 'descanso' ? 'Hoy es de descanso: contá cómo dormiste y cómo te sentís.' : 'Tu sesión de hoy: ' + esc(r.name) + '.') + '</p></div>' +
      '<div class="row">' + (r.type !== 'descanso' ? '<button type="button" class="btn primary" data-a="gopen">Empezar</button>' : '') +
      '<button type="button" class="btn" data-a="remlater">Más tarde</button></div></section>';
  }

  function vHoy() {
    var i = ui.day, date = dayDate(i), dow = date.getDay(), r = routineFor(i);
    var e = getE(i) || {}, a = adh(e), t = todayIdx();
    var st;
    if (i === t) st = 'Hoy';
    else if (i < t) st = 'Hace ' + plural(t - i, 'día', 'días');
    else st = 'Dentro de ' + plural(i - t, 'día', 'días');
    if (t > TOTAL && i === TOTAL) st += ' · ¡Completaste el plan!';
    var sk = i === t ? stats().streak : 0;
    if (sk >= 2) st += ' · 🔥 racha de ' + plural(sk, 'día', 'días');
    var goToday = t >= 1 && t <= TOTAL && i !== t ? ' · <button type="button" class="link" data-a="today">Ir a hoy</button>' : '';

    var bar = '';
    for (var d = 1; d <= TOTAL; d++) {
      bar += '<span class="' + (d === i ? 'cur' : (isLogged(getE(d)) ? 'on' : '')) + '"></span>';
    }

    var work;
    if (r.checklist) {
      work = r.work.map(function (x, n) {
        var hb = holdOf(x) ? '<button type="button" class="info tmr" data-a="hold" data-i="' + n + '" aria-label="Temporizador de ' + esc(x) + '">Temporizador</button>' : '';
        return '<div class="exrow' + (hb ? ' wrap' : '') + (ui.pop === 'ex' + n ? ' pop' : '') + '"><label><input type="checkbox" data-a="ex" data-i="' + n + '"' + (e.ex && e.ex[n] ? ' checked' : '') + '><span>' + esc(x) + swapTag(r, x) + '</span></label>' +
          '<div class="exbtns">' + hb + '<button type="button" class="info" data-a="ficha" data-f="' + esc(x) + '" aria-label="Cómo se hace: ' + esc(x) + '">Cómo se hace</button></div></div>';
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
        '<div class="hero-body"><div><h1>' + fLong(date) + '</h1><p>' + st + goToday + '</p></div>' + ring(a, ui.celebrate) + '</div>' +
        '<div class="days-bar" aria-hidden="true">' + bar + '</div>' +
      '</section>' +

      weekBanner() +
      hardBanner() +
      (ui.celebrate ? '<section class="card day-done" role="status"><div class="day-done-in"><span class="day-done-ico" aria-hidden="true">✓</span><div><b>¡Día completo' + esc(nmc()) + '!</b><p class="sub">Los cuatro hábitos al máximo' + (e && e.dur ? ' · ' + fMin(e.dur) + ' de sesión' : '') + '.</p></div></div></section>' : '') +
      vRecordar(i, r, e) +
      vPlanCard() +

      '<section class="card session t-' + r.type + '">' +
        '<span class="chip">' + PLAN.tipos[r.type] + (db.block === 2 && r.checklist ? ' · Bloque 2' : '') + '</span>' +
        '<h2>' + esc(r.name) + '</h2>' +
        work +
        (pills ? '<div class="pills">' + pills + '</div>' : '') +
        (r.type !== 'descanso' ? '<div class="row"><button type="button" class="btn primary go" data-a="gopen">Empezar sesión guiada</button></div>' : '') +
        (r.type !== 'descanso' && !(e && e.move) ? '<div class="row"><button type="button" class="btn hard" data-a="hopen">Hoy es un día difícil</button></div>' : '') +
        (e && e.short ? '<p class="moved">Hiciste la versión corta de hoy. Cuenta igual: lo importante es no cortar la racha.</p>' : '') +
        vMoveRow(i) +
        (r.type !== 'descanso' ? vDur(i, r, e) : '') +
        '<div class="sess-q"><b>' + q + '</b>' + seg('move', e.move, q) + '</div>' +
      '</section>' +

      vPaseo(i, r, e) +

      '<details class="card today-group"><summary><span><b>Seguimiento diario</b><small>Hábitos, descanso y actividad complementaria</small></span><span class="group-mark" aria-hidden="true">⌄</span></summary><div class="today-group-body">' +
      vOpt(r, e) +

      vTimer(r, e) +

      vSleep(e) +
      vResumenDia(i, r, e) +

      '<section class="card"><h2>Hábitos del día</h2>' +
        '<p class="sub">Marcá cómo estuvo cada uno. El círculo de arriba se calcula solo.</p>' +
        HAB.map(function (h) {
          return '<div class="q"><div><b>' + h[1] + '</b><small>' + h[2] + '</small></div>' + seg(h[0], e[h[0]], h[1]) + '</div>';
        }).join('') +
      '</section></div></details>' +

      '<details class="card today-group"><summary><span><b>Información complementaria</b><small>Comidas, alternativas y notas personales</small></span><span class="group-mark" aria-hidden="true">⌄</span></summary><div class="today-group-body">' +
      '<section class="card"><h2>Comidas de ' + PLAN.dias[dow].toLowerCase() + '</h2>' + meals +
        '<p class="alt"><b>Alternativa económica:</b> ' + esc(PLAN.menu[dow][4]) + '</p></section>' +

      '<section class="card"><h2>Notas</h2>' +
        '<div class="field"><label for="notes" class="sub">¿Cómo me sentí? ¿Qué quiero ajustar mañana?</label>' +
        '<textarea id="notes" placeholder="Escribí lo que quieras recordar">' + esc(e.notes || '') + '</textarea></div></section>' +
      '<section class="card"><h2>Tus datos</h2>' +
        '<div class="pills"><span class="chip">Sin cuenta</span><span class="chip">Sin servidor</span><span class="chip">Sin seguimiento</span></div>' +
        '<p class="sub">Todo se guarda solo en este dispositivo y no se envía a ningún lado. Como no hay nube, si cambiás de celular o borrás los datos del navegador podrías perderlo: descargá una copia de vez en cuando.</p>' +
        '<div class="field"><label for="start">Fecha del día 1</label><input type="date" id="start" value="' + db.start + '"></div>' +
        '<div class="row"><button type="button" class="btn primary" data-a="csv">Exportar a CSV</button><button type="button" class="btn" data-a="backup">Descargar copia</button><button type="button" class="btn" data-a="restore">Restaurar copia</button><button type="button" class="btn danger' + (ui.armed ? ' armed' : '') + '" data-a="reset">' + (ui.armed ? 'Tocá otra vez para borrar todo' : 'Borrar registros') + '</button></div></section>' +
      '<p class="foot">Si estás cansado, con dolor o no te sentís bien, cambiá la sesión por descanso. ' + esc(PLAN.alarma) + '</p></div></details>';
  }

  /* ---------- Mover una sesión a otro día ---------- */
  function dl(n) { var d = dayDate(n); return PLAN.dias[d.getDay()].toLowerCase() + ' ' + fShort(d); }

  function vMoveRow(i) {
    var A = key(dayDate(i)), o = db.over[A];
    if (o) {
      var pj = idxOfKey(o.w), can = pj && !getE(i) && !getE(pj);
      return '<p class="moved">Este día se intercambió con el ' + fShort(parse(o.w)) + '.' +
        (can ? ' <button type="button" class="link" data-a="mvreset">Volver al plan original</button>' : '') + '</p>';
    }
    if (getE(i)) return '';
    return '<div class="row"><button type="button" class="btn" data-a="mvopen">Mover a otro día</button></div>';
  }

  function openMove() {
    var src = ui.day, rs = routineFor(src), t = todayIdx(), sheet = $('#sheet'), n, body;
    if (ui.mv) {
      var tg = ui.mv, rt = routineFor(tg);
      var msg = 'El ' + dl(tg) + ' pasará a ser «' + rs.name + '» y el ' + dl(src) + ' quedará como «' + rt.name + '».';
      if (rt.type === 'descanso') msg += ' Así ese día queda como descanso.';
      else if (src < t) msg += ' Ese día ya pasó, así que «' + rt.name + '» no se haría.';
      body = '<p>' + esc(msg) + '</p><div class="row"><button type="button" class="btn primary go" data-a="mvgo">Confirmar cambio</button><button type="button" class="btn" data-a="mvback">Elegir otro día</button></div>';
    } else {
      var items = [];
      for (n = Math.max(1, t); n <= TOTAL && items.length < 14; n++) {
        if (n === src || getE(n) || db.over[key(dayDate(n))]) continue;
        var r = routineFor(n);
        items.push('<button type="button" class="mv-item' + (r.type === 'descanso' ? ' rest' : '') + '" data-a="mvpick" data-n="' + n + '"><b>' + esc(dl(n)) + '</b><span>' + esc(r.name) + '</span></button>');
      }
      body = '<p class="sub">Elegí con qué día querés intercambiar «' + esc(rs.name) + '». Los días de descanso son la opción más simple: ese día queda con la sesión y el actual pasa a descanso.</p>' +
        (items.length ? '<div class="mv-list">' + items.join('') + '</div>' : '<p>No hay días libres para intercambiar.</p>');
    }
    sheet.setAttribute('aria-label', 'Mover sesión a otro día');
    sheet.innerHTML = '<div class="sheet-bg" data-a="close"></div><div class="sheet-card t-' + rs.type + '">' +
      '<div class="sheet-head"><div><span class="chip">' + esc(dl(src)) + '</span><h2>Mover a otro día</h2></div>' +
      '<button type="button" class="ico2" data-a="close" aria-label="Cerrar">✕</button></div>' + body + '</div>';
    if (sheet.hidden) { ui.lastFocus = document.activeElement; sheet.hidden = false; document.body.classList.add('lock'); }
  }

  function moveGo() {
    var src = ui.day, tg = ui.mv;
    if (!tg || getE(src) || getE(tg)) return;
    var A = key(dayDate(src)), B = key(dayDate(tg)), ra = dowFor(src), rb = dowFor(tg);
    db.over[A] = { r: rb, w: B };
    db.over[B] = { r: ra, w: A };
    ui.mv = null;
    save(); closeFicha(); render(true);
    toast('Listo, intercambiaste los días.');
  }
  function moveReset() {
    var A = key(dayDate(ui.day)), o = db.over[A];
    if (!o) return;
    var pj = idxOfKey(o.w);
    if (getE(ui.day) || (pj && getE(pj))) { toast('No se puede volver atrás porque ya hay registro.'); return; }
    delete db.over[A];
    if (db.over[o.w] && db.over[o.w].w === A) delete db.over[o.w];
    save(); render(true);
    toast('Volvió al plan original.');
  }

  /* ---------- Sueño y energía ---------- */
  var FACES = ['😴', '🙁', '😐', '🙂', '😄'], FNAME = ['Muy baja', 'Baja', 'Normal', 'Buena', 'Muy buena'];

  /* ---------- Tiempo y estadísticas por día ---------- */
  function fMin(m) {
    m = Math.round(+m || 0);
    if (m < 60) return m + ' min';
    var h = Math.floor(m / 60), r = m % 60;
    return h + ' h' + (r ? ' ' + r + ' min' : '');
  }
  function vDur(i, r, e) {
    return '<div class="dur-row"><label for="dur">⏱ Tiempo de la sesión</label>' +
      '<div class="reg-in"><button type="button" class="ico2" data-a="durstep" data-s="-5" aria-label="5 minutos menos">−</button>' +
      '<input type="number" id="dur" inputmode="numeric" min="0" max="600" step="1" value="' + (e && e.dur ? esc(String(e.dur)) : '') + '" placeholder="' + (r.mins || 30) + '" aria-label="Minutos de la sesión">' +
      '<button type="button" class="ico2" data-a="durstep" data-s="5" aria-label="5 minutos más">+</button></div><span class="sub">min</span></div>';
  }
  function dayStats(i) {
    var k = key(dayDate(i)), e = getE(i) || {}, r = routineFor(i), sets = 0, reps = 0, items = [];
    Object.keys(db.log).forEach(function (n) {
      var x = db.log[n][k];
      if (x) { sets += x.s; reps += x.r * x.s; items.push({ n: n, x: x }); }
    });
    var exDone = 0, exTot = 0;
    if (r.checklist) { exTot = r.work.length; r.work.forEach(function (w, n) { if (e.ex && e.ex[n]) exDone++; }); }
    return { k: k, e: e, r: r, km: +e.km || 0, dur: +e.dur || 0, sets: sets, reps: reps, items: items, exDone: exDone, exTot: exTot };
  }
  function vResumenDia(i, r, e) {
    var d = dayStats(i);
    if (!isLogged(e) && !d.dur && !d.km && !d.items.length && e.sleep == null && !e.nrg) return '';
    var tiles = '<div><b>' + (d.dur ? fMin(d.dur) : '—') + '</b><small>tiempo de sesión</small></div>' + (d.km ? '<div><b>' + fKm(d.km) + '</b><small>km' + (d.dur >= 10 ? ' · ' + fKm(d.km / (d.dur / 60)) + ' km/h' : '') + '</small></div>' : '') +
      (d.exTot ? '<div><b>' + d.exDone + '/' + d.exTot + '</b><small>ejercicios</small></div>' : '') +
      (d.sets ? '<div><b>' + d.sets + '</b><small>' + (d.sets === 1 ? 'serie anotada' : 'series anotadas') + '</small></div>' : '');
    var hab = HAB.map(function (h) {
      var v = e[h[0]];
      return '<span class="chip hb-' + (v || 'no') + '">' + esc(h[1]) + ': ' + (v === 'yes' ? 'sí' : v === 'part' ? 'parcial' : '—') + '</span>';
    }).join(' ');
    var lst = d.items.map(function (z) { return '<li><b>' + esc(z.n) + '</b> · ' + esc(logTxt(z.x)) + (z.x.s > 1 ? ' · ' + z.x.s + ' series' : '') + '</li>'; }).join('');
    var body = '<div class="wk-tiles">' + tiles + '</div>' +
      (lst ? '<h3>Lo que anotaste</h3><ul class="ul">' + lst + '</ul>' : '') +
      '<h3>Hábitos</h3><div class="pills">' + hab + '</div>' +
      ((e.sleep != null || e.nrg) ? '<p class="sub">' + (e.sleep != null ? 'Sueño: ' + f1(e.sleep) + ' h' : '') + (e.sleep != null && e.nrg ? ' · ' : '') + (e.nrg ? 'Energía: ' + FNAME[e.nrg - 1].toLowerCase() : '') + '</p>' : '');
    return '<section class="card resumen-dia"><h2>Resumen del día</h2>' + body + '</section>';
  }
  function minsStats() {
    var tot = 0, n = 0, wk = [], w, i, best = 0;
    for (w = 1; w <= 5; w++) {
      var rg = weekRange(w), m = 0;
      for (i = rg[0]; i <= rg[1]; i++) { var e = getE(i); if (e && e.dur) { m += e.dur; n++; if (e.dur > best) best = e.dur; } }
      wk.push(m); tot += m;
    }
    return { tot: tot, n: n, wk: wk, avg: n ? Math.round(tot / n) : 0, best: best };
  }
  function vTiempo() {
    var m = minsStats();
    var body;
    if (!m.n) {
      body = emptyArt('tiempo') + '<p class="sub" style="text-align:center">Todavía no hay tiempos registrados. El modo guiado los mide solo al terminar la sesión, y también podés anotarlos a mano en Hoy.</p>';
    } else {
      var mx = Math.max.apply(null, m.wk) || 1, W = 300, bars = '';
      m.wk.forEach(function (v, k) {
        var h = Math.max(v ? 4 : 2, v / mx * 58), px = 14 + k * 56;
        bars += '<rect x="' + px + '" y="' + (70 - h).toFixed(1) + '" width="40" height="' + h.toFixed(1) + '" rx="5" class="lg-bar' + (v === m.wk[m.wk.length - 1] && k === 4 ? ' last' : '') + '"/>' +
          '<text x="' + (px + 20) + '" y="' + (66 - h).toFixed(1) + '" text-anchor="middle" class="lg-v">' + (v ? v : '') + '</text>' +
          '<text x="' + (px + 20) + '" y="86" text-anchor="middle" class="lg-d">Sem ' + (k + 1) + '</text>';
      });
      body = '<div class="reg-sum"><div><small>Total</small><b>' + fMin(m.tot) + '</b></div><div><small>Promedio</small><b>' + fMin(m.avg) + '</b></div><div><small>Sesiones</small><b>' + m.n + '</b></div></div>' +
        '<figure class="lg-fig"><svg viewBox="0 0 ' + W + ' 96" role="img" aria-label="Minutos por semana">' + bars + '</svg><figcaption class="sub">Minutos por semana</figcaption></figure>';
    }
    return '<section class="card tiempo"><h2>Tu tiempo de entrenamiento</h2>' + body + '</section>';
  }

  function vSleep(e) {
    var sl = e.sleep, n = e.nrg;
    var faces = FACES.map(function (f, k) {
      var v = k + 1;
      return '<button type="button" class="face' + (n === v ? ' on' : '') + '" data-a="nrg" data-v="' + v + '" aria-pressed="' + (n === v) + '" aria-label="Energía ' + v + ' de 5: ' + FNAME[k].toLowerCase() + '"><span>' + f + '</span><small>' + v + '</small></button>';
    }).join('');
    return '<section class="card"><h2>Sueño y energía</h2>' +
      '<p class="sub">Un registro rápido para ver después cómo se relacionan con tus sesiones.</p>' +
      '<h3>¿Cuántas horas dormiste anoche?</h3>' +
      '<div class="bm-in sl"><button type="button" class="bm-st" data-a="sleep" data-d="-1" aria-label="Una media hora menos">−</button>' +
      '<div class="sl-v"><b>' + (sl == null ? '—' : f1(sl)) + '</b><span>horas</span></div>' +
      '<button type="button" class="bm-st" data-a="sleep" data-d="1" aria-label="Una media hora más">+</button></div>' +
      (sl != null ? '<div class="row" style="justify-content:center"><button type="button" class="link" data-a="sleepclr">Quitar el dato</button></div>' : '') +
      '<h3>¿Con cuánta energía te sentís?</h3><div class="faces" role="group" aria-label="Energía de 1 a 5">' + faces + '</div>' +
      (n ? '<p class="sub" style="text-align:center">Energía: ' + FNAME[n - 1].toLowerCase() + '</p>' : '') + '</section>';
  }

  function avgOf(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }

  function sleepInsights() {
    var A = [], B = [], T = [], N = [], i;
    for (i = 1; i <= TOTAL; i++) {
      var e = getE(i);
      if (!e) continue;
      var r = routineFor(i);
      if (e.sleep != null && e.nrg) (e.sleep >= 7 ? A : B).push(e.nrg);
      if (e.sleep != null && r.type !== 'descanso') ((e.move === 'yes' || e.move === 'part') ? T : N).push(e.sleep);
    }
    var out = [];
    if (A.length >= 3 && B.length >= 3) out.push('Los días que dormiste 7 horas o más, tu energía promedio fue de ' + f1(avgOf(A)) + ' sobre 5; cuando dormiste menos, de ' + f1(avgOf(B)) + '.');
    if (T.length >= 3 && N.length >= 3) out.push('Los días que completaste la sesión dormiste ' + f1(avgOf(T)) + ' horas en promedio; los días que no, ' + f1(avgOf(N)) + '.');
    return out;
  }

  function vSleepStats() {
    var any = 0, i;
    for (i = 1; i <= TOTAL; i++) { var e0 = getE(i); if (e0 && (e0.sleep != null || e0.nrg)) any++; }
    if (!any) {
      return '<section class="card"><h2>Sueño y energía</h2>' + emptyArt('sueno') + '<p class="sub" style="text-align:center">Registrá cuántas horas dormiste y cómo te sentís desde la pestaña Hoy. Acá vas a ver tu evolución y cómo se relacionan con tus sesiones.</p></section>';
    }
    var t = todayIdx(), end = t < 1 ? Math.min(TOTAL, 14) : Math.min(t, TOTAL), start = Math.max(1, end - 13), n = end - start + 1;
    var W = 340, H = 170, L = 30, R = 8, T = 12, B = 30, slot = (W - L - R) / n, bw = Math.min(18, slot * 0.6);
    function Y(h) { return T + (1 - Math.min(10, h) / 10) * (H - T - B); }
    function YE(v) { return T + (1 - (v - 1) / 4) * (H - T - B); }
    var out = '<rect class="bm-band" x="' + L + '" y="' + Y(9).toFixed(1) + '" width="' + (W - L - R) + '" height="' + (Y(7) - Y(9)).toFixed(1) + '" rx="6"/>';
    [0, 5, 10].forEach(function (v) {
      out += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/><text class="gt" x="' + (L - 5) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + v + '</text>';
    });
    var pts = [], sv = [], ev = [];
    for (i = start; i <= end; i++) {
      var e = getE(i) || {}, cx = L + slot * (i - start) + slot / 2;
      if (e.sleep != null) {
        sv.push(e.sleep);
        out += '<rect class="sl-bar' + (e.sleep >= 7 && e.sleep <= 9 ? ' ok' : '') + '" x="' + (cx - bw / 2).toFixed(1) + '" y="' + Y(e.sleep).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + (H - B - Y(e.sleep)).toFixed(1) + '" rx="3"><title>Día ' + i + ': ' + f1(e.sleep) + ' h</title></rect>';
      }
      if (e.nrg) { ev.push(e.nrg); pts.push([cx, YE(e.nrg), i]); }
      if (n <= 14) out += '<text class="gt" x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + PLAN.diasCorto[dayDate(i).getDay()].charAt(0) + '</text>';
    }
    if (pts.length > 1) out += '<polyline class="nrg-line" points="' + pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ') + '"/>';
    pts.forEach(function (q) { out += '<circle class="nrg-dot" cx="' + q[0].toFixed(1) + '" cy="' + q[1].toFixed(1) + '" r="4"/>'; });
    var asl = sv.length ? avgOf(sv) : null, aen = ev.length ? avgOf(ev) : null;
    var ins = sleepInsights();
    var tip = asl == null ? '' : asl < 7
      ? 'Tu promedio de sueño está por debajo de 7 horas. Para la mayoría de los adultos se recomiendan entre 7 y 9; si te cuesta dormir, consultalo con tu médico.'
      : 'Tu promedio de sueño está dentro de lo recomendado para adultos (7 a 9 horas).';
    return '<section class="card"><h2>Sueño y energía</h2>' +
      '<div class="wk-tiles"><div><b>' + (asl == null ? '—' : f1(asl) + ' h') + '</b><small>sueño promedio</small></div><div><b>' + (aen == null ? '—' : f1(aen) + '/5') + '</b><small>energía promedio</small></div><div><b>' + any + '</b><small>días registrados</small></div></div>' +
      '<svg class="sl-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Horas de sueño y energía de los últimos días">' + out + '</svg>' +
      '<p class="legend2"><span class="dotk band"></span> 7 a 9 h &nbsp; <span class="sw bar"></span> Horas de sueño &nbsp; <span class="sw line"></span> Energía (1 a 5)</p>' +
      (tip ? '<p>' + esc(tip) + '</p>' : '') +
      (ins.length ? '<ul class="bm-notes">' + ins.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<p class="sub">Con unos días más de registro (al menos 3 de cada tipo) vas a ver cómo se relacionan tu sueño, tu energía y tus sesiones.</p>') +
      '<p class="foot">Son relaciones que aparecen en tus propios registros: no prueban que una cosa cause la otra.</p></section>';
  }

  /* ---------- Rachas y logros ---------- */
  var ACH = [
    { id: 'first', n: 'Primer paso', e: '🌱', d: 'Completá tu primera sesión.', t: 1, v: function (c) { return c.sess; } },
    { id: 's3', n: 'Racha de 3', e: '🔥', d: 'Registrá tu día 3 días seguidos.', t: 3, v: function (c) { return c.maxStreak; } },
    { id: 's7', n: 'Una semana en pie', e: '⚡', d: 'Registrá tu día 7 días seguidos.', t: 7, v: function (c) { return c.maxStreak; } },
    { id: 's14', n: 'Hábito en marcha', e: '🚀', d: 'Registrá tu día 14 días seguidos.', t: 14, v: function (c) { return c.maxStreak; } },
    { id: 'w1', n: 'Semana completa', e: '🏅', d: 'Cumplí todas las sesiones de una semana del plan.', t: 1, v: function (c) { return c.weeks; } },
    { id: 'ses10', n: '10 sesiones', e: '💪', d: 'Completá 10 sesiones.', t: 10, v: function (c) { return c.sess; } },
    { id: 'ses20', n: '20 sesiones', e: '🏆', d: 'Completá 20 sesiones.', t: 20, v: function (c) { return c.sess; } },
    { id: 'p30', n: 'Plancha de 30 s', e: '🛡️', d: 'Completá una plancha de 30 segundos con el temporizador.', t: 30, v: function (c) { return c.plank; } },
    { id: 'p45', n: 'Plancha de 45 s', e: '🧱', d: 'Completá una plancha de 45 segundos con el temporizador.', t: 45, v: function (c) { return c.plank; } },
    { id: 'bici5', n: 'Rodando', e: '🚴', d: 'Completá 5 sesiones de ciclismo.', t: 5, v: function (c) { return c.bici; } },
    { id: 'full', n: 'Día redondo', e: '⭐', d: 'Un día con la sesión y los 4 hábitos en «Sí».', t: 1, v: function (c) { return c.full; } },
    { id: 'opt3', n: 'Un extra', e: '🎯', d: 'Completá 3 ejercicios opcionales.', t: 3, v: function (c) { return c.opt; } },
    { id: 'sleep5', n: 'Noches reparadoras', e: '🌙', d: 'Registrá 7 horas de sueño o más en 5 días.', t: 5, v: function (c) { return c.sleep7; } },
    { id: 'reg5', n: 'Llevás la cuenta', e: '📝', d: 'Anotá repeticiones o pesos en 5 días distintos.', t: 5, v: function (c) { return c.regDays; } },
    { id: 'pr1', n: 'Marca personal', e: '🥇', d: 'Superá tu mejor serie en un ejercicio.', t: 1, v: function (c) { return c.pr; } },
    { id: 'pr5', n: 'Cinco marcas', e: '📈', d: 'Superá tu mejor serie cinco veces.', t: 5, v: function (c) { return c.pr; } },
    { id: 'b2go', n: 'Nuevo nivel', e: '🪜', d: 'Empezá el Bloque 2.', t: 1, v: function (c) { return c.b2; } },
    { id: 'b2ses', n: 'Bloque 2 en marcha', e: '🧗', d: 'Completá 5 sesiones en el Bloque 2.', t: 5, v: function (c) { return c.b2 ? c.sess : 0; } },
    { id: 'b2all', n: 'Bloque 2 completo', e: '🏁', d: 'Registrá los 30 días del Bloque 2.', t: 30, v: function (c) { return c.b2 ? c.logged : 0; } },
    { id: 'plan', n: 'A tu medida', e: '🧩', d: 'Personalizá tu plan con tu equipamiento, tus días y tus molestias.', t: 1, v: function (c) { return c.plan; } },
    { id: 'km25', n: 'Primeros 25 km', e: '🛣️', d: 'Sumá 25 kilómetros en bici.', t: 25, v: function (c) { return c.km; } },
    { id: 'km100', n: '100 kilómetros', e: '🌄', d: 'Sumá 100 kilómetros en bici.', t: 100, v: function (c) { return c.km; } },
    { id: 'km20', n: 'Salida larga', e: '🚵', d: 'Hacé una salida de 20 kilómetros o más.', t: 20, v: function (c) { return c.kmMax; } },
    { id: 'all', n: 'Los 30 días', e: '🎉', d: 'Registrá los 30 días del plan.', t: 30, v: function (c) { return c.logged; } }
  ];
  function achById(id) { for (var k = 0; k < ACH.length; k++) if (ACH[k].id === id) return ACH[k]; return null; }

  function achCtx() {
    var c = { sess: 0, maxStreak: 0, weeks: 0, bici: 0, full: 0, opt: 0, sleep7: 0, logged: 0, plank: +((db.rec.hold || {}).Plancha || 0), pr: db.rec.pr || 0, regDays: 0, b2: db.block === 2 ? 1 : 0, km: 0, kmMax: 0, plan: db.profile && db.profile.done ? 1 : 0 }, run = 0, i, w;
    var rd = {};
    Object.keys(db.log).forEach(function (n) { Object.keys(db.log[n]).forEach(function (d) { rd[d] = 1; }); });
    c.regDays = Object.keys(rd).length;
    for (i = 1; i <= TOTAL; i++) {
      var e = getE(i), r = routineFor(i);
      if (isLogged(e)) { c.logged++; run++; if (run > c.maxStreak) c.maxStreak = run; } else run = 0;
      if (!e) continue;
      if (r.type !== 'descanso' && (e.move === 'yes' || e.move === 'part')) { c.sess++; if (r.type === 'bici') c.bici++; }
      if (r.type !== 'descanso' && e.move === 'yes' && HAB.every(function (h) { return e[h[0]] === 'yes'; })) c.full++;
      if (e.optx) c.opt += Object.keys(e.optx).length;
      if (e.km > 0) { c.km += e.km; if (e.km > c.kmMax) c.kmMax = e.km; }
      if (e.sleep >= 7) c.sleep7++;
    }
    for (w = 1; w <= WEEKS; w++) {
      var rg = weekRange(w), pl = 0, dn = 0;
      for (i = rg[0]; i <= rg[1]; i++) {
        if (routineFor(i).type === 'descanso') continue;
        pl++;
        var e2 = getE(i);
        if (e2 && e2.move === 'yes') dn++;
      }
      if (pl && dn === pl) c.weeks++;
    }
    return c;
  }

  function achCheck() {
    var c = achCtx(), today = key(new Date()), got = [];
    ACH.forEach(function (a) { if (!db.ach[a.id] && a.v(c) >= a.t) { db.ach[a.id] = today; got.push(a.id); } });
    if (got.length) { ui.achQ = (ui.achQ || []).concat(got); save(); }
  }

  function achPop() {
    var q = ui.achQ || [];
    ui.achQ = [];
    var w = $('#welcome');
    w.innerHTML = '<div class="sheet-bg" data-a="achok"></div><div class="sheet-card welcome-card ach-pop"><div class="ach-burst">' + achById(q[0]).e + '</div>' +
      '<h2>' + (q.length > 1 ? '¡' + q.length + ' logros nuevos' + esc(nmc()) + '!' : '¡Logro desbloqueado' + esc(nmc()) + '!') + '</h2>' +
      q.map(function (id) { var a = achById(id); return '<p class="ach-line"><b>' + a.e + ' ' + esc(a.n) + '</b><span>' + esc(a.d) + '</span></p>'; }).join('') +
      '<div class="row"><button type="button" class="btn primary go" data-a="achok">Seguir</button></div></div>';
    w.hidden = false;
    document.body.classList.add('lock');
    var f = $('.btn.primary', w); if (f) f.focus({ preventScroll: true });
    confetti($('.ach-pop', w));
  }

  /* Resumen de los 30 días: aparece cuando el plan está por terminar o ya tenés mucho registrado. */
  /* Siguiente nivel (Bloque 2): se ofrece al terminar o avanzar bien el Bloque 1; nunca se impone. */
  function vNivel() {
    if (!PLAN.rutina2) return '';
    var st = stats();
    if (db.block === 2) {
      return '<section class="card nivel"><span class="chip">Bloque 2</span><h2>Estás en el Bloque 2</h2>' +
        '<p class="sub">3 vueltas por sesión y ejercicios nuevos. Si un día venís cansado o con molestias, hacé menos vueltas o la versión fácil de cada ficha.</p>' +
        '<div class="row">' + (ui.b2q === 'back'
          ? '<button type="button" class="btn primary" data-a="b2back">Sí, volver al Bloque 1</button><button type="button" class="btn" data-a="b2cancel">Cancelar</button>'
          : '<button type="button" class="btn" data-a="b2backq">Volver al Bloque 1</button>') + '</div>' +
        '<p class="foot">Tus registros no se borran: quedan guardados por fecha.</p></section>';
    }
    if (todayIdx() < TOTAL - 5 && st.logged < 18 && st.sess < 9) return '';
    return '<section class="card nivel"><span class="chip">Siguiente nivel</span><h2>Bloque 2: un paso más</h2>' +
      '<p class="sub">Tres vueltas en cada sesión de fuerza y ejercicios nuevos: sentadilla y zancada con pausa, flexiones más bajas, puente y peso muerto a una pierna.</p>' +
      '<ul class="bm-notes"><li>Pasá solo si las sesiones actuales te salen cómodas y descansás bien.</li><li>Si estás cansado o con molestias, quedate en el Bloque 1 el tiempo que necesites.</li><li>Empieza un nuevo conteo de 30 días. Tus registros anteriores se conservan.</li></ul>' +
      '<div class="row">' + (ui.b2q === 'go'
        ? '<button type="button" class="btn primary go" data-a="b2go">Sí, empezar el Bloque 2</button><button type="button" class="btn" data-a="b2cancel">Cancelar</button>'
        : '<button type="button" class="btn primary go" data-a="b2goq">Pasar al Bloque 2</button>') + '</div></section>';
  }
  function setBlock(b) {
    var today = new Date(); today.setHours(12, 0, 0, 0);
    if (b === 2) {
      db.b1 = db.start;
      var t = new Date(today);
      if (isLogged(db.days[key(today)])) t.setDate(t.getDate() + 1);
      db.start = key(t); db.block = 2;
    } else {
      db.block = 1;
      if (db.b1) db.start = db.b1;
      db.b1 = '';
    }
    db.over = {};
    ui.b2q = null; ui.day = clampDay(todayIdx()); ui.week = 1;
    save(); achCheck(); render(false);
  }
  function monthData() {
    var c = achCtx(), st = stats(), medals = Object.keys(db.ach).length, marks = Object.keys(db.log).filter(function (n) { return logDays(n).length; }).length;
    return { c: c, st: st, medals: medals, marks: marks };
  }
  function vCierre() {
    var m = monthData();
    if (todayIdx() < 25 && m.st.logged < 20) return '';
    return '<section class="card cierre"><span class="chip">Cierre</span><h2>Tus 30 días</h2>' +
      '<p class="sub">Un repaso de todo el recorrido. Cada día que registraste cuenta, haya salido perfecto o no.</p>' +
      '<div class="reg-sum"><div><small>Sesiones</small><b>' + m.st.sess + '</b></div><div><small>Mejor racha</small><b>' + m.c.maxStreak + '</b></div><div><small>Logros</small><b>' + m.medals + '/' + ACH.length + '</b></div>' + (kmStats('km', 'dur').tot > 0 ? '<div><small>Km en bici</small><b>' + fKm(kmStats('km', 'dur').tot) + '</b></div>' : '') + '</div>' +
      '<div class="row"><button type="button" class="btn primary go" data-a="share" data-m="month">Compartir resumen de los 30 días</button></div></section>';
  }

  function vLogros() {
    var c = achCtx(), n = 0, st = stats(), sel = achById(ui.achSel);
    var cells = ACH.map(function (a) {
      var on = !!db.ach[a.id];
      if (on) n++;
      return '<button type="button" class="ach' + (on ? ' on' : '') + (ui.achSel === a.id ? ' sel' : '') + '" data-a="achsel" data-id="' + a.id + '" aria-pressed="' + (ui.achSel === a.id) + '" aria-label="' + esc(a.n) + (on ? ', desbloqueado' : ', bloqueado') + '"><i>' + (on ? a.e : '🔒') + '</i><span>' + esc(a.n) + '</span></button>';
    }).join('');
    var det = '';
    if (sel) {
      var on = !!db.ach[sel.id], cur = Math.min(sel.t, sel.v(c));
      det = '<div class="ach-det"><b>' + sel.e + ' ' + esc(sel.n) + '</b><p>' + esc(sel.d) + '</p><small>' +
        (on ? 'Lo conseguiste el ' + fShort(parse(db.ach[sel.id])) + '.' : 'Tu progreso: ' + cur + ' de ' + sel.t + '.') + '</small></div>';
    }
    return '<section class="card"><h2>Logros <span class="chip">' + n + ' de ' + ACH.length + '</span></h2>' +
      '<div class="wk-tiles"><div><b>' + st.streak + '</b><small>racha actual</small></div><div><b>' + c.maxStreak + '</b><small>mejor racha</small></div><div><b>' + c.sess + '</b><small>sesiones</small></div></div>' +
      '<div class="ach-grid">' + cells + '</div>' + (det || '<p class="sub">Tocá un logro para ver qué hace falta.</p>') + '</section>';
  }

  /* ---------- Ejercicios opcionales ---------- */
  function vOpt(r, e) {
    if (!r.checklist) return '';
    var ch = (e.opt || []).filter(optInfo), done = e.optx || {};
    var rows = ch.map(function (nm) {
      var o = optInfo(nm), hb = holdOf(nm) ? '<button type="button" class="info tmr" data-a="hold" data-o="' + esc(nm) + '" aria-label="Temporizador de ' + esc(nm) + '">Temporizador</button>' : '';
      return '<div class="exrow wrap"><label><input type="checkbox" data-a="optdone" data-o="' + esc(nm) + '"' + (done[nm] ? ' checked' : '') + '><span>' + esc(nm) + '<small class="sub">' + esc(o.dose) + '</small></span></label>' +
        '<div class="exbtns">' + hb + '<button type="button" class="info" data-a="ficha" data-f="' + esc(nm) + '">Cómo se hace</button>' +
        '<button type="button" class="info rm" data-a="optdel" data-o="' + esc(nm) + '" aria-label="Quitar ' + esc(nm) + '">Quitar</button></div></div>';
    }).join('');
    var free = optList().filter(function (o) { return ch.indexOf(o.n) < 0; });
    var chips = free.length ? '<div class="chipwrap">' + free.map(function (o) {
      return '<button type="button" class="optchip" data-a="optadd" data-o="' + esc(o.n) + '">+ ' + esc(o.n) + '</button>';
    }).join('') + '</div>' : '';
    return '<section class="card"><h2>Ejercicios opcionales</h2>' +
      '<p class="sub">Sumá los que quieras a la sesión de hoy. Son un extra: no cambian el plan.</p>' + rows + chips + '</section>';
  }

  function vOptList() {
    return '<h2 class="sub" style="padding:4px 4px 0;font-size:.9rem;text-transform:uppercase;letter-spacing:.04em">Opcionales</h2>' +
      '<section class="card"><p class="sub">En los días de fuerza podés sumarlos desde la pestaña Hoy.</p><ul class="ul lst">' +
      optList().map(function (o) {
        return '<li><button type="button" class="linkb" data-a="ficha" data-f="' + esc(o.n) + '">' + esc(o.n) + '</button><small class="sub"> · ' + esc(o.dose) + ' · ' + esc(o.why) + '</small></li>';
      }).join('') + '</ul></section>';
  }

  /* ---------- Vista: Rutina ---------- */
  function vRutina() {
    var nowDow = new Date().getDay();
    var days = PLAN.orden.map(function (dow) {
      var r = planRoutines()[dow];
      var items = r.checklist
        ? '<ul class="ul lst">' + r.work.map(function (x) { return '<li><button type="button" class="linkb" data-a="ficha" data-f="' + esc(x) + '">' + esc(x) + '</button>' + (r.swaps && r.swaps[x] ? '<small class="sub adp"> · adaptado</small>' : '') + '</li>'; }).join('') + '</ul>' +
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
      days + vOptList();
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
      vComerBien() +
      '<p class="foot">' + esc(PLAN.seguridadNutri) + '</p>';
  }

  function vComerBien() {
    return '<section class="card bm-info comer">' +
      '<span class="chip">Para consultar</span>' +
      '<h2>Comer bien, sin complicarse</h2>' +
      '<p class="sub">Comer bien no es comer perfecto. Casi todo cabe en cantidades razonables, y lo que más suma es que la mayor parte de tus comidas sean variadas y simples. Un día distinto no arruina nada.</p>' +
      '<details class="more"><summary>Sin alimentos buenos ni malos</summary><div class="body">' +
        '<p>Ningún alimento es «prohibido». Los esquemas muy rígidos suelen generar culpa y ciclos de restricción y exceso. Lo que pesa en tu salud es lo que hacés casi todos los días, no una comida puntual.</p>' +
        '<p>Disfrutar de comer también cuenta: comer con gusto, acompañado y sin apuro es parte de una buena relación con la comida.</p>' +
      '</div></details>' +
      '<details class="more"><summary>Hábitos que suman, de a un paso</summary><div class="body">' +
        '<p>Elegí una sola cosa para sostener durante un tiempo y recién después sumá otra:</p>' +
        '<p>• Una verdura o fruta más en el día.<br>• Agua en lugar de bebidas azucaradas.<br>• Más comida casera y menos ultraprocesados.<br>• Una fuente de proteína en cada comida principal: legumbres, huevos, pescado, carnes o lácteos.<br>• Como idea general, un plato donde las verduras ocupen buena parte.</p>' +
        '<p>Las cantidades exactas dependen de cada persona. Para eso, lo mejor es una consulta con un nutricionista.</p>' +
      '</div></details>' +
      '<details class="more"><summary>Escuchar al cuerpo</summary><div class="body">' +
        '<p>Comer despacio, sin pantallas, ayuda a notar cuándo ya estás satisfecho. Distinguir el hambre real del aburrimiento o del cansancio lleva práctica; no hace falta hacerlo perfecto.</p>' +
        '<p>También mirá cómo te sentís después de comer: energía, digestión y sueño dan pistas útiles.</p>' +
      '</div></details>' +
      '<details class="more"><summary>La cena liviana y el descanso</summary><div class="body">' +
        '<p>A algunas personas les ayuda cenar con un margen de dos o tres horas antes de dormir y evitar comidas muy abundantes o muy tarde: se duerme más cómodo y se descansa mejor.</p>' +
        '<p>No es una regla. Si te sirve, probalo unos días y fijate cómo dormís en tu tarjeta de «Sueño y energía». Si tu rutina no lo permite, está bien.</p>' +
      '</div></details>' +
      '<details class="more"><summary>Impacto en la salud</summary><div class="body">' +
        '<p>Lo que comés se relaciona con tu energía diaria, tu ánimo, tu recuperación después de entrenar y, a largo plazo, con el cuidado del corazón y del azúcar en sangre. Ningún alimento solo cambia esto: importa el conjunto y la constancia.</p>' +
      '</div></details>' +
      '<p class="bm-habit">Esta información es general y no reemplaza a un profesional. Si tenés una condición de salud, estás embarazada o en lactancia, o tuviste dificultades con la comida, consultalo antes de cambiar tu alimentación.</p>' +
    '</section>';
  }

  /* ---------- Medidas: IMC y relación cintura-altura ---------- */
  var BM = { h: [120, 220], w: [30, 250], c: [40, 160] };
  var BMZ = [
    { n: 'Por debajo del rango de referencia', t: 'Puede ser normal para tu cuerpo, pero conviene comentarlo con tu médico o con un nutricionista. Comer variado y entrenar con buena técnica te ayudan.' },
    { n: 'Dentro del rango de referencia', t: 'Mantené tus hábitos: moverte seguido, dormir bien y comer variado.' },
    { n: 'Por encima del rango de referencia', t: 'No es un diagnóstico. Sumar movimiento, sueño reparador y comidas variadas ayuda. Si querés una orientación personal, consultá a tu médico.' },
    { n: 'Bastante por encima del rango', t: 'Es una buena razón para hablarlo con tu médico, que puede orientarte según tu caso. Cada sesión que hacés suma a tu salud.' }
  ];
  var BMI = [
    { n: 'Por debajo de la referencia', t: 'Es un valor bajo para la relación cintura-altura. Si no es lo esperable para vos, conviene comentarlo con tu médico.' },
    { n: 'Dentro del rango de referencia', t: 'Tu cintura mide menos de la mitad de tu altura, que es lo que se busca como referencia.' },
    { n: 'Por encima de la referencia', t: 'Se relaciona con más grasa abdominal. Movimiento, buen sueño y alimentación variada ayudan.' },
    { n: 'Bastante por encima', t: 'Es un buen motivo para consultarlo con tu médico, que puede orientarte según tu caso.' }
  ];
  var BMSEG = [[15, 18.5], [18.5, 25], [25, 30], [30, 40]];

  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); }
  function bmRot(v) { return -90 + 180 * (Math.min(40, Math.max(15, v)) - 15) / 25; }
  function bmLast(k) {
    for (var i = db.body.list.length - 1; i >= 0; i--) if (db.body.list[i][k]) return db.body.list[i][k];
    return null;
  }
  function bmInit() {
    if (ui.bm) return;
    var h = db.body.h, w = bmLast('w'), c = bmLast('c');
    ui.bm = { h: h || 170, w: w || 70, c: c, touched: !!(h && w) };
  }
  function bmCalc() {
    var S = ui.bm, r = { imc: null, z: -1, ice: null, iz: -1 };
    if (S.touched && S.h && S.w) {
      r.imc = Math.round(S.w / Math.pow(S.h / 100, 2) * 10) / 10;
      r.z = r.imc < 18.5 ? 0 : r.imc < 25 ? 1 : r.imc < 30 ? 2 : 3;
    }
    if (S.touched && S.h && S.c) {
      r.ice = Math.round(S.c / S.h * 100) / 100;
      r.iz = r.ice < 0.4 ? 0 : r.ice < 0.5 ? 1 : r.ice < 0.6 ? 2 : 3;
    }
    return r;
  }

  function bmWaistDelta() {
    var l = db.body.list.filter(function (x) { return x.c; });
    return l.length >= 2 ? Math.round((l[l.length - 1].c - l[0].c) * 10) / 10 : null;
  }

  function gaugeSvg(v, live) {
    var cx = 150, cy = 150, r = 112, gap = 0.014;
    function ang(x) { return Math.PI * (1 - (x - 15) / 25); }
    function pt(a, rad) { return [cx + rad * Math.cos(a), cy - rad * Math.sin(a)]; }
    var arcs = BMSEG.map(function (sg, k) {
      var a0 = ang(sg[0]) - (k ? gap : 0), a1 = ang(sg[1]) + (k < 3 ? gap : 0), p0 = pt(a0, r), p1 = pt(a1, r);
      return '<path class="bm-seg z' + k + (v != null && BMSEG[k][0] <= v && (v < BMSEG[k][1] || k === 3) ? ' on' : '') + '" d="M' + p0[0].toFixed(1) + ' ' + p0[1].toFixed(1) + ' A' + r + ' ' + r + ' 0 0 1 ' + p1[0].toFixed(1) + ' ' + p1[1].toFixed(1) + '"/>';
    }).join('');
    var ticks = [18.5, 25, 30].map(function (x) {
      var q = pt(ang(x), r + 24);
      return '<text class="bm-tk" x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '" text-anchor="middle">' + String(x).replace('.', ',') + '</text>';
    }).join('');
    var rot = v == null ? -90 : bmRot(v);
    return '<svg class="bm-svg' + (v == null ? ' idle' : '') + '"' + (live ? ' id="bm-svg"' : '') + ' viewBox="0 0 300 ' + (live ? 214 : 170) + '" role="img" aria-label="Medidor de IMC">' +
      arcs + ticks +
      '<g class="bm-needle"' + (live ? ' id="bm-needle"' : '') + ' style="transform:rotate(' + rot.toFixed(1) + 'deg)"><line x1="150" y1="150" x2="150" y2="48"/><circle cx="150" cy="150" r="10"/></g>' +
      (live ? '<text id="bm-val" class="bm-val" x="150" y="192" text-anchor="middle">' + (v == null ? '—' : f1(v)) + '</text><text class="bm-unit" x="150" y="210" text-anchor="middle">IMC</text>' : '') +
      '</svg>';
  }

  function bmCtl(k, label, unit, step, val) {
    var lim = BM[k], mid = Math.round((lim[0] + lim[1]) / 2);
    return '<div class="bm-ctl"><label for="bm-n-' + k + '">' + label + '</label><div class="bm-in">' +
      '<button type="button" class="bm-st" data-a="bmstep" data-k="' + k + '" data-d="-1" aria-label="Restar a ' + label.toLowerCase() + '">−</button>' +
      '<input id="bm-n-' + k + '" data-bm="' + k + '" type="number" inputmode="decimal" min="' + lim[0] + '" max="' + lim[1] + '" step="' + (k === 'h' ? 1 : 0.1) + '" value="' + (val == null ? '' : val) + '" placeholder="—"><span class="u">' + unit + '</span>' +
      '<button type="button" class="bm-st" data-a="bmstep" data-k="' + k + '" data-d="1" aria-label="Sumar a ' + label.toLowerCase() + '">+</button></div>' +
      '<input id="bm-r-' + k + '" data-bm="' + k + '" class="bm-range" type="range" min="' + lim[0] + '" max="' + lim[1] + '" step="' + step + '" value="' + (val == null ? mid : val) + '" aria-label="' + label + ' (deslizador)"></div>';
  }

  function bmChart(title, unit, key, band) {
    var pts = db.body.list.filter(function (x) { return x[key] != null; });
    if (pts.length < 2) return '';
    var W = 340, H = 150, L = 40, R = 14, T = 12, B = 28;
    var t0 = parse(pts[0].d).getTime(), span = Math.max(1, parse(pts[pts.length - 1].d).getTime() - t0);
    var vals = pts.map(function (x) { return x[key]; }), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (band) { lo = Math.min(lo, band[0]); hi = Math.max(hi, band[1]); }
    var pad = Math.max(1, (hi - lo) * 0.12); lo -= pad; hi += pad;
    function X(d) { return L + (parse(d).getTime() - t0) / span * (W - L - R); }
    function Y(v) { return T + (1 - (v - lo) / (hi - lo)) * (H - T - B); }
    var out = '';
    if (band) out += '<rect class="bm-band" x="' + L + '" y="' + Y(band[1]).toFixed(1) + '" width="' + (W - L - R) + '" height="' + (Y(band[0]) - Y(band[1])).toFixed(1) + '" rx="6"/>';
    [hi, (hi + lo) / 2, lo].forEach(function (v) {
      out += '<line class="gl" x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '"/><text class="gt" x="' + (L - 5) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + Math.round(v) + '</text>';
    });
    out += '<polyline class="bm-line" points="' + pts.map(function (x) { return X(x.d).toFixed(1) + ',' + Y(x[key]).toFixed(1); }).join(' ') + '"/>';
    pts.forEach(function (x) {
      out += '<circle class="bm-dot" cx="' + X(x.d).toFixed(1) + '" cy="' + Y(x[key]).toFixed(1) + '" r="4"><title>' + fShort(parse(x.d)) + ': ' + f1(x[key]) + ' ' + unit + '</title></circle>';
    });
    out += '<text class="gt" x="' + L + '" y="' + (H - 8) + '">' + fShort(parse(pts[0].d)) + '</text><text class="gt" x="' + (W - R) + '" y="' + (H - 8) + '" text-anchor="end">' + fShort(parse(pts[pts.length - 1].d)) + '</text>';
    var d = Math.round((vals[vals.length - 1] - vals[0]) * 10) / 10;
    var dt = d === 0 ? 'Sin cambios desde la primera medición' : (d > 0 ? '+' : '−') + f1(Math.abs(d)) + ' ' + unit + ' desde la primera medición';
    return '<div class="bm-chart"><div class="bm-ch"><b>' + title + '</b><span>' + dt + '</span></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolución de ' + title.toLowerCase() + '">' + out + '</svg>' +
      (band ? '<p class="legend2"><span class="dotk band"></span> Rango de referencia</p>' : '') + '</div>';
  }

  function vMedOff() {
    var q = ui.bmq, body;
    if (q === 1) {
      body = '<p><b>¿Confirmás que tenés 18 años o más y que no estás embarazada?</b></p>' +
        '<div class="row"><button type="button" class="btn primary" data-a="bmyes">Sí, activar</button><button type="button" class="btn" data-a="bmno">No</button></div>';
    } else if (q === 2) {
      body = '<p>Esta herramienta es solo para personas de 18 años o más y no aplica durante el embarazo. Si tenés dudas sobre tu peso o tu crecimiento, consultalo con tu médico.</p>' +
        '<div class="row"><button type="button" class="btn" data-a="bmcancel">Entendido</button></div>';
    } else {
      body = '<p class="sub">Calculá tu IMC y la relación cintura-altura con un medidor interactivo, y seguí tu evolución. Es una referencia, no un diagnóstico, y los datos quedan solo en tu celular.</p>' +
        '<div class="bm-info-grid">' +
          '<div><b>Qué aporta</b><p>Puede formar parte de una evaluación general cuando se interpreta con el contexto adecuado.</p></div>' +
          '<div><b>Qué no muestra</b><p>No distingue músculo de grasa, no describe la distribución corporal y no mide por sí solo la condición física.</p></div>' +
        '</div>' +
        '<details class="more"><summary>¿Cómo se calcula?</summary><div class="body">' +
          '<p>En adultos, la fórmula matemática es peso en kilogramos dividido por la altura en metros al cuadrado.</p>' +
          '<p>Los rangos habituales para adultos no deben aplicarse directamente a niños y adolescentes. Durante el crecimiento, la interpretación requiere referencias específicas por edad y sexo y orientación profesional.</p>' +
        '</div></details>' +
        '<p class="bm-habit">Para observar tu actividad, esta aplicación prioriza hábitos, descanso, constancia y bienestar. Las medidas son opcionales y nunca se usan como objetivo.</p>' +
        '<div class="row"><button type="button" class="btn primary go" data-a="bmon">Activar medidas (opcional)</button></div>';
    }
    return '<section class="card bm bm-info"><div class="bm-teaser">' + gaugeSvg(21.7, false) + '</div><h2>Medidas <span class="chip" style="--cs:var(--sun-soft);--ct:var(--sun-t)">Opcional</span></h2>' + body + '</section>';
  }

  function vMedidas() {
    if (!db.body.on) return vMedOff();
    bmInit();
    var S = ui.bm, r = bmCalc(), st = stats();
    var list = db.body.list.slice(-5).reverse().map(function (x) {
      return '<li><span>' + fShort(parse(x.d)) + ' · ' + (x.w ? f1(x.w) + ' kg' : '—') + (x.c ? ' · cintura ' + f1(x.c) + ' cm' : '') + '</span>' +
        '<button type="button" class="info rm" data-a="bmdel" data-d="' + x.d + '" aria-label="Borrar la medición del ' + fShort(parse(x.d)) + '">Borrar</button></li>';
    }).join('');
    var hm = db.body.h ? db.body.h / 100 : 0;
    var charts = bmChart('Peso', 'kg', 'w', hm ? [18.5 * hm * hm, 24.9 * hm * hm] : null) +
      bmChart('Cintura', 'cm', 'c', db.body.h ? [0.4 * db.body.h, 0.5 * db.body.h] : null);
    var habit = st.sess > 0
      ? 'Ya completaste ' + plural(st.sess, 'sesión', 'sesiones') + ' del plan. Eso mejora tu salud más allá del número.'
      : 'Cuando completes tu primera sesión, la vas a ver reflejada acá.';
    var editing = ui.bmEdit || !db.body.list.length, last = db.body.list[db.body.list.length - 1];
    var ice = '<div class="ice-wrap"><div class="ice"><i class="z0" style="flex:5"></i><i class="z1" style="flex:10"></i><i class="z2" style="flex:10"></i><i class="z3" style="flex:10"></i></div><span id="bm-mk" class="ice-mk" style="left:0"></span></div>' +
      '<div class="ice-lab"><span>0,40</span><span>0,50</span><span>0,60</span></div>' +
      '<p class="bm-ice"><b id="bm-ice-v"></b> <span id="bm-ice-t"></span></p>';
    var mid;
    if (editing) {
      mid = '<p class="sub">' + (db.body.list.length ? 'Estás editando tus medidas. Al guardar se registran como la medición de hoy.' : 'Tu IMC y tu cintura, solo para vos. Mové los controles y mirá el medidor.') + '</p>' +
        '<div class="bm-gauge">' + gaugeSvg(r.imc, true) + '</div>' +
        '<div class="bm-res" aria-live="polite"><span id="bm-zone" class="chip zone"></span><p id="bm-msg"></p></div>' +
        bmCtl('h', 'Altura', 'cm', 1, S.h) + bmCtl('w', 'Peso', 'kg', 0.5, S.w) +
        '<h3>Cintura (opcional)</h3>' +
        '<p class="sub">Medí con una cinta a la altura del ombligo, sin apretar y al exhalar.</p>' +
        bmCtl('c', 'Cintura', 'cm', 0.5, S.c) + ice +
        '<div class="row"><button type="button" class="btn primary go" id="bm-save" data-a="bmsave">Guardar medidas</button>' +
        (db.body.list.length ? '<button type="button" class="btn" data-a="bmdiscard">Cancelar</button>' : '') + '</div>';
    } else {
      mid = '<p class="sub">Tus medidas guardadas. Tocá «Editar medidas» si necesitás corregirlas o actualizarlas.</p>' +
        '<div class="bm-gauge">' + gaugeSvg(r.imc, true) + '</div>' +
        '<div class="bm-res" aria-live="polite"><span id="bm-zone" class="chip zone"></span><p id="bm-msg"></p></div>' +
        '<div class="bm-sum"><div><small>Altura</small><b>' + f1(db.body.h || S.h) + ' cm</b></div><div><small>Peso</small><b>' + (S.w ? f1(S.w) + ' kg' : '—') + '</b></div><div><small>Cintura</small><b>' + (S.c ? f1(S.c) + ' cm' : '—') + '</b></div></div>' +
        '<p class="sub">Última medición: ' + fShort(parse(last.d)) + '</p>' + ice +
        '<div class="row"><button type="button" class="btn primary go" data-a="bmedit">Editar medidas</button></div>';
    }
    return '<section class="card bm"><h2>Medidas</h2>' + mid +
      '<p class="bm-habit">' + esc(habit) + '</p>' +
      '<ul class="bm-notes"><li>Es una referencia, no un diagnóstico.</li>' +
      '<li>No distingue músculo de grasa: si ganás masa muscular, el número puede subir sin que sea malo.</li>' +
      '<li>Si algo te preocupa, consultalo con tu médico.</li></ul>' +
      '<details class="more"><summary>¿Qué es el IMC y qué no dice?</summary><div class="body">' +
      '<p>El IMC (índice de masa corporal) relaciona tu peso con tu altura: se calcula dividiendo el peso en kilos por la altura en metros al cuadrado.</p>' +
      '<p>Sirve como referencia general en adultos, pero no distingue músculo de grasa, no dice dónde se acumula la grasa y no considera tu edad, tu sexo ni tu composición corporal.</p>' +
      '<p>Por eso se complementa con la relación cintura-altura: se divide la cintura por la altura. Mantenerla por debajo de 0,5 se asocia con menos grasa abdominal.</p>' +
      '<p>Ningún número define tu salud. Dormir bien, moverte seguido, comer variado y hacerte tus controles médicos pesa más que cualquier cifra.</p></div></details>' +
      (charts ? '<h3>Tu evolución</h3>' + charts : (db.body.list.length ? '<p class="sub">Con dos mediciones vas a ver tu evolución en un gráfico.</p>' : '')) +
      (list ? '<h3>Últimas mediciones</h3><ul class="bm-list">' + list + '</ul>' : '') +
      '<div class="row"><button type="button" class="btn" data-a="bmoff">Desactivar medidas</button></div>' +
      '<p class="foot">La imagen para compartir nunca muestra tu peso ni tu IMC. Esta herramienta no reemplaza la consulta con un profesional de la salud.</p></section>';
  }

  var bmShown = null, bmRaf = 0;
  function bmSync(src) {
    var S = ui.bm;
    ['h', 'w', 'c'].forEach(function (k) {
      var n = $('#bm-n-' + k), g = $('#bm-r-' + k), lim = BM[k];
      if (n && n !== src && document.activeElement !== n) n.value = S[k] == null ? '' : S[k];
      if (g && g !== src) g.value = S[k] == null ? Math.round((lim[0] + lim[1]) / 2) : S[k];
    });
  }
  function bmUpdate() {
    var nd = $('#bm-needle');
    if (!nd) return;
    var S = ui.bm, r = bmCalc(), svg = $('#bm-svg'), i;
    nd.style.transform = 'rotate(' + (r.imc == null ? -90 : bmRot(r.imc)).toFixed(1) + 'deg)';
    svg.classList.toggle('idle', r.imc == null);
    var segs = svg.querySelectorAll('.bm-seg');
    for (i = 0; i < segs.length; i++) segs[i].classList.toggle('on', i === r.z);
    var val = $('#bm-val');
    if (r.imc == null) { val.textContent = '—'; bmShown = null; }
    else if (reduced() || bmShown == null) { val.textContent = f1(r.imc); bmShown = r.imc; }
    else {
      cancelAnimationFrame(bmRaf);
      var from = bmShown, to = r.imc, t0 = performance.now();
      (function step(t) {
        var k = Math.min(1, (t - t0) / 450);
        bmShown = from + (to - from) * k;
        val.textContent = f1(bmShown);
        if (k < 1) bmRaf = requestAnimationFrame(step);
      })(t0);
    }
    var zc = $('#bm-zone'), msg = $('#bm-msg');
    if (r.imc == null) {
      zc.hidden = true;
      msg.textContent = 'Mové los controles o escribí tus datos para ver tu resultado.';
    } else {
      zc.hidden = false;
      zc.className = 'chip zone zc' + r.z;
      zc.textContent = BMZ[r.z].n;
      msg.textContent = r.imc < 17 ? 'Es un valor bastante bajo. Te recomiendo consultarlo con un profesional de la salud.' : BMZ[r.z].t;
    }
    var mk = $('#bm-mk'), iv = $('#bm-ice-v'), it = $('#bm-ice-t');
    if (r.ice == null) {
      mk.style.opacity = 0; mk.style.left = '0%'; iv.textContent = ''; it.textContent = 'Sumá tu cintura para ver tu relación cintura-altura.';
    } else {
      mk.style.opacity = 1;
      mk.style.left = (Math.min(1, Math.max(0, (r.ice - 0.35) / 0.35)) * 100).toFixed(1) + '%';
      iv.textContent = String(r.ice.toFixed(2)).replace('.', ',') + ' · ' + BMI[r.iz].n + '.';
      it.textContent = BMI[r.iz].t;
    }
    var sv = $('#bm-save');
    if (sv) sv.disabled = !(S.touched && S.h && S.w);
  }
  function bmInput(el, commit) {
    var k = el.dataset.bm, lim = BM[k], S = ui.bm, v = parseFloat(String(el.value).replace(',', '.'));
    if (isNaN(v)) {
      if (k === 'c' && el.type === 'number') { S.c = null; S.touched = true; bmSync(el); bmUpdate(); }
      return;
    }
    if (v < lim[0] || v > lim[1]) {
      if (!commit) return;
      v = Math.min(lim[1], Math.max(lim[0], v));
    }
    S[k] = Math.round(v * 10) / 10;
    S.touched = true;
    if (commit && el.type === 'number') el.value = S[k];
    bmSync(el); bmUpdate();
  }
  function bmStep(k, d) {
    var S = ui.bm, lim = BM[k], cur = S[k] == null ? Math.round((lim[0] + lim[1]) / 2) : S[k];
    S[k] = Math.round(Math.min(lim[1], Math.max(lim[0], cur + d * (k === 'h' ? 1 : 0.5))) * 10) / 10;
    S.touched = true;
    var n = $('#bm-n-' + k); if (n) n.value = S[k];
    bmSync(null); bmUpdate();
  }
  function bmSave() {
    var S = ui.bm;
    if (!(S.touched && S.h && S.w)) return;
    var d = key(new Date());
    db.body.h = S.h;
    db.body.list = db.body.list.filter(function (x) { return x.d !== d; });
    db.body.list.push({ d: d, w: S.w, c: S.c || null });
    db.body.list.sort(function (a, z) { return a.d < z.d ? -1 : 1; });
    if (db.body.list.length > 400) db.body.list = db.body.list.slice(-400);
    ui.bmEdit = false;
    save(); render(true);
    toast('Medidas guardadas.');
  }

  /* ---------- Apariencia, ajustes y bienvenida ---------- */
  function applyTheme() {
    var t = db.settings.theme, root = document.documentElement;
    if (t === 'light' || t === 'dark') root.setAttribute('data-theme', t); else root.removeAttribute('data-theme');
    var ac = db.settings.accent || 'teal';
    if (ac === 'coral' || ac === 'navy') root.setAttribute('data-accent', ac); else root.removeAttribute('data-accent');
    var dark = t === 'dark' || (t !== 'light' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    var m = document.querySelector('meta[name="theme-color"]');
    var accentHex = ac === 'coral' ? '#E9502B' : ac === 'navy' ? '#2F6FB5' : '#0B6E67';
    if (m) m.setAttribute('content', dark ? '#0A1822' : accentHex);
  }
  /* Solo marca los chips de tema/acento; el color lo aplica applyTheme() vía CSS. */
  function patchThemeChips() {
    var themeBtns = document.querySelectorAll('button[data-a="theme"]');
    var accentBtns = document.querySelectorAll('button[data-a="accent"]');
    if (!themeBtns.length && !accentBtns.length) return false;
    var i, on, ac = db.settings.accent || 'teal';
    for (i = 0; i < themeBtns.length; i++) {
      on = themeBtns[i].getAttribute('data-v') === db.settings.theme;
      themeBtns[i].classList.toggle('on', on);
      themeBtns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    for (i = 0; i < accentBtns.length; i++) {
      on = accentBtns[i].getAttribute('data-v') === ac;
      accentBtns[i].classList.toggle('on', on);
      accentBtns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    return true;
  }

  function vSettings() {
    var th = [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Noche']].map(function (x) {
      return '<button type="button" class="dchip' + (db.settings.theme === x[0] ? ' on' : '') + '" data-a="theme" data-v="' + x[0] + '" aria-pressed="' + (db.settings.theme === x[0]) + '">' + x[1] + '</button>';
    }).join('');
    var ac = db.settings.accent || 'teal';
    var acc = [['teal', 'Verde'], ['coral', 'Coral'], ['navy', 'Azul']].map(function (x) {
      return '<button type="button" class="dchip' + (ac === x[0] ? ' on' : '') + '" data-a="accent" data-v="' + x[0] + '" aria-pressed="' + (ac === x[0]) + '">' + x[1] + '</button>';
    }).join('');
    var hasSpeech = 'speechSynthesis' in window;
    return '<section class="card"><h2>Apariencia y ajustes</h2>' +
      '<h3>Tema</h3><div class="tchips three" role="group" aria-label="Tema visual">' + th + '</div>' +
      '<p class="sub">Automático sigue la configuración de tu celular.</p>' +
      '<h3>Color de acento</h3><div class="tchips three" role="group" aria-label="Color de acento">' + acc + '</div>' +
      '<p class="sub">Cambia el tono de botones, anillos y detalles sin tocar el resto del diseño.</p>' +
      '<h3>Tu nombre o apodo</h3><div class="field"><label for="uname" class="sub">Opcional. La app te saluda con él y se guarda solo en este dispositivo.</label>' +
      '<input type="text" id="uname" maxlength="24" autocomplete="nickname" placeholder="Por ejemplo: Román" value="' + esc(nm()) + '"></div>' +
      '<label class="switch"><input type="checkbox" data-a="sname"' + (db.settings.shareName ? ' checked' : '') + '><span>Mostrar mi nombre en las imágenes para compartir</span></label>' +
      '<label class="switch"><input type="checkbox" data-a="srt"' + (db.settings.route ? ' checked' : '') + '><span>Guardar la silueta de mis recorridos (solo la forma, sin mapa ni ubicación)</span></label>' +
      '<label class="switch"><input type="checkbox" data-a="skm"' + (db.settings.shareKm ? ' checked' : '') + '><span>Mostrar mis kilómetros en las imágenes para compartir</span></label>' +
      '<h3>Tu plan</h3><p class="sub">' + esc(planSummary()) + '</p><div class="row"><button type="button" class="btn" data-a="popen">Personalizar mi plan</button></div>' +
      '<button type="button" class="link" data-a="intro">Ver la introducción de nuevo</button>' +
      '<h3>Sesión guiada</h3>' +
      '<label class="switch"><input type="checkbox" data-a="swelcome"' + (db.settings.welcome ? ' checked' : '') + '><span>Mensaje de bienvenida al abrir la app</span></label>' +
      '<label class="switch"><input type="checkbox" data-a="swarm"' + (db.settings.warm ? ' checked' : '') + '><span>Calentamiento en las sesiones de fuerza</span></label>' +
      '<label class="switch"><input type="checkbox" data-a="scool"' + (db.settings.cool ? ' checked' : '') + '><span>Vuelta a la calma en las sesiones de fuerza</span></label>' +
      '<label class="switch"><input type="checkbox" data-a="sphr"' + (db.settings.phrases ? ' checked' : '') + '><span>Frases motivadoras en el modo guiado</span></label>' +
      (hasSpeech ? '<label class="switch"><input type="checkbox" data-a="svoice"' + (db.settings.voice ? ' checked' : '') + '><span>Voz guiada (español argentino)</span></label>' +
        '<p class="sub">Lee el nombre de cada ejercicio y pausa. Usa la voz del sistema en español de Argentina si está disponible.</p>' : '') +
      '<label class="switch"><input type="checkbox" data-a="ssound"' + (db.settings.sound ? ' checked' : '') + '><span>Sonidos de temporizador y fin de serie</span></label></section>';
  }

  var MOODS = [['energia', 'Con mucha energía'], ['bien', 'Bien, normal'], ['cansado', 'Cansado'], ['molestias', 'Con molestias o dolor']];
  var MOODMSG = {
    energia: ['¡Qué bueno!', 'Esa energía es un regalo: usala con buena técnica y a un ritmo que puedas sostener.'],
    bien: ['Perfecto.', 'Un día normal es el mejor momento para sumar una sesión más a tu historia.'],
    cansado: ['Gracias por contarlo.', 'Hoy andá a tu ritmo: elegí las versiones más fáciles, pausas de 60 segundos y acortá lo que haga falta. Moverte un poco también suma.'],
    molestias: ['Gracias por avisar.', 'Hoy priorizá lo suave: movilidad o descanso, sin forzar nada. Si la molestia persiste o es fuerte, consultá a un profesional.']
  };

  /* Nombre o apodo opcional, guardado solo en este dispositivo. */
  function nm() { return (db.settings && db.settings.name) || ''; }
  function nmc() { return nm() ? ', ' + nm() : ''; }

  function greet() {
    var h = new Date().getHours();
    return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 20 ? 'Buenas tardes' : 'Buenas noches';
  }

  function welcomeHtml() {
    var inner;
    if (!ui.mood) {
      inner = '<h2>¡Hola' + esc(nmc()) + '! ' + greet() + '</h2>' +
        '<p class="sub">Me alegra que vuelvas. ¿Cómo estuvo tu día y cómo te sentís en este momento?</p>' +
        '<div class="moods">' + MOODS.map(function (m) {
          return '<button type="button" class="mood" data-a="wmood" data-m="' + m[0] + '">' + m[1] + '</button>';
        }).join('') + '</div>' +
        '<div class="row"><button type="button" class="btn" data-a="wclose">Ahora no</button></div>';
    } else {
      var t = todayIdx(), inPlan = t >= 1 && t <= TOTAL, msg = MOODMSG[ui.mood];
      var r = inPlan ? routineFor(t) : null, e = inPlan ? getE(t) : null;
      var line, btns;
      if (t < 1) {
        line = 'Tu plan empieza el ' + fShort(dayDate(1)) + '. Mientras tanto, podés mirar la rutina.';
        btns = '<button type="button" class="btn primary" data-a="wday">Ver mi plan</button>';
      } else if (t > TOTAL) {
        line = 'Completaste los ' + TOTAL + ' días del plan. ¡Es un gran logro!';
        btns = '<button type="button" class="btn primary" data-a="wprog">Ver mi progreso</button>';
      } else if (r.type === 'descanso') {
        line = 'Hoy el plan propone descanso: recuperarte también es entrenar.';
        btns = '<button type="button" class="btn primary" data-a="wday">Ver el día</button>';
      } else if (e && e.move === 'yes') {
        line = 'Ya completaste tu sesión de hoy. ¡Muy bien!';
        btns = '<button type="button" class="btn primary" data-a="wday">Ver el día</button>';
      } else if (ui.mood === 'molestias') {
        line = 'Si querés, te ayudo a adaptar la sesión de hoy o a decidir con calma qué hacer.';
        btns = '<button type="button" class="btn primary" data-a="whard">Adaptar la sesión</button><button type="button" class="btn" data-a="wday">Ver el día</button>';
      } else if (ui.mood === 'cansado') {
        line = 'Hoy alcanza con la versión corta: unos 10 minutos y cuenta como sesión hecha.';
        btns = '<button type="button" class="btn primary go" data-a="wshort">Versión corta (10 min)</button><button type="button" class="btn" data-a="wgo">Rutina completa</button>';
      } else {
        line = 'Cuando quieras, empezamos tu rutina de hoy: ' + r.name + '.';
        btns = '<button type="button" class="btn primary go" data-a="wgo">Empezar mi rutina</button><button type="button" class="btn" data-a="wday">Ver el día</button>';
      }
      var pool = PLAN.frases.inicio, q = db.settings.phrases && pool.length ? pool[Math.floor(Math.random() * pool.length)] : '';
      inner = '<h2>' + esc(msg[0]) + '</h2><p>' + esc(msg[1]) + '</p>' +
        (q ? '<blockquote class="g-quote">' + esc(q) + '</blockquote>' : '') +
        '<p class="sub">' + esc(line) + '</p><div class="row">' + btns + '<button type="button" class="btn" data-a="wclose">Cerrar</button></div>';
    }
    return '<div class="sheet-bg" data-a="wclose"></div><div class="sheet-card welcome-card">' + inner + '</div>';
  }

  function welcomeRender() {
    var w = $('#welcome');
    w.innerHTML = welcomeHtml();
    var b = $('.mood, .btn.primary', w);
    if (b) b.focus({ preventScroll: true });
  }
  /* ---------- Introducción inicial (3 pantallas) ---------- */
  var INTRO_ART = [
    '<svg class="intro-art" viewBox="0 0 160 110" aria-hidden="true"><circle cx="80" cy="56" r="40" class="ia-ring"/><circle cx="80" cy="56" r="26" class="ia-ring2"/><path d="M62 58l12 12 25-28" class="ia-check"/><circle cx="130" cy="22" r="5" class="ia-dot"/><circle cx="26" cy="86" r="4" class="ia-dot2"/></svg>',
    '<svg class="intro-art" viewBox="0 0 160 110" aria-hidden="true"><rect x="22" y="22" width="30" height="66" rx="9" class="ia-ring"/><rect x="65" y="14" width="30" height="74" rx="9" class="ia-ring2"/><rect x="108" y="30" width="30" height="58" rx="9" class="ia-ring"/><circle cx="37" cy="40" r="5" class="ia-dot"/><circle cx="80" cy="34" r="5" class="ia-dot2"/><circle cx="123" cy="48" r="5" class="ia-dot"/></svg>',
    '<svg class="intro-art" viewBox="0 0 160 110" aria-hidden="true"><rect x="52" y="22" width="56" height="76" rx="12" class="ia-ring"/><rect x="62" y="34" width="36" height="46" rx="5" class="ia-ring2"/><circle cx="80" cy="57" r="9" class="ia-dot"/><path d="M80 66v8" class="ia-check"/><path d="M80 14v8" class="ia-ring2"/></svg>'
  ];
  function introHtml() {
    var k = ui.intro, body;
    if (k === 0) {
      body = '<h2>Tu rutina de ' + TOTAL + ' días</h2><p class="sub">Una guía simple para moverte, comer variado y descansar mejor. Acá importan los hábitos y la constancia, no la perfección.</p>' +
        '<div class="field"><label for="iname">¿Cómo querés que te llame? <small>(opcional)</small></label>' +
        '<input type="text" id="iname" maxlength="24" autocomplete="nickname" placeholder="Tu nombre o apodo" value="' + esc(nm()) + '"></div>';
    } else if (k === 1) {
      body = '<h2>Cómo se usa</h2><ul class="intro-list"><li><b>Hoy:</b> tu sesión del día, con modo guiado y temporizadores.</li><li><b>Rutina y Comidas:</b> el plan de la semana y el menú.</li><li><b>Progreso:</b> tus hábitos, logros y marcas.</li></ul>' +
        '<p class="sub">Cada ejercicio tiene una ficha con animación, errores comunes y versiones más fáciles o más difíciles.</p>';
    } else {
      body = '<h2>Tus datos son tuyos</h2><div class="pills"><span class="chip">Sin cuenta</span><span class="chip">Sin servidor</span><span class="chip">Sin seguimiento</span></div>' +
        '<p class="sub">Todo se guarda solo en este dispositivo. Como no hay nube, si cambiás de celular o borrás los datos del navegador conviene tener una copia: la descargás desde Progreso, en «Tus datos».</p>';
    }
    var dots = [0, 1, 2].map(function (n) { return '<i class="' + (n === k ? 'on' : '') + '"></i>'; }).join('');
    return '<div class="sheet-bg"></div><div class="sheet-card welcome-card intro-card">' + INTRO_ART[k] + body +
      '<div class="intro-dots" aria-hidden="true">' + dots + '</div>' +
      '<div class="row">' + (k > 0 ? '<button type="button" class="btn" data-a="iprev">Atrás</button>' : '<button type="button" class="btn" data-a="idone">Omitir</button>') +
      (k < 2 ? '<button type="button" class="btn primary go" data-a="inext">Siguiente</button>' : '<button type="button" class="btn primary go" data-a="idone">Empezar</button>') + '</div></div>';
  }
  function introRender() {
    var w = $('#welcome');
    w.innerHTML = introHtml();
    var b = $('.btn.primary', w); if (b) b.focus({ preventScroll: true });
  }
  function introOpen() {
    ui.intro = 0;
    $('#welcome').hidden = false;
    document.body.classList.add('lock');
    introRender();
  }
  function introDone() {
    db.settings.intro = true; save();
    var w = $('#welcome'); w.hidden = true; w.innerHTML = '';
    if (!gd) document.body.classList.remove('lock');
    render(true);
    if (nm()) toast('¡Hola, ' + nm() + '!');
    if (!db.profile.done && !db.profile.skip) openPlan(true);
  }

  function welcomeOpen() {
    if (!db.settings.intro) { introOpen(); return; }
    if (!db.settings.welcome) return;
    ui.mood = null;
    $('#welcome').hidden = false;
    document.body.classList.add('lock');
    welcomeRender();
  }
  function welcomeClose() {
    var w = $('#welcome');
    if (!w || w.hidden) return;
    w.hidden = true; w.innerHTML = '';
    if (!gd) document.body.classList.remove('lock');
  }
  function goToday() {
    ui.day = clampDay(todayIdx());
    ui.week = Math.min(WEEKS, Math.ceil(ui.day / 7));
    ui.tab = 'hoy';
    syncTimerMode();
  }

  /* ---------- Vista: Progreso ---------- */
  function vProgreso() {
    var s = stats(), t = todayIdx(), cells = '', i;
    for (i = 1; i <= TOTAL; i++) {
      var e = getE(i), a = adh(e), d = dayDate(i);
      var p = a != null ? a : 0;
      var cls = 'cell' + (a != null && a >= 0.72 ? ' hi' : '') + (a == null && isLogged(e) ? ' some' : '') + (i === t ? ' now' : '') + (i > t ? ' fut' : '');
      var lab = 'Día ' + i + ', ' + fLong(d) + ', ' + (a != null ? Math.round(a * 100) + ' por ciento' : (isLogged(e) ? 'registrado' : 'sin registro'));
      cells += '<button type="button" class="' + cls + '" style="--i:' + i + ';--p:' + p.toFixed(2) + '" data-a="goday" data-i="' + i + '" aria-label="' + esc(lab) + '"><b>' + i + '</b><small>' + fShort(d) + '</small></button>';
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
        '<div class="tile c1"><b' + (s.avg == null ? '>—' : ' data-count="' + Math.round(s.avg * 100) + '" data-suf="%">' + Math.round(s.avg * 100) + '%') + '</b><span>Adherencia promedio</span></div>' +
        '<div class="tile c2"><b data-count="' + s.sess + '">' + s.sess + '</b><span>Sesiones hechas</span></div>' +
        '<div class="tile c3"><b data-count="' + s.streak + '">' + s.streak + '</b><span>' + (s.streak === 1 ? 'Día seguido' : 'Días seguidos') + '</span></div>' +
        '<div class="tile c4"><b data-count="' + s.logged + '" data-suf="/' + TOTAL + '">' + s.logged + '/' + TOTAL + '</b><span>Días con registro</span></div>' +
      '</div>' +
      vWeek(ui.week) +
      '<section class="card"><h2>Los 30 días</h2><p class="sub">Tocá un día para verlo o completarlo. El color indica cuántos hábitos cumpliste ese día.</p>' +
        '<div class="grid30">' + cells + '</div>' +
        '<div class="legend"><span>Menos</span><i></i><span>Más hábitos cumplidos</span></div>' +
        '<div class="row" style="margin-top:12px"><button type="button" class="btn primary go" style="flex:1" data-a="share" data-m="plan">Compartir mi avance</button></div></section>' +
      vNivel() + vTiempo() + vCiclismo() + vCaminatas() + vCierre() + vLogros() + vMarcas() + vSleepStats() + vMedidas() + inst + vSettings() +
      '<section class="card"><h2>Recordatorios</h2>' +
        '<p class="sub">Una app instalada desde el navegador no puede mandar avisos por su cuenta con el celular bloqueado. Por eso hay dos ayudas: un aviso dentro de la app y un archivo para tu calendario, que sí te avisa con la app cerrada.</p>' +
        '<label class="check"><input type="checkbox" id="rapp"' + (db.reminder.app !== false ? ' checked' : '') + '><span>Avisarme al abrir la app si todavía no registré el día</span></label>' +
        '<div class="field"><label for="rtime">Hora del aviso</label><input type="time" id="rtime" value="' + esc(db.reminder.time) + '"></div>' +
        '<label class="check"><input type="checkbox" id="rrest"' + (db.reminder.rest ? ' checked' : '') + '><span>Incluir también los días de descanso</span></label>' +
        '<div class="row"><button type="button" class="btn primary" data-a="ics">Descargar recordatorios</button></div>' +
        '<p class="sub" style="margin-top:10px">Abrí el archivo descargado y elegí tu app de calendario (Google Calendar o Calendario del iPhone). Se crean eventos desde hoy hasta el día ' + TOTAL + '. Si cambiás la fecha de inicio, descargalo de nuevo.</p></section>' +
      '<section class="card"><h2>Tus datos</h2>' +
        '<div class="pills"><span class="chip">Sin cuenta</span><span class="chip">Sin servidor</span><span class="chip">Sin seguimiento</span></div>' +
        '<p class="sub">Todo se guarda solo en este dispositivo y no se envía a ningún lado. Como no hay nube, si cambiás de celular o borrás los datos del navegador podrías perderlo: descargá una copia de vez en cuando.</p>' +
        '<div class="field"><label for="start">Fecha del día 1</label><input type="date" id="start" value="' + db.start + '"></div>' +
        '<div class="row"><button type="button" class="btn primary" data-a="csv">Exportar a CSV</button><button type="button" class="btn" data-a="backup">Descargar copia</button><button type="button" class="btn" data-a="restore">Restaurar copia</button><button type="button" class="btn danger' + (ui.armed ? ' armed' : '') + '" data-a="reset">' + (ui.armed ? 'Tocá otra vez para borrar todo' : 'Borrar registros') + '</button></div></section>';

  }

  /* ---------- Render ---------- */
  var VIEWS = { hoy: vHoy, rutina: vRutina, comidas: vComidas, progreso: vProgreso };

  function afterRender() {
    if (ui.tab === 'progreso' && db.body.on && ui.bm) { bmShown = null; bmUpdate(); }
    if (ui.achQ && ui.achQ.length && !gd && $('#welcome').hidden && $('#sheet').hidden) achPop();
  }

  /* Scroll estable en cualquier re-render: ancla del control + bloqueo breve del scroll. */
  var scrollPin = null;
  var scrollLockY = null;
  var scrollLockUntil = 0;
  function pageY() {
    return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }
  function pinScroll(el) {
    var y = pageY();
    if (!el || !el.getBoundingClientRect) {
      scrollPin = { y: y, top: null, a: '', extra: '' };
      return;
    }
    var r = el.getBoundingClientRect();
    scrollPin = {
      y: y,
      top: r.top,
      a: el.getAttribute('data-a') || '',
      extra: el.getAttribute('data-d') || el.getAttribute('data-v') || el.getAttribute('data-k') ||
        el.getAttribute('data-s') || el.getAttribute('data-m') || el.getAttribute('data-n') ||
        el.getAttribute('data-i') || el.getAttribute('data-o') || el.getAttribute('data-f') || ''
    };
  }
  function applyScrollY(y) {
    y = Math.max(0, Math.round(y));
    var root = document.documentElement;
    if (root) root.scrollTop = y;
    if (document.body) document.body.scrollTop = y;
    window.scrollTo(0, y);
  }
  function onScrollLock() {
    if (scrollLockY == null || Date.now() > scrollLockUntil) return;
    applyScrollY(scrollLockY);
  }
  window.addEventListener('scroll', onScrollLock, true);
  function holdScroll(y, ms) {
    scrollLockY = Math.max(0, Math.round(y));
    scrollLockUntil = Date.now() + (ms || 180);
    applyScrollY(scrollLockY);
    var frames = 0;
    (function tick() {
      applyScrollY(scrollLockY);
      frames++;
      if (frames < 12 && Date.now() <= scrollLockUntil) requestAnimationFrame(tick);
      else if (Date.now() > scrollLockUntil) scrollLockY = null;
    })();
    setTimeout(function () {
      applyScrollY(scrollLockY != null ? scrollLockY : y);
      scrollLockY = null;
    }, ms || 180);
  }
  function resolvePinnedY() {
    var pin = scrollPin;
    scrollPin = null;
    if (!pin) return pageY();
    var y = pin.y;
    if (pin.top != null && pin.a) {
      applyScrollY(pin.y);
      var nodes = document.querySelectorAll('[data-a="' + pin.a + '"]');
      var el = null, i, n, ex;
      for (i = 0; i < nodes.length; i++) {
        n = nodes[i];
        ex = n.getAttribute('data-d') || n.getAttribute('data-v') || n.getAttribute('data-k') ||
          n.getAttribute('data-s') || n.getAttribute('data-m') || n.getAttribute('data-n') ||
          n.getAttribute('data-i') || n.getAttribute('data-o') || n.getAttribute('data-f') || '';
        if (!pin.extra || ex === pin.extra) { el = n; break; }
      }
      if (!el && nodes.length) el = nodes[0];
      if (el) y = pageY() + (el.getBoundingClientRect().top - pin.top);
    }
    return Math.max(0, y);
  }

  function render(keepScroll, anim) {
    var y = pageY();
    if (!scrollPin) scrollPin = { y: y, top: null, a: '', extra: '' };
    else y = scrollPin.y;

    try {
      var ae = document.activeElement;
      if (ae && ae !== document.body && ae.blur) ae.blur();
    } catch (e) { /* sin foco */ }

    var root = document.documentElement;
    var body = document.body;
    var prevBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';

    /* Congela la vista durante el reemplazo del DOM (técnica fixed-body). */
    if (keepScroll) {
      body.style.position = 'fixed';
      body.style.top = '-' + y + 'px';
      body.style.left = '0';
      body.style.right = '0';
      body.style.width = '100%';
    }

    document.querySelectorAll('.tab').forEach(function (b) {
      var on = b.dataset.t === ui.tab;
      b.classList.toggle('on', on);
      if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });

    var v = $('#view'), animate = anim == null ? !keepScroll : anim;
    /* Sin animación de entrada cuando se preserva scroll (parches / toggles). */
    v.className = (animate ? 'anim view-enter ' : '') + 'view-' + ui.tab;
    v.innerHTML = VIEWS[ui.tab]();
    ui.pop = null; ui.celebrate = false;

    if (keepScroll) {
      body.style.position = '';
      body.style.top = '';
      body.style.left = '';
      body.style.right = '';
      body.style.width = '';
      y = resolvePinnedY();
      holdScroll(y, 280);
      root.style.scrollBehavior = prevBehavior || '';
    } else {
      /* Nueva sección: ir al inicio de una y animar tarjetas. */
      scrollPin = null;
      scrollLockY = null;
      body.style.position = '';
      body.style.top = '';
      body.style.left = '';
      body.style.right = '';
      body.style.width = '';
      applyScrollY(0);
      root.style.scrollBehavior = prevBehavior || '';
    }
    if (animate) countUp();
    afterRender();
  }

  /* Reemplaza una tarjeta de #view sin reconstruir toda la pantalla. */
  function replaceCardByH2(titleRe, html) {
    if (!html) return false;
    var cards = document.querySelectorAll('#view > .card, #view section.card');
    var i, h2;
    for (i = 0; i < cards.length; i++) {
      h2 = cards[i].querySelector('h2');
      if (h2 && titleRe.test(h2.textContent || '')) {
        cards[i].outerHTML = html;
        return true;
      }
    }
    return false;
  }
  function patchOptCard() {
    var r = routineFor(ui.day), e = getE(ui.day) || {};
    return replaceCardByH2(/Ejercicios opcionales/, vOpt(r, e));
  }
  function patchTimerCard() {
    var r = routineFor(ui.day), e = getE(ui.day) || {};
    var html = vTimer(r, e);
    if (!html) return false;
    var card = document.querySelector('#view .card.timer');
    if (!card) return replaceCardByH2(/^Cronómetro$/, html);
    card.outerHTML = html;
    return true;
  }
  function patchAchSel() {
    var grid = document.querySelector('.ach-grid');
    if (!grid) return false;
    var buttons = grid.querySelectorAll('.ach');
    var i, id, on;
    for (i = 0; i < buttons.length; i++) {
      id = buttons[i].getAttribute('data-id');
      on = ui.achSel === id;
      buttons[i].classList.toggle('sel', on);
      buttons[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var card = grid.closest('.card');
    if (!card) return true;
    var det = card.querySelector('.ach-det');
    var hint = null;
    var kids = card.children;
    for (i = 0; i < kids.length; i++) {
      if (kids[i].classList && kids[i].classList.contains('sub') && /Tocá un logro/.test(kids[i].textContent || '')) {
        hint = kids[i]; break;
      }
    }
    var sel = achById(ui.achSel);
    if (sel) {
      var c = achCtx(), got = !!db.ach[sel.id], cur = Math.min(sel.t, sel.v(c));
      var html = '<div class="ach-det"><b>' + sel.e + ' ' + esc(sel.n) + '</b><p>' + esc(sel.d) + '</p><small>' +
        (got ? 'Lo conseguiste el ' + fShort(parse(db.ach[sel.id])) + '.' : 'Tu progreso: ' + cur + ' de ' + sel.t + '.') + '</small></div>';
      if (det) det.outerHTML = html;
      else if (hint) hint.outerHTML = html;
      else grid.insertAdjacentHTML('afterend', html);
    } else {
      var empty = '<p class="sub">Tocá un logro para ver qué hace falta.</p>';
      if (det) det.outerHTML = empty;
      else if (!hint) grid.insertAdjacentHTML('afterend', empty);
    }
    return true;
  }

  /* Actualizaciones locales: no reconstruyen la pantalla (evitan saltos de scroll). */
  function patchSleepUI() {
    var e = getE(ui.day) || {}, sl = e.sleep;
    var b = document.querySelector('.bm-in.sl .sl-v b');
    if (!b) return false;
    b.textContent = sl == null ? '—' : f1(sl);
    var clr = document.querySelector('[data-a="sleepclr"]');
    var row = clr ? clr.closest('.row') : null;
    var box = document.querySelector('.bm-in.sl');
    if (sl != null && !row && box) {
      var div = document.createElement('div');
      div.className = 'row';
      div.style.justifyContent = 'center';
      div.innerHTML = '<button type="button" class="link" data-a="sleepclr">Quitar el dato</button>';
      box.insertAdjacentElement('afterend', div);
    } else if (sl == null && row) {
      row.remove();
    }
    return true;
  }
  function patchLapUI() {
    var e = getE(ui.day) || {};
    var out = document.querySelector('.laps output');
    if (!out) return false;
    out.textContent = String(e.vueltas || 0);
    out.classList.remove('pop');
    void out.offsetWidth;
    out.classList.add('pop');
    var minus = document.querySelector('.laps button[data-a="lap"][data-d="-1"]');
    if (minus) minus.disabled = !e.vueltas;
    return true;
  }
  function patchSettingSwitch(action, on) {
    var el = document.querySelector('input[data-a="' + action + '"]');
    if (!el) return false;
    el.checked = !!on;
    return true;
  }
  function patchRingUI(glow) {
    var host = document.querySelector('.hero .ring');
    if (!host) return false;
    var a = adh(getE(ui.day) || {});
    host.outerHTML = ring(a, !!glow);
    return true;
  }
  function patchSegUI(k, val) {
    var buttons = document.querySelectorAll('button[data-a="set"][data-k="' + k + '"]');
    if (!buttons.length) return false;
    var i, b, on;
    for (i = 0; i < buttons.length; i++) {
      b = buttons[i];
      on = val != null && b.getAttribute('data-v') === val;
      b.className = 'seg-b' + (on ? ' on ' + val : '') + (on && ui.pop === k + ':' + val ? ' pop' : '');
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    patchRingUI(false);
    return true;
  }
  function patchTrestUI() {
    var chips = document.querySelectorAll('button[data-a="trest"]');
    if (!chips.length) return false;
    var i, on;
    for (i = 0; i < chips.length; i++) {
      on = +chips[i].getAttribute('data-s') === tm.rest;
      chips[i].classList.toggle('on', on);
      chips[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    var tEl = document.getElementById('tm-time');
    if (tEl) tEl.textContent = fmt(tmShown());
    var bar = document.getElementById('tm-bar');
    if (bar) bar.style.width = Math.max(0, Math.min(100, tmPct())).toFixed(1) + '%';
    return true;
  }
  function patchShopUI(name, on) {
    var inputs = document.querySelectorAll('input[data-a="shop"]');
    var i, el = null;
    for (i = 0; i < inputs.length; i++) {
      if (inputs[i].getAttribute('data-n') === name) { el = inputs[i]; break; }
    }
    if (!el) return false;
    el.checked = !!on;
    return true;
  }

  /* Los números de las tarjetas suben desde cero al entrar a una pantalla. */
  function countUp() {
    if (reduced()) return;
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var to = +el.dataset.count, suf = el.dataset.suf || '', t0 = performance.now(), dur = 700;
      (function step(t) {
        var p = Math.min(1, Math.max(0, (t - t0) / dur)), k = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(to * k) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(t0);
    });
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
  function saveBlob(blob, name) {
    try {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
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
  function download(text, name, type) { saveBlob(new Blob([text], { type: type }), name); }

  function csv() {
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var rows = [['Día', 'Fecha', 'Sesión prevista', 'Movimiento / sesión', 'Comidas variadas', 'Hidratación regular', 'Descanso suficiente', 'Bienestar / energía', 'Adherencia diaria', 'Minutos de sesión', 'Kilómetros en bici', 'Km caminata', 'Min caminata', 'Notas']];
    for (var i = 1; i <= TOTAL; i++) {
      var d = dayDate(i), e = getE(i) || {}, a = adh(e);
      rows.push([i, key(d), routineFor(i).name, LBL[e.move] || '', LBL[e.food] || '', LBL[e.water] || '', LBL[e.rest] || '', LBL[e.energy] || '',
        a == null ? '' : Math.round(a * 100) + '%', e.dur || '', e.km || '', e.kmw || '', e.mw || '', e.notes || '']);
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
          start: /^\d{4}-\d{2}-\d{2}$/.test(o.start || '') ? o.start : key(new Date()),
          days: o.days, shop: o.shop && typeof o.shop === 'object' ? o.shop : {},
          reminder: o.reminder && /^\d{2}:\d{2}$/.test(o.reminder.time || '') ? { time: o.reminder.time, rest: !!o.reminder.rest, app: o.reminder.app !== false } : { time: '18:00', rest: false, app: true },
          seenWeek: +o.seenWeek || 0,
          block: o.block === 2 ? 2 : 1, b1: DKEY.test(o.b1 || '') ? o.b1 : '',
          settings: normSettings(o.settings),
          body: normBody(o.body),
          over: normOver(o.over), ach: normAch(o.ach), rec: normRec(o.rec), log: normLog(o.log), profile: normProfile(o.profile)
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
  /* ---------- Registro de repeticiones y peso ---------- */
  function regCtl(f, label, unit, step, val, ph, pre) {
    pre = pre || 'reg-';
    return '<div class="reg-f"><label for="' + pre + f + '">' + label + (unit ? ' <small>(' + unit + ')</small>' : '') + '</label>' +
      '<div class="reg-in"><button type="button" class="ico2" data-a="regstep" data-f="' + f + '" data-s="-' + step + '" aria-label="Menos ' + label.toLowerCase() + '">−</button>' +
      '<input type="number" id="' + pre + f + '" inputmode="' + (f === 'w' ? 'decimal' : 'numeric') + '" min="0" step="' + step + '" data-reg="' + f + '" value="' + (val === '' ? '' : esc(String(val))) + '" placeholder="' + (ph ? esc(String(ph)) : '0') + '">' +
      '<button type="button" class="ico2" data-a="regstep" data-f="' + f + '" data-s="' + step + '" aria-label="Más ' + label.toLowerCase() + '">+</button></div></div>';
  }
  /* Sugerencia de repeticiones para un ejercicio de la sesión: sale del plan del día, con "por lado" cuando corresponde. */
  function doseRange(r) { var sr = r && r.series || '', m = /(\d+\s*[–-]\s*\d+)/.exec(sr.indexOf(' · ') >= 0 ? sr.split(' · ')[1] : sr); return m ? m[1].replace(/\s*-\s*/, '–').replace(/\s+/g, '') : ''; }
  function doseOf(r, bs) {
    var rg = doseRange(r), base = logBase(bs);
    if (!rg) return (r.series.split(' · ')[1] || r.series);
    return rg + ' repeticiones' + ((PLAN.porLado || []).indexOf(base) >= 0 ? ' por lado' : '');
  }
  function regHtml(bs, i) {
    var dk = key(dayDate(gd.day));
    if (!gd.reg || gd.reg.i !== i) gd.reg = { i: i, r: '', w: '', open: false };
    var g = gd.reg, last = logLast(bs, dk), best = logBest(bs, dk), rg = doseRange(gd.r);
    var info = last
      ? '<p class="sub">Última vez: <b>' + esc(logTxt(last)) + '</b>' + (best && logBetter(best.w, best.r, last.w, last.r) ? ' · tu marca: <b>' + esc(logTxt(best)) + '</b>' : '') +
        ' <button type="button" class="info rm" data-a="regsame">Repetir</button></p>'
      : '<p class="sub">Si querés, anotá cuánto hiciste y la app te muestra cómo mejorás.</p>';
    var wt = regKind(bs) === 'rp';
    var sum = last ? 'Última vez: ' + logTxt(last) : 'Opcional';
    var head = '<button type="button" class="reg-head" data-a="regtog" aria-expanded="' + (g.open ? 'true' : 'false') + '"><span><b>Anotá tu serie</b><small>' + esc(sum) + '</small></span><i aria-hidden="true">' + (g.open ? '▴' : '▾') + '</i></button>';
    if (!g.open) return '<div class="reg fold">' + head + '</div>';
    return '<div class="reg">' + head + '<div class="reg-row' + (wt ? '' : ' one') + '">' +
      regCtl('r', 'Repeticiones', '', 1, g.r, (last && last.r) || rg, 'greg-') + (wt ? regCtl('w', 'Peso', 'kg', 0.5, g.w, last && last.w, 'greg-') : '') + '</div>' +
      (wt ? '<p class="sub reg-hint">Si usás mancuernas o botellas, anotá el peso de cada una.</p>' : '') + info + '</div>';
  }
  function logChart(days) {
    var a = days.slice(-10), useW = a.some(function (x) { return x.w > 0; });
    var vals = a.map(function (x) { return useW ? x.w : x.r; }), mx = Math.max.apply(null, vals) || 1;
    var W = 300, H = 96, bw = Math.min(26, (W - 10) / a.length - 6), gap = (W - 10 - bw * a.length) / Math.max(1, a.length), out = '';
    a.forEach(function (x, k) {
      var v = vals[k], h = Math.max(3, v / mx * 58), px = 5 + k * (bw + gap) + gap / 2;
      out += '<rect x="' + px.toFixed(1) + '" y="' + (70 - h).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="4" class="lg-bar' + (k === a.length - 1 ? ' last' : '') + '"/>' +
        '<text x="' + (px + bw / 2).toFixed(1) + '" y="' + (66 - h).toFixed(1) + '" text-anchor="middle" class="lg-v">' + (useW ? f1(v).replace(',0', '') : v) + '</text>' +
        '<text x="' + (px + bw / 2).toFixed(1) + '" y="86" text-anchor="middle" class="lg-d">' + parse(x.d).getDate() + '/' + (parse(x.d).getMonth() + 1) + '</text>';
    });
    return '<figure class="lg-fig"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolución de ' + (useW ? 'peso' : 'repeticiones') + '">' + out + '</svg>' +
      '<figcaption class="sub">' + (useW ? 'Peso (kg)' : 'Repeticiones') + ' · mejor serie de cada día</figcaption></figure>';
  }
  function fichaReg(k) {
    if (holdOf(k)) {
      var hb = db.rec.hold[baseName(k)] || db.rec.hold[k];
      return hb ? '<h3>Tu registro</h3><p class="sub">Tu mejor tiempo: <b>' + hb + ' s</b></p>' : '';
    }
    if (!regKind(k)) return '';
    var wt = regKind(k) === 'rp', days = logDays(k), best = logBest(k), last = days.length ? days[days.length - 1] : null;
    var h = '<h3>Tu registro</h3>';
    h += days.length
      ? '<div class="reg-sum"><div><small>Tu marca</small><b>' + esc(logTxt(best)) + '</b></div><div><small>Última</small><b>' + esc(logTxt(last)) + '</b></div><div><small>Días</small><b>' + days.length + '</b></div></div>' + (days.length > 1 ? logChart(days) : '')
      : '<p class="sub">Todavía no anotaste este ejercicio. Cargá cuánto hiciste y vas a ver tu evolución.</p>';
    h += '<div class="reg-row' + (wt ? '' : ' one') + '">' + regCtl('r', 'Repeticiones', '', 1, '', last && last.r) + (wt ? regCtl('w', 'Peso', 'kg', 0.5, '', last && last.w) : '') + '</div>' +
      '<div class="row"><button type="button" class="btn" data-a="fadd" data-f="' + esc(k) + '">Anotar hoy</button></div>';
    return h;
  }
  /* Ilustraciones simples para las pantallas sin datos todavía. */
  var EMPTY_ART = {
    marcas: '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M10 64l24-18 22 10 26-30 28 14" class="ia-check"/><circle cx="34" cy="46" r="4" class="ia-dot"/><circle cx="56" cy="56" r="4" class="ia-dot2"/><circle cx="82" cy="26" r="5" class="ia-dot"/><path d="M10 72h100" class="ia-ring2"/></svg>',
    tiempo: '<svg viewBox="0 0 120 80" aria-hidden="true"><circle cx="60" cy="42" r="28" class="ia-ring"/><path d="M60 26v17l12 8" class="ia-check"/><path d="M52 8h16" class="ia-ring2"/><circle cx="96" cy="16" r="4" class="ia-dot"/></svg>',
    sueno: '<svg viewBox="0 0 120 80" aria-hidden="true"><path d="M70 14a28 28 0 1 0 22 44A24 24 0 0 1 70 14z" class="ia-ring"/><circle cx="26" cy="22" r="3" class="ia-dot"/><circle cx="100" cy="20" r="2.5" class="ia-dot2"/><circle cx="36" cy="62" r="2.5" class="ia-dot2"/></svg>'
  };
  function emptyArt(k) { return '<div class="empty-art">' + EMPTY_ART[k] + '</div>'; }

  function vMarcas() {
    var names = Object.keys(db.log).map(function (n) { var d = logDays(n); return { n: n, last: d[d.length - 1], best: logBest(n), c: d.length }; })
      .filter(function (x) { return x.last; }).sort(function (a, b) { return a.last.d < b.last.d ? 1 : -1; });
    var rows = names.slice(0, 8).map(function (x) {
      return '<li><button type="button" class="reg-li" data-a="ficha" data-f="' + esc(x.n) + '"><span><b>' + esc(x.n) + '</b><small>Última: ' + fShort(parse(x.last.d)) + ' · ' + esc(logTxt(x.last)) + '</small></span><span class="reg-best">' + esc(logTxt(x.best)) + '</span></button></li>';
    }).join('');
    return '<section class="card marcas"><h2>Tus marcas</h2>' +
      (rows
        ? '<p class="sub">Tu mejor serie en cada ejercicio. Tocá uno para ver su evolución.</p><ul class="reg-list">' + rows + '</ul>' +
          (names.length > 8 ? '<p class="sub">Y ' + (names.length - 8) + ' ejercicios más, en sus fichas.</p>' : '')
        : emptyArt('marcas') + '<p class="sub" style="text-align:center">Todavía no anotaste repeticiones ni pesos. Podés hacerlo durante el modo guiado o desde la ficha de cada ejercicio, y acá vas a ver cómo mejorás. Es opcional.</p>') +
      '</section>';
  }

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
        (window.Anim && Anim.has(k) ? '<div class="an-box" data-anim="' + esc(k) + '"></div>' : '') +
        '<h3>Cómo se hace</h3><ol class="steps">' + li(f.pasos) + '</ol>' +
        '<h3>Errores comunes</h3><ul class="ul">' + li(f.errores) + '</ul>' +
        fichaReg(k) +
        (swapFor(k) ? '<p class="alt"><b>Adaptado a tu plan (' + esc(swapWhy(swapFor(k))) + '):</b> está en lugar de ' + esc(PLAN.alias[swapFor(k).from] || swapFor(k).from) + '.</p>' : '') +
        '<div class="vars"><div class="var easy"><b>Más fácil</b><span>' + esc(f.facil) + '</span></div>' +
        '<div class="var hard"><b>Más exigente</b><span>' + esc(f.dificil) + '</span></div></div>' +
        (f.nota ? '<p class="alt"><b>Ojo:</b> ' + esc(f.nota) + '</p>' : '') +
        '<p class="alt warn"><b>Frená si:</b> ' + esc(PLAN.frenaGeneral) + (f.frena ? ' ' + esc(f.frena) : '') + '</p>' +
        '<div class="row"><a class="btn" href="https://www.youtube.com/results?search_query=' + q + '" target="_blank" rel="noopener">Buscar un video de ejemplo</a></div>' +
        '<p class="foot">Guía general. Si algo te genera dudas, consultá a un profesional. El video necesita internet.</p>' +
      '</div>';
    sheet.hidden = false;
    if (window.Anim) Anim.mountAll(sheet);
    document.body.classList.add('lock');
    var c = $('.ico2', sheet);
    if (c) c.focus();
  }

  function closeFicha() {
    var sheet = $('#sheet');
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    sheet.innerHTML = '';
    if (!gd) document.body.classList.remove('lock');
    try { if (ui.lastFocus && ui.lastFocus.focus) ui.lastFocus.focus(); } catch (e) { /* sin foco previo */ }
  }

  /* ---------- Cronómetro ---------- */
  var tm = { mode: 'rest', rest: 30, state: 'idle', left: 30, endAt: 0, base: 0, t0: 0 };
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
    if (!db.settings.sound || !audio) return;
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
        if (lock) return;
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
      tm.mode = routineFor(ui.day).checklist ? 'rest' : 'free';
    }
  }

  function tmFinish() {
    tmClear();
    tm.state = 'done'; tm.left = 0;
    beep();
    try { if (navigator.vibrate) navigator.vibrate([500, 150, 500, 150, 700]); } catch (e) { /* sin vibración */ }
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
    var chips = rest ? '<div class="tchips" role="group" aria-label="Duración de la pausa">' + [20, 30, 45, 60].map(function (s) {
      return '<button type="button" class="dchip' + (tm.rest === s ? ' on' : '') + '" data-a="trest" data-s="' + s + '" aria-pressed="' + (tm.rest === s) + '">' + s + ' s</button>';
    }).join('') + '</div>' : '';
    var laps = r.checklist
      ? '<div class="laps"><div><b>Vueltas completadas</b><small>' + esc(r.series.split(' · ')[0]) + ' en el plan</small></div>' +
        '<div class="step"><button type="button" data-a="lap" data-d="-1" aria-label="Restar una vuelta"' + (e.vueltas ? '' : ' disabled') + '>−</button>' +
        '<output aria-live="polite"' + (ui.pop === 'lap' ? ' class="pop"' : '') + '>' + (e.vueltas || 0) + '</output>' +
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
      var r = routineFor(i);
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

  /* ---------- Semanas ---------- */
  var WEEKS = Math.ceil(TOTAL / 7);
  function weekRange(w) { var s = (w - 1) * 7 + 1; return [s, Math.min(TOTAL, s + 6)]; }
  function lastDoneWeek() {
    var t = todayIdx();
    return t > TOTAL ? WEEKS : Math.max(0, Math.floor((t - 1) / 7));
  }

  function weekData(w) {
    var rg = weekRange(w), days = [], planned = 0, done = 0, sum = 0, n = 0, logged = 0, hab = {}, mins = 0, i;
    HAB.forEach(function (h) { hab[h[0]] = { s: 0, n: 0 }; });
    for (i = rg[0]; i <= rg[1]; i++) {
      var d = dayDate(i), r = routineFor(i), e = getE(i), a = adh(e);
      var sess = r.type !== 'descanso';
      var did = sess && !!e && (e.move === 'yes' || e.move === 'part');
      if (sess) planned++;
      if (did) done++;
      if (isLogged(e)) logged++;
      if (e && e.dur) mins += e.dur;
      if (a != null) { sum += a; n++; }
      HAB.forEach(function (h) {
        var v = e && e[h[0]];
        if (v) { hab[h[0]].n++; hab[h[0]].s += v === 'yes' ? 1 : v === 'part' ? 0.5 : 0; }
      });
      days.push({ i: i, d: d, a: a, did: did, sess: sess });
    }
    var habits = HAB.filter(function (h) { return hab[h[0]].n > 0; }).map(function (h) {
      return { k: h[0], label: h[1], v: hab[h[0]].s / hab[h[0]].n };
    });
    return { w: w, rg: rg, days: days, planned: planned, done: done, logged: logged, mins: mins, avg: n ? sum / n : null, habits: habits };
  }

  function weekMsg(wd) {
    var parts = [], prev = wd.w > 1 ? weekData(wd.w - 1) : null;
    if (wd.planned) {
      parts.push(wd.done + ' de ' + wd.planned + ' sesiones');
      if (prev && prev.planned) {
        var ds = wd.done - prev.done;
        if (ds > 0) parts.push('+' + ds + ' sesión' + (ds === 1 ? '' : 'es') + ' vs. la anterior');
        else if (ds < 0) parts.push(ds + ' sesión' + (ds === -1 ? '' : 'es') + ' vs. la anterior');
        else parts.push('igual que la anterior en sesiones');
      }
    }
    if (wd.mins) {
      var mLine = fMin(wd.mins) + ' entrenados';
      if (prev && prev.mins) {
        var dm = wd.mins - prev.mins;
        if (dm >= 5) mLine += ' · +' + fMin(dm) + ' vs. la anterior';
        else if (dm <= -5) mLine += ' · −' + fMin(Math.abs(dm)) + ' vs. la anterior';
      }
      parts.push(mLine);
    }
    var bestDay = null, bestA = -1;
    wd.days.forEach(function (d) {
      if (d.a != null && d.a > bestA) { bestA = d.a; bestDay = PLAN.dias[d.d.getDay()]; }
    });
    if (bestDay && bestA >= 0.6) parts.push('mejor día: ' + bestDay);
    var tip;
    if (wd.avg == null && !wd.done) tip = 'Todavía no hay registros en esta semana. Con un par de días ya se arma el resumen.';
    else if (wd.avg != null && wd.avg >= 0.75 && wd.done >= wd.planned) tip = 'Semana cerrada con todo. La regularidad es el músculo que más cuesta y lo estás entrenando.';
    else if (wd.avg != null && wd.avg >= 0.75) tip = 'Semana sólida en hábitos. Si podés, cerrá las sesiones que falten sin forzar.';
    else if (wd.done >= Math.ceil((wd.planned || 1) * 0.6)) tip = 'Buen ritmo de sesiones. Los días parciales también suman: lo importante es seguir apareciendo.';
    else if (wd.logged) tip = 'Semana más tranquila. Ajustar el plan o descansar también es cuidarte. Retomá con algo suave.';
    else tip = 'Cuando registres un par de días, acá vas a ver cómo venís respecto de la semana anterior.';
    return (parts.length ? parts.join(' · ') + '. ' : '') + tip;
  }

  function weekChart(wd) {
    var X0 = 34, slot = (340 - X0) / 7, bw = 26, base = 118, top = 18, H = base - top, out = '';
    out += '<line class="gl" x1="' + X0 + '" x2="340" y1="' + top + '" y2="' + top + '"/>' +
      '<line class="gl" x1="' + X0 + '" x2="340" y1="' + (base - H / 2) + '" y2="' + (base - H / 2) + '"/>' +
      '<line class="gl solid" x1="' + X0 + '" x2="340" y1="' + base + '" y2="' + base + '"/>' +
      '<text class="gt" x="30" y="' + (top + 3) + '" text-anchor="end">100%</text>' +
      '<text class="gt" x="30" y="' + (base - H / 2 + 3) + '" text-anchor="end">50%</text>';
    wd.days.forEach(function (d, k) {
      var x = X0 + slot * k + (slot - bw) / 2, cx = x + bw / 2, lbl = PLAN.diasCorto[d.d.getDay()];
      if (d.a == null) {
        out += '<rect class="wbar none" x="' + x.toFixed(1) + '" y="' + (base - 4) + '" width="' + bw + '" height="4" rx="2"><title>' + lbl + ': sin hábitos marcados</title></rect>';
      } else {
        var h = Math.max(4, d.a * H);
        out += '<rect class="wbar" style="--d:' + (k * 60) + 'ms" x="' + x.toFixed(1) + '" y="' + (base - h).toFixed(1) + '" width="' + bw + '" height="' + h.toFixed(1) + '" rx="7"><title>' + lbl + ': ' + Math.round(d.a * 100) + '%</title></rect>';
      }
      out += '<text class="gt" x="' + cx.toFixed(1) + '" y="' + (base + 16) + '" text-anchor="middle">' + lbl + '</text>';
      if (d.sess) out += '<circle class="dot' + (d.did ? ' on' : '') + '" cx="' + cx.toFixed(1) + '" cy="' + (base + 29) + '" r="4"/>';
    });
    return '<svg class="wk-chart" viewBox="0 0 340 154" role="img" aria-label="Hábitos cumplidos por día de la semana">' + out + '</svg>';
  }

  function vWeek(w) {
    var wd = weekData(w), nowW = Math.min(WEEKS, Math.ceil(clampDay(todayIdx()) / 7));
    var chips = '';
    for (var k = 1; k <= WEEKS; k++) {
      chips += '<button type="button" class="dchip' + (k === w ? ' on' : '') + (k === nowW ? ' now' : '') + '" data-a="wk" data-w="' + k + '" aria-pressed="' + (k === w) + '">Sem ' + k + '</button>';
    }
    var habs = wd.habits.map(function (h) {
      var p = Math.round(h.v * 100);
      return '<div class="hrow"><span>' + h.label + '</span><b>' + p + '%</b><div class="hbar"><i style="width:' + p + '%"></i></div></div>';
    }).join('');
    var note = '';
    if (wd.habits.length >= 2) {
      var b = wd.habits.slice().sort(function (x, y) { return y.v - x.v; });
      if (b[0].v > b[b.length - 1].v) {
        note = '<p class="sub" style="margin-top:10px">Lo que mejor te salió: <b>' + b[0].label.toLowerCase() + '</b>. Para cuidar: <b>' + b[b.length - 1].label.toLowerCase() + '</b>.</p>';
      }
    }
    var full = wd.days.filter(function (d) { return d.a === 1; }).length;
    return '<section class="card week"><h2>Resumen semanal</h2>' +
      '<div class="chips5" role="group" aria-label="Elegir semana">' + chips + '</div>' +
      '<p class="sub">Del ' + fShort(dayDate(wd.rg[0])) + ' al ' + fShort(dayDate(wd.rg[1])) + '</p>' +
      '<div class="wk-tiles">' +
        '<div><b>' + wd.done + '/' + wd.planned + '</b><small>sesiones hechas</small></div>' +
        '<div><b>' + (wd.avg == null ? '—' : Math.round(wd.avg * 100) + '%') + '</b><small>hábitos</small></div>' +
        '<div><b>' + full + '</b><small>días completos</small></div>' +
      '</div>' +
      (wd.mins ? '<p class="sub" style="text-align:center">⏱ Tiempo entrenado esta semana: <b>' + fMin(wd.mins) + '</b></p>' : '') +
      weekChart(wd) +
      '<p class="legend2"><span class="dotk on"></span> Sesión hecha <span class="dotk"></span> Sesión sin marcar</p>' +
      '<p class="wk-msg" role="status">' + weekMsg(wd) + '</p>' + habs + note +
    '</section>';
  }

  function hardBanner() {
    var t = todayIdx();
    if (t < 2 || t > TOTAL || ui.day !== t) return '';
    var prev = getE(t - 1);
    if (!prev || !(prev.short || prev.hardRest)) return '';
    if (db.seenHard === key(dayDate(t))) return '';
    var msg = prev.short
      ? 'Ayer hiciste la versión corta. Hoy volvés al plan normal, a tu ritmo.'
      : 'Ayer priorizaste el descanso. Hoy, si te sentís bien, retomá el plan con calma.';
    return '<section class="card hard-back" role="status"><b>De vuelta al plan</b><p class="sub">' + msg + '</p>' +
      '<div class="row"><button type="button" class="btn primary" data-a="hardseen">Entendido</button></div></section>';
  }

  function weekBanner() {
    var w = lastDoneWeek();
    if (w < 1 || w <= (db.seenWeek || 0)) return '';
    var wd = weekData(w);
    if (!wd.logged) return '';
    return '<section class="card banner"><div><b>Terminó la semana ' + w + '</b><span class="sub">' + wd.done + ' de ' + wd.planned + ' sesiones hechas.</span></div>' +
      '<button type="button" class="btn primary" data-a="wk" data-w="' + w + '" data-go="1">Ver resumen</button></section>';
  }

  /* ---------- Modo guiado ---------- */
  var gd = null, gdId = null, GC = 2 * Math.PI * 88;

  function lapsOf(r) {
    var m = /(\d)(?:\s*[–-]\s*(\d))?\s*vueltas/.exec(r.series || '');
    return m ? [+m[1], +(m[2] || m[1])] : [2, 2];
  }

  /* Ejercicios por tiempo, opcionales y frases */
  function baseName(n) { return String(n).split(' · ')[0]; }
  function holdOf(n) { return PLAN.holds[baseName(n)] || null; }
  function holdSecs(n) {
    var b = baseName(n), h = PLAN.holds[b];
    if (!h) return 0;
    var v = +((db.settings.hold || {})[b]);
    return h.opts.indexOf(v) >= 0 ? v : h.def;
  }
  function optInfo(n) {
    for (var k = 0; k < PLAN.opcionales.length; k++) if (PLAN.opcionales[k].n === n) return PLAN.opcionales[k];
    return null;
  }
  function chosenOpts(day) { var e = getE(day) || {}; return (e.opt || []).filter(optInfo); }
  function toggleOpt(day, name) {
    if (!optInfo(name)) return;
    edit(day, function (e) {
      e.opt = e.opt || [];
      var k = e.opt.indexOf(name);
      if (k >= 0) { e.opt.splice(k, 1); if (e.optx) delete e.optx[name]; if (!e.opt.length) delete e.opt; }
      else e.opt.push(name);
    });
  }
  /* Series máximas de un opcional: sale de su dosis ("2 series", "1–2 series", "1 serie"). */
  function optCap(o) {
    var m = /(\d)(?:\s*–\s*(\d))?\s*series?/.exec(o.dose || '');
    return m ? +(m[2] || m[1]) : 1;
  }
  /* o = opcional; ov = { v: serie actual, tot: series totales, last: es la última serie } */
  function optSteps(o, steps, ov) {
    ov = ov || { v: 1, tot: 1, last: true };
    var tag = ov.tot > 1 ? ' · serie ' + ov.v + ' de ' + ov.tot : '';
    var mk = function (label, last, side2) { return { kind: 'ex', opt: true, name: o.n, base: o.n, label: label, dose: o.dose, last: last, v: ov.v, tot: ov.tot, side2: !!side2 }; };
    if (o.sides) {
      steps.push(mk(o.n + tag + ' · lado derecho', false, false));
      steps.push({ kind: 'rest', secs: 10, pk: 'general', side: true, q: '' });
      steps.push(mk(o.n + tag + ' · lado izquierdo', ov.last, true));
    } else steps.push(mk(o.n + tag, ov.last, false));
  }
  function stepLabel(s) { return s.opt ? s.label : gd.r.work[s.n]; }
  function stepBase(s) { return s.opt ? s.base : baseName(gd.r.work[s.n]); }

  function phrase(kind) {
    var pool = PLAN.frases[kind] || [];
    if (!pool.length) return '';
    gd.used = gd.used || {};
    var avail = pool.filter(function (x) { return !gd.used[x]; });
    if (!avail.length) { pool.forEach(function (x) { delete gd.used[x]; }); avail = pool; }
    var p = avail[Math.floor(Math.random() * avail.length)];
    gd.used[p] = 1;
    return p;
  }
  function qt(s, kind) {
    if (s.q === undefined) s.q = db.settings.phrases ? phrase(kind) : '';
    return s.q;
  }
  function quote(q) { return q ? '<blockquote class="g-quote">' + esc(q) + '</blockquote>' : ''; }

  function beepShort() {
    if (!db.settings.sound || !audio) return;
    var t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 660;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + 0.18);
  }
  function beepLong() {
    if (!db.settings.sound || !audio) return;
    var t = audio.currentTime, o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 1046;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g); g.connect(audio.destination);
    o.start(t); o.stop(t + 0.65);
    try { if (navigator.vibrate) navigator.vibrate(450); } catch (e) { /* sin vibración */ }
  }

  function gdNew(r, steps, single) {
    var lp = lapsOf(r);
    tmReset();
    gd = { day: ui.day, r: r, i: -1, laps: lp[0], lapsMin: lp[0], lapsMax: lp[1], rest: tm.rest, steps: steps || [], run: false, endAt: 0, left: 0, total: 1, t0: Date.now(), armed: false, hp: null, hsel: 0, lastBeep: 0, used: {}, single: !!single, nopt: 0, warm: db.settings.warm, cool: db.settings.cool };
    ui.lastFocus = document.activeElement;
    document.body.classList.add('lock');
    $('#guide').hidden = false;
  }

  /* Día difícil: versión corta (short) y/o ejercicios adaptados solo por hoy (extra = molestias). */
  function tempAdapt(r, pains) {
    var p = db.profile, all = p.pains.slice();
    pains.forEach(function (id) { if (all.indexOf(id) < 0) all.push(id); });
    var r2 = adaptRoutine(r, 1, { equip: p.equip, days: 5, pains: all });
    var prev = r.swaps || {}, sw = {};
    Object.keys(prev).forEach(function (k) { if (r2.work.indexOf(k) >= 0) sw[k] = prev[k]; });
    Object.keys(r2.swaps || {}).forEach(function (k) {
      var q = r2.swaps[k], pv = prev[q.from];
      sw[k] = pv ? { from: pv.from, why: pv.why.concat(q.why) } : q;
    });
    r2.swaps = sw;
    return r2;
  }

  function gdOpen(short, extra) {
    var r = routineFor(ui.day);
    if (r.type === 'descanso') return;
    if (extra && extra.length && r.checklist) r = tempAdapt(r, extra);
    gdNew(r, [], false);
    gd.xp = extra || [];
    if (r.type === 'bici' && gpsOk()) gd.gps = true;
    if (ui.mood === 'cansado') gd.rest = 60;
    if (short) { gd.short = true; gd.laps = gd.lapsMin = gd.lapsMax = 1; gd.warm = false; gd.cool = true; gd.rest = Math.min(gd.rest, 30); }
    gdRender();
  }

  /* Temporizador suelto desde "Hoy": un solo ejercicio (n >= 0) u opcional (por nombre). */
  function gdOpenHold(name, n) {
    var r = routineFor(ui.day), steps = [];
    if (n >= 0) steps.push({ kind: 'ex', n: n, lap: 1 });
    else if (optInfo(name)) optSteps(optInfo(name), steps);
    else return;
    gdNew(r, steps, true);
    gd.t0 = Date.now();
    gdGo(0);
  }

  /* Pausa entre actividades de calentamiento / vuelta a la calma: 10 s (5 s al cambiar de lado). */
  var SIDED = { 'Estiramiento de cadera': 20, 'Estiramiento de cuádriceps': 15 };
  function expandSides(list) {
    var out = [];
    list.forEach(function (f, j) {
      var ps = SIDED[f[0]];
      if (ps && !(f[1] < ps * 2 - 5)) {
        out.push({ f: [f[0] + ' · lado derecho', ps, f[2]], j: j, anim: f[0] });
        out.push({ f: [f[0] + ' · lado izquierdo', ps, f[2]], j: j, anim: f[0] });
      } else out.push({ f: f, j: j, anim: f[0] });
    });
    return out;
  }
  function gdBuild() {
    var r = gd.r, steps = [], n = r.work.length, v, k;
    var rest = function (secs, extra) { var o = { kind: 'rest', secs: secs, q: '' }; if (extra) Object.keys(extra).forEach(function (x) { o[x] = extra[x]; }); return o; };
    if (r.checklist) {
      var oc = chosenOpts(gd.day), caps = oc.map(function (nm) { return Math.min(gd.laps, optCap(optInfo(nm))); });
      gd.nopt = oc.length;
      var items = [];
      for (v = 1; v <= gd.laps; v++) {
        for (k = 0; k < n; k++) items.push([{ kind: 'ex', n: k, lap: v }]);
        oc.forEach(function (nm, q) {
          if (v > caps[q]) return;
          var blk = [];
          optSteps(optInfo(nm), blk, { v: v, tot: caps[q], last: v === caps[q] });
          items.push(blk);
        });
      }
      items.forEach(function (blk, j) {
        if (j > 0) steps.push({ kind: 'rest', secs: gd.rest });
        blk.forEach(function (st) { steps.push(st); });
      });
    } else {
      (PLAN.fases[r.type] || []).forEach(function (f) { steps.push({ kind: 'timed', name: f[0], secs: gd.short ? Math.max(60, Math.round(f[1] * 30)) : f[1] * 60, hint: f[2], pk: 'general' }); });
    }
    if (r.checklist && !gd.single) {
      var wu = gd.warm ? expandSides(phaseList(PLAN.entrada, r.type, gd.xp)) : [], cd = gd.cool ? expandSides(phaseList(PLAN.calma, r.type, gd.xp)) : [];
      if (gd.short) cd = cd.filter(function (x) { return x.j === 0; });
      var wn = wu.length ? wu[wu.length - 1].j + 1 : 0, cn = cd.length ? cd[cd.length - 1].j + 1 : 0;
      var mk = function (x, ph, tot) { return { kind: 'timed', name: x.f[0], secs: x.f[1], hint: x.f[2], pk: 'general', phase: ph, pi: x.j + 1, pn: tot, anim: x.anim }; };
      var pre = [], post = [];
      wu.forEach(function (x, j) {
        if (j === 0) pre.push(rest(10, { prep: true }));
        else pre.push(rest(x.j === wu[j - 1].j ? 5 : 10, { brk: true, side: x.j === wu[j - 1].j }));
        pre.push(mk(x, 'Calentamiento', wn));
      });
      cd.forEach(function (x, j) {
        post.push(rest(j > 0 && x.j === cd[j - 1].j ? 5 : 10, { brk: true, side: j > 0 && x.j === cd[j - 1].j }));
        post.push(mk(x, 'Vuelta a la calma', cn));
      });
      if (wu.length) pre.push(rest(10, { brk: true }));
      steps = pre.concat(steps, post);
    }
    var exIdx = [];
    steps.forEach(function (s, j) { if (s.kind === 'ex') exIdx.push(j); });
    var mid = Math.ceil(exIdx.length / 2);
    steps.forEach(function (s, j) {
      if (s.kind !== 'rest' || s.pk) return;
      var nx = exIdx.filter(function (q) { return q > j; })[0];
      if (nx === undefined) { s.pk = 'general'; return; }
      var pos = exIdx.indexOf(nx);
      s.pk = pos === exIdx.length - 1 ? 'ultima' : (pos === mid ? 'mitad' : 'general');
    });
    gd.steps = steps;
  }

  function gdClear() { clearInterval(gdId); gdId = null; }
  function gdRemain() { return gd.run ? Math.max(0, (gd.endAt - Date.now()) / 1000) : gd.left; }

  function gdGo(i) {
    gdClear();
    if (i >= gd.steps.length) { gdFinish(); return; }
    gd.i = Math.max(-1, i);
    gd.armed = false;
    gd.hp = null; gd.lastBeep = 0;
    var s = gd.steps[gd.i];
    ensureAudio();
    if (s && (s.kind === 'rest' || s.kind === 'timed')) {
      gd.total = s.secs; gd.left = s.secs; gd.endAt = Date.now() + s.secs * 1000; gd.run = true;
      gdId = setInterval(gdTick, 250);
    } else {
      gd.run = false;
      if (s && s.kind === 'ex' && holdOf(stepBase(s))) {
        gd.hp = 'idle'; gd.hsel = holdSecs(stepBase(s));
        /* Segundo lado: mismo tiempo que el primero, sin volver a pedirlo. */
        if (s.side2 && gd.sideSecs) { gd.hsel = gd.sideSecs; if (gd.i >= 0) wakeLock(true); say(stepLabel(s)); gdHoldRun(); return; }
      }
    }
    if (gd.i >= 0) wakeLock(true);
    if (s) {
      if (s.kind === 'ex') say(stepLabel(s));
      else if (s.kind === 'rest') {
        var nxs = gd.steps[gd.i + 1], nm0 = nxs ? nextName(nxs) : '';
        say((s.prep ? 'Preparate' : s.side ? 'Cambio de lado' : s.brk ? '' : 'Pausa') + (nm0 ? (s.prep || s.side || !s.brk ? '. ' : '') + 'Sigue: ' + nm0 : ''));
      } else say(s.name);
    }
    gdRender();
  }
  function nextName(nx) {
    if (!nx) return '';
    if (nx.kind === 'ex') return stepLabel(nx).replace(' · ', ', ').replace(' · ', ', ');
    return String(nx.name || '').replace(' · ', ', ');
  }

  function gdAlert() {
    beep();
    try { if (navigator.vibrate) navigator.vibrate([500, 150, 500, 150, 700]); } catch (e) { /* sin vibración */ }
  }

  /* Cuenta regresiva de un ejercicio por tiempo: 5 s para acomodarse y luego los segundos elegidos. */
  function gdHoldReady() {
    gdClear();
    ensureAudio();
    gd.hp = 'ready'; gd.total = 5; gd.left = 5; gd.endAt = Date.now() + 5000; gd.run = true; gd.lastBeep = 0;
    gdId = setInterval(gdTick, 250);
    gdRender();
  }
  function gdHoldRun() {
    gd.sideSecs = gd.hsel;
    gd.hp = 'run'; gd.total = gd.hsel; gd.left = gd.hsel; gd.endAt = Date.now() + gd.hsel * 1000; gd.run = true; gd.lastBeep = 0;
    beepLong();
    gdRender();
  }
  function gdHoldCancel() {
    gdClear();
    gd.hp = 'idle'; gd.run = false;
    gdRender();
  }

  function gdTick() {
    if (!gd) { gdClear(); return; }
    var rem = gdRemain();
    if (gd.run && rem <= 0) {
      if (gd.hp === 'ready') { gdHoldRun(); return; }
      gdAlert();
      if (gd.hp === 'run') {
        var hb = stepBase(gd.steps[gd.i]);
        if (gd.hsel > ((db.rec.hold || {})[hb] || 0)) { db.rec.hold[hb] = gd.hsel; save(); }
        gdDone();
        return;
      }
      gdGo(gd.i + 1);
      return;
    }
    var cs = gd.steps[gd.i], isRestNow = cs && cs.kind === 'rest';
    if (gd.run && (gd.hp === 'ready' || gd.hp === 'run' || isRestNow || (cs && cs.kind === 'timed')) && rem <= 3) {
      var c = Math.ceil(rem);
      if (c >= 1 && c !== gd.lastBeep) {
        gd.lastBeep = c; beepShort();
        say(['', 'uno', 'dos', 'tres'][c]); try { if (navigator.vibrate) navigator.vibrate(120); } catch (e) { /* sin vibración */ }
      }
    }
    gdUpdate();
  }
  function gdUpdate() {
    if (!gd) return;
    var t = $('#g-time'), p = $('#g-ring');
    if (!t || !p) return;
    var rem = gdRemain();
    t.textContent = fmt(Math.ceil(rem));
    gpsPaint();
    p.style.strokeDashoffset = (GC * (1 - Math.max(0, Math.min(1, rem / gd.total)))).toFixed(1);
  }

  function gdPause() {
    if (gd.run) { gd.left = Math.ceil(gdRemain()); gd.run = false; gdClear(); }
    else { gd.endAt = Date.now() + gd.left * 1000; gd.run = true; gdId = setInterval(gdTick, 250); }
    gdRender();
  }
  function gdPlus() {
    gd.total += 15;
    if (gd.run) gd.endAt += 15000; else gd.left += 15;
    gdRender();
  }
  function gdPrev() {
    var j = gd.i - 1;
    while (j >= 0 && gd.steps[j].kind === 'rest') j--;
    gdGo(j);
  }
  function regStep(f, d) {
    var box = null, cur;
    if (gd && gd.reg && ($('#sheet').hidden)) {
      var st = gd.steps[gd.i], l = st ? logLast(stepBase(st), key(dayDate(gd.day))) : null;
      cur = gd.reg[f] === '' ? (l ? l[f] : 0) : +gd.reg[f];
      gd.reg[f] = Math.max(0, Math.round(((+cur || 0) + d) * 2) / 2);
      if (f === 'r') gd.reg[f] = Math.round(gd.reg[f]);
      gdRender();
      return;
    }
    box = $('#reg-' + f, $('#sheet'));
    if (box) {
      cur = box.value === '' ? (+box.placeholder || 0) : +box.value;
      var nv = Math.max(0, Math.round((cur + d) * 2) / 2);
      box.value = f === 'r' ? Math.round(nv) : nv;
    }
  }
  function gdDone() {
    var s = gd.steps[gd.i], r = gd.r;
    if (!s || s.kind !== 'ex') return;
    if (gd.reg && gd.reg.i === gd.i && regKind(stepBase(s))) {
      var pr = logAdd(stepBase(s), gd.reg.w, gd.reg.r, key(dayDate(gd.day)));
      if (pr) { gd.prs = gd.prs || []; var pn = logBase(stepBase(s)); if (gd.prs.indexOf(pn) < 0) gd.prs.push(pn); toast('¡Nueva marca personal en ' + pn + '!'); }
      gd.reg = null;
    }
    edit(gd.day, function (e) {
      if (s.opt) {
        if (s.last) { e.optx = e.optx || {}; e.optx[s.name] = true; }
        return;
      }
      e.ex = e.ex || {};
      e.ex[s.n] = true;
      if (!gd.single && s.n === r.work.length - 1) e.vueltas = Math.max(e.vueltas || 0, s.lap);
    });
    gdGo(gd.i + 1);
  }

  function gdFinish() {
    gdClear();
    var r = gd.r;
    if (gd.single) {
      var d = gd.day;
      edit(d, function (e) {
        if (r.checklist && !e.move && r.work.every(function (x, n) { return e.ex && e.ex[n]; })) e.move = 'yes';
      });
      gdClose();
      toast('Listo, quedó marcado.');
      return;
    }
    gd.mins = Math.max(1, Math.min(180, Math.round((Date.now() - gd.t0) / 60000)));
    var gk = gps ? gpsStop() : null;
    edit(gd.day, function (e) {
      if (gk && gk.km >= 0.1) e.km = Math.min(300, Math.round(((+e.km || 0) + gk.km) * 10) / 10);
      if (gk && gk.km >= 0.3 && gk.sp && gk.sp.length >= 3) { e.sp = gk.sp.slice(0, 480); if (gk.vmax > 0) e.vx = Math.round(gk.vmax * 10) / 10; }
      if (gk && gk.km >= 0.3 && gk.rt) e.rt = gk.rt;
      if (r.checklist) {
        var all = r.work.every(function (x, n) { return e.ex && e.ex[n]; });
        if (!e.move) e.move = all ? 'yes' : 'part';
        if (gd.short) e.short = true;
      } else if (!e.move) {
        e.move = 'yes';
        if (gd.short) e.short = true;
      }
      if (gd.short) e.short = true;
      e.dur = Math.min(600, (+e.dur || 0) + gd.mins);
    });
    gd.i = gd.steps.length; gd.run = false; gd.armed = false;
    wakeLock(false);
    gdAlert();
    gdRender();
    var host = $('#guide .g-done');
    if (host) confetti(host);
  }

  function gdClose() {
    gdClear();
    if (gd && !gd.single && gd.i >= 0 && gd.i < gd.steps.length && gd.t0) {
      var em = Math.min(180, Math.round((Date.now() - gd.t0) / 60000));
      if (em >= 3) { var gdy = gd.day; edit(gdy, function (e) { e.dur = Math.min(600, (+e.dur || 0) + em); }); }
    }
    if (gps) {
      var gx = gpsStop();
      if (gx && gx.km >= 0.2 && gd && !gd.single) { var gdz = gd.day; edit(gdz, function (e) { e.km = Math.min(300, Math.round(((+e.km || 0) + gx.km) * 10) / 10); if (gx.sp && gx.sp.length >= 3) { e.sp = gx.sp.slice(0, 480); if (gx.vmax > 0) e.vx = Math.round(gx.vmax * 10) / 10; } if (gx.km >= 0.3 && gx.rt) e.rt = gx.rt; }); }
    }
    if (gd && gd.i >= gd.steps.length) ui.achQ = [];
    wakeLock(false);
    gd = null;
    var g = $('#guide');
    g.hidden = true; g.innerHTML = '';
    document.body.classList.remove('lock');
    render(true);
  }

  function confetti(host) {
    if (reduced()) return;
    var cols = ['#7CF0DC', '#FF6B3D', '#FFC247', '#7DB4F2', '#FFFFFF'], h = '', k;
    for (k = 0; k < 30; k++) {
      h += '<i style="left:' + (Math.random() * 100).toFixed(1) + '%;background:' + cols[k % cols.length] +
        ';animation-delay:' + (Math.random() * 0.7).toFixed(2) + 's;--x:' + Math.round(Math.random() * 90 - 45) + 'px"></i>';
    }
    host.insertAdjacentHTML('beforeend', '<div class="confetti" aria-hidden="true">' + h + '</div>');
  }

  function gdRender() {
    var g = $('#guide');
    if (!gd) { g.hidden = true; g.innerHTML = ''; return; }
    g.innerHTML = gdHtml() + (gd.black && gps ? blackHtml() : '');
    gdUpdate();
    gpsPaint();
    if (window.Anim) Anim.mountAll(g);
    var f = $('.g-focus', g);
    if (f) f.focus({ preventScroll: true });
  }

  function gdChips(vals, cur, act, attr, unit) {
    return '<div class="tchips" role="group">' + vals.map(function (v) {
      return '<button type="button" class="dchip' + (cur === v ? ' on' : '') + '" data-a="' + act + '" data-' + attr + '="' + v + '" aria-pressed="' + (cur === v) + '">' + v + unit + '</button>';
    }).join('') + '</div>';
  }

  function gRing() {
    return '<div class="g-ring"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="gr-bg" cx="100" cy="100" r="88"/>' +
      '<circle class="gr-fg" id="g-ring" cx="100" cy="100" r="88" stroke-dasharray="' + GC.toFixed(1) + '" transform="rotate(-90 100 100)"/></svg>' +
      '<div class="g-time" id="g-time" role="timer">' + fmt(Math.ceil(gdRemain())) + '</div></div>';
  }

  function gdHtml() {
    var r = gd.r, n = gd.steps.length, i = gd.i, s = gd.steps[i];
    var pct = i < 0 ? 0 : Math.round(Math.min(i, n) / Math.max(1, n) * 100);
    var top = '<div class="g-top"><button type="button" class="ico2" data-a="gexit" aria-label="Salir del modo guiado">✕</button>' +
      '<div class="g-prog" role="progressbar" aria-label="Avance de la sesión" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>' +
      '<span class="g-count">' + pct + '%</span></div>';
    var exit = gd.armed
      ? '<div class="alt warn g-exit"><b>¿Salir de la sesión?</b> Lo que ya marcaste queda guardado.' +
        '<div class="row"><button type="button" class="btn" data-a="gkeep">Seguir</button><button type="button" class="btn danger" data-a="gclose">Salir</button></div></div>'
      : '';
    var body = '', k;

    if (i < 0) {
      var opts = '';
      if (r.checklist) {
        if (gd.lapsMax > gd.lapsMin) {
          var lv = []; for (k = gd.lapsMin; k <= gd.lapsMax; k++) lv.push(k);
          opts += '<h3>Vueltas</h3>' + gdChips(lv, gd.laps, 'glaps', 'n', '');
        }
        opts += '<h3>Pausa entre ejercicios</h3>' + gdChips([20, 30, 45, 60], gd.rest, 'grest', 's', ' s');
        var wl = phaseList(PLAN.entrada, r.type, gd.xp), cl = phaseList(PLAN.calma, r.type, gd.xp);
        var wmin = Math.round((wl.reduce(function (a, f) { return a + f[1]; }, 0) + 10 + 10 * wl.length) / 60), cmin = Math.round((cl.reduce(function (a, f) { return a + f[1]; }, 0) + 10 * cl.length) / 60);
        if (!gd.single) opts += '<label class="switch"><input type="checkbox" data-a="gwarm"' + (gd.warm ? ' checked' : '') + '><span>Calentamiento (unos ' + wmin + ' min)</span></label>' +
          '<label class="switch"><input type="checkbox" data-a="gcool"' + (gd.cool ? ' checked' : '') + '><span>Vuelta a la calma (unos ' + cmin + ' min)</span></label>';
        opts += '<h3>Ejercicios</h3><ol class="steps">' + r.work.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
        var oc = chosenOpts(gd.day);
        opts += '<h3>Opcionales (se hacen en cada vuelta)</h3><div class="chipwrap">' + optList().map(function (o) {
          var on = oc.indexOf(o.n) >= 0;
          return '<button type="button" class="optchip' + (on ? ' on' : '') + '" data-a="gopt" data-o="' + esc(o.n) + '" aria-pressed="' + on + '">' + (on ? '✓ ' : '+ ') + esc(o.n) + '</button>';
        }).join('') + '</div>';
      } else {
        var tot = 0;
        if (r.type === 'bici' && gpsOk()) opts += '<label class="switch"><input type="checkbox" data-a="ggps"' + (gd.gps ? ' checked' : '') + '><span>Registrar kilómetros con GPS (opcional)</span></label>' +
          '<p class="sub">Pide permiso de ubicación solo ahora y solo con la pantalla encendida (podés usar la pantalla negra). No se guarda tu ruta: solo los kilómetros.</p>';
        opts += '<h3>Fases</h3><ol class="steps">' + (PLAN.fases[r.type] || []).map(function (f) {
          tot += f[1];
          return '<li><b>' + esc(f[0]) + '</b> · ' + f[1] + ' min<br><small class="sub">' + esc(f[2]) + '</small></li>';
        }).join('') + '</ol><p class="sub">Total: ' + tot + ' minutos. Cada fase avisa cuando termina.</p>';
      }
      opts += '<label class="switch"><input type="checkbox" data-a="gphr"' + (db.settings.phrases ? ' checked' : '') + '><span>Frases motivadoras entre ejercicios</span></label>';
      body = '<div class="g-body t-' + r.type + '"><span class="chip">' + PLAN.tipos[r.type] + '</span><h2 class="g-title">' + esc(r.name) + '</h2>' +
        '<p class="sub">' + (r.checklist ? 'Te voy guiando ejercicio por ejercicio, con la pausa automática.' : 'Un cronómetro por fase, sin que tengas que tocar nada.') + '</p>' + opts +
        '<div class="g-actions"><button type="button" class="g-big g-focus" data-a="gstart">Empezar</button></div></div>';
    } else if (i >= n) {
      var e = getE(gd.day) || {}, tk = Object.keys(e.ex || {}).length;
      var t2 = r.checklist
        ? '<div><b>' + tk + '/' + r.work.length + '</b><small>ejercicios</small></div><div><b>' + (e.vueltas || 0) + '</b><small>vueltas</small></div>'
        : '<div><b>' + n + '</b><small>fases</small></div><div><b>' + (r.mins || '—') + '</b><small>min plan</small></div>';
      if (gd.nopt) {
        var od = chosenOpts(gd.day).filter(function (nm) { return e.optx && e.optx[nm]; }).length;
        t2 += '<div><b>' + od + '/' + gd.nopt + '</b><small>opcionales</small></div>';
      }
      if (gd.qf === undefined) gd.qf = db.settings.phrases ? phrase('final') : '';
      body = '<div class="g-body g-done t-' + r.type + '"><svg class="g-check" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><path d="M26 41l10 10 19-21"/></svg>' +
        '<h2 class="g-title" style="text-align:center">¡Sesión completa' + esc(nmc()) + '!</h2><p class="sub" style="text-align:center">Ya quedó marcada en tu registro de hoy.</p>' +
        quote(gd.qf) +
        '<div class="wk-tiles"><div><b>' + gd.mins + '</b><small>minutos</small></div>' + (e.km ? '<div><b>' + fKm(e.km) + '</b><small>km</small></div>' : '') + t2 + '</div>' +
        (r.type === 'bici' ? '<div class="dur-row"><label for="kmfix">🚲 Kilómetros (podés corregirlos)</label><div class="reg-in"><input type="number" id="kmfix" inputmode="decimal" min="0" max="300" step="0.1" value="' + (e.km ? esc(String(e.km)) : '') + '" placeholder="0" aria-label="Kilómetros recorridos"></div><span class="sub">km</span></div>' : '') +
        (gd.prs && gd.prs.length ? '<p class="g-ach"><b>Marcas nuevas:</b> ' + gd.prs.map(function (n) { return '<span class="chip">' + esc(n) + '</span>'; }).join(' ') + '</p>' : '') +
        (ui.achQ && ui.achQ.length ? '<p class="g-ach"><b>Logros nuevos:</b> ' + ui.achQ.map(function (id) { var a = achById(id); return '<span class="chip">' + a.e + ' ' + esc(a.n) + '</span>'; }).join(' ') + '</p>' : '') +
        '<div class="g-actions"><button type="button" class="g-big g-focus" data-a="gclose">Cerrar</button></div></div>';
    } else if (s.kind === 'ex') {
      var x = stepLabel(s), bs = stepBase(s), fk = PLAN.alias[bs] || bs, f = PLAN.fichas[fk], hd = holdOf(bs);
      var nav = gd.single ? '' : '<div class="row2"><button type="button" class="btn" data-a="gprev">Anterior</button><button type="button" class="btn" data-a="gskip">Saltar</button></div>';
      if (hd && (gd.hp === 'ready' || gd.hp === 'run')) {
        var ready = gd.hp === 'ready';
        body = '<div class="g-body t-' + r.type + ' g-rest"><span class="chip">' + (ready ? 'Preparate' : 'Aguantá') + '</span>' +
          '<h2 class="g-title">' + esc(x) + '</h2>' +
          (ready ? '<p class="sub">Acomodate en posición. Empezamos en unos segundos.</p>' : '') +
          gRing() + quote(qt(s, 'hold')) +
          '<div class="g-actions">' + (ready
            ? '<button type="button" class="g-big g-focus" data-a="hcancel">Cancelar</button>'
            : '<div class="row2"><button type="button" class="btn" data-a="gpause">' + (gd.run ? 'Pausar' : 'Seguir') + '</button></div>' +
              '<button type="button" class="g-big g-focus" data-a="gdone">Terminé</button>') + '</div></div>';
      } else {
        var dose = hd ? 'Aguantá ' + gd.hsel + ' segundos' : (s.opt ? s.dose : doseOf(r, bs));
        var meta = s.opt
          ? '<span class="chip">Opcional' + (s.tot > 1 ? ' · serie ' + s.v + ' de ' + s.tot : '') + '</span>'
          : '<span class="chip">Vuelta ' + s.lap + ' de ' + gd.laps + '</span><span class="chip n">Ejercicio ' + (s.n + 1) + ' de ' + r.work.length + '</span>';
        var q1 = (i === gd.steps.findIndex(function (z) { return z.kind === 'ex'; }) && !s.opt && !gd.single) ? quote(qt(s, 'inicio')) : '';
        body = '<div class="g-body t-' + r.type + '"><div class="g-meta">' + meta + '</div>' +
          '<h2 class="g-title">' + esc(x) + '</h2>' + (f ? '<p class="sub">' + esc(f.m) + '</p>' : '') + (s.opt ? '' : swapTag(r, x).replace('small class="sub adp"', 'p class="adp-note"').replace('</small>', '</p>')) +
          (window.Anim && Anim.has(fk) ? '<div class="an-box sm" data-anim="' + esc(fk) + '"></div>' : '') +
          '<p class="g-dose">' + esc(dose) + '</p>' + q1 + (hd || !regKind(bs) ? '' : regHtml(bs, i)) +
          (hd ? '<h3>Tiempo</h3>' + gdChips(hd.opts, gd.hsel, 'hsecs', 's', ' s') : '') +
          (f ? '<ol class="steps">' + f.pasos.slice(0, 2).map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>' +
            '<button type="button" class="btn" data-a="ficha" data-f="' + esc(bs) + '">Ver ficha completa</button>' : '') +
          '<div class="g-actions">' + (hd
            ? '<button type="button" class="g-big g-focus" data-a="hstart">Iniciar temporizador</button><button type="button" class="btn" data-a="gdone">Ya lo hice</button>'
            : '<button type="button" class="g-big g-focus" data-a="gdone">Hecho</button>') + nav + '</div></div>';
      }
    } else {
      var nx = gd.steps[i + 1], isRest = s.kind === 'rest', nextTxt, nfk = '';
      if (!isRest && nx && nx.kind === 'rest') nx = gd.steps[i + 2];
      if (!nx) nextTxt = 'Fin de la sesión';
      else if (nx.kind === 'ex') { nextTxt = esc(stepLabel(nx)) + (nx.opt ? '' : ' · vuelta ' + nx.lap + ' de ' + gd.laps); nfk = PLAN.alias[stepBase(nx)] || stepBase(nx); }
      else { nextTxt = esc(nx.name); nfk = nx.anim || nx.name; }
      var tchip = isRest ? (s.prep ? 'Preparate' : s.side ? 'Cambio de lado' : 'Pausa') : (s.phase ? s.phase + ' · ' + s.pi + ' de ' + s.pn : 'Fase ' + (i + 1) + ' de ' + n);
      var aname = s.anim || s.name;
      var tart = (!isRest && s.phase)
        ? (s.name === 'Respiración profunda' ? '<div class="breath" aria-hidden="true"><i></i></div>' : (window.Anim && Anim.has(aname) ? '<div class="an-box sm" data-anim="' + esc(aname) + '"></div>' : ''))
        : (isRest && nfk && window.Anim && Anim.has(nfk) ? '<div class="an-box sm" data-anim="' + esc(nfk) + '"></div>' : '');
      body = '<div class="g-body t-' + r.type + ' g-rest"><span class="chip">' + tchip + '</span>' +
        (isRest ? '' : '<h2 class="g-title">' + esc(s.name) + '</h2><p class="sub">' + esc(s.hint) + '</p>' + tart) +
        (isRest ? '<p class="g-next g-next-top">Sigue: <b>' + nextTxt + '</b></p>' + tart : '') +
        gRing() + gpsPanel() + quote(qt(s, s.pk || 'general')) +
        (isRest ? '' : '<p class="g-next">Sigue: <b>' + nextTxt + '</b></p>') +
        '<div class="g-actions"><div class="row2">' + (isRest ? '<button type="button" class="btn" data-a="gplus">+15 s</button>' : '') +
        '<button type="button" class="btn" data-a="gpause">' + (gd.run ? 'Pausar' : 'Seguir') + '</button></div>' +
        '<button type="button" class="g-big g-focus" data-a="gskip">' + (isRest ? 'Saltar pausa' : (s.phase ? 'Siguiente' : 'Siguiente fase')) + '</button></div></div>';
    }
    return '<div class="g-wrap">' + top + exit + body + '</div>';
  }

  /* ---------- Imagen para compartir ---------- */
  var shareBlob = null, shareUrl = null;

  function rr(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  function drawShare(mode, w) {
    var W = 1080, H = 1350, cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d'), F = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', k;
    var bg = c.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#0F2A3D'); bg.addColorStop(1, '#0B6E67');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);
    var g1 = c.createRadialGradient(950, 80, 0, 950, 80, 420);
    g1.addColorStop(0, 'rgba(124,240,220,.32)'); g1.addColorStop(1, 'rgba(124,240,220,0)');
    c.fillStyle = g1; c.fillRect(0, 0, W, H);
    var g2 = c.createRadialGradient(80, 1280, 0, 80, 1280, 420);
    g2.addColorStop(0, 'rgba(255,107,61,.22)'); g2.addColorStop(1, 'rgba(255,107,61,0)');
    c.fillStyle = g2; c.fillRect(0, 0, W, H);

    var title, sub, avg, tiles, wd = null;
    if (mode === 'week') {
      wd = weekData(w);
      title = 'Semana ' + w;
      sub = fShort(dayDate(wd.rg[0])) + ' al ' + fShort(dayDate(wd.rg[1]));
      avg = wd.avg;
      var full = wd.days.filter(function (d) { return d.a === 1; }).length;
      tiles = [
        [wd.done + '/' + wd.planned, 'sesiones hechas'],
        [wd.mins ? fMin(wd.mins) : String(full), wd.mins ? 'entrenados' : (full === 1 ? 'día completo' : 'días completos')],
        [wd.avg == null ? '—' : Math.round(wd.avg * 100) + '%', 'hábitos']
      ];
    } else if (mode === 'marks') {
      var marks = Object.keys(db.log).map(function (n) {
        var b = logBest(n); return b ? { n: n, t: logTxt(b) } : null;
      }).filter(Boolean).slice(0, 3);
      title = 'Mis marcas';
      sub = fShort(dayDate(1)) + ' al ' + fShort(dayDate(TOTAL));
      avg = stats().avg;
      tiles = marks.length
        ? marks.map(function (m) { return [m.t, m.n.length > 18 ? m.n.slice(0, 16) + '…' : m.n]; })
        : [['—', 'sin marcas'], ['—', ''], ['—', '']];
      while (tiles.length < 3) tiles.push(['—', '']);
    } else {
      var st = stats();
      title = 'Día ' + clampDay(todayIdx()) + ' de ' + TOTAL;
      sub = fShort(dayDate(1)) + ' al ' + fShort(dayDate(TOTAL));
      avg = st.avg;
      tiles = [[String(st.sess), 'sesiones hechas'], [String(st.streak), st.streak === 1 ? 'día seguido' : 'días seguidos'], [st.logged + '/' + TOTAL, 'días registrados']];
      if (mode === 'month') {
        var md = monthData();
        title = 'Mis ' + TOTAL + ' días';
        tiles = [[String(st.sess), 'sesiones hechas'], [String(md.c.maxStreak), 'mejor racha'], [md.medals + '/' + ACH.length, 'logros']];
      }
      if (mode === 'body') {
        title = 'Cuidando mi salud';
        var wdl = bmWaistDelta();
        if (wdl != null && wdl < 0) tiles[2] = ['−' + f1(Math.abs(wdl)) + ' cm', 'de cintura'];
      }
    }

    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillStyle = 'rgba(255,255,255,.72)'; c.font = '700 32px ' + F; c.fillText('MI RUTINA EQUILIBRADA', 80, 120);
    if (db.settings.shareName && nm()) sub = (sub ? sub + ' · ' : '') + nm();
    c.fillStyle = '#fff'; c.font = '800 96px ' + F; c.fillText(title, 80, 235);
    c.fillStyle = 'rgba(255,255,255,.82)'; c.font = '500 40px ' + F; c.fillText(sub, 80, 298);

    c.lineWidth = 38; c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(540, 560, 160, 0, Math.PI * 2); c.stroke();
    if (avg != null && avg > 0) {
      c.strokeStyle = '#7CF0DC'; c.beginPath();
      c.arc(540, 560, 160, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, avg)); c.stroke();
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#fff'; c.font = '800 104px ' + F; c.fillText(avg == null ? '—' : Math.round(avg * 100) + '%', 540, 536);
    c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '500 26px ' + F; c.fillText('hábitos cumplidos', 540, 616);

    for (k = 0; k < 3; k++) {
      var tx = 85 + k * 310;
      c.fillStyle = 'rgba(255,255,255,.12)'; rr(c, tx, 800, 290, 170, 28); c.fill();
      c.fillStyle = '#fff'; c.font = '800 ' + (tiles[k][0].length > 5 ? 56 : 76) + 'px ' + F; c.fillText(tiles[k][0], tx + 145, 866);
      c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '500 28px ' + F; c.fillText(tiles[k][1], tx + 145, 930);
    }

    if (mode === 'week') {
      var cnt = wd.days.length, bw = 90, gap = 30, x0 = (W - (cnt * bw + (cnt - 1) * gap)) / 2, base = 1170, maxH = 160;
      c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(80, base); c.lineTo(W - 80, base); c.stroke();
      wd.days.forEach(function (d, j) {
        var bx = x0 + j * (bw + gap), bh = d.a == null ? 8 : Math.max(10, d.a * maxH);
        c.fillStyle = d.a == null ? 'rgba(255,255,255,.2)' : '#7CF0DC';
        rr(c, bx, base - bh, bw, bh, 18); c.fill();
        c.fillStyle = 'rgba(255,255,255,.85)'; c.font = '600 28px ' + F; c.fillText(PLAN.diasCorto[d.d.getDay()], bx + bw / 2, base + 38);
        if (d.sess) {
          c.beginPath(); c.arc(bx + bw / 2, base + 76, 8, 0, Math.PI * 2);
          if (d.did) { c.fillStyle = '#FF6B3D'; c.fill(); } else { c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; c.stroke(); }
        }
      });
    } else {
      var t = todayIdx();
      for (k = 1; k <= TOTAL; k++) {
        var col = (k - 1) % 10, row = Math.floor((k - 1) / 10), cx = 145 + col * 80, cy = 1020 + row * 80;
        var e = getE(k), a = adh(e);
        c.fillStyle = a != null ? 'rgba(124,240,220,' + (0.3 + 0.7 * a).toFixed(2) + ')' : (isLogged(e) ? 'rgba(124,240,220,.22)' : 'rgba(255,255,255,.12)');
        rr(c, cx, cy, 70, 70, 16); c.fill();
        if (k === t) { c.strokeStyle = '#FF6B3D'; c.lineWidth = 5; rr(c, cx, cy, 70, 70, 16); c.stroke(); }
        c.fillStyle = a != null && a >= 0.5 ? '#0F2A3D' : 'rgba(255,255,255,.78)'; c.font = '700 26px ' + F; c.fillText(String(k), cx + 35, cy + 36);
      }
    }
    var kmTxt = '';
    if (db.settings.shareKm) {
      var kb = kmStats('km', 'dur').tot, kw = kmStats('kmw', 'mw').tot;
      kmTxt = [kb > 0 ? fKm(kb) + ' km en bici' : '', kw > 0 ? fKm(kw) + ' km caminando' : ''].filter(Boolean).join('  ·  ');
    }
    c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '500 28px ' + F;
    if (kmTxt) { c.fillStyle = '#7CF0DC'; c.font = '700 34px ' + F; c.fillText(kmTxt, 540, 1312); }
    else c.fillText('Fuerza · ciclismo · movilidad · hábitos', 540, 1312);
    return cv;
  }

  function openShare(mode, w) {
    var sheet = $('#sheet');
    ui.lastFocus = document.activeElement;
    var cv = drawShare(mode, w);
    cv.toBlob(function (blob) {
      if (!blob) { toast('No se pudo crear la imagen.'); return; }
      shareBlob = blob;
      if (shareUrl) URL.revokeObjectURL(shareUrl);
      shareUrl = URL.createObjectURL(blob);
      var can = false;
      try { can = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([blob], 'x.png', { type: 'image/png' })] })); } catch (e) { can = false; }
      sheet.setAttribute('aria-label', 'Imagen de tu progreso');
      sheet.innerHTML = '<div class="sheet-bg" data-a="close"></div><div class="sheet-card t-bici">' +
        '<div class="sheet-head"><div><span class="chip">' + (mode === 'week' ? 'Semana ' + w : mode === 'body' ? 'Mi avance' : mode === 'month' ? 'Resumen de los ' + TOTAL + ' días' : 'Todo el plan') + '</span><h2>Tu progreso</h2></div>' +
        '<button type="button" class="ico2" data-a="close" aria-label="Cerrar">✕</button></div>' +
        '<img class="share-img" src="' + shareUrl + '" alt="Imagen resumen de tu progreso en la rutina de 30 días">' +
        '<div class="row">' + (can ? '<button type="button" class="btn primary" data-a="sharenow">Compartir</button>' : '') +
        '<button type="button" class="btn' + (can ? '' : ' primary') + '" data-a="savepng">Descargar imagen</button></div>' +
        '<p class="foot">La imagen solo muestra números de avance. No incluye tus notas.</p></div>';
      sheet.hidden = false;
      document.body.classList.add('lock');
      var cb = $('.ico2', sheet);
      if (cb) cb.focus();
    }, 'image/png');
  }

  function doShare() {
    if (!shareBlob) return;
    try {
      var file = new File([shareBlob], 'mi_progreso_30_dias.png', { type: 'image/png' });
      navigator.share({ files: [file], title: 'Mi rutina equilibrada', text: 'Mi progreso en la rutina de 30 días' }).catch(function () { /* cancelado */ });
    } catch (e) { toast('No se pudo abrir el menú de compartir.'); }
  }

  /* ---------- Acciones ---------- */
  function act(a, ds) {
    switch (a) {
      case 'tab':
        /* Cambio de sección: siempre al tope + animación de entrada (no usa el bloqueo de scroll). */
        ui.tab = ds.t;
        ui.armed = false;
        scrollPin = null;
        scrollLockY = null;
        render(false, true);
        break;
      case 'prev': ui.day = clampDay(ui.day - 1); syncTimerMode(); render(true, true); break;
      case 'next': ui.day = clampDay(ui.day + 1); syncTimerMode(); render(true, true); break;
      case 'today': ui.day = clampDay(todayIdx()); syncTimerMode(); render(true, true); break;
      case 'gopen': gdOpen(); break;
      case 'gopt': toggleOpt(gd.day, ds.o); gdRender(); break;
      case 'gphr': db.settings.phrases = !db.settings.phrases; save(); gdRender(); break;
      case 'regtog': if (gd.reg) { gd.reg.open = !gd.reg.open; gdRender(); } break;
      case 'hsecs': var hb0 = stepBase(gd.steps[gd.i]); db.settings.hold[hb0] = +ds.s; gd.hsel = +ds.s; save(); gdRender(); break;
      case 'hstart': gdHoldReady(); break;
      case 'hcancel': gdHoldCancel(); break;
      case 'hold':
        if (ds.o) gdOpenHold(ds.o, -1);
        else gdOpenHold(routineFor(ui.day).work[+ds.i], +ds.i);
        break;
      case 'optadd': case 'optdel':
        toggleOpt(ui.day, ds.o);
        if (!patchOptCard()) render(true);
        break;
      case 'optdone':
        edit(ui.day, function (e) { e.optx = e.optx || {}; if (e.optx[ds.o]) delete e.optx[ds.o]; else e.optx[ds.o] = true; });
        (function () {
          var on = !!(getE(ui.day) || {}).optx && !!(getE(ui.day).optx[ds.o]);
          var inputs = document.querySelectorAll('input[data-a="optdone"]');
          var i, el = null;
          for (i = 0; i < inputs.length; i++) {
            if (inputs[i].getAttribute('data-o') === ds.o) { el = inputs[i]; break; }
          }
          if (el) el.checked = on;
          else render(true);
        })();
        break;
      case 'sleep':
        edit(ui.day, function (e) { e.sleep = e.sleep == null ? 7 : Math.min(14, Math.max(2, e.sleep + (+ds.d) * 0.5)); });
        if (!patchSleepUI()) render(true);
        break;
      case 'sleepclr':
        edit(ui.day, function (e) { delete e.sleep; });
        if (!patchSleepUI()) render(true);
        break;
      case 'nrg':
        edit(ui.day, function (e) { if (e.nrg === +ds.v) delete e.nrg; else e.nrg = +ds.v; });
        (function () {
          var e = getE(ui.day) || {}, n = e.nrg, faces = document.querySelectorAll('.faces .face');
          if (!faces.length) { render(true); return; }
          for (var i = 0; i < faces.length; i++) {
            var v = i + 1, on = n === v;
            faces[i].classList.toggle('on', on);
            faces[i].setAttribute('aria-pressed', on ? 'true' : 'false');
          }
          var sub = document.querySelector('.faces + .sub, .faces ~ .sub');
          var card = document.querySelector('.faces');
          var hint = card && card.parentNode ? card.parentNode.querySelector('h3 + .faces') : null;
          var p = card && card.parentNode ? Array.prototype.filter.call(card.parentNode.querySelectorAll('p.sub'), function (x) {
            return /Energía:/.test(x.textContent || '');
          })[0] : null;
          if (n) {
            if (!p && card) {
              p = document.createElement('p');
              p.className = 'sub';
              p.style.textAlign = 'center';
              card.insertAdjacentElement('afterend', p);
            }
            if (p) p.textContent = 'Energía: ' + FNAME[n - 1].toLowerCase();
          } else if (p) {
            p.remove();
          }
        })();
        break;
      case 'achsel':
        ui.achSel = ui.achSel === ds.id ? null : ds.id;
        if (!patchAchSel()) render(true);
        break;
      case 'achok': welcomeClose(); break;
      case 'mvopen': ui.mv = null; openMove(); break;
      case 'mvpick': ui.mv = +ds.n; openMove(); break;
      case 'mvback': ui.mv = null; openMove(); break;
      case 'mvgo': moveGo(); break;
      case 'mvreset': moveReset(); break;
      case 'bmon': ui.bmq = 1; render(true); break;
      case 'bmno': ui.bmq = 2; render(true); break;
      case 'bmcancel': ui.bmq = 0; render(true); break;
      case 'bmyes': db.body.on = true; ui.bmq = 0; ui.bm = null; save(); render(true); break;
      case 'bmoff': db.body.on = false; ui.bm = null; ui.bmEdit = false; save(); render(true); toast('Medidas desactivadas. Tus datos se conservan.'); break;
      case 'bmstep': bmStep(ds.k, +ds.d); break;
      case 'bmsave': bmSave(); break;
      case 'bmedit': ui.bmEdit = true; ui.bm = null; render(true); break;
      case 'bmdiscard': ui.bmEdit = false; ui.bm = null; render(true); break;
      case 'bmdel':
        db.body.list = db.body.list.filter(function (x) { return x.d !== ds.d; });
        if (!db.body.list.length) { db.body.h = null; }
        ui.bm = null; save(); render(true); toast('Medición borrada.'); break;
      case 'theme':
        db.settings.theme = ds.v; save(); applyTheme();
        if (!patchThemeChips()) render(true);
        break;
      case 'sname':
        db.settings.shareName = !db.settings.shareName; save();
        if (!patchSettingSwitch('sname', db.settings.shareName)) render(true);
        break;
      case 'srt':
        db.settings.route = !db.settings.route; save();
        if (!patchSettingSwitch('srt', db.settings.route)) render(true);
        break;
      case 'skm':
        db.settings.shareKm = !db.settings.shareKm; save();
        if (!patchSettingSwitch('skm', db.settings.shareKm)) render(true);
        break;
      case 'intro': introOpen(); break;
      case 'popen': openPlan(false); break;
      case 'hopen': openHard('menu'); break;
      case 'hshort': closeFicha(); gdOpen(true); break;
      case 'hardseen': db.seenHard = key(dayDate(todayIdx())); save(); render(true); break;
      case 'svoice':
        db.settings.voice = !db.settings.voice; save();
        if (!patchSettingSwitch('svoice', db.settings.voice)) render(true);
        if (db.settings.voice) { say('Voz guiada activada. Te voy a leer los pasos de la sesión.'); }
        break;
      case 'ssound':
        db.settings.sound = !db.settings.sound; save();
        if (!patchSettingSwitch('ssound', db.settings.sound)) render(true);
        if (db.settings.sound) { ensureAudio(); beepShort(); }
        break;
      case 'accent':
        db.settings.accent = ds.v; save(); applyTheme();
        if (!patchThemeChips()) render(true);
        break;
      case 'hpainstep': ui.hd.step = 'pain'; hardRender(); break;
      case 'hhurt': ui.hd.step = 'hurt'; hardRender(); break;
      case 'hrest':
        edit(ui.day, function (e) { e.move = 'no'; e.hardRest = true; });
        closeFicha(); toast('Descanso marcado. Mañana retomás el plan.');
        break;
      case 'hback': ui.hd.step = 'menu'; hardRender(); break;
      case 'hpain': var hi = ui.hd.pains.indexOf(ds.v); if (hi >= 0) ui.hd.pains.splice(hi, 1); else ui.hd.pains.push(ds.v); hardRender(); break;
      case 'hgo': if (!ui.hd.pains.length) { toast('Elegí al menos una zona.'); break; } var hp = ui.hd.pains.slice(); closeFicha(); gdOpen(false, hp); break;
      case 'wshort': welcomeClose(); goToday(); render(false); gdOpen(true); break;
      case 'whard': welcomeClose(); goToday(); render(false); openHard('menu'); break;
      case 'pskip': db.profile.skip = true; save(); closeFicha(); render(false); break;
      case 'peq': ui.pd.equip = ds.v; planRender(); break;
      case 'pdays': ui.pd.days = +ds.v; planRender(); break;
      case 'ppain': var pi = ui.pd.pains.indexOf(ds.v); if (pi >= 0) ui.pd.pains.splice(pi, 1); else ui.pd.pains.push(ds.v); planRender(); break;
      case 'psave': savePlan(); break;
      case 'inext': ui.intro = Math.min(2, ui.intro + 1); introRender(); break;
      case 'iprev': ui.intro = Math.max(0, ui.intro - 1); introRender(); break;
      case 'idone': introDone(); break;
      case 'ggps': gd.gps = !gd.gps; gdRender(); break;
      case 'sbl':
        db.settings.blackLock = !db.settings.blackLock; save();
        if (tk) trkRender(); else if (gd) gdRender();
        break;
      case 'gblack': if (tk) { tk.black = !tk.black; trkRender(); } else { gd.black = !gd.black; gdRender(); } break;
      case 'trkopen': trkOpen(); break;
      case 'tgoal': if (tk && tk.st === 'idle') { tk.goal = +ds.v || 0; trkRender(); } break;
      case 'tact': tk.act = ds.v === 'walk' ? 'walk' : 'bici'; tk.goal = 0; trkRender(); break;
      case 'tpause': trkPause(); break;
      case 'tstop': trkStop(); break;
      case 'tsave': trkSave(); break;
      case 'tx': if (tk.st === 'idle') trkClose(); else { tk.armed = !tk.armed; trkRender(); } break;
      case 'tclose': trkClose(); break;
      case 'kmopen': ui.kmOpen = ui.day; render(true); break;
      case 'kmstep': (function () { var f = ds.f === 'kmw' ? 'kmw' : ds.f === 'mw' ? 'mw' : 'km', cur = +(getE(ui.day) || {})[f] || 0; setNum(ui.day, f, Math.max(0, cur + (+ds.s)), f === 'mw' ? 600 : 300, f !== 'mw'); render(true); })(); break;
      case 'gwarm': gd.warm = !gd.warm; db.settings.warm = gd.warm; save(); gdRender(); break;
      case 'gcool': gd.cool = !gd.cool; db.settings.cool = gd.cool; save(); gdRender(); break;
      case 'swarm':
        db.settings.warm = !db.settings.warm; save();
        if (!patchSettingSwitch('swarm', db.settings.warm)) render(true);
        break;
      case 'scool':
        db.settings.cool = !db.settings.cool; save();
        if (!patchSettingSwitch('scool', db.settings.cool)) render(true);
        break;
      case 'swelcome':
        db.settings.welcome = !db.settings.welcome; save();
        if (!patchSettingSwitch('swelcome', db.settings.welcome)) render(true);
        break;
      case 'sphr':
        db.settings.phrases = !db.settings.phrases; save();
        if (!patchSettingSwitch('sphr', db.settings.phrases)) render(true);
        break;
      case 'wmood': ui.mood = ds.m; welcomeRender(); break;
      case 'wclose': welcomeClose(); break;
      case 'wday': welcomeClose(); goToday(); render(false); break;
      case 'wprog': welcomeClose(); ui.tab = 'progreso'; render(false); break;
      case 'wgo': welcomeClose(); goToday(); render(false); gdOpen(); break;
      case 'gstart': if (gd.gps && !gd.single) gpsStart(); gdBuild(); tm.rest = gd.rest; gd.t0 = Date.now(); gdGo(0); break;
      case 'glaps': gd.laps = +ds.n; gdRender(); break;
      case 'grest': gd.rest = +ds.s; gdRender(); break;
      case 'b2goq': ui.b2q = 'go'; render(true); break;
      case 'b2backq': ui.b2q = 'back'; render(true); break;
      case 'b2cancel': ui.b2q = null; render(true); break;
      case 'b2go': setBlock(2); toast('¡Bloque 2 activado!'); break;
      case 'b2back': setBlock(1); toast('Volviste al Bloque 1.'); break;
      case 'durstep': (function () {
        var cur = (getE(ui.day) || {}).dur || (routineFor(ui.day).mins || 30), nv = Math.max(0, Math.min(600, cur + (+ds.s)));
        edit(ui.day, function (e) { if (nv > 0) e.dur = nv; else delete e.dur; });
        render(true);
      })(); break;
      case 'remlater': ui.remOff = true; render(true); break;
      case 'gdone': gdDone(); break;
      case 'regstep': regStep(ds.f, +ds.s); break;
      case 'regsame': (function () {
        var st = gd && gd.steps[gd.i]; if (!st || !gd.reg) return;
        var l = logLast(stepBase(st), key(dayDate(gd.day))); if (!l) return;
        gd.reg.r = l.r || ''; gd.reg.w = l.w || ''; gdRender();
      })(); break;
      case 'fadd': (function () {
        var r = $('#reg-r', $('#sheet')), w = $('#reg-w', $('#sheet'));
        var pr = logAdd(ds.f, w ? w.value : 0, r ? r.value : 0, key(new Date()));
        if (pr === null) { toast('Cargá repeticiones o peso para anotar.'); return; }
        toast(pr ? '¡Nueva marca personal!' : 'Anotado.'); achCheck();
        openFicha(ds.f); render(true);
      })(); break;
      case 'gskip': gdGo(gd.i + 1); break;
      case 'gprev': gdPrev(); break;
      case 'gpause': gdPause(); break;
      case 'gplus': gdPlus(); break;
      case 'gexit': gd.armed = !gd.armed; gdRender(); break;
      case 'gkeep': gd.armed = false; gdRender(); break;
      case 'gclose': gdClose(); break;
      case 'share': openShare(ds.m, +ds.w || ui.week); break;
      case 'sharenow': doShare(); break;
      case 'savepng': if (shareBlob) saveBlob(shareBlob, 'mi_progreso_30_dias.png'); break;
      case 'wk':
        ui.week = +ds.w;
        if (+ds.w <= lastDoneWeek()) { db.seenWeek = Math.max(db.seenWeek || 0, +ds.w); save(); }
        if (ds.go) { ui.tab = 'progreso'; render(false); } else render(true, true);
        break;
      case 'goday': ui.day = +ds.i; ui.tab = 'hoy'; syncTimerMode(); render(false); break;
      case 'ficha': openFicha(ds.f); break;
      case 'close': closeFicha(); break;
      case 'tmode':
        tmReset(); tm.mode = ds.m;
        if (!patchTimerCard()) render(true);
        break;
      case 'tgo':
        /* Mismo data-a en cronómetro de Hoy y en GPS de paseo: se decide por contexto. */
        if (tk) trkGo();
        else {
          tmToggle();
          if (!patchTimerCard()) render(true);
        }
        break;
      case 'treset':
        tmReset();
        if (!patchTimerCard()) render(true);
        break;
      case 'trest':
        tmReset(); tm.rest = +ds.s; tm.left = tm.rest;
        if (!patchTrestUI() && !patchTimerCard()) render(true);
        break;
      case 'lap':
        edit(ui.day, function (e) { e.vueltas = Math.max(0, (e.vueltas || 0) + (+ds.d)); if (!e.vueltas) delete e.vueltas; });
        if (+ds.d > 0) ui.pop = 'lap';
        if (!patchLapUI()) render(true);
        break;
      case 'ics': downloadIcs(); break;
      case 'set':
        (function () {
          var before = adh(getE(ui.day));
          edit(ui.day, function (e) { if (e[ds.k] === ds.v) delete e[ds.k]; else e[ds.k] = ds.v; });
          var now = getE(ui.day);
          var val = now && now[ds.k] ? now[ds.k] : null;
          if (val) ui.pop = ds.k + ':' + val;
          var done = adh(now) === 1 && before !== 1;
          if (done) {
            ui.celebrate = true;
            toast('¡Día completo! Los cuatro hábitos al máximo.');
            if (db.settings.sound) { ensureAudio(); beep(); }
            /* Celebración: un re-render completo está bien (pasa poco). */
            render(true);
            var hero = $('#view .hero');
            if (hero) confetti(hero);
            var doneCard = $('#view .day-done');
            if (doneCard) confetti(doneCard);
            return;
          }
          if (!patchSegUI(ds.k, val)) render(true);
        })();
        break;
      case 'ex':
        edit(ui.day, function (e) {
          var r = routineFor(ui.day);
          e.ex = e.ex || {};
          if (e.ex[ds.i]) delete e.ex[ds.i]; else e.ex[ds.i] = true;
          if (r.work.every(function (x, n) { return e.ex[n]; }) && !e.move) e.move = 'yes';
        });
        if ((getE(ui.day) || {}).ex && getE(ui.day).ex[ds.i]) ui.pop = 'ex' + ds.i;
        render(true); break;
      case 'mday': ui.mdow = +ds.d; render(true); break;
      case 'shop':
        if (db.shop[ds.n]) delete db.shop[ds.n]; else db.shop[ds.n] = true;
        save();
        if (!patchShopUI(ds.n, !!db.shop[ds.n])) render(true);
        break;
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

  /* Evita foco/scrollIntoView al tocar controles; ancla el scroll antes de actuar. */
  document.addEventListener('pointerdown', function (ev) {
    var b = ev.target.closest('[data-a]');
    if (!b || b.disabled) return;
    pinScroll(b);
    if (b.tagName === 'BUTTON') {
      try { ev.preventDefault(); } catch (e) { /* ok */ }
    }
  }, true);
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a]');
    if (!b || b.disabled) return;
    pinScroll(b);
    act(b.dataset.a, b.dataset);
  });
  /* Pantalla negra con bloqueo: hay que mantener apretado ~1,2 s para salir (un roce no la cierra). */
  var boT = null;
  function boEnd() { clearTimeout(boT); boT = null; var b = document.querySelector('.blackout.holding'); if (b) b.classList.remove('holding'); }
  document.addEventListener('pointerdown', function (ev) {
    var b = ev.target.closest && ev.target.closest('.blackout[data-lock]');
    if (!b) return;
    b.classList.add('holding'); clearTimeout(boT);
    boT = setTimeout(function () { boT = null; act('gblack', {}); }, 1200);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { document.addEventListener(n, function () { if (boT) boEnd(); }, true); });
  document.addEventListener('keydown', function (ev) {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('blackout') && ev.target.dataset.lock) { ev.preventDefault(); act('gblack', {}); }
  });
  document.addEventListener('input', function (ev) {
    if (ev.target.id === 'notes') edit(ui.day, function (e) { e.notes = ev.target.value; });
    else if (ev.target.id === 'km') setKm(ui.day, String(ev.target.value).replace(',', '.'));
    else if (ev.target.id === 'kmw') setNum(ui.day, 'kmw', String(ev.target.value).replace(',', '.'), 300, true);
    else if (ev.target.id === 'mw') setNum(ui.day, 'mw', ev.target.value, 600, false);
    else if (ev.target.id === 'trkkm' && tk) tk.km = Math.max(0, Math.min(300, +String(ev.target.value).replace(',', '.') || 0));
    else if (ev.target.id === 'kmfix' && gd) setKm(gd.day, String(ev.target.value).replace(',', '.'));
    else if (ev.target.id === 'uname' || ev.target.id === 'iname') { db.settings.name = normSettings({ name: ev.target.value }).name; save(); }
    else if (ev.target.id === 'dur') { var dv = Math.floor(+ev.target.value); edit(ui.day, function (e) { if (dv > 0) e.dur = Math.min(600, dv); else delete e.dur; }); }
    else if (ev.target.dataset && ev.target.dataset.reg && gd && gd.reg) gd.reg[ev.target.dataset.reg] = ev.target.value;
    else if (ev.target.dataset && ev.target.dataset.bm) bmInput(ev.target, false);
  });
  document.addEventListener('change', function (ev) {
    if (ev.target.dataset && ev.target.dataset.bm) { bmInput(ev.target, true); return; }
    if (ev.target.id === 'start' && /^\d{4}-\d{2}-\d{2}$/.test(ev.target.value)) {
      db.start = ev.target.value; save();
      ui.day = clampDay(todayIdx()); render(true);
      toast('Fecha de inicio actualizada.');
    } else if (ev.target.id === 'file' && ev.target.files[0]) {
      restore(ev.target.files[0]); ev.target.value = '';
    } else if (ev.target.id === 'rtime' && /^\d{2}:\d{2}$/.test(ev.target.value)) {
      db.reminder.time = ev.target.value; save();
    } else if (ev.target.id === 'dur' || ev.target.id === 'km' || ev.target.id === 'kmw' || ev.target.id === 'mw') {
      render(true);
    } else if (ev.target.id === 'rrest') {
      db.reminder.rest = ev.target.checked; save();
    } else if (ev.target.id === 'rapp') {
      db.reminder.app = ev.target.checked; save();
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape') return;
    if (!$('#welcome').hidden) welcomeClose();
    else if (!$('#sheet').hidden) closeFicha();
    else if (gd) { gd.armed = !gd.armed; gdRender(); }
  });
  window.addEventListener('beforeinstallprompt', function (ev) {
    ev.preventDefault(); ui.deferred = ev;
    if (ui.tab === 'progreso') render(true);
  });

  /* ---------- Inicio ---------- */
  load();
  applyTheme();
  ui.day = clampDay(todayIdx());
  ui.week = Math.min(WEEKS, Math.ceil(ui.day / 7));
  syncTimerMode();
  render(false);
  welcomeOpen();

  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sin modo offline en este entorno */ });
    });
  }
})();
