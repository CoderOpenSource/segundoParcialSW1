const jwt = require("jsonwebtoken");
const { Usuario } = require("../models");

const verificarToken = async (req, res, next) => {
    const token = req.headers["authorization"];

    if (!token) {
        return res.status(401).json({ mensaje: "Token no proporcionado" });
    }

    try {
        const tokenSinBearer = token.replace("Bearer ", "");
        const decoded = jwt.verify(tokenSinBearer, process.env.JWT_SECRET);

        // 🔎 Buscamos el usuario en la base de datos para asegurar que exista
        const usuario = await Usuario.findByPk(decoded.id);

        if (!usuario) {
            return res.status(404).json({ mensaje: "Usuario no encontrado" });
        }

        req.usuario = usuario; // así tienes acceso completo (nombre, email, etc.)
        next();
    } catch (err) {
        return res.status(401).json({ mensaje: "Token inválido o expirado" });
    }
};

module.exports = verificarToken;
