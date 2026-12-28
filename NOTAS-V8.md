# Exercise-30-day — V8 (fusión)
Diseño visual de V7 + todas las funciones del repositorio (logros, sueño y energía, mover sesión, modo guiado, medidas).
- Medidas vuelve a ser funcional, pero opcional y apagada por defecto; la entrada es la tarjeta informativa sobre el IMC.
- La imagen para compartir nunca muestra peso ni IMC.
- 
Subir el contenido al repositorio reemplazando los archivos. No borrar el almacenamiento del navegador.
- Comidas: nueva tarjeta desplegable "Comer bien, sin complicarse" (flexibilidad, hábitos, escuchar al cuerpo, cena liviana, impacto en la salud). Las comidas y la lista de compras no cambian.
- Service worker: rutina30-v9.
- Registro de repeticiones y peso: panel "Anotá tu serie" en el modo guiado (opcional), sección "Tu registro" con gráfico en cada ficha, tarjeta "Tus marcas" en Progreso y aviso de marca personal. Se guarda en la copia de seguridad (campo `log`).
- El peso solo se puede anotar en ejercicios con mancuernas o botellas (remo, peso muerto, press de hombros, press de pecho, curl y elevación lateral). Los de peso corporal anotan solo repeticiones; plancha, movilidad y ciclismo no se anotan. Service worker: rutina30-v10.
- La sugerencia de repeticiones ahora es por ejercicio (por ejemplo "8–12 repeticiones" o "8–10 repeticiones por lado") en la tarjeta del modo guiado y como guía dentro del campo de repeticiones. Service worker: rutina30-v11.
- Recordatorios: aviso dentro de la app en Hoy si ya pasó la hora elegida y todavía no registraste el día (se puede desactivar en Progreso). El archivo de calendario sigue siendo la forma de recibir avisos con la app cerrada.
- Resumen de los 30 días: tarjeta "Tus 30 días" en Progreso (aparece al acercarse el final del plan) con imagen para compartir.
- Service worker: rutina30-v12.
- Bloque 2 (siguiente nivel): tarjeta en Progreso que ofrece pasar al Bloque 2 (3 vueltas, ejercicios nuevos) con confirmación; se puede volver al Bloque 1 y los registros no se borran. Ejercicios nuevos con ficha y animación: sentadilla con pausa, zancada con pausa, bird-dog con pausa, flexiones con superficie baja, puente con una pierna y peso muerto a una pierna.
- 6 logros nuevos (20 en total): Llevás la cuenta, Marca personal, Cinco marcas, Nuevo nivel, Bloque 2 en marcha, Bloque 2 completo.
- Service worker: rutina30-v13.
- Optimización de rendimiento (premium): sin desenfoque de fondo en tarjetas, mosaicos y figuras (se ve igual, cuesta mucho menos al desplazar); las figuras animadas solo se redibujan cuando se mueven y se frenan fuera de pantalla o con la app en segundo plano; el brillo de esfuerzo usa solo opacidad; modo liviano automático en equipos con poca memoria o pocos núcleos. Service worker: rutina30-v15.
- Estadísticas de tiempo: el modo guiado guarda el tiempo de cada sesión (también si se cierra tras 3 minutos o más), y se puede anotar o corregir a mano en Hoy. Nueva tarjeta "Resumen del día" (tiempo, ejercicios, series anotadas, hábitos, sueño y energía), tiempo entrenado en el resumen semanal y tarjeta "Tu tiempo de entrenamiento" en Progreso. Service worker: rutina30-v16.
- Paso 1 de la hoja de ruta: nombre o apodo opcional (saludo en bienvenida, fin de sesión y logros; en las imágenes para compartir solo si se activa), introducción de 3 pantallas la primera vez (se puede ver de nuevo en Progreso > Apariencia y ajustes), ilustraciones en las pantallas sin datos (marcas, tiempo, sueño) y mensaje de "Sin cuenta, sin servidor, sin seguimiento" con aviso de copia de seguridad. Service worker: rutina30-v17.

