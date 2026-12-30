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
