/* Contenido del plan de 30 días (tomado del Excel y del HTML originales).
   Índices de día: 0 = domingo ... 6 = sábado. */
const PLAN = {
  defaultStart: '2026-12-19',
  dias: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  diasCorto: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  orden: [1, 2, 3, 4, 5, 6, 0],
  tipos: {
    fuerza: 'Fuerza',
    bici: 'Ciclismo',
    rec: 'Recuperación activa',
    opc: 'Opcional',
    descanso: 'Descanso'
  },

  rutina: {
    1: {
      type: 'fuerza', name: 'Fuerza A · cuerpo completo', mins: 30, checklist: true,
      work: ['Sentadilla a silla', 'Flexiones inclinadas', 'Remo con mancuerna', 'Puente de glúteos', 'Plancha'],
      series: '2–3 vueltas · 8–12 repeticiones (plancha 15–30 s)', pausa: 'Pausa 20–60 s · RPE 5–7'
    },
    2: {
      type: 'bici', name: 'Ciclismo suave o moderado', mins: 30,
      work: ['Pedaleo continuo a un ritmo que te permita hablar en frases.'],
      series: '25 min + 5 min suaves', pausa: 'RPE 4–6'
    },
    3: {
      type: 'fuerza', name: 'Fuerza B · cuerpo completo', mins: 30, checklist: true,
      work: ['Peso muerto rumano liviano', 'Press de hombros liviano', 'Remo', 'Zancada asistida', 'Bird-dog'],
      series: '2 vueltas · 8–10 por lado cuando corresponda', pausa: 'Pausa 30–60 s · técnica primero'
    },
    4: {
      type: 'rec', name: 'Recuperación activa', mins: 30,
      work: ['Ciclismo fácil o caminata, y después movilidad cómoda.'],
      series: '20 min + 10 min de movilidad', pausa: 'RPE 3–4'
    },
    5: {
      type: 'fuerza', name: 'Fuerza C · cuerpo completo', mins: 30, checklist: true,
      work: ['Sentadilla sin carga', 'Press de pecho en el suelo', 'Remo', 'Elevación de cadera', 'Dead bug'],
      series: '2–3 vueltas · 8–12 repeticiones', pausa: 'Pausa 20–60 s · RPE 5–7'
    },
    6: {
      type: 'opc', name: 'Recreativo opcional', mins: null,
      work: ['Paseo en bicicleta cómodo, sin buscar marcas.'],
      series: '20–40 min si te sentís recuperado', pausa: 'RPE 3–5'
    },
    0: {
      type: 'descanso', name: 'Descanso', mins: null,
      work: ['Descanso y actividades cotidianas suaves.'],
      series: '', pausa: 'Recuperación'
    }
  },

  /* [desayuno, almuerzo, merienda, cena, alternativa económica] */
  menu: {
    1: ['Leche o yogur + avena + banana', 'Pollo al horno, arroz y ensalada', 'Fruta + tostadas con queso', 'Tortilla de papa y verduras', 'Cambiar pollo por huevo o lentejas'],
    2: ['Tostadas con queso + fruta', 'Guiso de lentejas con verduras', 'Yogur + fruta', 'Tarta casera de acelga y huevo + ensalada', 'Usar verduras de estación o congeladas'],
    3: ['Avena con leche y fruta', 'Carne, polenta y ensalada', 'Pan con queso + fruta', 'Arroz salteado con huevo y verduras', 'Carne por soja texturizada o legumbres'],
    4: ['Yogur + avena + fruta', 'Pasta con salsa de tomate y atún o huevo', 'Licuado de leche y banana', 'Ensalada completa de garbanzos, papa y huevo', 'Garbanzos por porotos'],
    5: ['Tostadas + leche + fruta', 'Hamburguesas caseras de legumbres o carne + puré', 'Fruta + yogur', 'Pizza casera con verduras y queso', 'Preparar masa y salsa en casa'],
    6: ['Panqueques de avena y banana + leche', 'Pollo o huevo + papas + ensalada', 'Fruta + puñado de frutos secos si hay', 'Sopa de verduras + tostado de queso', 'Elegir productos de estación'],
    0: ['Desayuno habitual variado', 'Comida familiar: incluir verduras y alguna fuente de proteína', 'Yogur o fruta', 'Tarta, tortilla o sobras completas', 'Cocinar porciones extra para la semana']
  },
  comidas: ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'],

  compras: [
    ['Proteínas y lácteos', ['Huevos', 'Leche', 'Yogur natural', 'Queso fresco', 'Pollo', 'Atún (cuando esté en oferta)', 'Lentejas', 'Garbanzos', 'Porotos']],
    ['Cereales y tubérculos', ['Avena', 'Arroz', 'Fideos', 'Polenta', 'Pan', 'Papa', 'Batata']],
    ['Frutas', ['Banana', 'Naranja', 'Mandarina', 'Manzana', 'Fruta de estación']],
    ['Verduras (sin remolacha)', ['Acelga', 'Zanahoria', 'Zapallo', 'Cebolla', 'Tomate', 'Repollo', 'Lechuga']],
    ['Otros', ['Aceite', 'Tomate triturado', 'Condimentos', 'Frutos secos (si entran en el presupuesto)']]
  ],

  reglas: [
    ['Enfoque', 'Mejorar energía, fuerza, resistencia, descanso y regularidad. No es un plan para adelgazar.'],
    ['Esfuerzo', 'Trabajá a un esfuerzo moderado (RPE 5–7 de 10): terminá cada serie sintiendo que podrías hacer algunas repeticiones más. RPE es tu sensación de esfuerzo, de 1 (muy suave) a 10 (máximo).'],
    ['Carga', 'Usá las mancuernas de 10 kg solo si mantenés buena técnica. No uses la pesa de 30 kg sin supervisión y dominio técnico.'],
    ['Pausa', 'Dejá al menos un día de recuperación entre sesiones exigentes. Ajustá o descansá si aparece dolor, agotamiento inusual o malestar.']
  ],
  alarma: 'Frená la actividad y buscá atención médica ante dolor de pecho, mareos intensos, falta de aire inusual o debilidad marcada.',
  seguridadNutri: 'No se fijan calorías, déficit, objetivos de peso ni porciones restrictivas. No hace falta pesarse. Si hay dudas de salud o nutrición, consultá a un profesional.'
};

/* ---------- Fichas de ejercicios ---------- */
PLAN.rutina[2].ficha = 'Ciclismo';
PLAN.rutina[4].ficha = 'Recuperación activa';
PLAN.rutina[6].ficha = 'Ciclismo';
PLAN.alias = { 'Remo': 'Remo con mancuerna' };

