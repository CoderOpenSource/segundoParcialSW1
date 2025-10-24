const express = require('express');
const path = require('path');
const cors = require('cors'); // 👈 importa cors
const routes = require('../routes/index.routes');

module.exports = function expressLoader(app) {
    app.use(cors()); // 👈 permite todas las solicitudes (para desarrollo)
    app.use(express.json());
    app.use('/api', routes);
    app.use(express.static(path.join(__dirname, '../../public')));

    app.get('/', (req, res) => {
        res.send('🚀 Backend corriendo correctamente');
    });
};
