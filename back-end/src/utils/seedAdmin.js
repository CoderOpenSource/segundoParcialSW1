// utils/seedAdmin.js
const bcrypt = require("bcrypt");
const Usuario = require("../models/Usuario");
const Rol = require("../models/Rol");

const seedAdmin = async () => {
    try {
        // Verificamos si ya existe un admin
        const existe = await Usuario.findOne({ where: { nombre: "admin" } });

        if (existe) {
            console.log("⚠️ Usuario administrador ya existe.");
            return;
        }

        // Buscar el rol admin (asumimos que ya está creado)
        const rolAdmin = await Rol.findOne({ where: { nombre: "admin" } });

        if (!rolAdmin) {
            console.error("❌ Rol 'admin' no existe. Asegúrate de ejecutar seedRoles primero.");
            return;
        }

        // Crear contraseña hasheada
        const passwordHashed = await bcrypt.hash("admin123", 10);

        // Crear usuario
        await Usuario.create({
            nombre: "admin",
            password: passwordHashed,
            correo: "admin@pizarrapro.com",
            fotoPerfil: "/avatars/hacker.png", // opcional
            rolId: rolAdmin.id, // 👈 si tienes FK de rol
        });

        console.log("✅ Usuario administrador creado.");
    } catch (err) {
        console.error("❌ Error al crear usuario administrador:", err.message);
    }
};

module.exports = seedAdmin;