/* Fases cronometradas del modo guiado para las sesiones que no son de fuerza: [nombre, minutos, indicación] */
PLAN.fases = {
  bici: [
    ['Entrada en calor suave', 5, 'Pedaleá muy fácil para entrar en calor.'],
    ['Pedaleo continuo', 20, 'Ritmo en el que puedas hablar en frases completas (RPE 4–6).'],
    ['Vuelta a la calma', 5, 'Bajá el ritmo y soltá hombros y manos.']
  ],
  rec: [
    ['Ciclismo fácil o caminata', 20, 'Ritmo muy cómodo (RPE 3–4).'],
    ['Movilidad cómoda', 10, 'Círculos suaves de hombros y cadera, rotaciones lentas de columna. Sin dolor.']
  ],
  opc: [
    ['Paseo cómodo', 30, 'Sin buscar marcas. Podés frenar cuando quieras: el plan sugiere 20–40 minutos.']
  ]
};
PLAN.frenaGeneral = 'Sentís dolor (no solo cansancio muscular), mareo, falta de aire inusual o molestia en una articulación. Pasá a una versión más fácil o descansá.';

PLAN.fichas = {
  'Sentadilla a silla': {
    t: 'fuerza', m: 'Piernas y glúteos',
    pasos: [
      'Parate delante de una silla firme, con los pies al ancho de los hombros y las puntas apenas hacia afuera.',
      'Llevá la cadera hacia atrás y flexioná las rodillas, como si te fueras a sentar.',
      'Tocá el asiento con la cola sin dejarte caer, con el pecho erguido.',
      'Empujá el piso con todo el pie para volver a pararte y exhalá al subir.'
    ],
    errores: ['Rodillas que se van hacia adentro.', 'Talones que se despegan del piso.', 'Dejarse caer de golpe sobre la silla.', 'Inclinar demasiado el torso hacia adelante.'],
    facil: 'Usá una silla más alta o apoyá las manos en los muslos.',
    dificil: 'Bajá en 3 segundos y subí sin ayudarte con las manos.'
  },
  'Flexiones inclinadas': {
    t: 'fuerza', m: 'Pecho, hombros y tríceps',
    pasos: [
      'Apoyá las manos en una superficie firme y estable (mesada, mesa pesada o banco), un poco más anchas que los hombros.',
      'Estirá el cuerpo en una línea recta de la cabeza a los talones, con el abdomen firme.',
      'Flexioná los codos, sin abrirlos del todo, hasta acercar el pecho al apoyo.',
      'Empujá para volver, sin trabar los codos arriba.'
    ],
    errores: ['Hundir la cadera o levantarla.', 'Abrir los codos hacia los costados.', 'Dejar caer la cabeza.', 'Hacer un recorrido muy corto.'],
    facil: 'Apoyate en una superficie más alta, como una pared.',
    dificil: 'Usá una superficie más baja o bajá en 3 segundos.',
    nota: 'Revisá que el apoyo no se mueva ni se deslice.'
  },
  'Remo con mancuerna': {
    t: 'fuerza', m: 'Espalda y brazos',
    pasos: [
      'Apoyá una mano y la rodilla del mismo lado en un banco o silla firme. Con la otra mano tomá la mancuerna, con el brazo colgando.',
      'Mantené la espalda recta y mirá al piso.',
      'Llevá el codo hacia la cadera, acercando la mancuerna al costado del torso.',
      'Hacé una pausa corta arriba y bajá controlado. Terminá las repeticiones de un lado y cambiá.'
    ],
    errores: ['Girar el torso para ayudarse.', 'Encorvar la espalda.', 'Tirar solo con el brazo, sin usar la espalda.', 'Usar demasiado peso y dar tirones.'],
    facil: 'Usá menos carga, por ejemplo una botella con agua.',
    dificil: 'Hacé una pausa de 2 segundos arriba.',
    nota: 'Usá la mancuerna de 10 kg solo si mantenés buena técnica.'
  },
  'Puente de glúteos': {
    t: 'fuerza', m: 'Glúteos y parte de atrás del muslo',
    pasos: [
      'Acostate boca arriba, con las rodillas flexionadas y los pies apoyados al ancho de la cadera.',
      'Dejá los brazos a los costados del cuerpo.',
      'Empujá con los talones y subí la cadera hasta formar una línea recta de hombros a rodillas.',
      'Apretá los glúteos un segundo arriba y bajá despacio.'
    ],
    errores: ['Arquear mucho la zona lumbar al subir.', 'Empujar solo con la punta de los pies.', 'Abrir o cerrar las rodillas.', 'Subir y bajar muy rápido.'],
    facil: 'Subí menos altura y hacé una pausa más corta.',
    dificil: 'Mantené 3 segundos arriba en cada repetición.',
    frena: 'Si te da un calambre fuerte atrás del muslo, bajá y estirá suave.'
  },
  'Plancha': {
    t: 'fuerza', m: 'Abdomen y estabilidad',
    pasos: [
      'Apoyá los antebrazos en el piso, con los codos justo debajo de los hombros.',
      'Estirá el cuerpo en una línea recta de la cabeza a los talones (o a las rodillas, si usás la versión fácil).',
      'Activá el abdomen y los glúteos, y mirá al piso con el cuello largo.',
      'Respirá normal y mantené el tiempo del plan (15–30 segundos).'
    ],
    errores: ['Hundir la cadera o levantarla.', 'Contener la respiración.', 'Subir los hombros hacia las orejas.', 'Seguir cuando ya perdiste la postura.'],
    facil: 'Apoyá las rodillas en el piso.',
    dificil: 'Sumá 5 segundos por serie, sin perder la postura.',
    frena: 'Si el dolor aparece en la zona lumbar, terminá la serie.'
  },
  'Peso muerto rumano liviano': {
    t: 'fuerza', m: 'Parte de atrás del muslo y glúteos',
    pasos: [
      'Parate con los pies al ancho de la cadera y las rodillas apenas flexionadas. Sostené una carga liviana delante de los muslos.',
      'Llevá la cadera hacia atrás, como si cerraras una puerta con la cola, y bajá la carga pegada a las piernas.',
      'Mantené la espalda recta y la mirada al piso. Bajá hasta sentir un estiramiento atrás del muslo.',
      'Empujá la cadera hacia adelante para volver a pararte.'
    ],
    errores: ['Redondear la espalda.', 'Flexionar tanto las rodillas que se vuelve una sentadilla.', 'Separar el peso del cuerpo.', 'Bajar más de lo que permite tu espalda recta.'],
    facil: 'Hacé el movimiento sin carga, o con un palo de escoba.',
    dificil: 'Bajá en 3 segundos y subí con fuerza.',
    nota: 'No uses la pesa de 30 kg sin supervisión presencial.',
    frena: 'Si sentís dolor en la zona lumbar, bajá la carga o hacelo sin peso.'
  },
  'Press de hombros liviano': {
    t: 'fuerza', m: 'Hombros y tríceps',
    pasos: [
      'Parate o sentate con el torso erguido y las mancuernas a la altura de los hombros.',
      'Mantené el abdomen firme y las costillas hacia abajo.',
      'Empujá hacia arriba hasta estirar casi del todo los brazos, sin arquear la espalda.',
      'Bajá controlado hasta la altura de los hombros.'
    ],
    errores: ['Arquear la zona lumbar.', 'Empujar con ayuda de las piernas.', 'Subir los hombros hacia las orejas.', 'Usar más peso del que controlás.'],
    facil: 'Hacelo sentado con respaldo y con menos carga.',
    dificil: 'Bajá en 3 segundos.',
    frena: 'Si sentís un dolor punzante en el hombro, frená y no lo repitas ese día.'
  },
  'Zancada asistida': {
    t: 'fuerza', m: 'Piernas y glúteos',
    pasos: [
      'Parate al lado de una pared o una silla firme para apoyar una mano.',
      'Da un paso largo hacia atrás con una pierna.',
      'Flexioná ambas rodillas con el torso erguido. La rodilla de adelante queda sobre el tobillo.',
      'Empujá con el pie de adelante para volver. Terminá las repeticiones de un lado y cambiá (8–10 por lado).'
    ],
    errores: ['Rodilla de adelante que se va hacia adentro.', 'Paso demasiado corto.', 'Inclinar el torso hacia adelante.', 'Apoyarse en la mano más de lo necesario.'],
    facil: 'Bajá menos profundidad.',
    dificil: 'Hacela sin apoyo, o bajá en 3 segundos.'
  },
  'Bird-dog': {
    t: 'fuerza', m: 'Zona media y espalda',
    pasos: [
      'Ponete en cuatro apoyos: manos bajo los hombros y rodillas bajo la cadera.',
      'Mantené la espalda neutra y el abdomen levemente activo.',
      'Estirá un brazo hacia adelante y la pierna contraria hacia atrás, a la altura del cuerpo.',
      'Hacé una pausa de 1–2 segundos sin que la cadera gire ni la espalda se arquee. Volvé y cambiá de lado.'
    ],
    errores: ['Girar la cadera.', 'Subir demasiado la pierna y arquear la espalda.', 'Moverse rápido.', 'Dejar caer el pecho.'],
    facil: 'Estirá solo el brazo o solo la pierna.',
    dificil: 'Mantené 5 segundos arriba.'
  },
  'Sentadilla sin carga': {
    t: 'fuerza', m: 'Piernas y glúteos',
    pasos: [
      'Parate con los pies al ancho de los hombros y las puntas apenas hacia afuera.',
      'Llevá los brazos al frente para equilibrarte.',
      'Mandá la cadera hacia atrás y abajo, con el pecho erguido, hasta donde puedas con los talones apoyados.',
      'Empujá el piso con todo el pie para subir.'
    ],
    errores: ['Rodillas que se van hacia adentro.', 'Talones que se levantan.', 'Torso muy inclinado.', 'Bajar rápido y sin control.'],
    facil: 'Hacé la sentadilla a silla.',
    dificil: 'Bajá en 3 segundos y hacé una pausa de 1 segundo abajo.'
  },
  'Press de pecho en el suelo': {
    t: 'fuerza', m: 'Pecho, hombros y tríceps',
    pasos: [
      'Acostate boca arriba, con las rodillas flexionadas y los pies apoyados.',
      'Sostené las mancuernas a los costados del pecho, con los codos apoyados en el piso.',
      'Empujá hacia arriba hasta estirar los brazos, sin trabar los codos.',
      'Bajá controlado hasta que los codos toquen el piso suavemente.'
    ],
    errores: ['Dejar caer los codos de golpe.', 'Abrir demasiado los codos.', 'Arquear la espalda.', 'Subir los hombros hacia las orejas.'],
    facil: 'Usá menos carga o hacelo sin peso.',
    dificil: 'Hacé una pausa de 2 segundos abajo.'
  },
  'Elevación de cadera': {
    t: 'fuerza', m: 'Glúteos',
    pasos: [
      'Acostate boca arriba, con las rodillas flexionadas y los pies apoyados al ancho de la cadera.',
      'Subí la cadera apretando los glúteos, hasta formar una línea recta de hombros a rodillas.',
      'Mantené 2 segundos arriba. Es el mismo movimiento que el puente de glúteos, pero con pausa.',
      'Bajá lento, sin dejar caer la cadera.'
    ],
    errores: ['Arquear la zona lumbar al subir.', 'Empujar con la punta de los pies.', 'Abrir las rodillas.', 'Bajar de golpe.'],
    facil: 'Subí menos altura y acortá la pausa.',
    dificil: 'Mantené 3–4 segundos arriba.'
  },
  'Dead bug': {
    t: 'fuerza', m: 'Abdomen profundo',
    pasos: [
      'Acostate boca arriba, con los brazos estirados hacia el techo y las rodillas en 90 grados, en el aire.',
      'Apoyá bien la zona lumbar contra el piso, sin dejar espacio.',
      'Bajá despacio un brazo hacia atrás y estirá la pierna contraria hacia adelante, sin despegar la espalda.',
      'Volvé al centro y cambiá de lado. Exhalá al estirar.'
    ],
    errores: ['Despegar la espalda del piso.', 'Moverse rápido.', 'Aguantar la respiración.', 'Estirar la pierna más de lo que controlás.'],
    facil: 'Mové solo las piernas, o solo los brazos.',
    dificil: 'Hacelo más lento (4 segundos por repetición).'
  },
  'Ciclismo': {
    t: 'bici', m: 'Piernas y resistencia',
    pasos: [
      'Ajustá el asiento: con el pedal abajo, la rodilla debería quedar apenas flexionada.',
      'Empezá con unos minutos muy suaves para entrar en calor.',
      'Pedaleá continuo, a un ritmo en el que puedas hablar en frases completas (RPE 4–6 en la moderada, 3–5 en la suave o recreativa).',
      'Terminá con unos 5 minutos suaves para enfriar.'
    ],
    errores: ['Salir demasiado fuerte al principio.', 'Tener el asiento muy bajo.', 'Tensar manos y hombros.', 'No tomar líquidos.'],
    facil: 'Bajá el ritmo o acortá el tiempo.',
    dificil: 'Sumá unos minutos antes que subir la velocidad.',
    nota: 'No busques marcas ni distancia: el objetivo es la regularidad.'
  },
  'Recuperación activa': {
    t: 'rec', m: 'Movilidad y recuperación',
    pasos: [
      'Hacé 20 minutos de ciclismo fácil o caminata, a un ritmo muy cómodo (RPE 3–4).',
      'Después, 10 minutos de movilidad: círculos suaves de hombros, rotaciones lentas de columna acostado, gato-camello en cuatro apoyos y círculos de cadera.',
      'Movete dentro de un rango cómodo y respirá con calma.',
      'Terminá con unos respiros profundos.'
    ],
    errores: ['Estirar hasta que duela.', 'Rebotar en el estiramiento.', 'Convertirlo en un entrenamiento exigente.', 'Aguantar la respiración.'],
    facil: 'Hacé solo la caminata y los movimientos más simples.',
    dificil: 'Sumá 5 minutos de movilidad, nunca más esfuerzo.',
    nota: 'Es un día para soltar y descansar, no para rendir.'
  }
};

