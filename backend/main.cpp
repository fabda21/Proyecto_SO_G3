// Servidor REST del simulador de sistema operativo
// Aquí se crea el servidor y se definen las rutas de la API.
// La lógica de cada módulo está en su propio archivo de procesos, planificador, y resto.

#include "httplib.h"
#include "json.hpp"
#include "procesos.h"
#include "planificador.h"
#include <iostream>

using namespace std;
using json = nlohmann::json;


json procesoAJson(const Proceso& p) {
    return {
        {"pid", p.pid},
        {"prioridad", p.prioridad},
        {"rafaga", p.rafaga},
        {"estado", p.estado}
    };
}

// Envía una respuesta en formato JSON
void responder(httplib::Response& res, const json& datos, int codigo = 200) {
    res.status = codigo;
    res.set_content(datos.dump(), "application/json; charset=utf-8");
}

int main() {
    httplib::Server servidor;

    // Cabeceras CORS 
    servidor.set_default_headers({
        {"Access-Control-Allow-Origin", "*"}
    });
    servidor.Options(".*", [](const httplib::Request&, httplib::Response& res) {
        res.set_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res.set_header("Access-Control-Allow-Headers", "Content-Type");
    });

    // ---------- Procesos ----------

    // GET /procesos: lista de todos los procesos
    servidor.Get("/procesos", [](const httplib::Request&, httplib::Response& res) {
        json lista = json::array();
        for (const Proceso& p : obtenerProcesos()) {
            lista.push_back(procesoAJson(p));
        }
        responder(res, lista);
    });

    // POST /procesos: crea un proceso. Recibe {"prioridad": 1, "rafaga": 5}
    servidor.Post("/procesos", [](const httplib::Request& req, httplib::Response& res) {
        try {
            json datos = json::parse(req.body);
            int prioridad = datos.at("prioridad");
            int rafaga = datos.at("rafaga");

            Proceso nuevo = crearProceso(prioridad, rafaga);
            responder(res, procesoAJson(nuevo), 201);
        } catch (const exception& e) {
            responder(res, {{"error", e.what()}}, 400);
        }
    });

    // POST /procesos/estado: cambia el estado de un proceso (útil para la demo)
    // Recibe {"pid": 1, "estado": "Bloqueado"}
    servidor.Post("/procesos/estado", [](const httplib::Request& req, httplib::Response& res) {
        try {
            json datos = json::parse(req.body);
            int pid = datos.at("pid");
            string estado = datos.at("estado");

            if (cambiarEstado(pid, estado)) {
                responder(res, {{"ok", true}});
            } else {
                responder(res, {{"error", "PID o estado no valido"}}, 400);
            }
        } catch (const exception& e) {
            responder(res, {{"error", e.what()}}, 400);
        }
    });

    // POST /reiniciar: los procesos Terminados vuelven a Listo
    // Sirve para ejecutar FCFS y Round Robin con los mismos procesos
    servidor.Post("/reiniciar", [](const httplib::Request&, httplib::Response& res) {
        for (const Proceso& p : obtenerProcesos()) {
            if (p.estado == "Terminado") {
                cambiarEstado(p.pid, "Listo");
            }
        }
        responder(res, {{"ok", true}});
    });

    // ---------- Planificación ----------

    // POST /planificar. Recibe {"algoritmo": "FCFS" o "RR", "quantum": 2}
    servidor.Post("/planificar", [](const httplib::Request& req, httplib::Response& res) {
        try {
            json datos = json::parse(req.body);
            string algoritmo = datos.at("algoritmo");

            if (algoritmo == "FCFS") {
                responder(res, FCFS());
            } else if (algoritmo == "RR") {
                int quantum = datos.value("quantum", 2);
                responder(res, RoundRobin(quantum));
            } else {
                responder(res, {{"error", "Algoritmo no valido"}}, 400);
            }
        } catch (const exception& e) {
            responder(res, {{"error", e.what()}}, 400);
        }
    });

    // ---------- Pendientes de los otros integrantes ----------
    // TODO: GET /memoria   (memoria.cpp)
    // TODO: GET /archivos  (archivos.cpp)
    // TODO: GET /alertas   (alertas.cpp)

    cout << "Servidor corriendo en el puerto 8080" << endl;
    servidor.listen("0.0.0.0", 8080);

    return 0;
}
