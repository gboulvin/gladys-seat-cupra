# SEAT / CUPRA

Controla tu SEAT o CUPRA eléctrico (Born, Tavascan) desde Gladys, a través de la nube del fabricante (se necesita conexión a internet).

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **SEAT / CUPRA** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

Abra la pestaña **Configuración**, elija la marca (CUPRA o SEAT) e introduzca el correo y la contraseña de su cuenta My CUPRA / My SEAT. El coche ya debe estar vinculado a esa cuenta en la aplicación. **Probar la conexión** permite comprobarlos. El intervalo de actualización (5 minutos por defecto) y el umbral de batería baja (20 % por defecto) son ajustables.

## Uso

Inicie una búsqueda en la pestaña **Dispositivos**: cada vehículo de la cuenta se encuentra como un dispositivo, con el nombre del coche. Sus funciones: nivel de batería, autonomía eléctrica, cargador conectado, carga (interruptor), climatización (interruptor), temperatura interior, kilometraje, bloqueado, puerta abierta. Añádalo a sus paneles y escenas como cualquier dispositivo.

## Escenas y paneles

**Disparadores**: _Carga terminada_, _Batería baja_, _Cargador conectado_, cada uno con un filtro de vehículo y el nivel de batería como variable de escena. **Acciones**: _Controlar un vehículo_ (iniciar/detener la carga o la climatización) y _Actualizar los vehículos_. **Widget**: _Estado del vehículo_ muestra batería, autonomía, cargador, carga y puertas del vehículo elegido, con botones para iniciar/detener la carga.

## Límites

El fabricante no publica una API oficial: la integración usa la misma nube que las aplicaciones móviles, que puede cambiar sin aviso. No se ofrece bloquear ni desbloquear. Gladys guarda su contraseña y solo la envía al fabricante.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-seat-cupra/issues).
