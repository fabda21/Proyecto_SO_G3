
const express = require('express');
const path = require('path');
const archivos = require('./routes/archivos');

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

// Carpeta del frontend
app.use(express.static(
    path.join(__dirname, '../frontend')
));

// Iniciar servidor
app.listen(PORT, '127.0.0.1', () => {
    console.log('Servidor SentinelOS iniciado');
    console.log('Puerto: 3000');
    console.log('Ruta GET /archivos habilitada');
});