/* ---------- Versión 4 ---------- */

/* Ejercicios que se miden por tiempo: segundos a elegir y valor por defecto. */
PLAN.holds = {
  'Plancha': { opts: [15, 20, 30, 45], def: 20 },
  'Plancha lateral': { opts: [10, 15, 20, 30], def: 15 },
  'Estiramiento de cadera': { opts: [20, 30, 45], def: 30 }
};

/* Ejercicios opcionales: la persona elige si los suma al día. sides = se hace de cada lado. */
PLAN.opcionales = [
  { n: 'Plancha lateral', dose: '2 series · 15–20 s por lado', sides: true, why: 'Costados del abdomen' },
  { n: 'Superman', dose: '1–2 series · 8–10 repeticiones', why: 'Espalda baja y glúteos' },
  { n: 'Elevación de talones', dose: '2 series · 12–15 repeticiones', why: 'Pantorrillas' },
  { n: 'Curl de bíceps liviano', dose: '2 series · 8–12 repeticiones', why: 'Brazos' },
  { n: 'Elevación lateral liviana', dose: '2 series · 8–10 repeticiones', why: 'Hombros' },
  { n: 'Gato-camello', dose: '1 serie · 8 repeticiones lentas', why: 'Movilidad de columna' },
  { n: 'Estiramiento de cadera', dose: '1–2 series · 20–30 s por lado', sides: true, why: 'Flexibilidad de cadera' }
];

