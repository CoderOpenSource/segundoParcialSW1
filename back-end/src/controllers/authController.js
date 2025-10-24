const { CodigoVerificacion, Usuario, Rol } = require('../models');
const enviarCodigo = require('../utils/SendCode');
const generarCodigo = require('../utils/generarCodigo');
const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
/**
 * Controlador para generar y enviar código de verificación.
 * @route POST /api/solicitar-codigo
 * @body { correo: string }
 */
const solicitarCodigo = async (req, res) => {
    const { correo } = req.body;

    if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
        return res.status(400).json({ mensaje: "El correo es obligatorio y debe ser válido." });
    }

    try {
        // 📛 Verificar si el correo ya está registrado
        const usuarioExistente = await Usuario.findOne({ where: { correo } });
        if (usuarioExistente) {
            return res.status(409).json({ mensaje: "Este correo ya está registrado." }); // 409 = conflicto
        }

        // 🔢 Generar nuevo código
        const codigo = generarCodigo();

        // 🧹 Eliminar códigos anteriores no verificados
        await CodigoVerificacion.destroy({
            where: {
                correo,
                verificado: false,
            },
        });

        // 💾 Guardar nuevo código
        await CodigoVerificacion.create({
            correo,
            codigo,
            expiracion: new Date(Date.now() + 10 * 60 * 1000),
            verificado: false,
        });

        // 📧 Enviar por correo
        const enviado = await enviarCodigo(correo, codigo);
        if (!enviado) {
            return res.status(500).json({ mensaje: "No se pudo enviar el código." });
        }

        return res.json({ mensaje: "✅ Código enviado correctamente." });
    } catch (err) {
        console.error("❌ Error en solicitarCodigo:", err.message);
        return res.status(500).json({ mensaje: "Error interno del servidor." });
    }
};

/**
 * Controlador para verificar código de verificación.
 * @route POST /api/verificar-codigo
 */
const verificarCodigo = async (req, res) => {
    const { correo, codigo } = req.body;

    if (!correo || !codigo) {
        return res.status(400).json({ mensaje: "Correo y código son obligatorios." });
    }

    try {
        const registro = await CodigoVerificacion.findOne({ where: { correo, codigo } });

        if (!registro) {
            return res.status(400).json({ mensaje: "Código incorrecto o inexistente." });
        }

        if (registro.verificado) {
            return res.status(400).json({ mensaje: "Este código ya fue verificado." });
        }

        if (new Date() > registro.expiracion) {
            return res.status(400).json({ mensaje: "El código ha expirado." });
        }

        registro.verificado = true;
        await registro.save();

        return res.json({ mensaje: "✅ Código verificado correctamente." });
    } catch (err) {
        console.error("❌ Error al verificar código:", err.message);
        return res.status(500).json({ mensaje: "Error interno del servidor." });
    }
};

/**
 * Verifica si un nombre de usuario ya está registrado.
 * @route GET /api/verificar-nombre?nombre=...
 */
const verificarNombre = async (req, res) => {
    const { nombre } = req.query;

    if (!nombre || typeof nombre !== "string") {
        return res.status(400).json({ disponible: false, mensaje: "Nombre inválido." });
    }

    try {
        const existe = await Usuario.findOne({ where: { nombre } });

        if (existe) {
            return res.json({ disponible: false }); // ❌ ya está tomado
        } else {
            return res.json({ disponible: true }); // ✅ libre
        }
    } catch (err) {
        console.error("❌ Error al verificar nombre:", err.message);
        return res.status(500).json({ disponible: false, mensaje: "Error del servidor." });
    }

};


/**
 * Controlador para iniciar sesión y generar un token.
 * @route POST /api/login
 * @body { correo: string, password: string }
 */
const login = async (req, res) => {
    const { correo, password } = req.body;

    if (!correo || !password) {
        return res.status(400).json({ mensaje: "Correo y contraseña son obligatorios." });
    }

    try {
        console.log("📬 Valor de correo recibido en login:", correo);

        const usuario = await Usuario.findOne({
            where: { correo },
            include: { model: Rol, attributes: ['nombre'] } // 👈 incluir nombre del rol
        });
        console.log("📬 Valor de correo recibido en login:", correo);


        if (!usuario) {
            return res.status(401).json({ mensaje: "Correo no registrado." });
        }

        const coincide = await bcrypt.compare(password, usuario.password);

        if (!coincide) {
            return res.status(401).json({ mensaje: "Contraseña incorrecta." });
        }

        // ✅ Generar el token
        const token = jwt.sign(
            {
                id: usuario.id,
                nombre: usuario.nombre,
                correo: usuario.correo,
                rol: usuario.Rol.nombre, // 👈 incluir nombre del rol
            },
            process.env.JWT_SECRET,
            { expiresIn: "3h" }
        );

        return res.json({
            mensaje: "Inicio de sesión exitoso.",
            token,
            usuario: {
                id: usuario.id,
                nombre: usuario.nombre,
                correo: usuario.correo,
                fotoPerfil: usuario.fotoPerfil,
                rolId: usuario.rolId,
                rolNombre: usuario.Rol.nombre, // 👈 lo puedes usar en el frontend
            }
        });
    } catch (err) {
        console.error("❌ Error en login:", err.message);
        console.error("🔍 STACK TRACE:", err.stack);
        return res.status(500).json({ mensaje: "Error del servidor." });
    }
};



module.exports = {
    solicitarCodigo,
    verificarCodigo,
    verificarNombre,
    login
};
