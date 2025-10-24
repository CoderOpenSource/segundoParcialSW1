module.exports = (socket, io, usuariosConectados) => {
    socket.on("pizarra:bloquear", ({ uuidProyecto, index }) => {
        const username = usuariosConectados[socket.id] || "Desconocido";
        console.log(`🔒 ${username} (${socket.id}) bloqueó el objeto ${index} en la sala ${uuidProyecto}`);
        io.to(uuidProyecto).emit("pizarra:bloqueado", {
            index,
            socketId: socket.id,
            username,
        });
    });

    socket.on("pizarra:liberar", ({ uuidProyecto, index }) => {
        const username = usuariosConectados[socket.id] || "Desconocido";
        console.log(`✅ ${username} (${socket.id}) liberó el objeto ${index} en la sala ${uuidProyecto}`);
        io.to(uuidProyecto).emit("pizarra:liberado", { index });
    });

    socket.on("pizarra:unirse", (uuidProyecto) => {
        socket.join(uuidProyecto);
        const username = usuariosConectados[socket.id] || "Desconocido";
        console.log(`👥 ${username} (${socket.id}) se unió a la sala ${uuidProyecto}`);
    });

    socket.on("pizarra:salir", (uuidProyecto) => {
        socket.leave(uuidProyecto);
        const username = usuariosConectados[socket.id] || "Desconocido";
        console.log(`👋 ${username} (${socket.id}) salió de la sala ${uuidProyecto}`);
    });

    socket.on("pizarra:actualizar", ({ uuidProyecto, objeto }) => {
        const username = usuariosConectados[socket.id] || "Desconocido";
        console.log(`📤 ${username} (${socket.id}) actualizó el objeto ${objeto.index} en la sala ${uuidProyecto}`);
        socket.to(uuidProyecto).emit("pizarra:recibir", objeto);
    });
};