Object.assign(PLAN.fichas, {
  'Plancha lateral': {
    t: 'fuerza', m: 'Costados del abdomen y hombros',
    pasos: [
      'Acostate de costado y apoyá el antebrazo en el piso, con el codo justo debajo del hombro.',
      'Apilá los pies (o apoyá la rodilla de abajo para hacerlo más fácil).',
      'Levantá la cadera hasta que el cuerpo quede en línea recta, de la cabeza a los pies.',
      'Aguantá respirando con calma y cambiá de lado.'
    ],
    errores: ['Dejar caer la cadera.', 'Girar el pecho hacia el piso.', 'Aguantar la respiración.', 'Encogerse de hombros hacia las orejas.'],
    facil: 'Apoyá la rodilla de abajo y aguantá menos tiempo.',
    dificil: 'Sumá 5 segundos por lado antes de cambiar la postura.',
    nota: 'Si sentís el hombro, bajá a la versión con rodilla apoyada.'
  },
  'Superman': {
    t: 'fuerza', m: 'Espalda baja y glúteos',
    pasos: [
      'Acostate boca abajo con los brazos estirados hacia adelante y la frente cerca del piso.',
      'Levantá un poco brazos y piernas a la vez, sin forzar el cuello: la mirada queda hacia abajo.',
      'Pausá un segundo arriba y bajá con control.'
    ],
    errores: ['Levantar demasiado y arquear la zona lumbar.', 'Mirar hacia adelante y cargar el cuello.', 'Hacerlo rápido, con envión.', 'Aguantar la respiración.'],
    facil: 'Levantá solo brazos o solo piernas, alternando.',
    dificil: 'Pausá 3 segundos arriba en cada repetición.',
    nota: 'La altura es pequeña: lo importante es el control, no subir mucho.',
    frena: 'Si notás molestia en la zona lumbar, dejá este ejercicio.'
  },
  'Elevación de talones': {
    t: 'fuerza', m: 'Pantorrillas',
    pasos: [
      'Parate con los pies al ancho de la cadera, apoyando una mano en una pared o una silla.',
      'Subí lento sobre la punta de los pies, lo más alto que puedas con control.',
      'Pausá un segundo arriba y bajá despacio.'
    ],
    errores: ['Rebotar abajo.', 'Dejar que los tobillos se abran hacia afuera.', 'Subir muy rápido.', 'Soltar el apoyo y perder el equilibrio.'],
    facil: 'Hacelo con las dos piernas y apoyando ambas manos.',
    dificil: 'Hacelo con una sola pierna, manteniendo el apoyo.',
    nota: 'Bajar despacio (3 segundos) es la parte que más trabaja.'
  },
  'Curl de bíceps liviano': {
    t: 'fuerza', m: 'Brazos (bíceps)',
    pasos: [
      'Parate con una mancuerna liviana en cada mano, brazos estirados a los costados y palmas hacia adelante.',
      'Doblá los codos llevando las mancuernas hacia los hombros, con los codos pegados al cuerpo.',
      'Bajá despacio hasta estirar los brazos sin trabarlos.'
    ],
    errores: ['Balancear el cuerpo para subir el peso.', 'Despegar los codos del cuerpo.', 'Usar un peso que te obligue a hacer trampa.', 'Bajar de golpe.'],
    facil: 'Hacelo con una botella con agua en cada mano.',
    dificil: 'Bajá en 3 segundos en cada repetición.',
    nota: 'Peso liviano y buena técnica: debería sobrarte una o dos repeticiones.'
  },
  'Elevación lateral liviana': {
    t: 'fuerza', m: 'Hombros',
    pasos: [
      'Parate con una mancuerna liviana en cada mano, a los costados del cuerpo y con los codos apenas flexionados.',
      'Subí los brazos hacia los costados hasta la altura de los hombros, sin pasarla.',
      'Bajá lento, controlando el peso todo el camino.'
    ],
    errores: ['Subir los brazos por encima de los hombros.', 'Encogerse de hombros.', 'Usar impulso con el cuerpo.', 'Elegir un peso demasiado pesado.'],
    facil: 'Hacelo sin peso o con botellas chicas.',
    dificil: 'Pausá un segundo arriba.',
    nota: 'Es un ejercicio que se hace con muy poco peso.',
    frena: 'Si sentís pinchazo o dolor en el hombro, frená.'
  },
  'Gato-camello': {
    t: 'rec', m: 'Movilidad de columna',
    pasos: [
      'Apoyate en cuatro apoyos: manos bajo los hombros y rodillas bajo la cadera.',
      'Al exhalar, redondeá la espalda empujando el piso con las manos (gato).',
      'Al inhalar, bajá el pecho y mirá apenas hacia adelante, abriendo suave la espalda (camello).',
      'Alterná lento, siguiendo tu respiración.'
    ],
    errores: ['Moverte rápido.', 'Forzar el final del movimiento.', 'Aguantar la respiración.', 'Dejar caer el peso sobre las muñecas.'],
    facil: 'Reducí el recorrido y movete solo en el rango cómodo.',
    dificil: 'Sumá una pausa de 2 segundos en cada extremo.',
    nota: 'Debe sentirse como un movimiento suelto, nunca como un esfuerzo.'
  },
  'Estiramiento de cadera': {
    t: 'rec', m: 'Flexibilidad de cadera',
    pasos: [
      'Apoyá una rodilla en el piso (sobre una toalla o almohadilla) y el otro pie adelante, formando una zancada baja.',
      'Mantené el torso alto y llevá la cadera suavemente hacia adelante hasta sentir estiramiento al frente de la cadera de atrás.',
      'Respirá hondo y soltá un poco más en cada exhalación; después cambiá de lado.'
    ],
    errores: ['Arquear la zona lumbar.', 'Rebotar.', 'Estirar hasta que duela.', 'Inclinar el torso hacia adelante.'],
    facil: 'Hacé una zancada más corta y apoyate en una silla.',
    dificil: 'Sumá 10 segundos por lado.',
    nota: 'Buscá una tensión suave y estable, no dolor.'
  }
});

