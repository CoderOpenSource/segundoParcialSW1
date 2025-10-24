const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const ArchivoPizarra = sequelize.define('ArchivoPizarra', {
    contenido: {
        type: DataTypes.JSON,
        allowNull: false,
        defaultValue: {}
    },
    proyectoId: {
        type: DataTypes.INTEGER,
        allowNull: false
    }
}, {
    tableName: 'archivos_pizarras',
    timestamps: true
});

module.exports = ArchivoPizarra;
