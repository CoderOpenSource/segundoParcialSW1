const pizarraSockets = require('./pizarraSockets');

module.exports = function(socket, io, usuariosConectados) {
    // 🔁 Pásalo también a los módulos hijos
    pizarraSockets(socket, io, usuariosConectados);
};
