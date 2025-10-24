require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const sequelize = require('./config/database');

const expressLoader = require('./loaders/express');
const socketLoader = require('./loaders/sockets'); // 👈 esto lo delega a otro archivo

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*',
        methods: ['GET', 'POST']
    }
});

// 🧱 Cargar middlewares y rutas
expressLoader(app);

// 🔌 Inicializar sockets
socketLoader(io); // 👈 delega a sockets.js

// 🛢️ Conectar a base de datos y arrancar servidor
const PORT = process.env.PORT || 3000;

sequelize.authenticate()
    .then(() => {
        console.log('✅ Conectado correctamente a PostgreSQL');
        return sequelize.sync({ alter: true });
    })
    .then(() => {
        console.log('📦 Modelos sincronizados');
        server.listen(PORT, () => {
            console.log(`🚀 Servidor corriendo en http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('❌ Error al conectar a la DB:', err);
    });
