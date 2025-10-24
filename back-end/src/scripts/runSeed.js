// scripts/seed.js
const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "..", "..", ".env") }); // 👈 apunta al .env real

const { sequelize } = require("../models");
const seedRoles = require("../utils/seedRoles");
const seedAdmin = require("../utils/seedAdmin");

(async () => {
    try {
        console.log("🌱 Iniciando seeders...");
        // Debug rápido:
        console.log("ENV check → DB_HOST:", process.env.DB_HOST, "DB_USER:", process.env.DB_USER, "DB_PASSWORD typeof:", typeof process.env.DB_PASSWORD);

        await sequelize.authenticate();
        console.log("✅ Conexión con la base de datos establecida.");

        await seedRoles();
        await seedAdmin();

        console.log("🎉 Seeders ejecutados correctamente.");
    } catch (err) {
        console.error("❌ Error al ejecutar seeders:", err);
    } finally {
        await sequelize.close();
        console.log("🔌 Conexión cerrada.");
    }
})();
