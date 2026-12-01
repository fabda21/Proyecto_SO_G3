
#ifndef PROCESOS_H
#define PROCESOS_H

#include <string>
#include <vector>

// Datos que contiene cada proceso
struct Proceso {
    int pid;             // Identificador del proceso
    int prioridad;       // Prioridad asignada
    int rafaga;          // Tiempo necesario de CPU
    std::string estado;  // Estado actual del proceso
};

// Crear un nuevo proceso
Proceso crearProceso(int prioridad, int rafaga);

// Obtener todos los procesos registrados
std::vector<Proceso> obtenerProcesos();

// Cambiar el estado de un proceso mediante su PID
bool cambiarEstado(int pid, const std::string& estado);

// Obtener procesos nuevos o listos para ejecutar
std::vector<Proceso> obtenerProcesosListos();

#endif
