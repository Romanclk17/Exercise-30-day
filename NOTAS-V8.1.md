# Exercise-30-day · V8.1

Versión de estabilización y reorganización de la pantalla Hoy. Se conserva el esquema de datos `rutinaEquilibrada30_v2` y la identidad visual de V8.

## Cambios

- Las instalaciones nuevas comienzan el día 1 en la fecha local de instalación. Los datos existentes mantienen su fecha de inicio.
- La migración desde la clave anterior utiliza la fecha actual como inicio, evitando arrancar con una fecha fija antigua.
- La restauración de una copia sin fecha válida utiliza la fecha local actual como alternativa; las copias con fecha válida conservan esa fecha.
- GPS: al pasar la PWA a segundo plano se cierra el tramo activo, se pausa el cronómetro y se detiene `watchPosition`. Al regresar, la sesión permanece pausada y requiere reanudación manual; así se evitan saltos de distancia y tiempos contabilizados mientras el navegador pudo suspender la app.
- GPS: al reanudar se inicia un nuevo tramo y se descarta la posición anterior para evitar sumar la distancia acumulada durante la pausa.
- Pantalla Hoy: el seguimiento diario y la información complementaria pasan a grupos desplegables. La sesión y la información principal permanecen visibles.
- La información de respaldo y configuración de datos sigue en Progreso, sin alterar su ubicación funcional.
- Se elimina `aria-live` del contenedor completo de la vista para evitar que lectores de pantalla anuncien todo el contenido en cada render. Los avisos puntuales conservan sus regiones de estado.
- Se elimina el anuncio en vivo del texto de estado GPS que se actualiza periódicamente, evitando anuncios repetitivos.
- Se agregan estilos de foco visible y se respeta `prefers-reduced-motion` para el indicador de los grupos desplegables.
- Se incrementa la versión del caché del Service Worker para publicar los archivos actualizados.

## Conservación y compatibilidad

- No se cambia la clave de almacenamiento local ni se modifica el formato de los registros existentes.
- No se borran datos, logros, ajustes, preferencias, marcas ni registros de actividad.
- No se modifican rutinas, menús, ilustraciones SVG, paleta, navegación ni animaciones de ejercicios.
- Se mantienen las referencias a los iconos existentes en el repositorio de publicación.

## Pruebas realizadas

- Verificación de sintaxis de `app.js`, `data.js` y `anim.js` con Node.js.
- Verificación de integridad del ZIP generado.
- Revisión estática de los flujos de pausa/reanudación GPS y de inicialización de fecha.

## Pruebas pendientes en dispositivos reales

- Instalación limpia y actualización sobre una instalación V8 existente.
- GPS en Android/iOS: permiso denegado, pérdida de señal, pantalla bloqueada, cambio de app y regreso.
- Lectores de pantalla y navegación por teclado en Chrome Android, Safari iOS y escritorio.
- Confirmar que el repositorio de publicación contiene los cuatro iconos referenciados por el Service Worker.
- Si `localStorage` no permite guardar, la aplicación ahora muestra un aviso visible una sola vez por sesión en lugar de ocultar silenciosamente el error.