## Paso 2 · Calentamiento y vuelta a la calma (sw v18)
- Sesiones de fuerza: 4 pasos de calentamiento (~2 min) al inicio y 4 de vuelta a la calma (~2 min) al final, con animaciones y respiración guiada.
- Se activan/desactivan en la pantalla previa a la guía y en Progreso > Apariencia y ajustes.
- Datos en `PLAN.entrada` / `PLAN.calma` (data.js); 5 animaciones nuevas en anim.js.

## Paso 3 · Plan adaptable (sw v19)
- Pantalla "Armá tu plan": equipamiento (sin elementos / mancuernas o botellas / gimnasio), 3–5 días por semana y molestias (rodillas, espalda, hombros, muñecas). Se abre sola tras la introducción, desde la tarjeta de Hoy y desde Ajustes.
- Los ejercicios se reemplazan según reglas en `PLAN.adapt` (data.js); la lógica está en `adaptRoutine` / `adaptSet` (app.js). Una molestia nunca recibe un ejercicio que la agrave.
- Los cambios valen desde el día en que se guardan (`profile.since`); los días ya registrados quedan como estaban.
- 6 ejercicios nuevos con ficha y animación, aviso "Adaptado" en Hoy, modo guiado y fichas, medalla "A tu medida".

## Paso 4 · Día difícil (sw v20)
- Botón "Hoy es un día difícil" en la sesión de Hoy, y atajos desde la bienvenida (cansado → versión corta; molestias → adaptar la sesión).
- Tres caminos: versión corta (~10 min, una vuelta, cuenta como sesión hecha; `e.short`), molestia leve (ejercicios adaptados solo por hoy con `tempAdapt`) y dolor (descanso, consejos y opción de mover la sesión).

## Kilómetros de ciclismo, GPS opcional y voz preparada (sw v21)
- Km a mano en Hoy (días de bici, o "+ Sumé un paseo en bici" en otros días); velocidad promedio = km / minutos cuando hay ≥10 min. Va al CSV (columnas Minutos de sesión y Kilómetros).
- Tarjeta "Tu ciclismo" en Progreso: total, salidas, más larga, mejor ritmo, km por semana con comparación y velocidad por salida. 3 medallas nuevas.
- GPS opcional en la sesión guiada de bici (interruptor en la pantalla previa): solo con pantalla encendida, filtros de precisión/saltos/ruido, pantalla negra para ahorrar batería, no guarda la ruta. Una PWA no puede seguir el GPS con la pantalla bloqueada.
- Voz: `say(texto)` en app.js, apagada (`db.settings.voice`, sin interruptor todavía). Se llama al empezar cada paso del modo guiado. Para activarla: agregar un interruptor en Ajustes que ponga `voice` en true.

## Paseo libre con GPS y optimizaciones (sw v23)
- Tarjeta "Paseos y kilómetros" en todos los días: "Registrar con GPS" (bici o caminata, cronómetro con pausa, pantalla negra, corrección al final) y carga a mano. Bici suma a `km`/`dur`; caminata a `kmw`/`mw` (tarjeta "Tus caminatas" en Progreso). No cambia el estado de la sesión del día. Solo km/h.
- Optimización: tope de cuadros en las animaciones (30 fps, 20 en equipos modestos), formateadores Intl reutilizados, `content-visibility:auto` en las tarjetas, sin `scrollTo` innecesario al redibujar.

## Paso 5 · Pulido UX (tu versión, integrada en sw v24)
- Voz guiada opcional (es-AR / rioplatense si el sistema la ofrece) en Ajustes.
- Sonidos de temporizador y fin de serie, con interruptor (por defecto activos).
- Acento de color: verde, coral o azul, independiente del tema claro/oscuro.
- Feedback de día completo: tarjeta + confetti + beep al cerrar los 4 hábitos.
- Resumen semanal accionable: comparación con la semana anterior, mejor día y minutos.
- Mensajes GPS más claros (permiso, precisión, pausa en segundo plano).
- Recordatorio al día siguiente de un día difícil (versión corta o descanso por dolor).
- Compartir semana enriquecido y botón "Compartir mis marcas".
- Ajustes de foco visible y contraste de textos secundarios.
