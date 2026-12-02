
const express = require('express');
const router = express.Router();

// Estados permitidos
const ESTADOS = [
    'Nuevo', 'Listo', 'Ejecución',
    'Bloqueado', 'Terminado', 'Sospechoso'
];

const procesos = [];
const bloqueadosDesde = new Map();
let siguientePID = 1;

// Crear un proceso
function crearProceso(prioridad, rafaga) {
    if (!Number.isSafeInteger(prioridad) ||
        !Number.isSafeInteger(rafaga)) {
        throw new Error('Ingrese numeros enteros');
    }

    if (rafaga <= 0 || rafaga > 100000) {
        throw new Error('Rafaga invalida');
    }

    const nuevo = {
        pid: siguientePID++,
        prioridad,
        rafaga,
        estado: 'Nuevo'
    };

    procesos.push(nuevo);
    return { ...nuevo };
}

// Obtener todos los procesos
function obtenerProcesos() {
    return procesos.map(p => ({ ...p }));
}

// Cambiar estado mediante el PID
function cambiarEstado(pid, estado) {
    const p = procesos.find(p => p.pid === pid);

    if (!p || !ESTADOS.includes(estado)) {
        return false;
    }

    // Registrar el tiempo de bloqueo
    if (estado === 'Bloqueado') {
        if (!bloqueadosDesde.has(pid)) {
            bloqueadosDesde.set(pid, Date.now());
        }
    } else if (estado !== 'Sospechoso') {
        bloqueadosDesde.delete(pid);
    }

    p.estado = estado;
    return true;
}

// Calcular cuanto tiempo lleva bloqueado
function segundosBloqueado(pid) {
    const inicio = bloqueadosDesde.get(pid);

    if (inicio === undefined) {
        return 0;
    }

    return Math.floor((Date.now() - inicio) / 1000);
}

// Seleccionar procesos disponibles
function obtenerProcesosListos() {
    return obtenerProcesos().filter(p =>
        p.estado === 'Nuevo' || p.estado === 'Listo'
    );
}

// Calcular los promedios
function calcularResultados(orden, resultados) {
    let espera = 0;
    let retorno = 0;

    for (const p of resultados) {
        espera += p.espera;
        retorno += p.retorno;
    }

    const n = resultados.length;

    return {
        orden,
        procesos: resultados,
        promedio_espera: n > 0 ? espera / n : 0,
        promedio_retorno: n > 0 ? retorno / n : 0
    };
}

// FCFS: ejecutar por orden de llegada
function FCFS() {
    const lista = obtenerProcesosListos();
    const orden = [];
    const resultados = [];
    let tiempo = 0;

    for (const p of lista) {
        cambiarEstado(p.pid, 'Listo');
    }

    for (const p of lista) {
        cambiarEstado(p.pid, 'Ejecución');

        const espera = tiempo;
        tiempo += p.rafaga;

        orden.push(p.pid);

        resultados.push({
            pid: p.pid,
            espera,
            retorno: tiempo
        });

        cambiarEstado(p.pid, 'Terminado');
    }

    return calcularResultados(orden, resultados);
}

// Round Robin: ejecutar por turnos
function RoundRobin(quantum) {
    if (!Number.isSafeInteger(quantum) || quantum <= 0) {
        throw new Error('Quantum invalido');
    }

    const lista = obtenerProcesosListos();
    const orden = [];
    const resultados = [];
    const cola = [];

    let tiempo = 0;
    let turnos = 0;

    // Limitar la cantidad de turnos
    for (const p of lista) {
        turnos += Math.ceil(p.rafaga / quantum);
    }

    if (turnos > 100000) {
        throw new Error('Demasiados turnos');
    }

    // Preparar la cola de procesos
    for (const p of lista) {
        cola.push({ ...p, restante: p.rafaga });
        cambiarEstado(p.pid, 'Listo');
    }

    while (cola.length > 0) {
        const p = cola.shift();

        cambiarEstado(p.pid, 'Ejecución');

        const turno = Math.min(quantum, p.restante);

        tiempo += turno;
        p.restante -= turno;
        orden.push(p.pid);

        // Comprobar si el proceso termino
        if (p.restante === 0) {
            resultados.push({
                pid: p.pid,
                espera: tiempo - p.rafaga,
                retorno: tiempo
            });

            cambiarEstado(p.pid, 'Terminado');
        } else {
            cambiarEstado(p.pid, 'Listo');
            cola.push(p);
        }
    }

    resultados.sort((a, b) => a.pid - b.pid);

    return calcularResultados(orden, resultados);
}

// GET: listar procesos
router.get('/procesos', (req, res) => {
    res.json(obtenerProcesos());
});

// POST: crear procesos
router.post('/procesos', (req, res) => {
    try {
        const { prioridad, rafaga } = req.body || {};
        const nuevo = crearProceso(prioridad, rafaga);

        res.status(201).json({ ok: true, ...nuevo });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// POST: cambiar estado
router.post('/procesos/estado', (req, res) => {
    const { pid, estado } = req.body || {};

    if (cambiarEstado(pid, estado)) {
        res.json({ ok: true });
    } else {
        res.status(400).json({
            error: 'PID o estado invalido'
        });
    }
});

// POST: reiniciar procesos terminados
router.post('/reiniciar', (req, res) => {
    for (const p of procesos) {
        if (p.estado === 'Terminado') {
            cambiarEstado(p.pid, 'Listo');
        }
    }

    res.json({ ok: true });
});

// POST: seleccionar algoritmo
router.post('/planificar', (req, res) => {
    try {
        const { algoritmo, quantum = 2 } = req.body || {};

        if (algoritmo === 'FCFS') {
            res.json(FCFS());
        } else if (algoritmo === 'RR') {
            res.json(RoundRobin(quantum));
        } else {
            res.status(400).json({
                error: 'Algoritmo invalido'
            });
        }
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

// Funciones disponibles para otros modulos
module.exports = {
    router,
    crearProceso,
    obtenerProcesos,
    cambiarEstado,
    obtenerProcesosListos,
    segundosBloqueado,
    FCFS,
    RoundRobin
};
