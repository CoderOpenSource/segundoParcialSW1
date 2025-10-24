const socketHandler = require('../sockets/socketHandler');

// 🔐 Usuarios globales conectados (socketId → username)
const usuariosConectados = {}; // ej: { 'abc123': 'Samuel' }

module.exports = function(io) {
    io.on('connection', (socket) => {
        console.log('🟢 Usuario conectado:', socket.id);

        // 🧠 Recibir nombre del usuario desde el frontend
        socket.on("usuario:identificarse", ({ username }) => {
            usuariosConectados[socket.id] = username;
            console.log(`👤 Usuario identificado: ${username} (${socket.id})`);
        });

        // 🧹 Limpiar al desconectarse
        socket.on("disconnect", () => {
            console.log(`❌ Usuario desconectado: ${socket.id}`);
            delete usuariosConectados[socket.id];
        });

        // 🔁 Pasar socket + io + usuarios al manejador
        socketHandler(socket, io, usuariosConectados);
    });
};