/* Frases para las pausas del modo guiado, con un tono más reflexivo.
   Son originales y nunca empujan a aguantar dolor: la fuerza que se propone es la de la constancia y la atención. */
PLAN.frases = {
  general: [
    'El cuerpo cumple lo que el espíritu se atreve a prometer.',
    'La disciplina es una forma silenciosa de quererte.',
    'Lo que repetís te construye. Elegí con cuidado qué repetir.',
    'Nadie te mira ahora, y por eso este esfuerzo es completamente tuyo.',
    'El cansancio pasa. Lo que elegís ser, queda.',
    'Cada pausa es un respiro; cada repetición, una decisión.',
    'La fuerza verdadera no grita: se sostiene.',
    'No entrenás para ganarle a nadie, sino para volverte más vos.',
    'Detrás de cada hábito hay alguien que un día decidió no seguir esperando.',
    'El atleta no es quien nunca duda, sino quien se levanta igual.',
    'Entrená como quien cuida un jardín: sin apuro y sin abandono.',
    'Un cuerpo en movimiento ordena también la mente.',
    'La victoria de hoy es pequeña, y por eso es verdadera.',
    'Estar presente en este instante ya es la mitad del entrenamiento.',
    'Lo que hoy cuesta, mañana te sostiene.',
    'Hacerlo con calma también es ser fuerte.',
    'Tu respiración es el hilo que te une a este momento. No lo sueltes.',
    'Cada vez que volvés, te elegís de nuevo.',
    'El camino se recorre con presencia, no con prisa.',
    'No hace falta sentirte listo: alcanza con empezar el próximo movimiento.'
  ],
  mitad: [
    'Estás en el medio del camino: ni la ilusión del comienzo ni el alivio del final. Acá se forja el carácter.',
    'La mitad ya es tuya. Lo que sigue es solo fidelidad a lo que empezaste.',
    'Mirá cuánto hiciste sin darte cuenta. Así se hacen las grandes cosas.',
    'En la mitad es donde casi todos se detienen. Vos seguís.',
    'Lo difícil no es llegar al final, es sostenerse en el medio. Y ahí estás.'
  ],
  ultima: [
    'Lo último que das es lo que más te define. Cerralo con calma y con todo el corazón.',
    'Un ejercicio más y esta promesa queda cumplida.',
    'El final de un esfuerzo es el comienzo de lo que te vas a volver.',
    'Que lo último sea tan cuidado como lo primero.',
    'Falta uno solo. Dedicáselo a quien sos y a quien querés ser.'
  ],
  inicio: [
    'Cada sesión es un pacto contigo mismo. Hoy lo volvés a firmar.',
    'Empezar es la parte más valiente. Ya diste ese paso.',
    'No se trata de hacer mucho: se trata de hacerlo con el alma presente.',
    'Respirá, acomodate y que el movimiento te encuentre despierto.',
    'El cuerpo recuerda lo que el espíritu insiste.'
  ],
  final: [
    'Hoy cumpliste tu palabra contigo mismo. Eso vale más que cualquier marca.',
    'Lo hecho ya nadie te lo quita. Descansá con la frente en alto.',
    'Un día más sumado a la persona en que te estás convirtiendo.',
    'Terminaste lo que empezaste: eso es carácter, y se entrena igual que un músculo.',
    'Tomate un momento, respirá y agradecele a tu cuerpo.'
  ],
  hold: [
    'Quedate. La quietud también es movimiento del espíritu.',
    'Respirá: el aire es la fuerza que no se ve.',
    'Resistir con calma es más difícil que resistir con rabia, y es más fuerte.',
    'Este segundo es el único que existe. Habitalo.',
    'Aguantá con atención, no con tensión. Si la postura se rompe, frená: la calidad es parte de la fuerza.'
  ]
};

/* Qué se puede anotar en cada ejercicio: repeticiones y peso (mancuernas, botellas u otro elemento),
   solo repeticiones, o nada (tiempos, movilidad y ciclismo no se anotan así). */
PLAN.registro = {
  peso: ['Remo con mancuerna', 'Peso muerto rumano liviano', 'Press de hombros liviano', 'Press de pecho en el suelo', 'Curl de bíceps liviano', 'Elevación lateral liviana'],
  reps: ['Sentadilla a silla', 'Flexiones inclinadas', 'Puente de glúteos', 'Zancada asistida', 'Bird-dog', 'Sentadilla sin carga', 'Elevación de cadera', 'Dead bug', 'Superman', 'Elevación de talones']
};
/* Ejercicios que se hacen de a un lado por vez: la sugerencia aclara "por lado". */
PLAN.porLado = ['Remo con mancuerna', 'Zancada asistida', 'Bird-dog'];

