# Exercise-30-day · V8.2

Cambios sobre V8.1 a partir de las pruebas en el celular.

## GPS
- La tarjeta «Paseos y kilómetros» (GPS para bici o caminata, o carga manual) estaba dentro del grupo plegado «Seguimiento diario» y no se veía. Ahora está siempre visible, debajo de la sesión.
- En los días de ciclismo, el modo guiado trae el GPS activado por defecto (se puede apagar). El permiso de ubicación se pide al tocar «Empezar».
- Si el GPS tarda en dar señal ya no muestra «No se pudo usar el GPS»: sigue en «Buscando señal».
- Al volver a la app en modo guiado, el GPS busca señal de nuevo solo (los km del rato afuera no se suman). En el paseo libre sigue pidiendo «Seguir».

## Calentamiento y vuelta a la calma
- 10 s de pausa («Preparate») antes de la primera actividad.
- Pausa de 5 s entre cada actividad, y también entre el calentamiento y el primer ejercicio, y entre el último ejercicio y la vuelta a la calma.
- Estiramiento de cadera: 20 s por lado (antes 40 s juntos). Estiramiento de cuádriceps: 15 s por lado.

## Ejercicios
- Plancha lateral y estiramiento de cadera opcionales: el segundo lado usa el mismo tiempo del primero, sin volver a pedirlo. Solo queda la pausa de 10 s para cambiar de lado.
- Opcionales por vuelta: si hacés 2 vueltas, cada opcional se hace una serie por vuelta, después de los ejercicios del día (hasta el máximo de series de su dosis).

## Pausas
- La pantalla de pausa muestra la animación del ejercicio que viene.
- La voz anuncia «Sigue: …» y cuenta «tres, dos, uno» (con un pitido y vibración corta) antes de cada ejercicio.
- Vibración más larga y fuerte al terminar pausas y temporizadores.

Service Worker: `rutina30-v31`.

## Legibilidad del modo guiado (sw v32)
- Animación del ejercicio a todo el ancho de la tarjeta (hasta unos 320 px); en pantallas bajas se achica sola.
- Textos un escalón más grandes: título, indicaciones, dosis y pasos.
- «Anotá tu serie» queda plegado, con el dato de la última vez en la misma línea; se abre con un toque.
- Los botones «Hecho / Anterior / Saltar» quedan fijos abajo, así que se puede deslizar la ficha sin perderlos.

## GPS más visual (sw v33)
- **Pantalla en vivo:** anillo que se llena hacia una meta (Libre, o 5/10/20 km en bici y 2/5/8 km caminando; en «Libre» da una vuelta por minuto), km en grande, tiempo, velocidad actual, promedio y máxima, y una línea de ritmo en vivo. Aviso con vibración y voz al llegar a la meta.
- **Resumen al terminar:** km, minutos, promedio y máxima; insignias («Tu salida más larga», «Tu mejor ritmo promedio», «Tu primera salida»); comparación con la salida anterior y gráfico de ritmo con la línea del promedio.
- **Gráfico de ritmo:** se guarda una velocidad cada 30 s (campos `sp`, `spw`, `vx`, `vxw` del día). No se guarda la ubicación ni la ruta. Máximo 480 muestras por salida.
- **Historial «Tus salidas»** en Progreso (ciclismo y caminatas): las últimas 8 con barra de km; al abrir cada una, sus números, el gráfico de ritmo y un enlace a ese día.
- **Imagen para compartir:** nuevo interruptor en Ajustes «Mostrar mis kilómetros en las imágenes para compartir» (apagado por defecto).
- En el modo guiado de ciclismo con GPS también se guarda el ritmo, y el panel muestra el promedio.

## Silueta del recorrido (sw v34)
- Ajustes → "Guardar la silueta de mis recorridos" (apagado por defecto). Si está apagado no se recolecta nada.
- Durante la salida solo se guardan puntos en memoria; al terminar queda una forma de ~40 puntos normalizada (0–100) con su velocidad (`e.rt` bici, `e.rtw` caminata). No se guardan coordenadas reales ni escala: no se puede ubicar el recorrido.
- Se dibuja en el resumen al terminar y en "Tus salidas", sobre un fondo generado por la app: cuadrícula suave en tema claro, curvas de nivel en tema oscuro. Verde = ritmo normal, naranja = más rápido, rojo = más lento. Círculo lleno = salida, hueco = llegada.
- Salidas guiadas con GPS (días de bici) también la guardan.

## Ajustes de V8.4 (sw v35)
- Pantalla negra: nuevo interruptor "Bloquear el toque en la pantalla negra" (activado por defecto, se guarda en Ajustes). Con el bloqueo, un roce no la cierra: hay que mantener apretado ~1,2 s (barra de progreso abajo). Sin bloqueo, un toque la cierra como antes.
- Calentamiento y vuelta a la calma: pausa de 10 s entre actividades (y antes del primer ejercicio). Entre lados de un mismo estiramiento siguen 5 s.
- Ejercicios con temporizador (calentamiento, calma y aguantes): la voz dice "tres, dos, uno" en los últimos 3 segundos, con pitido y vibración.
