const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ProyectoColaborador = sequelize.define('ProyectoColaborador', {
    proyectoId: {
        type: DataTypes.INTEGER,
        allowNull: false
    },
    usuarioId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: 'proyectos_colaboradores',
    timestamps: false
});

module.exports = ProyectoColaborador;
