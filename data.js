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
      series: '2–3 vueltas · 8–12 repeticiones (plancha 15–30 s)', pausa: 'Pausa 45–75 s · RPE 5–7'
    },
    2: {
      type: 'bici', name: 'Ciclismo suave o moderado', mins: 30,
      work: ['Pedaleo continuo a un ritmo que te permita hablar en frases.'],
      series: '25 min + 5 min suaves', pausa: 'RPE 4–6'
    },
    3: {
      type: 'fuerza', name: 'Fuerza B · cuerpo completo', mins: 30, checklist: true,
      work: ['Peso muerto rumano liviano', 'Press de hombros liviano', 'Remo', 'Zancada asistida', 'Bird-dog'],
      series: '2 vueltas · 8–10 por lado cuando corresponda', pausa: 'Pausa 60–90 s · técnica primero'
    },
    4: {
      type: 'rec', name: 'Recuperación activa', mins: 30,
      work: ['Ciclismo fácil o caminata, y después movilidad cómoda.'],
      series: '20 min + 10 min de movilidad', pausa: 'RPE 3–4'
    },
    5: {
      type: 'fuerza', name: 'Fuerza C · cuerpo completo', mins: 30, checklist: true,
      work: ['Sentadilla sin carga', 'Press de pecho en el suelo', 'Remo', 'Elevación de cadera', 'Dead bug'],
      series: '2–3 vueltas · 8–12 repeticiones', pausa: 'Pausa 45–75 s · RPE 5–7'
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
