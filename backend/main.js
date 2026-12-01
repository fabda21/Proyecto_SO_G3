const express = require('express');
const path = require('path');
const { router } = require('./routes/procesos');

const app = express();
const puerto = Number(process.env.PORT || 8080);

app.use(express.json());
app.use(router);

// Aqui se conectaran los modulos de los otros integrantes.
// Respuesta temporal: estos endpoints aun no estan implementados.
app.get(['/memoria', '/archivos', '/alertas'], (req, res) => {
    res.status(501).json(null);
});

// Mostrar el frontend existente
app.use(express.static(path.join(__dirname, '../frontend')));

app.use((req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
});

// Manejar errores de JSON
app.use((error, req, res, next) => {
    res.status(error.status || 500).json({ error: error.message });
});

app.listen(puerto, '0.0.0.0', () => {
    console.log(`Servidor iniciado en http://localhost:${puerto}`);
});
