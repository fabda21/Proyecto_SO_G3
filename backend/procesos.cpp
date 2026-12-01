
#include "procesos.h"
#include <mutex>
#include <stdexcept>

using namespace std;

// Lista donde se guardan los procesos
vector<Proceso> procesos;

// Contador para asignar los PID
int siguientePID = 1;

// Proteccion de los datos compartidos
mutex bloqueo;

// Crear un nuevo proceso
Proceso crearProceso(int prioridad, int rafaga) {

    if (rafaga <= 0) {
        throw invalid_argument("La rafaga debe ser mayor a cero");
    }

    lock_guard<mutex> seguro(bloqueo);

    Proceso nuevo;

    nuevo.pid = siguientePID++;
    nuevo.prioridad = prioridad;
    nuevo.rafaga = rafaga;
    nuevo.estado = "Nuevo";

    procesos.push_back(nuevo);

    return nuevo;
}

// Obtener todos los procesos registrados
vector<Proceso> obtenerProcesos() {

    lock_guard<mutex> seguro(bloqueo);

    return procesos;
}

// Cambiar el estado de un proceso
bool cambiarEstado(int pid, const string& estado) {

    // Validar los estados permitidos
    if (estado != "Nuevo" &&
        estado != "Listo" &&
        estado != "Ejecución" &&
        estado != "Bloqueado" &&
        estado != "Terminado" &&
        estado != "Sospechoso") {

        return false;
    }

    lock_guard<mutex> seguro(bloqueo);

    // Buscar el proceso por su PID
    for (int i = 0; i < procesos.size(); i++) {

        if (procesos[i].pid == pid) {
            procesos[i].estado = estado;
            return true;
        }
    }

    return false;
}

// Obtener procesos disponibles para ejecutar
vector<Proceso> obtenerProcesosListos() {

    lock_guard<mutex> seguro(bloqueo);

    vector<Proceso> lista;

    for (Proceso p : procesos) {

        // Solo seleccionar procesos nuevos o listos
        if (p.estado == "Nuevo" || p.estado == "Listo") {
            lista.push_back(p);
        }
    }

    return lista;
}
