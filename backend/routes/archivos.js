
const express = require('express');
const router = express.Router();

// Tabla de asignacion de archivos (FAT)
const fat = {
    1: 4,
    2: 5,
    3: null,
    4: 7,
    5: 8,
    6: null,
    7: -1,
    8: -1,
    9: null,
    10: null
};

// Archivos almacenados
const archivos = [
    {
        id: 1,
        nombre: 'documento.txt',
        bloqueInicial: 1
    },
    {
        id: 2,
        nombre: 'imagen.png',
        bloqueInicial: 2
    }
];

// Recorrer los bloques de un archivo
function recorrerArchivo(bloqueInicial) {

    const bloques = [];
    let actual = bloqueInicial;

    while (actual !== -1) {

        // Detectar enlace roto
        if (!Object.hasOwn(fat, actual) || fat[actual] === null) {
            return {
                bloques: bloques,
                estado: 'Corrupto',
                error: 'Enlace roto en bloque ' + actual
            };
        }

        // Detectar bucle
        if (bloques.includes(actual)) {
            return {
                bloques: bloques,
                estado: 'Corrupto',
                error: 'Bucle detectado en bloque ' + actual
            };
        }

        bloques.push(actual);
        actual = fat[actual];
    }

    return {
        bloques: bloques,
        estado: 'Integro',
        error: null
    };
}

// GET /archivos
router.get('/', (req, res) => {

    const resultado = archivos.map(archivo => ({
        ...archivo,
        ...recorrerArchivo(archivo.bloqueInicial)
    }));

    res.json({
        totalBloques: Object.keys(fat).length,
        tablaFAT: fat,
        archivos: resultado
    });
});

// POST /archivos/corromper
router.post('/corromper', (req, res) => {

    const { tipo } = req.body;

    if (tipo === 'enlace') {

        fat[4] = 99;

    } else if (tipo === 'bucle') {

        fat[4] = 7;
        fat[7] = 1;

    } else {

        return res.status(400).json({
            mensaje: 'Tipo de corrupcion no valido'
        });
    }

    res.json({
        mensaje: 'Corrupcion simulada correctamente',
        tipo: tipo
    });
});

// POST /archivos/restaurar
router.post('/restaurar', (req, res) => {

    fat[4] = 7;
    fat[7] = -1;

    res.json({
        mensaje: 'Sistema de archivos restaurado'
    });
});

// Funcion para integrar con el modulo de alertas
function obtenerAlertasArchivos() {

    return archivos
        .map(archivo => ({
            nombre: archivo.nombre,
            ...recorrerArchivo(archivo.bloqueInicial)
        }))
        .filter(archivo => archivo.estado === 'Corrupto')
        .map(archivo => ({
            tipo: 'Corrupcion de archivo',
            archivo: archivo.nombre,
            mensaje: archivo.error
        }));
}

module.exports = {
    router,
    obtenerAlertasArchivos
};
