/* Figuras animadas de los ejercicios.
   Un muñeco esquemático de perfil (mira a la derecha) que se mueve entre dos poses (A y B).
   Las articulaciones se calculan con cinemática inversa de dos huesos, así los largos nunca se deforman. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var L = { tor: 36, th: 28, sh: 28, ua: 20, fa: 18, ft: 9, hr: 7, neck: 11 };
  var GROUND = 118;

  function rad(d) { return d * Math.PI / 180; }
  /* Ease suave con leve overshoot al final (sensación de “golpe” deportivo). */
  function ease(t) {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    /* ease-in-out clásico */
    var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    /* overshoot suave solo cerca del final del movimiento */
    if (t > 0.88) {
      var o = (t - 0.88) / 0.12;
      e = e + 0.035 * Math.sin(o * Math.PI);
    }
    return e;
  }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function lp(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }

  /* Dos huesos desde R hacia el objetivo T; s (+1/-1) decide hacia qué lado se dobla la articulación. */
  function ik(R, T, l1, l2, s) {
    var dx = T[0] - R[0], dy = T[1] - R[1], d = Math.sqrt(dx * dx + dy * dy) || 0.001;
    var max = l1 + l2 - 0.01, min = Math.abs(l1 - l2) + 0.01;
    var dd = Math.max(min, Math.min(max, d));
    var ux = dx / d, uy = dy / d;
    var a = (l1 * l1 - l2 * l2 + dd * dd) / (2 * dd);
    var h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return {
      j: [R[0] + ux * a - s * uy * h, R[1] + uy * a + s * ux * h],
      e: [R[0] + ux * dd, R[1] + uy * dd]
    };
  }

  function P(hip, tor, arms, legs, ft, hd, cv) {
    return { hip: hip, tor: tor, arms: arms, legs: legs, ft: ft || [0, 0], hd: hd || 0, cv: cv || 0 };
  }
  function mix(A, B, t) {
    return {
      hip: lp(A.hip, B.hip, t), tor: lerp(A.tor, B.tor, t),
      arms: [lp(A.arms[0], B.arms[0], t), lp(A.arms[1], B.arms[1], t)],
      legs: [lp(A.legs[0], B.legs[0], t), lp(A.legs[1], B.legs[1], t)],
      ft: [lerp(A.ft[0], B.ft[0], t), lerp(A.ft[1], B.ft[1], t)],
      hd: lerp(A.hd, B.hd, t), cv: lerp(A.cv, B.cv, t)
    };
  }
  /* Cuerpo recto apoyado en los pies (planchas y flexiones): devuelve cadera y ángulo del torso. */
  function straight(ankle, shoulderY) {
    var len = 2 * L.th + 2 * 0 + L.tor + 0; // pierna recta = 56
    var total = 56 + L.tor, dy = ankle[1] - shoulderY;
    var th = Math.asin(Math.max(-1, Math.min(1, dy / total)));
    return { hip: [ankle[0] + 56 * Math.cos(th), ankle[1] - 56 * Math.sin(th)], tor: -th * 180 / Math.PI, len: len };
  }

  var SPECS = {};

  /* ---- Sentadilla a silla ---- */
  SPECS['Sentadilla a silla'] = {
    props: ['M40 52V118M40 92H82M78 92V118'],
    A: P([100, 58], -90, [[137, 24], [135, 26]], [[100, 114], [96, 114]]),
    B: P([84, 80], -62, [[136, 48], [134, 50]], [[108, 114], [104, 114]], [0, 0], 5),
    hold: [700, 500], move: 1500
  };
  /* ---- Sentadilla sin carga ---- */
  SPECS['Sentadilla sin carga'] = {
    props: [],
    A: P([100, 58], -90, [[137, 24], [135, 26]], [[100, 114], [96, 114]]),
    B: P([78, 84], -55, [[136, 54], [134, 56]], [[104, 114], [100, 114]], [0, 0], 5),
    hold: [600, 500], move: 1500
  };
  /* ---- Flexiones inclinadas (manos en una mesa) ---- */
  (function () {
    var ank = [78, 112], a = straight(ank, 54), b = straight(ank, 69);
    SPECS['Flexiones inclinadas'] = {
      props: ['M146 90H190M152 90V118M184 90V118'],
      A: P(a.hip, a.tor, [[160, 90], [157, 90]], [ank, [ank[0] - 3, ank[1]]], [60, 60], 10),
      B: P(b.hip, b.tor, [[160, 90], [157, 90]], [ank, [ank[0] - 3, ank[1]]], [60, 60], 10),
      hold: [500, 400], move: 1300
    };
  })();
  /* ---- Remo con mancuerna (una mano apoyada) ---- */
  SPECS['Remo con mancuerna'] = {
    props: ['M108 88H176M114 88V118M170 88V118'],
    db: 'near',
    A: P([60, 60], -5, [[94, 96], [118, 88]], [[72, 112], [36, 110]], [0, 0], 15),
    B: P([60, 60], -5, [[82, 62], [118, 88]], [[72, 112], [36, 110]], [0, 0], 15),
    hold: [500, 500], move: 1200
  };
  /* ---- Puente de glúteos y elevación de cadera ---- */
  var LY = 111;
  function bridge(holdB) {
    return {
      props: [], hold: [700, holdB], move: 1400,
      A: P([96, LY], 180, [[96, LY], [92, LY]], [[127, LY], [123, LY]], [0, 0], 0),
      B: P([86, 88], 137.3, [[96, LY], [92, LY]], [[127, LY], [123, LY]], [0, 0], 42)
    };
  }
  SPECS['Puente de glúteos'] = bridge(900);
  SPECS['Elevación de cadera'] = bridge(2000);
  /* ---- Plancha ---- */
  (function () {
    var ank = [22, 109], a = straight(ank, 96), b = straight(ank, 94);
    SPECS['Plancha'] = {
      props: [],
      A: P(a.hip, a.tor, [[131, 115], [128, 115]], [ank, [ank[0] - 2, ank[1]]], [75, 75], 12),
      B: P(b.hip, b.tor, [[131, 115], [128, 115]], [ank, [ank[0] - 2, ank[1]]], [75, 75], 12),
      hold: [1500, 1500], move: 1200
    };
  })();
  /* ---- Peso muerto rumano ---- */
  SPECS['Peso muerto rumano liviano'] = {
    props: [], db: 'both',
    A: P([100, 58], -90, [[103, 58], [101, 58]], [[100, 114], [97, 114]]),
    B: P([76, 62], -25, [[118, 88], [116, 88]], [[96, 114], [93, 114]], [0, 0], 22),
    hold: [600, 600], move: 1600
  };
  /* ---- Press de hombros ---- */
  SPECS['Press de hombros liviano'] = {
    props: [], db: 'both',
    A: P([100, 58], -90, [[103, 6], [101, 6]], [[100, 114], [96, 114]]),
    B: P([100, 58], -90, [[102, -16], [100, -16]], [[100, 114], [96, 114]]),
    hold: [500, 500], move: 1200
  };
  /* ---- Zancada asistida (mano en la pared) ---- */
  SPECS['Zancada asistida'] = {
    props: ['M174 -16V118'],
    A: P([130, 62], -90, [[168, 34], [166, 36]], [[148, 114], [100, 108]], [0, 40]),
    B: P([130, 82], -90, [[168, 44], [166, 46]], [[148, 114], [100, 108]], [0, 40]),
    hold: [500, 500], move: 1400
  };
  /* ---- Bird-dog ---- */
  SPECS['Bird-dog'] = {
    props: [],
    A: P([84, 84], -10, [[122, 116], [118, 116]], [[56, 112], [58, 112]], [0, 0], 15),
    B: P([84, 84], -10, [[157, 76], [118, 116]], [[56, 112], [30, 82]], [0, 0], 15),
    hold: [900, 900], move: 1400
  };
  /* ---- Press de pecho en el suelo ---- */
  SPECS['Press de pecho en el suelo'] = {
    props: [], db: 'both',
    A: P([96, LY], 180, [[60, 74], [58, 74]], [[122, LY], [118, LY]], [0, 0], 0),
    B: P([96, LY], 180, [[62, 94], [60, 94]], [[122, LY], [118, LY]], [0, 0], 0),
    hold: [500, 400], move: 1200
  };
  /* ---- Dead bug ---- */
  SPECS['Dead bug'] = {
    props: [],
    A: P([96, LY], 180, [[60, 73], [58, 73]], [[124, 83], [120, 83]], [0, 0], 0),
    B: P([96, LY], 180, [[22, LY], [58, 73]], [[124, 83], [150, LY]], [0, 0], 0),
    hold: [500, 500], move: 1500
  };

  /* Ejercicios opcionales */
  SPECS['Superman'] = {
    props: [],
    A: P([88, 108], 0, [[166, 108], [162, 108]], [[32, 108], [36, 108]], [0, 0], 0),
    B: P([88, 108], -10, [[160, 90], [156, 90]], [[34, 92], [38, 92]], [0, 0], -10),
    hold: [900, 900], move: 1200
  };

  SPECS['Plancha lateral'] = {
    props: [], note: 'Vista de perfil: la cadera sube hasta alinear el cuerpo.',
    A: P([76, 108], -10, [[113, 115], [111, 115]], [[22, 109], [20, 109]], [75, 75], 12),
    B: P([77.4, 101.1], -8.1, [[113, 115], [111, 115]], [[22, 109], [20, 109]], [75, 75], 12),
    hold: [900, 900], move: 1200
  };
  SPECS['Elevación de talones'] = {
    props: ['M140 -16V118'],
    A: P([100, 58], -90, [[136, 30], [134, 32]], [[100, 114], [96, 114]], [0, 0]),
    B: P([100, 51], -90, [[136, 30], [134, 32]], [[101, 108], [97, 108]], [50, 50]),
    hold: [500, 700], move: 1100
  };
  SPECS['Curl de bíceps liviano'] = {
    props: [], db: 'both',
    A: P([100, 58], -90, [[103, 58], [101, 58]], [[100, 114], [96, 114]]),
    B: P([100, 58], -90, [[112, 28], [110, 28]], [[100, 114], [96, 114]]),
    hold: [500, 500], move: 1300
  };
  SPECS['Elevación lateral liviana'] = {
    props: [], db: 'both', note: 'Vista de perfil: los brazos suben hacia los costados.',
    A: P([100, 58], -90, [[103, 58], [101, 58]], [[100, 114], [96, 114]]),
    B: P([100, 58], -90, [[136, 26], [134, 28]], [[100, 114], [96, 114]]),
    hold: [500, 600], move: 1400
  };
  SPECS['Gato-camello'] = {
    props: [],
    A: P([84, 84], -10, [[122, 116], [118, 116]], [[56, 112], [58, 112]], [0, 0], 40, 14),
    B: P([84, 84], -10, [[122, 116], [118, 116]], [[56, 112], [58, 112]], [0, 0], -25, -12),
    hold: [700, 700], move: 1800
  };
  SPECS['Estiramiento de cadera'] = {
    props: [],
    A: P([108, 84], -90, [[112, 70], [110, 70]], [[138, 114], [72, 113]], [0, 90]),
    B: P([122, 88], -90, [[126, 74], [124, 74]], [[138, 114], [72, 113]], [0, 90]),
    hold: [900, 1200], move: 1600
  };

  function el(name, attrs, parent) {
    var n = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function pt(a) { return a[0].toFixed(1) + ' ' + a[1].toFixed(1); }

  function build(host, spec, small) {
    var svg = el('svg', { viewBox: '0 -22 220 146', role: 'img', 'aria-hidden': 'true', focusable: 'false' });
    el('line', { x1: 0, x2: 220, y1: GROUND, y2: GROUND, 'class': 'an-ground' }, svg);
    (spec.props || []).forEach(function (d) { el('path', { d: d, 'class': 'an-prop' }, svg); });
    var parts = {
      farA: el('polyline', { 'class': 'an-limb an-far', fill: 'none' }, svg),
      farL: el('polyline', { 'class': 'an-limb an-far', fill: 'none' }, svg),
      tor: el('path', { 'class': 'an-torso', fill: 'none' }, svg),
      nearL: el('polyline', { 'class': 'an-limb', fill: 'none' }, svg),
      nearA: el('polyline', { 'class': 'an-limb', fill: 'none' }, svg),
      head: el('circle', { r: L.hr, 'class': 'an-head' }, svg),
      b0: spec.db ? el('circle', { r: 5.5, 'class': 'an-bell' }, svg) : null,
      b1: spec.db === 'both' ? el('circle', { r: 5.5, 'class': 'an-bell an-far' }, svg) : null
    };
    host.appendChild(svg);
    return { svg: svg, p: parts, spec: spec };
  }

  function draw(f, pose) {
    var sp = f.spec, bend = sp.bend || {}, ab = bend.a || [1, 1], lb = bend.l || [-1, -1];
    var th = rad(pose.tor);
    var hip = pose.hip, neck = [hip[0] + L.tor * Math.cos(th), hip[1] + L.tor * Math.sin(th)];
    var hd = rad(pose.tor + pose.hd);
    var head = [neck[0] + L.neck * Math.cos(hd), neck[1] + L.neck * Math.sin(hd)];
    var p = f.p;
    var cx = (hip[0] + neck[0]) / 2 + Math.sin(th) * pose.cv, cy = (hip[1] + neck[1]) / 2 - Math.cos(th) * pose.cv;
    p.tor.setAttribute('d', 'M' + pt(hip) + ' Q' + pt([cx, cy]) + ' ' + pt(neck));
    p.head.setAttribute('cx', head[0].toFixed(1)); p.head.setAttribute('cy', head[1].toFixed(1));
    [0, 1].forEach(function (k) {
      var a = ik(neck, pose.arms[k], L.ua, L.fa, ab[k]);
      (k ? p.farA : p.nearA).setAttribute('points', pt(neck) + ' ' + pt(a.j) + ' ' + pt(a.e));
      var b = k ? p.b1 : p.b0;
      if (b) { b.setAttribute('cx', a.e[0].toFixed(1)); b.setAttribute('cy', a.e[1].toFixed(1)); }
      var l = ik(hip, pose.legs[k], L.th, L.sh, lb[k]);
      var fa = rad(pose.ft[k]), toe = [l.e[0] + L.ft * Math.cos(fa), l.e[1] + L.ft * Math.sin(fa)];
      (k ? p.farL : p.nearL).setAttribute('points', pt(hip) + ' ' + pt(l.j) + ' ' + pt(l.e) + ' ' + pt(toe));
    });
  }

  /* ---- Ejercicios del Bloque 2: variaciones de las figuras anteriores ---- */
  function variant(base, extra) {
    var o = {}, b = SPECS[base];
    Object.keys(b).forEach(function (k) { o[k] = b[k]; });
    Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  SPECS['Sentadilla con pausa'] = variant('Sentadilla sin carga', { hold: [600, 2400], note: 'Abajo, pausá unos 2 segundos antes de subir.' });
  SPECS['Zancada con pausa'] = variant('Zancada asistida', { hold: [500, 2400], note: 'Abajo, pausá unos 2 segundos antes de subir.' });
  SPECS['Bird-dog con pausa'] = variant('Bird-dog', { hold: [900, 2600], note: 'Sostené unos 2 segundos con brazo y pierna estirados.' });
  (function () {
    var ank = [78, 112], a = straight(ank, 66), b = straight(ank, 81);
    SPECS['Flexiones con superficie baja'] = {
      props: ['M146 102H190M152 102V118M184 102V118'],
      A: P(a.hip, a.tor, [[160, 102], [157, 102]], [ank, [ank[0] - 3, ank[1]]], [60, 60], 10),
      B: P(b.hip, b.tor, [[160, 102], [157, 102]], [ank, [ank[0] - 3, ank[1]]], [60, 60], 10),
      hold: [500, 400], move: 1300
    };
  })();
  SPECS['Puente con una pierna'] = {
    props: [], note: 'Una pierna queda estirada en el aire, la cadera no se cae.',
    A: P([96, LY], 180, [[96, LY], [92, LY]], [[127, LY], [123, LY]], [0, 0], 0),
    B: P([86, 88], 137.3, [[96, LY], [92, LY]], [[127, LY], [138, 72]], [0, 0], 42),
    hold: [700, 1100], move: 1500
  };
  SPECS['Peso muerto a una pierna'] = {
    props: [], db: 'both', note: 'Una pierna se estira hacia atrás mientras el torso baja.',
    A: P([100, 58], -90, [[103, 58], [101, 58]], [[100, 114], [97, 114]]),
    B: P([80, 64], -20, [[118, 90], [116, 90]], [[96, 114], [28, 60]], [0, 0], 20),
    hold: [600, 800], move: 1800
  };

  /* ---- Calentamiento y vuelta a la calma ---- */
  SPECS['Marcha en el lugar'] = {
    props: [], note: 'Subí las rodillas a una altura cómoda, con ritmo suave.',
    A: P([100, 58], -90, [[88, 80], [116, 62]], [[100, 114], [116, 86]]),
    B: P([100, 58], -90, [[116, 62], [88, 80]], [[116, 86], [100, 114]]),
    hold: [0, 0], move: 700
  };
  SPECS['Balanceo de brazos'] = {
    props: [], note: 'Llevá los brazos de adelante hacia atrás, sin forzar los hombros.',
    A: P([100, 58], -90, [[134, 28], [132, 30]], [[100, 114], [96, 114]]),
    B: P([100, 58], -90, [[70, 62], [72, 64]], [[100, 114], [96, 114]]),
    hold: [100, 100], move: 900
  };
  SPECS['Sentadilla suave'] = variant('Sentadilla sin carga', {
    B: P([88, 76], -72, [[136, 44], [134, 46]], [[102, 114], [98, 114]], [0, 0], 3),
    hold: [200, 200], move: 1100, note: 'Bajá solo hasta la mitad y subí sin pausa.'
  });
  SPECS['Estiramiento de pecho'] = {
    props: [], note: 'Abrí el pecho llevando los brazos hacia atrás. Respirá normal.',
    A: P([100, 58], -90, [[88, 72], [86, 74]], [[100, 114], [96, 114]]),
    B: P([100, 58], -88, [[66, 52], [68, 54]], [[100, 114], [96, 114]], [0, 0], -4),
    hold: [700, 1800], move: 1400
  };
  SPECS['Estiramiento de cuádriceps'] = {
    props: [], note: 'Llevá el pie hacia el glúteo, sin dolor. Cambiá de pierna a la mitad.',
    A: P([100, 58], -90, [[104, 76], [102, 76]], [[100, 114], [96, 114]]),
    B: P([100, 58], -90, [[104, 76], [80, 68]], [[100, 114], [78, 66]]),
    hold: [600, 1900], move: 1500
  };

  /* ---- Paso 3: ejercicios del plan adaptable ---- */
  SPECS['Buenos días sin carga'] = variant('Peso muerto rumano liviano', {
    db: null, note: 'Llevá la cadera hacia atrás con la espalda recta. No es una sentadilla.',
    A: P([100, 58], -90, [[106, 34], [104, 34]], [[100, 114], [97, 114]]),
    B: P([76, 62], -25, [[111, 57], [109, 57]], [[96, 114], [93, 114]], [0, 0], 22)
  });
  SPECS['Sentadilla goblet'] = variant('Sentadilla sin carga', {
    db: 'near', note: 'La pesa va pegada al pecho, con los codos hacia abajo.',
    A: P([100, 58], -90, [[112, 34], [112, 34]], [[100, 114], [96, 114]]),
    B: P([78, 84], -55, [[112, 66], [112, 66]], [[104, 114], [100, 114]], [0, 0], 5)
  });
  SPECS['Remo en polea baja'] = {
    props: ['M44 104H86', 'M122 92V118', 'M188 36V118'],
    note: 'Tirá hacia el abdomen juntando los omóplatos. El torso casi no se mueve.',
    A: P([64, 100], -90, [[100, 66], [98, 66]], [[118, 108], [114, 108]], [0, 0], 4),
    B: P([64, 100], -97, [[78, 78], [76, 78]], [[118, 108], [114, 108]], [0, 0], 4),
    hold: [500, 700], move: 1400
  };
  SPECS['Press de pecho en banco'] = {
    props: ['M38 109H112', 'M46 109V118', 'M104 109V118'], db: 'both',
    note: 'Bajá en 2 o 3 segundos y empujá sin trabar los codos.',
    A: P([96, 105], 180, [[60, 68], [58, 68]], [[124, 116], [120, 116]], [0, 0], 0),
    B: P([96, 105], 180, [[62, 88], [60, 88]], [[124, 116], [120, 116]], [0, 0], 0),
    hold: [500, 400], move: 1300
  };
  SPECS['Sentadilla corta con apoyo'] = variant('Sentadilla suave', {
    props: ['M118 54H190', 'M126 54V118', 'M184 54V118'],
    note: 'Bajá solo hasta donde te sientas cómodo. Las manos ayudan al equilibrio.',
    A: P([100, 58], -90, [[124, 54], [122, 54]], [[100, 114], [96, 114]]),
    B: P([90, 74], -76, [[124, 54], [122, 54]], [[102, 114], [98, 114]], [0, 0], 3),
    hold: [300, 400], move: 1400
  });
  (function () {
    var ank = [70, 114], a = straight(ank, 32), b = straight(ank, 48);
    SPECS['Flexiones en pared'] = {
      props: ['M154 -10V118'], note: 'Cuerpo en línea recta. Cuanto más cerca de la pared, más fácil.',
      A: P(a.hip, a.tor, [[150, 40], [148, 40]], [ank, [ank[0] - 3, ank[1]]], [0, 0], 10),
      B: P(b.hip, b.tor, [[150, 40], [148, 40]], [ank, [ank[0] - 3, ank[1]]], [0, 0], 10),
      hold: [500, 400], move: 1300
    };
  })();

  function addNote(host, spec) {
    if (!spec.note) return;
    var n = document.createElement('p'); n.className = 'an-note'; n.textContent = spec.note;
    host.appendChild(n);
  }

  function mount(host, name, opts) {
    var spec = SPECS[name];
    if (!host || !spec) return;
    opts = opts || {};
    host.innerHTML = '';
    var still = opts.still || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (still) {
      host.classList.add('static');
      [['Inicio', spec.A], ['Final', spec.B]].forEach(function (x) {
        var w = document.createElement('div'); w.className = 'an-frame';
        host.appendChild(w);
        var f = build(w, spec);
        draw(f, x[1]);
        var c = document.createElement('span'); c.textContent = x[0]; w.appendChild(c);
      });
      addNote(host, spec);
      return;
    }
    host.classList.remove('static');
    var f = build(host, spec);
    addNote(host, spec);
    draw(f, spec.A);
    var h = spec.hold || [600, 600], mv = spec.move || 1400, cyc = h[0] + mv + h[1] + mv, t0 = null;
    var wasEffort = false, vis = true, running = false, lastK = -1;
    var minDt = document.documentElement.classList.contains('lite') ? 46 : 28, lastTs = 0;
    /* Solo se anima lo que se ve: fuera de pantalla o con la app en segundo plano el bucle se frena. */
    function frame(ts) {
      running = false;
      if (!host.isConnected) { if (io) io.disconnect(); return; }
      if (!vis || document.hidden) return;
      /* Tope de cuadros: los movimientos son lentos y a 30 (o 20) por segundo se ven igual de fluidos con menos trabajo. */
      if (ts - lastTs < minDt) { running = true; requestAnimationFrame(frame); return; }
      lastTs = ts;
      if (t0 === null) t0 = ts;
      var t = (ts - t0) % cyc, k;
      if (t < h[0]) k = 0;
      else if (t < h[0] + mv) k = ease((t - h[0]) / mv);
      else if (t < h[0] + mv + h[1]) k = 1;
      else k = 1 - ease((t - h[0] - mv - h[1]) / mv);
      /* En las pausas la figura no cambia: no hace falta redibujarla. */
      if (Math.abs(k - lastK) > 0.0004) {
        draw(f, mix(spec.A, spec.B, k));
        lastK = k;
        /* Fase de esfuerzo (cerca de la pose B): glow + leve escala */
        var effort = k > 0.72;
        if (effort !== wasEffort) {
          host.classList.toggle('effort', effort);
          wasEffort = effort;
        }
      }
      running = true;
      requestAnimationFrame(frame);
    }
    function wake() {
      if (!running && vis && !document.hidden && host.isConnected) { running = true; requestAnimationFrame(frame); }
    }
    var io = null;
    if ('IntersectionObserver' in window) {
      io = new IntersectionObserver(function (en) { vis = en[en.length - 1].isIntersecting; if (vis) wake(); }, { rootMargin: '80px' });
      io.observe(host);
    }
    WAKERS.push({ host: host, fn: wake });
    wake();
  }
  var WAKERS = [];
  document.addEventListener('visibilitychange', function () {
    WAKERS = WAKERS.filter(function (w) { return w.host.isConnected; });
    WAKERS.forEach(function (w) { w.fn(); });
  });

  window.Anim = {
    has: function (n) { return !!SPECS[n]; },
    mount: mount,
    mountAll: function (root) {
      var list = (root || document).querySelectorAll('[data-anim]');
      for (var i = 0; i < list.length; i++) mount(list[i], list[i].getAttribute('data-anim'));
    },
    names: function () { return Object.keys(SPECS); }
  };
})();
