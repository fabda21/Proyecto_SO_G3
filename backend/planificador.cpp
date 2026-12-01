
#include "planificador.h"
#include <algorithm>
#include <stdexcept>
#include <mutex>

using namespace std;
using json = nlohmann::json;

// Evitar planificaciones simultaneas
mutex bloqueoPlanificador;

// FCFS: ejecutar por orden de llegada
json FCFS() {

    lock_guard<mutex> seguro(bloqueoPlanificador);

    vector<Proceso> lista = obtenerProcesosListos();
    json orden = json::array();
    json resultados = json::array();

    int tiempo = 0;
    double totalEspera = 0, totalRetorno = 0;

    // Preparar los procesos
    for (Proceso p : lista) {
        cambiarEstado(p.pid, "Listo");
    }

    for (Proceso p : lista) {

        cambiarEstado(p.pid, "Ejecución");

        int espera = tiempo;
        tiempo += p.rafaga;

        orden.push_back(p.pid);
        resultados.push_back({
            {"pid", p.pid},
            {"espera", espera},
            {"retorno", tiempo}
        });

        totalEspera += espera;
        totalRetorno += tiempo;

        cambiarEstado(p.pid, "Terminado");
    }

    int n = lista.size();

    return {
        {"orden", orden},
        {"procesos", resultados},
        {"promedio_espera", n > 0 ? totalEspera / n : 0},
        {"promedio_retorno", n > 0 ? totalRetorno / n : 0}
    };
}

// Round Robin: ejecutar por turnos
json RoundRobin(int quantum) {

    if (quantum <= 0) {
        throw invalid_argument("Quantum invalido");
    }

    lock_guard<mutex> seguro(bloqueoPlanificador);

    vector<Proceso> lista = obtenerProcesosListos();
    int n = lista.size();

    vector<int> restante, retorno(n, 0);
    json orden = json::array();
    json resultados = json::array();

    int tiempo = 0, terminados = 0;
    double totalEspera = 0, totalRetorno = 0;

    // Preparar las rafagas y estados
    for (Proceso p : lista) {
        restante.push_back(p.rafaga);
        cambiarEstado(p.pid, "Listo");
    }

    // Ejecutar hasta terminar todos los procesos
    while (terminados < n) {
        for (int i = 0; i < n; i++) {
            if (restante[i] > 0) {

                cambiarEstado(lista[i].pid, "Ejecución");

                int turno = min(quantum, restante[i]);
                tiempo += turno;
                restante[i] -= turno;

                orden.push_back(lista[i].pid);

                // Comprobar si necesita otro turno
                if (restante[i] == 0) {
                    retorno[i] = tiempo;
                    terminados++;
                    cambiarEstado(lista[i].pid, "Terminado");
                } else {
                    cambiarEstado(lista[i].pid, "Listo");
                }
            }
        }
    }

    // Calcular los tiempos finales
    for (int i = 0; i < n; i++) {

        int espera = retorno[i] - lista[i].rafaga;

        resultados.push_back({
            {"pid", lista[i].pid},
            {"espera", espera},
            {"retorno", retorno[i]}
        });

        totalEspera += espera;
        totalRetorno += retorno[i];
    }

    return {
        {"orden", orden},
        {"procesos", resultados},
        {"promedio_espera", n > 0 ? totalEspera / n : 0},
        {"promedio_retorno", n > 0 ? totalRetorno / n : 0}
    };
}
