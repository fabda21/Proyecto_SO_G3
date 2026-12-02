const express = require('express');
const { obtenerProcesos } = require('./procesos');
const router = express.Router();

// 20 unidades de memoria simulada
const memoria = new Array(20).fill(null);

// First Fit: buscar el primer espacio contiguo disponible
function reservarMemoria(pid, cantidad) {
    if (!Number.isSafeInteger(pid) || !Number.isSafeInteger(cantidad) || cantidad <= 0) return false;
    if (!obtenerProcesos().some(p => p.pid === pid && p.estado !== 'Terminado')) return false;
    let libres = 0;
    for (let i = 0; i < memoria.length; i++) {
        libres = memoria[i] === null ? libres + 1 : 0;
        if (libres === cantidad) {
            memoria.fill(pid, i - cantidad + 1, i + 1);
            return true;
        }
    }
    return false;
}

function liberarMemoria(pid) {
    let liberado = false;
    for (let i = 0; i < memoria.length; i++) {
        if (memoria[i] === pid) {
            memoria[i] = null;
            liberado = true;
        }
    }
    return liberado;
}

// Agrupar unidades consecutivas para el diagrama del frontend
function obtenerMemoria() {
    const bloques = [];
    let libres = 0, mayorLibre = 0;
    for (let i = 0; i < memoria.length;) {
        const pid = memoria[i];
        let fin = i + 1;
        while (fin < memoria.length && memoria[fin] === pid) fin++;
        const tamano = fin - i;
        bloques.push({ inicio: i, tamano, estado: pid === null ? 'libre' : 'ocupado', pid });
        if (pid === null) {
            libres += tamano;
            mayorLibre = Math.max(mayorLibre, tamano);
        }
        i = fin;
    }
    return {
        total_bloques: memoria.length,
        bloques_libres: libres,
        bloques_ocupados: memoria.length - libres,
        fragmentacion_pct: libres ? (libres - mayorLibre) * 100 / libres : 0,
        algoritmo: 'First Fit (Primer Ajuste)',
        bloques
    };
}

router.get('/memoria', (req, res) => res.json(obtenerMemoria()));
router.post('/memoria/reservar', (req, res) => {
    const { pid, cantidad } = req.body || {};
    if (!reservarMemoria(pid, cantidad)) return res.status(400).json({ error: 'PID, cantidad o espacio contiguo no disponible' });
    res.json({ ok: true });
});
router.post('/memoria/liberar', (req, res) => {
    const { pid } = req.body || {};
    if (!Number.isSafeInteger(pid) || !liberarMemoria(pid)) return res.status(400).json({ error: 'No hay memoria reservada para ese PID' });
    res.json({ ok: true });
});
module.exports = { router, reservarMemoria, liberarMemoria, obtenerMemoria };
