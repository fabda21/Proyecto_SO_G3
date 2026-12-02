const express = require('express');
const { obtenerProcesos, cambiarEstado, segundosBloqueado } = require('./procesos');
const { obtenerMemoria } = require('./memoria');
const { obtenerAlertasArchivos } = require('./archivos');
const router = express.Router();

function generarAlertas() {
    const alertas = [];

    // Procesos bloqueados por 30 segundos o mas
    for (const p of obtenerProcesos()) {
        const segundos = segundosBloqueado(p.pid);
        if ((p.estado === 'Bloqueado' || p.estado === 'Sospechoso') && segundos >= 30) {
            cambiarEstado(p.pid, 'Sospechoso');
            alertas.push({ tipo: 'Proceso bloqueado', severidad: 'media', mensaje: `PID ${p.pid}: ${segundos} segundos bloqueado. Posible anomalia.` });
        }
    }

    // Memoria llena o fragmentada
    const m = obtenerMemoria();
    if (m.bloques_libres === 0) {
        alertas.push({ tipo: 'Memoria llena', severidad: 'alta', mensaje: 'No quedan bloques libres de memoria.' });
    } else if (m.fragmentacion_pct >= 50) {
        alertas.push({ tipo: 'Fragmentacion de memoria', severidad: 'media', mensaje: `Fragmentacion: ${m.fragmentacion_pct.toFixed(1)}%.` });
    }

    // Reutilizar la deteccion FAT del integrante 1
    for (const a of obtenerAlertasArchivos()) {
        alertas.push({ tipo: a.tipo, severidad: 'alta', mensaje: `${a.archivo}: ${a.mensaje}` });
    }
    return alertas;
}

router.get('/alertas', (req, res) => res.json(generarAlertas()));
module.exports = { router, generarAlertas };
