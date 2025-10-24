const { Op } = require("sequelize");

const { Usuario, Proyecto, ProyectoColaborador } = require("../models");
/**
 * Crea un usuario después de verificar código.
 * @route POST /api/crear-usuario
 */
const crearUsuario = async (req, res) => {
    const { nombre, correo, password, fotoPerfil } = req.body;

    if (!nombre || !correo || !password) {
        return res.status(400).json({ mensaje: "Todos los campos son obligatorios." });
    }

    try {
        // Verificar que el correo esté verificado antes de crear (opcional)
        const existe = await Usuario.findOne({ where: { correo } });
        if (existe) {
            return res.status(409).json({ mensaje: "El usuario ya existe." });
        }

        const nuevo = await Usuario.create({
            nombre,
            correo,
            password,
            fotoPerfil,
            estado: "activo",
            rolId: 2 // 👈 Aquí asignás el rol de usuario
        });


        return res.status(201).json({ mensaje: "✅ Usuario creado", usuario: nuevo });
    } catch (err) {
        console.error("❌ Error al crear usuario:", err.message);
        return res.status(500).json({ mensaje: "Error interno del servidor." });
    }
};

/**
 * Obtiene info de un usuario
 * @route GET /api/usuarios/:id
 */
const obtenerUsuario = async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.params.id, {
            attributes: ["id", "nombre", "correo", "fotoPerfil", "rolId"]
        });

        if (!usuario) {
            return res.status(404).json({ mensaje: "Usuario no encontrado." });
        }

        res.json({ usuario }); // 👈 lo importante es devolverlo así
    } catch (err) {
        console.error("❌ Error en obtenerUsuario:", err);
        res.status(500).json({ mensaje: "Error al buscar usuario." });
    }
};


/**
 * Actualiza datos del usuario
 * @route PUT /api/usuarios/:id
 */
const editarUsuario = async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.params.id);
        if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado." });

        await usuario.update(req.body);
        return res.json({ mensaje: "✅ Usuario actualizado", usuario });
    } catch (err) {
        return res.status(500).json({ mensaje: "Error al actualizar usuario." });
    }
};

/**
 * Elimina un usuario
 * @route DELETE /api/usuarios/:id
 */
const eliminarUsuario = async (req, res) => {
    try {
        const usuario = await Usuario.findByPk(req.params.id);
        if (!usuario) return res.status(404).json({ mensaje: "Usuario no encontrado." });

        await usuario.destroy();
        return res.json({ mensaje: "✅ Usuario eliminado" });
    } catch (err) {
        return res.status(500).json({ mensaje: "Error al eliminar usuario." });
    }
};

/**
 * Busca usuarios por nombre de forma parcial.
 * @route GET /api/buscar-usuario?nombre=...
 */

const buscarUsuario = async (req, res) => {
    console.log("✅ Entró al controlador buscarUsuario correctamente");
    console.log("🟨 Query recibida:", req.query);

    const { nombre, proyectoUuid } = req.query;
    const usuarioActualId = req.usuario.id;

    if (!nombre || typeof nombre !== 'string' || !proyectoUuid) {
        return res.status(400).json({ mensaje: "Nombre y uuid del proyecto son requeridos." });
    }

    try {
        // 1. Obtener proyecto por uuid (para acceder a su id interno)
        const proyecto = await Proyecto.findOne({
            where: { uuid: proyectoUuid },
            attributes: ["id", "usuarioId"]
        });

        if (!proyecto) {
            return res.status(404).json({ mensaje: "Proyecto no encontrado." });
        }

        // 2. Obtener IDs de colaboradores actuales
        const colaboradores = await ProyectoColaborador.findAll({
            where: { proyectoId: proyecto.id },
            attributes: ["usuarioId"]
        });

        // Convertir a lista de ids
        const idsColaboradores = colaboradores.map(c => c.usuarioId);

        // Agregar también el id del creador (usuarioId del proyecto)
        idsColaboradores.push(proyecto.usuarioId);

        // 3. Buscar usuarios que no sean el actual NI colaboradores
        // 3. Buscar usuarios que no sean el actual NI colaboradores Y que sean CLIENTES
        const usuarios = await Usuario.findAll({
            where: {
                nombre: {
                    [Op.iLike]: `%${nombre}%`
                },
                id: {
                    [Op.notIn]: [...idsColaboradores, usuarioActualId]
                },
                rolId: 2 // 👈 Solo clientes
            },
            attributes: ["id", "nombre", "fotoPerfil"],
            limit: 5
        });


        return res.status(200).json({ usuarios });

    } catch (err) {
        console.error("❌ Error al buscar usuarios:", err);
        return res.status(500).json({ mensaje: "Error al buscar usuarios.", error: err.message });
    }
};






module.exports = {
    crearUsuario,
    obtenerUsuario,
    editarUsuario,
    eliminarUsuario,
    buscarUsuario
};
