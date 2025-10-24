const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Sala = sequelize.define('Sala', {
    nombre: {
        type: DataTypes.STRING,
        allowNull: true, // puede ser nulo en chats 1 a 1
    },
    esGrupal: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
    }
}, {
    tableName: 'salas',
    timestamps: true,
});

module.exports = Sala;
