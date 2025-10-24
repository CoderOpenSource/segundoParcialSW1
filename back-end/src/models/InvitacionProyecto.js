// models/InvitacionProyecto.js
const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const InvitacionProyecto = sequelize.define('InvitacionProyecto', {
    token: {
        type: DataTypes.STRING,
        allowNull: false,
        comment: "Token único para identificar la invitación"
    },

    proyectoId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
            model: 'proyectos',
            key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
    },
    expiracion: {
        type: DataTypes.DATE,
        allowNull: true,
        comment: "Fecha de expiración del enlace"
    },
    usado: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: "Marca si ya fue utilizada"
    },
    usosRestantes: {
        type: DataTypes.INTEGER,
        allowNull: true,
        defaultValue: 1,
        comment: "Cuántos usuarios pueden usar esta invitación"
    },
    correo: {
        type: DataTypes.STRING,
        allowNull: true,
        comment: "Correo del destinatario de la invitación"
    }


}, {
    tableName: 'invitaciones_proyecto',
    timestamps: true
});

module.exports = InvitacionProyecto;
