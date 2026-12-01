
#ifndef PLANIFICADOR_H
#define PLANIFICADOR_H

#include "procesos.h" // Acceso a los procesos registrados
#include "json.hpp"   // Manejo de datos en formato JSON

// FCFS: ejecuta los procesos por orden de llegada
nlohmann::json FCFS();

// Round Robin: ejecuta los procesos por turnos
// El quantum indica el tiempo maximo de cada turno
nlohmann::json RoundRobin(int quantum);

#endif
