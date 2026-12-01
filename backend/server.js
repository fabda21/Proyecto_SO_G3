
const express = require('express');
const path = require('path');
const archivos = require('./routes/archivos');
const procesos = require('./routes/procesos');

const app = express();
const PORT = 3000;

app.use(express.json());

// Estado del servidor
app.get('/api', (req, res) => {
    res.json({
        proyecto: 'SentinelOS',
        estado: 'Servidor funcionando',
        sistema: 'Linux'
    });
});

// Modulo de sistema de archivos
app.use('/archivos', archivos.router);

// Modulo de procesos y planificacion
app.use(procesos.router);

// Aqui se conectaran los modulos de memoria y alertas (Integrante 3)

// Carpeta del frontend
app.use(express.static(
    path.join(__dirname, '../frontend')
));

// Ruta que no existe
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejar errores (por ejemplo, un JSON mal escrito)
app.use((error, req, res, next) => {
    res.status(error.status || 500).json({ error: error.message });
});

// Iniciar servidor
app.listen(PORT, '127.0.0.1', () => {
    console.log('Servidor SentinelOS iniciado');
    console.log('Puerto: 3000');
});
