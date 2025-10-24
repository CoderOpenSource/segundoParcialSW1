// utils/seedRoles.js
const Rol = require("../models/Rol");

const seedRoles = async () => {
    const roles = [
        { nombre: "admin", descripcion: "Administrador del sistema" },
        { nombre: "usuario", descripcion: "Usuario estándar" },
        { nombre: "moderador", descripcion: "Modera pizarras y contenido" },
    ];

    for (const rol of roles) {
        await Rol.findOrCreate({
            where: { nombre: rol.nombre },
            defaults: rol,
        });
    }

    console.log("✅ Roles creados/verificados.");
};

module.exports = seedRoles;
