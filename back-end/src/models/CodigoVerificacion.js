// models/CodigoVerificacion.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CodigoVerificacion = sequelize.define('CodigoVerificacion', {
    correo: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { isEmail: true }
    },
    codigo: {
        type: DataTypes.STRING(4),
        allowNull: false
    },
    expiracion: {
        type: DataTypes.DATE,
        allowNull: false
    },
    verificado: {
        type: DataTypes.BOOLEAN,
        defaultValue: false
    }
}, {
    tableName: 'codigos_verificacion',
    timestamps: true
});

module.exports = CodigoVerificacion;
