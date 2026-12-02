
const express = require('express');
const path = require('path');

const archivos = require('./routes/archivos');
const procesos = require('./routes/procesos');
const memoria = require('./routes/memoria');
const alertas = require('./routes/alertas');

const app = express();
const PORT = 3000;

app.use(express.json());

// Estado del servidor
app.get('/api', (req, res) => {
    res.json({
        proyecto: 'SentinelOS',
        estado: 'Servidor funcionando',
        sistema: process.platform
    });
});

// Modulos del sistema
app.use('/archivos', archivos.router);
app.use(procesos.router);
app.use(memoria.router);
app.use(alertas.router);

// Cargar el frontend
app.use(express.static(
    path.join(__dirname, '../frontend')
));

// Ruta no encontrada
app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejo de errores
app.use((error, req, res, next) => {
    res.status(error.status || 500).json({
        error: error.message
    });
});

// Iniciar servidor
app.listen(PORT, '127.0.0.1', () => {
    console.log('Servidor SentinelOS iniciado');
    console.log('Puerto: 3000');
});