/* ---------- Bloque 2: ejercicios nuevos y rutina del nivel siguiente ---------- */
PLAN.fichas['Sentadilla con pausa'] = {
  t: 'fuerza', m: 'Piernas y glúteos',
  pasos: ['Parate con los pies al ancho de los hombros y las puntas apenas hacia afuera.', 'Bajá controlado, llevando la cadera hacia atrás, hasta donde te sientas cómodo y firme.', 'Quedate abajo unos 2 segundos, sin relajar del todo el cuerpo.', 'Empujá el piso con todo el pie para subir y exhalá al subir.'],
  errores: ['Rebotar abajo en lugar de pausar.', 'Rodillas que se van hacia adentro.', 'Talones que se despegan del piso.', 'Redondear la espalda.'],
  facil: 'Pausá solo 1 segundo o bajá menos profundo.', dificil: 'Pausá 3 segundos o sostené una mancuerna liviana contra el pecho.',
  frena: 'Si sentís dolor en las rodillas, bajá menos.'
};
PLAN.fichas['Zancada con pausa'] = {
  t: 'fuerza', m: 'Piernas y glúteos',
  pasos: ['Parate al lado de una pared o una silla firme para apoyar una mano si lo necesitás.', 'Da un paso largo hacia atrás con una pierna.', 'Bajá la rodilla de atrás hacia el piso, controlado, con el torso erguido.', 'Pausá unos 2 segundos abajo y empujá con la pierna de adelante para volver.', 'Repetí y después cambiá de pierna.'],
  errores: ['Que la rodilla de adelante se vaya hacia adentro.', 'Inclinar mucho el torso hacia adelante.', 'Dar un paso demasiado corto o demasiado largo.', 'Caer de golpe sobre la rodilla de atrás.'],
  facil: 'Apoyá la mano y bajá menos, sin pausa larga.', dificil: 'Soltá el apoyo o sostené una mancuerna liviana en cada mano.',
  frena: 'Si notás dolor en la rodilla de adelante, acortá el recorrido.'
};
PLAN.fichas['Bird-dog con pausa'] = {
  t: 'fuerza', m: 'Core y espalda',
  pasos: ['Ponete en cuatro apoyos: manos bajo los hombros y rodillas bajo la cadera.', 'Estirá a la vez un brazo y la pierna contraria, sin arquear la espalda.', 'Sostené unos 2 segundos con el cuerpo en línea y la cadera quieta.', 'Volvé despacio y cambiá de lado.'],
  errores: ['Girar o inclinar la cadera.', 'Arquear la zona lumbar.', 'Subir la pierna más de lo que permite la espalda.', 'Moverse rápido y sin control.'],
  facil: 'Estirá solo un brazo o solo una pierna por vez.', dificil: 'Pausá 3 a 4 segundos o acercá codo y rodilla antes de volver a estirar.',
  frena: 'Si sentís dolor lumbar o en las muñecas, hacé la versión fácil.'
};
PLAN.fichas['Flexiones con superficie baja'] = {
  t: 'fuerza', m: 'Pecho, hombros y tríceps',
  pasos: ['Apoyá las manos en una superficie firme y más baja que antes, como el asiento de una silla estable o un escalón.', 'Poné el cuerpo en línea recta, desde la cabeza hasta los talones.', 'Bajá el pecho con control, con los codos a unos 45 grados del cuerpo.', 'Empujá para volver arriba sin trabar los codos.'],
  errores: ['Dejar caer la cadera o subirla de más.', 'Abrir los codos hacia los costados.', 'Apoyarte en una superficie que se mueva.', 'Bajar con la cabeza adelantada.'],
  facil: 'Volvé a la superficie más alta o apoyá las rodillas.', dificil: 'Bajá más la superficie, hasta llegar a hacerlas en el piso.',
  frena: 'Si sentís dolor en los hombros o las muñecas, usá una superficie más alta.'
};
PLAN.fichas['Puente con una pierna'] = {
  t: 'fuerza', m: 'Glúteos y parte posterior',
  pasos: ['Acostate boca arriba, con las rodillas flexionadas y los pies apoyados.', 'Estirá una pierna hacia adelante, manteniendo los muslos a la misma altura.', 'Empujá con el pie que queda apoyado y subí la cadera sin arquear la espalda.', 'Bajá despacio y repetí; después cambiá de pierna.'],
  errores: ['Que la cadera se incline hacia un lado.', 'Arquear la zona lumbar al subir.', 'Empujar con la punta del pie en vez del talón.', 'Hacerlo rápido y sin control.'],
  facil: 'Volvé al puente con las dos piernas o hacé una pausa corta con la pierna apenas despegada.', dificil: 'Sostené arriba 2 a 3 segundos con la pierna estirada.',
  frena: 'Si sentís calambre o dolor en la parte de atrás del muslo, volvé a la versión de dos piernas.'
};
PLAN.fichas['Peso muerto a una pierna'] = {
  t: 'fuerza', m: 'Glúteos y parte posterior',
  pasos: ['Parate cerca de una pared o una silla firme para apoyar una mano, con los pies al ancho de la cadera.', 'Pasá el peso a una pierna, con la rodilla apenas flexionada.', 'Llevá la otra pierna hacia atrás y bajá el torso a la vez, con la espalda recta.', 'Volvé a la posición inicial apretando el glúteo de la pierna de apoyo.', 'Terminá todas las repeticiones y cambiá de lado.'],
  errores: ['Redondear la espalda.', 'Abrir la cadera hacia un costado.', 'Bajar más de lo que permite tu equilibrio.', 'Trabar la rodilla de apoyo.'],
  facil: 'Mantené el apoyo de la mano y tocá el piso con la punta del pie de atrás.', dificil: 'Soltá el apoyo o sostené una mancuerna liviana.',
  nota: 'Siempre empezá sin peso y con apoyo cerca.',
  frena: 'Si perdés el equilibrio con frecuencia, volvé al peso muerto de dos piernas.'
};

PLAN.porLado.push('Peso muerto a una pierna', 'Zancada con pausa', 'Bird-dog con pausa');
PLAN.registro.reps.push('Sentadilla con pausa', 'Zancada con pausa', 'Bird-dog con pausa', 'Flexiones con superficie baja', 'Puente con una pierna', 'Peso muerto a una pierna');

