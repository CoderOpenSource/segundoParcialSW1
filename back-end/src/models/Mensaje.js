const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Usuario = require('./Usuario');
const Sala = require('./Sala');

const Mensaje = sequelize.define('Mensaje', {
    contenido: {
        type: DataTypes.TEXT,
        allowNull: false,
    },
    leido: {
        type: DataTypes.BOOLEAN,
        defaultValue: false, // por defecto el mensaje no está leído
    }
}, {
    tableName: 'mensajes',
    timestamps: true,
});

// Relaciones
Mensaje.belongsTo(Usuario, { foreignKey: 'usuarioId' });
Mensaje.belongsTo(Sala, { foreignKey: 'salaId' });

module.exports = Mensaje;
