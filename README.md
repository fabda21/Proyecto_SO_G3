
# SentinelOS

Proyecto de Sistemas Operativos I - CCC401.

Sistema web para la simulacion y monitoreo de procesos,
memoria y sistemas de archivos.

## Tecnologias usadas

- Ubuntu Server 26.04.1 LTS
- VirtualBox
- Nginx
- Node.js
- Express
- HTML, CSS y JavaScript
- C y C++ (herramientas disponibles)
- Git y GitHub

## Infraestructura

La maquina virtual tiene la siguiente configuracion:

- Memoria RAM: 4 GB
- Procesadores: 2
- Disco virtual: 30 GB
- Red: NAT
- Servidor web: Nginx
- Puerto interno del backend: 3000
- Puerto HTTP en Windows: 8080
- Puerto SSH en Windows: 2222

## Instalacion de dependencias

En Ubuntu:

    sudo apt update
    sudo apt install nginx nodejs npm git curl build-essential gdb openssh-server -y

Dentro del proyecto:

    cd backend
    npm ci
    npm start

## Modulo de sistema de archivos

Simulacion de un sistema FAT mediante bloques enlazados.

La tabla contiene 10 bloques simulados.

- Un numero positivo indica el siguiente bloque.
- El valor -1 indica el final del archivo.
- El valor null indica un bloque libre.

El algoritmo permite detectar enlaces rotos y referencias
circulares en las cadenas de bloques.

## Endpoints disponibles

| Metodo | Ruta | Descripcion |
|--------|------|-------------|
| GET | /api | Estado del servidor |
| GET | /archivos | Consultar tabla FAT y archivos |
| POST | /archivos/corromper | Simular corrupcion |
| POST | /archivos/restaurar | Restaurar tabla FAT |

## Pruebas del modulo

Consultar archivos:

    curl http://127.0.0.1:3000/archivos

Simular enlace roto:

    curl -X POST http://127.0.0.1:3000/archivos/corromper -H "Content-Type: application/json" -d '{"tipo":"enlace"}'

Simular bucle:

    curl -X POST http://127.0.0.1:3000/archivos/corromper -H "Content-Type: application/json" -d '{"tipo":"bucle"}'

Restaurar archivos:

    curl -X POST http://127.0.0.1:3000/archivos/restaurar

Consultar nuevamente GET /archivos despues de cada prueba.

## Integracion de alertas

El modulo archivos.js exporta la funcion
obtenerAlertasArchivos(), que devuelve las alertas
de corrupcion detectadas.

Esta funcion puede ser utilizada por el modulo general
de alertas.

## Configuracion de infraestructura

La carpeta infraestructura contiene:

- nginx.conf
- sentinelos.service

Estos archivos contienen la configuracion utilizada
en la maquina virtual original.

Adaptar el usuario y las rutas del servicio systemd
si se instala en otra maquina.

Para reiniciar el backend despues de modificar el codigo:

    sudo systemctl restart sentinelos

Si el servicio esta activo, no ejecutar npm start
simultaneamente.

## Acceso desde Windows

http://localhost:8080

## Observaciones

Los archivos y bloques son simulados en memoria.
No se modifican archivos reales del sistema operativo.

Los datos se restauran al reiniciar el backend.
No se requiere una base de datos para este modulo.

Los modulos se integran en la version Node.js descrita abajo.

## Integracion completa (Node.js)

Los modulos de procesos, memoria y alertas ya estan conectados en server.js.
En Windows, desde backend, ejecutar `npm ci` y `npm start`; abrir
http://127.0.0.1:3000. No se requiere Docker. En la VM se mantiene Nginx
con el puerto 3000 interno y 8080 en Windows, segun la configuracion de Joseph.

Memoria: 20 unidades simuladas, First Fit. Se reserva y libera manualmente
por PID desde la interfaz; terminar un proceso no libera memoria automaticamente
(permite demostrar memoria retenida). Fragmentacion externa = porcentaje libre
fuera del mayor espacio contiguo; alerta a partir de 50%.

Alertas: un proceso bloqueado por 30 segundos se marca Sospechoso al consultar
las alertas; vuelve a Listo mediante el control de estados. Es una anomalia
simulada, no un proceso zombie real. Se reutiliza la deteccion FAT de Joseph.

Rutas adicionales: GET /procesos, POST /procesos, POST /procesos/estado,
POST /reiniciar, POST /planificar, GET /memoria, POST /memoria/reservar
({pid,cantidad}), POST /memoria/liberar ({pid}), GET /alertas.

Prueba: crear tres procesos (rafagas 5, 3, 2), ejecutar FCFS, reiniciar terminados,
ejecutar RR con quantum 2. Reiniciar, reservar 5 bloques para cada PID y liberar
el PID 2 para obtener 50% de fragmentacion. Bloquear un PID durante 30 segundos
para generar alerta. Simular enlace roto y bucle en Archivos y restaurar.