PLAN.rutina2 = JSON.parse(JSON.stringify(PLAN.rutina));
PLAN.rutina2[1] = Object.assign({}, PLAN.rutina[1], {
  name: 'Fuerza A · cuerpo completo', mins: 35,
  work: ['Sentadilla con pausa', 'Flexiones con superficie baja', 'Remo con mancuerna', 'Puente con una pierna', 'Plancha'],
  series: '3 vueltas · 8–12 repeticiones (plancha 20–45 s)'
});
PLAN.rutina2[3] = Object.assign({}, PLAN.rutina[3], {
  name: 'Fuerza B · cuerpo completo', mins: 35,
  work: ['Peso muerto a una pierna', 'Press de hombros liviano', 'Remo', 'Zancada con pausa', 'Bird-dog con pausa'],
  series: '3 vueltas · 8–10 por lado cuando corresponda'
});
PLAN.rutina2[5] = Object.assign({}, PLAN.rutina[5], {
  name: 'Fuerza C · cuerpo completo', mins: 35,
  work: ['Sentadilla con pausa', 'Press de pecho en el suelo', 'Remo', 'Puente con una pierna', 'Dead bug'],
  series: '3 vueltas · 8–12 repeticiones'
});

/* ---------- Calentamiento y vuelta a la calma (sesiones de fuerza) ---------- */
PLAN.entrada = { fuerza: [
  ['Marcha en el lugar', 40, 'Subí las rodillas a una altura cómoda y movés los brazos suave. Tiene que ser liviano: podés hablar sin ahogarte.'],
  ['Balanceo de brazos', 30, 'Llevá los brazos de adelante hacia atrás, con el torso quieto y sin forzar los hombros.'],
  ['Gato-camello', 30, 'En cuatro apoyos, redondeá y estirá la espalda despacio, al ritmo de tu respiración.'],
  ['Sentadilla suave', 30, 'Bajá solo hasta la mitad y subí sin pausa, para entrar en calor las piernas.']
] };
PLAN.calma = { fuerza: [
  ['Respiración profunda', 40, 'Inhalá por la nariz contando hasta 4 y soltá el aire despacio. Dejá que el pulso baje.'],
  ['Estiramiento de cuádriceps', 30, 'Llevá un pie hacia el glúteo, con apoyo en una pared si lo necesitás. Primero una pierna y después la otra, sin dolor.'],
  ['Estiramiento de pecho', 30, 'Entrelazá las manos atrás y abrí el pecho. Respirá normal, sin rebotes.'],
  ['Estiramiento de cadera', 40, 'Sostené la posición cómoda de un lado y después del otro, sin rebotes, y respirá hondo.']
] };

/* ---------- Paso 3 · Plan adaptable ---------- */
PLAN.fichas['Buenos días sin carga'] = {
  t: 'fuerza', m: 'Glúteos y parte posterior',
  pasos: ['Parate con los pies al ancho de la cadera y las manos cruzadas sobre el pecho.', 'Flexioná apenas las rodillas y llevá la cadera hacia atrás, con la espalda larga y recta.', 'Bajá el torso hasta sentir un estiramiento atrás de los muslos, sin redondear la espalda.', 'Volvé a pararte empujando el piso y apretando los glúteos arriba.'],
  errores: ['Redondear la espalda.', 'Doblar las rodillas como en una sentadilla.', 'Bajar más de lo que permite tu espalda.', 'Mirar hacia arriba y tensar el cuello.'],
  facil: 'Bajá menos y apoyá las manos en los muslos.', dificil: 'Bajá en 3 segundos y pausá 2 segundos abajo.',
  frena: 'Si sentís dolor en la zona lumbar, hacé un recorrido más corto.'
};
PLAN.fichas['Sentadilla goblet'] = {
  t: 'fuerza', m: 'Piernas y glúteos',
  pasos: ['Sostené una mancuerna o pesa rusa contra el pecho con las dos manos, con los codos hacia abajo.', 'Parate con los pies al ancho de los hombros y las puntas apenas hacia afuera.', 'Bajá llevando la cadera hacia atrás y las rodillas hacia afuera, con el pecho erguido.', 'Empujá el piso con todo el pie para subir y exhalá al subir.'],
  errores: ['Rodillas que se van hacia adentro.', 'Talones que se despegan del piso.', 'Que el peso te tire el torso hacia adelante.', 'Rebotar abajo.'],
  facil: 'Usá menos peso o sentate en un banco antes de volver a subir.', dificil: 'Pausá 2 a 3 segundos abajo o usá un peso mayor.',
  frena: 'Si sentís dolor en las rodillas, bajá menos.'
};
PLAN.fichas['Remo en polea baja'] = {
  t: 'fuerza', m: 'Espalda y brazos',
  pasos: ['Sentate en la máquina con los pies apoyados y las rodillas apenas flexionadas. Agarrá el mango con los brazos estirados.', 'Sacá pecho y mantené la espalda recta, sin inclinarte hacia atrás.', 'Tirá del mango hacia el abdomen llevando los codos hacia atrás y juntando los omóplatos.', 'Volvé despacio hasta estirar los brazos, sin soltar el control.'],
  errores: ['Balancear el torso para ayudarte.', 'Encoger los hombros hacia las orejas.', 'Usar tanto peso que no puedas controlar la vuelta.', 'Redondear la espalda al estirar.'],
  facil: 'Usá menos carga o hacé un recorrido más corto.', dificil: 'Pausá 2 segundos con los codos atrás o bajá la vuelta en 3 segundos.',
  frena: 'Si sentís dolor en la espalda baja, bajá la carga y mantené el torso firme.'
};
PLAN.fichas['Press de pecho en banco'] = {
  t: 'fuerza', m: 'Pecho, hombros y tríceps',
  pasos: ['Acostate en un banco plano con los pies firmes en el piso y una mancuerna en cada mano, a la altura del pecho.', 'Mantené los codos a unos 45 grados del cuerpo, no abiertos del todo.', 'Empujá las mancuernas hacia arriba hasta estirar los brazos, sin trabar los codos.', 'Bajá en 2 o 3 segundos hasta sentir el estiramiento del pecho.'],
  errores: ['Arquear mucho la espalda.', 'Abrir los codos en cruz.', 'Soltar las mancuernas de golpe abajo.', 'Elegir un peso que no controlás.'],
  facil: 'Usá menos peso o volvé al press de pecho en el suelo.', dificil: 'Pausá 1 segundo abajo o bajá en 3 segundos.',
  nota: 'Si entrenás con cargas altas, pedí que alguien te asista.',
  frena: 'Si sentís dolor en los hombros, acortá el recorrido o bajá el peso.'
};
PLAN.fichas['Sentadilla corta con apoyo'] = {
  t: 'fuerza', m: 'Piernas y glúteos',
  pasos: ['Parate frente a una mesada o al respaldo de una silla firme y apoyá las manos.', 'Poné los pies al ancho de los hombros y mantené el pecho erguido.', 'Flexioná las rodillas solo hasta donde te sientas cómodo, llevando la cadera hacia atrás.', 'Empujá el piso para subir, sin trabar las rodillas arriba.'],
  errores: ['Bajar más de lo que tu rodilla tolera.', 'Rodillas que se van hacia adentro.', 'Colgarte de los brazos en vez de usar las piernas.', 'Despegar los talones.'],
  facil: 'Bajá apenas unos centímetros y subí.', dificil: 'Bajá un poco más si no hay molestia, o sumá una pausa de 2 segundos.',
  nota: 'Es una versión pensada para cuidar las rodillas: no busques profundidad.',
  frena: 'Si sentís dolor punzante en la rodilla, parás y probá con elevación de talones.'
};
PLAN.fichas['Flexiones en pared'] = {
  t: 'fuerza', m: 'Pecho, hombros y tríceps',
  pasos: ['Parate a un paso de la pared y apoyá las manos a la altura de los hombros, un poco más abiertas que ellos.', 'Mantené el cuerpo en una línea recta, con el abdomen firme.', 'Flexioná los codos y acercá el pecho a la pared, sin abrirlos del todo.', 'Empujá para volver, sin trabar los codos.'],
  errores: ['Quebrar la cadera hacia atrás.', 'Abrir los codos hacia los costados.', 'Acercar mucho la cabeza y no el pecho.', 'Hacer un recorrido muy corto.'],
  facil: 'Acercá los pies a la pared.', dificil: 'Alejá un poco los pies o pasá a flexiones inclinadas en una mesada.',
  nota: 'Si te molestan las muñecas, probá apoyando los puños cerrados.',
  frena: 'Si sentís dolor en muñecas u hombros, acortá el recorrido.'
};
PLAN.registro.peso.push('Sentadilla goblet', 'Remo en polea baja', 'Press de pecho en banco');
PLAN.registro.reps.push('Buenos días sin carga', 'Sentadilla corta con apoyo', 'Flexiones en pared');

/* Reemplazos por equipamiento y por molestia. Cada valor es una lista de opciones, en orden de preferencia. */
PLAN.adapt = {
  equipos: [
    { id: 'none', t: 'Sin elementos', d: 'Solo tu cuerpo, una silla y una pared.' },
    { id: 'light', t: 'Mancuernas o botellas', d: 'Algo liviano para sostener: mancuernas, botellas con agua o una mochila.' },
    { id: 'gym', t: 'Gimnasio', d: 'Mancuernas, banco y poleas.' }
  ],
  molestias: [
    { id: 'knees', t: 'Rodillas', tip: 'Se achican los recorridos de las piernas y se evitan las zancadas. Si duele al subir escaleras o al agacharte, consultalo con un profesional.' },
    { id: 'back', t: 'Espalda baja', tip: 'Se evitan las bisagras de cadera y las extensiones de espalda. Priorizá la técnica y el abdomen firme.' },
    { id: 'shoulders', t: 'Hombros', tip: 'Se sacan los press sobre la cabeza y se suavizan las flexiones. Evitá los movimientos que pellizcan.' },
    { id: 'wrists', t: 'Muñecas', tip: 'Se reemplazan las flexiones y los apoyos de manos por versiones con la pared o sin apoyo de manos.' }
  ],
  equip: {
    none: {
      'Remo con mancuerna': ['Superman', 'Bird-dog', 'Dead bug'],
      'Peso muerto rumano liviano': ['Buenos días sin carga'],
      'Press de hombros liviano': ['Plancha lateral', 'Superman', 'Puente de glúteos', 'Elevación de talones'],
      'Press de pecho en el suelo': ['Flexiones inclinadas', 'Flexiones con superficie baja']
    },
    gym: {
      'Sentadilla a silla': ['Sentadilla goblet'],
      'Sentadilla sin carga': ['Sentadilla goblet'],
      'Sentadilla con pausa': ['Sentadilla goblet'],
      'Remo con mancuerna': ['Remo en polea baja'],
      'Press de pecho en el suelo': ['Press de pecho en banco']
    }
  },
  pain: {
    knees: {
      'Sentadilla a silla': ['Sentadilla corta con apoyo', 'Elevación de talones', 'Puente de glúteos'],
      'Sentadilla sin carga': ['Sentadilla corta con apoyo', 'Elevación de talones', 'Puente de glúteos'],
      'Sentadilla con pausa': ['Sentadilla corta con apoyo', 'Elevación de talones', 'Puente de glúteos'],
      'Sentadilla goblet': ['Sentadilla corta con apoyo', 'Elevación de talones', 'Puente de glúteos'],
      'Zancada asistida': ['Elevación de talones', 'Puente de glúteos', 'Puente con una pierna'],
      'Zancada con pausa': ['Elevación de talones', 'Puente de glúteos', 'Puente con una pierna']
    },
    back: {
      'Peso muerto rumano liviano': ['Puente de glúteos', 'Puente con una pierna', 'Elevación de cadera'],
      'Peso muerto a una pierna': ['Puente de glúteos', 'Puente con una pierna', 'Elevación de cadera'],
      'Buenos días sin carga': ['Puente de glúteos', 'Puente con una pierna', 'Elevación de cadera'],
      'Superman': ['Bird-dog', 'Dead bug']
    },
    shoulders: {
      'Press de hombros liviano': ['Curl de bíceps liviano', 'Superman', 'Puente de glúteos'],
      'Flexiones inclinadas': ['Flexiones en pared'],
      'Flexiones con superficie baja': ['Flexiones en pared']
    },
    wrists: {
      'Flexiones inclinadas': ['Flexiones en pared'],
      'Flexiones con superficie baja': ['Flexiones en pared'],
      'Bird-dog': ['Dead bug', 'Superman'],
      'Bird-dog con pausa': ['Dead bug', 'Superman']
    }
  },
  orden: ['knees', 'back', 'shoulders', 'wrists'],
  /* Opcionales y pasos de calentamiento o calma que se sacan según el perfil. */
  optOut: {
    none: ['Curl de bíceps liviano', 'Elevación lateral liviana'],
    back: ['Superman'],
    shoulders: ['Elevación lateral liviana', 'Plancha lateral'],
    wrists: ['Plancha lateral']
  },
  warmOut: {
    knees: ['Sentadilla suave', 'Estiramiento de cuádriceps'],
    wrists: ['Gato-camello']
  },
  /* Días por semana: qué días pasan a ser de descanso (0 = domingo ... 6 = sábado). */
  diasOff: { 5: [], 4: [4], 3: [2, 4] },
  porque: { none: 'sin elementos', gym: 'gimnasio', knees: 'rodillas', back: 'espalda', shoulders: 'hombros', wrists: 'muñecas' }
};
