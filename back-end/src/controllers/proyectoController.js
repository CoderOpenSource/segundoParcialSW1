const { Proyecto, ArchivoPizarra, Usuario, InvitacionProyecto } = require("../models");
const { randomBytes } = require("crypto");
const enviarInvitacion = require("../utils/enviarInvitacion"); // Asegurate de que exista
const ProyectoColaborador = require("../models/ProyectoColaborador");
const { Op } = require("sequelize");

const axios = require("axios");
const fs = require("fs");
const FormData = require("form-data");
// ✅ Crear nuevo proyecto
// ✅ Crear nuevo proyecto (inicializa pizarra en formato UML)
const crearProyecto = async (req, res) => {
    const t = await Proyecto.sequelize.transaction();
    try {
        const { nombre, descripcion } = req.body;
        const usuarioId = req.usuario.id;

        if (!nombre || !descripcion) {
            await t.rollback();
            return res.status(400).json({ mensaje: "Nombre y descripción son obligatorios" });
        }

        const nuevoProyecto = await Proyecto.create(
            { nombre, descripcion, usuarioId, fechaCreacion: new Date() },
            { transaction: t }
        );

        // 👇 Contenido UML inicial (React Flow friendly)
        const UML_INICIAL = {
            uml: {
                nodes: [],         // ← nodos vacíos
                edges: [],         // ← aristas vacías
                meta: {
                    version: 0,      // ← control optimista de versiones
                    savedAt: null,   // ← aún no guardado
                    savedBy: null
                }
            },
            ui: {
                viewport: { x: 0, y: 0, zoom: 1 }, // opcional, útil para restaurar vista
                gridSize: 16
            }
        };

        await ArchivoPizarra.create(
            { contenido: JSON.stringify(UML_INICIAL), proyectoId: nuevoProyecto.id },
            { transaction: t }
        );

        await t.commit();
        return res.status(201).json({
            mensaje: "Proyecto creado exitosamente",
            proyecto: {
                uuid: nuevoProyecto.uuid,
                nombre: nuevoProyecto.nombre,
                descripcion: nuevoProyecto.descripcion,
                fechaCreacion: nuevoProyecto.fechaCreacion
            }
        });
    } catch (error) {
        console.error("Error al crear proyecto:", error);
        await t.rollback();
        return res.status(500).json({ mensaje: "Error interno al crear el proyecto" });
    }
};

// ✅ Eliminar un proyecto (solo el creador puede eliminarlo)
const eliminarProyecto = async (req, res) => {
    const t = await Proyecto.sequelize.transaction();
    try {
        const { uuid } = req.params;
        const usuarioId = req.usuario.id;

        // 1) Verificar que el proyecto exista y pertenezca al solicitante
        const proyecto = await Proyecto.findOne({ where: { uuid, usuarioId } });
        if (!proyecto) {
            await t.rollback();
            return res.status(404).json({ mensaje: "Proyecto no encontrado o no autorizado" });
        }

        // 2) Borrar relaciones/recursos asociados
        await ProyectoColaborador.destroy({
            where: { proyectoId: proyecto.id },
            transaction: t,
        });

        await InvitacionProyecto.destroy({
            where: { proyectoId: proyecto.id },
            transaction: t,
        });

        await ArchivoPizarra.destroy({
            where: { proyectoId: proyecto.id },
            transaction: t,
        });

        // 3) Borrar el proyecto
        await proyecto.destroy({ transaction: t });

        await t.commit();
        return res.json({
            mensaje: "Proyecto eliminado correctamente",
            proyecto: { uuid },
        });
    } catch (error) {
        console.error("❌ Error al eliminar proyecto:", error);
        await t.rollback();
        return res.status(500).json({ mensaje: "Error al eliminar el proyecto" });
    }
};
// ✅ Obtener todos los proyectos de un usuario autenticado (creados por él)
const obtenerProyectosUsuario = async (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const { limit } = req.query; // opcional: ?limit=3

        const proyectos = await Proyecto.findAll({
            where: { usuarioId },
            attributes: [
                "uuid",
                "nombre",
                "descripcion",
                "fechaCreacion",
                "usuarioId",
                "updatedAt", // 👈 incluir
                "createdAt", // 👈 incluir
            ],
            include: [
                {
                    model: Usuario,
                    as: "colaboradores",
                    attributes: ["id"], // solo para contar
                },
            ],
            order: [["updatedAt", "DESC"]], // 👈 ordenar por última actualización
            ...(limit ? { limit: Number(limit) } : {}),
        });

        const respuesta = proyectos.map((p) => ({
            uuid: p.uuid,
            nombre: p.nombre,
            descripcion: p.descripcion,
            fechaCreacion: p.fechaCreacion,
            usuarioId: p.usuarioId,
            colaboradores: p.colaboradores.length + 1, // +1 por el creador
            updatedAt: p.updatedAt, // 👈 exponer al front
            createdAt: p.createdAt, // 👈 exponer al front
        }));

        res.json({ proyectos: respuesta });
    } catch (error) {
        console.error("Error al obtener proyectos:", error);
        res.status(500).json({ mensaje: "Error al obtener los proyectos" });
    }
};


// ✅ Obtener todos los proyectos donde el usuario es colaborador (no creador)
const obtenerProyectosComoColaborador = async (req, res) => {
    try {
        const usuarioId = req.usuario.id;
        const { limit } = req.query; // opcional: ?limit=3

        const proyectos = await Proyecto.findAll({
            attributes: [
                "uuid",
                "nombre",
                "descripcion",
                "fechaCreacion",
                "updatedAt", // 👈 incluir timestamps
                "createdAt",
            ],
            where: {
                usuarioId: { [Op.ne]: usuarioId }, // ⛔ excluye los que él creó
            },
            include: [
                {
                    // 👇 Un solo include a colaboradores
                    // Filtramos que el usuario actual sea colaborador usando through.where,
                    // pero seguimos trayendo TODOS los colaboradores del proyecto.
                    model: Usuario,
                    as: "colaboradores",
                    attributes: ["id"],
                    through: {
                        attributes: [],
                        where: { usuarioId }, // ✅ asegura que el usuario participe en el proyecto
                    },
                    required: true, // convierte el join en INNER JOIN
                },
                {
                    model: Usuario,
                    as: "creador",
                    attributes: ["id", "nombre", "correo"],
                },
            ],
            order: [["updatedAt", "DESC"]], // 👈 últimos actualizados
            ...(limit ? { limit: Number(limit) } : {}),
        });

        const respuesta = proyectos.map((p) => ({
            uuid: p.uuid,
            nombre: p.nombre,
            descripcion: p.descripcion,
            fechaCreacion: p.fechaCreacion,
            colaboradores: (p.colaboradores?.length ?? 0) + 1, // +1 por el dueño
            creador: p.creador
                ? {
                    id: p.creador.id,
                    nombre: p.creador.nombre,
                    correo: p.creador.correo,
                }
                : null,
            updatedAt: p.updatedAt, // 👈 exponer al front
            createdAt: p.createdAt, // 👈 exponer al front
        }));

        res.json({ proyectos: respuesta });
    } catch (error) {
        console.error("❌ Error al obtener proyectos como colaborador:", error);
        res.status(500).json({ mensaje: "Error al obtener los proyectos como colaborador" });
    }
};


// ✅ Obtener un proyecto por UUID (incluyendo timestamps)
const obtenerProyectoPorUUID = async (req, res) => {
    try {
        const { uuid } = req.params;
        const usuarioId = req.usuario.id;

        const proyecto = await Proyecto.findOne({
            where: { uuid },
            attributes: [
                "uuid",
                "nombre",
                "descripcion",
                "fechaCreacion",
                "usuarioId",
                "updatedAt", // 👈 incluir
                "createdAt", // 👈 incluir
            ],
            include: [
                {
                    model: Usuario,
                    as: "colaboradores",
                    attributes: ["id", "nombre", "correo", "fotoPerfil"],
                },
                {
                    model: ArchivoPizarra,
                    attributes: ["contenido"], // puedes añadir "updatedAt" si lo necesitas
                },
            ],
        });

        if (!proyecto) {
            return res.status(404).json({ mensaje: "Proyecto no encontrado" });
        }

        const esCreador = proyecto.usuarioId === usuarioId;
        const esColaborador = proyecto.colaboradores.some((colab) => colab.id === usuarioId);

        if (!esCreador && !esColaborador) {
            return res.status(403).json({ mensaje: "No tienes acceso a este proyecto" });
        }

        res.json({
            proyecto: {
                uuid: proyecto.uuid,
                nombre: proyecto.nombre,
                descripcion: proyecto.descripcion,
                fechaCreacion: proyecto.fechaCreacion,
                usuarioId: proyecto.usuarioId,
                updatedAt: proyecto.updatedAt,   // 👈 exponer al front
                createdAt: proyecto.createdAt,   // 👈 exponer al front
                colaboradores: proyecto.colaboradores,
                contenidoPizarra: JSON.parse(proyecto.ArchivoPizarra?.contenido || '{"objetos": []}'),
            },
        });
    } catch (error) {
        console.error("❌ Error al obtener proyecto:", error);
        res.status(500).json({ mensaje: "Error al obtener el proyecto" });
    }
};



// ✅ Actualizar un proyecto existente (y devolver detalle completo)
const actualizarProyecto = async (req, res) => {
    try {
        const { uuid } = req.params;
        const { nombre, descripcion } = req.body;
        const usuarioId = req.usuario.id;

        if (!nombre || !descripcion) {
            return res.status(400).json({ mensaje: "Nombre y descripción son obligatorios" });
        }

        const proyecto = await Proyecto.findOne({ where: { uuid, usuarioId } });
        if (!proyecto) {
            return res.status(404).json({ mensaje: "Proyecto no encontrado" });
        }

        // set + "touch" si no cambió nada (para reflejar actividad)
        proyecto.set({ nombre, descripcion });
        if (!proyecto.changed()) {
            proyecto.changed("updatedAt", true);
        }
        await proyecto.save();

        // 👉 Volver a traer el detalle completo con includes
        const actualizado = await Proyecto.findOne({
            where: { uuid: proyecto.uuid },
            attributes: [
                "uuid",
                "nombre",
                "descripcion",
                "fechaCreacion",
                "usuarioId",
                "createdAt",
                "updatedAt",
            ],
            include: [
                {
                    model: Usuario,
                    as: "colaboradores",
                    attributes: ["id", "nombre", "correo", "fotoPerfil"],
                },
                {
                    model: ArchivoPizarra,
                    attributes: ["contenido"],
                },
            ],
        });

        return res.json({
            mensaje: "Proyecto actualizado exitosamente",
            proyecto: {
                uuid: actualizado.uuid,
                nombre: actualizado.nombre,
                descripcion: actualizado.descripcion,
                fechaCreacion: actualizado.fechaCreacion,
                usuarioId: actualizado.usuarioId,
                createdAt: actualizado.createdAt,
                updatedAt: actualizado.updatedAt,
                colaboradores: actualizado.colaboradores,
                contenidoPizarra: JSON.parse(
                    actualizado.ArchivoPizarra?.contenido || '{"objetos": []}'
                ),
            },
        });
    } catch (error) {
        console.error("Error al actualizar proyecto:", error);
        res.status(500).json({ mensaje: "Error al actualizar el proyecto" });
    }
};


// ✅ Quitar/retirar a un colaborador de un proyecto
const eliminarColaborador = async (req, res) => {
    try {
        const { uuid } = req.params;
        let { usuarioId } = req.body; // id del colaborador a retirar
        const solicitanteId = req.usuario.id; // id del usuario logueado

        if (!usuarioId) {
            return res.status(400).json({ mensaje: "El ID del usuario a retirar es obligatorio" });
        }
        usuarioId = Number(usuarioId);

        // 1) Buscar proyecto por UUID
        const proyecto = await Proyecto.findOne({
            where: { uuid },
            attributes: ["id", "usuarioId", "uuid", "nombre"],
        });

        if (!proyecto) {
            return res.status(404).json({ mensaje: "Proyecto no encontrado" });
        }

        // 2) Proteger: no se puede retirar al creador del proyecto
        if (usuarioId === proyecto.usuarioId) {
            return res.status(400).json({ mensaje: "No puedes retirar al creador del proyecto" });
        }

        // 3) Permisos:
        //    - El creador puede retirar a cualquier colaborador
        //    - Un colaborador puede retirarse a sí mismo
        const esCreador = solicitanteId === proyecto.usuarioId;
        const esAutoRetiro = solicitanteId === usuarioId;

        if (!esCreador && !esAutoRetiro) {
            return res.status(403).json({ mensaje: "No tienes permisos para retirar a este usuario" });
        }

        // 4) Verificar que realmente sea colaborador
        const entrada = await ProyectoColaborador.findOne({
            where: { proyectoId: proyecto.id, usuarioId },
        });

        if (!entrada) {
            return res.status(404).json({ mensaje: "El usuario no es colaborador de este proyecto" });
        }

        // 5) Eliminar relación de colaboración
        await entrada.destroy();

        return res.json({
            mensaje: esAutoRetiro
                ? "Has salido del proyecto"
                : "Colaborador retirado del proyecto",
            proyecto: { uuid: proyecto.uuid, nombre: proyecto.nombre },
            colaboradorEliminado: usuarioId,
        });
    } catch (error) {
        console.error("❌ Error al retirar colaborador:", error);
        return res.status(500).json({ mensaje: "Error al retirar al colaborador" });
    }
};

const generarInvitacion = async (req, res) => {
    try {
        const { uuid } = req.params; // ⬅️ viene desde la URL
        const { usuarioId } = req.body;
        const solicitanteId = req.usuario.id;

        if (!usuarioId) {
            return res.status(400).json({ mensaje: "El ID del usuario es obligatorio" });
        }

        // Verifica si el proyecto pertenece al usuario que está invitando
        const proyecto = await Proyecto.findOne({ where: { uuid, usuarioId: solicitanteId } });
        if (!proyecto) {
            return res.status(404).json({ mensaje: "Proyecto no encontrado o no autorizado" });
        }

        // Verifica que el usuario invitado exista
        const destinatario = await Usuario.findByPk(usuarioId);
        if (!destinatario) {
            return res.status(404).json({ mensaje: "Usuario invitado no encontrado" });
        }

        // Generar token único
        let token, existe = true;
        while (existe) {
            token = randomBytes(16).toString("hex");
            existe = await InvitacionProyecto.findOne({ where: { token } });
        }

        const expiracion = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 días

        const invitacion = await InvitacionProyecto.create({
            token,
            proyectoId: proyecto.id,
            expiracion,
            usosRestantes: 1,
            correo: destinatario.correo // ⬅️ se guarda el correo
        });


        const enlace = `http://localhost:5173/invitacion/${token}`;

        const enviado = await enviarInvitacion(destinatario.correo, proyecto.nombre, enlace);
        if (!enviado) {
            return res.status(500).json({ mensaje: "Error al enviar la invitación" });
        }

        res.status(201).json({
            mensaje: "Invitación generada y enviada con éxito",
            enlace,
            invitado: destinatario.nombre
        });

    } catch (error) {
        console.error("❌ Error al generar invitación:", error);
        res.status(500).json({ mensaje: "Error al generar invitación" });
    }
};
const verificarInvitacion = async (req, res) => {
    try {
        const { token } = req.params;

        const invitacion = await InvitacionProyecto.findOne({
            where: { token },
            include: [
                {
                    model: Proyecto,
                    as: "proyecto",
                    attributes: ["uuid", "nombre", "descripcion", "fechaCreacion"],
                    include: [
                        {
                            model: Usuario,
                            as: "creador",
                            attributes: ["id", "nombre", "correo", "fotoPerfil"]
                        }
                    ]
                }
            ]
        });

        if (!invitacion) {
            return res.status(404).json({ mensaje: "Invitación no encontrada" });
        }

        if (invitacion.expiracion < new Date()) {
            return res.status(410).json({ mensaje: "La invitación ha expirado" });
        }

        if (invitacion.usosRestantes <= 0) {
            return res.status(410).json({ mensaje: "La invitación ya fue usada" });
        }

        const proyecto = invitacion.proyecto;
        const creador = proyecto.creador;

        res.json({
            mensaje: "Invitación válida",
            proyecto: {
                uuid: proyecto.uuid,
                nombre: proyecto.nombre,
                descripcion: proyecto.descripcion,
                fechaCreacion: proyecto.fechaCreacion
            },
            creador: {
                id: creador.id,
                nombre: creador.nombre,
                correo: creador.correo,
                fotoPerfil: creador.fotoPerfil
            }
        });
    } catch (error) {
        console.error("❌ Error al verificar invitación:", error);
        res.status(500).json({ mensaje: "Error al verificar la invitación" });
    }
};


const aceptarInvitacion = async (req, res) => {
    try {
        const { token } = req.params;

        const invitacion = await InvitacionProyecto.findOne({
            where: { token },
            include: [
                {
                    model: Proyecto,
                    as: "proyecto",
                    attributes: ["id", "uuid", "nombre"]
                }
            ]
        });

        if (!invitacion) {
            return res.status(404).json({ mensaje: "Invitación no encontrada" });
        }

        if (invitacion.expiracion < new Date()) {
            return res.status(410).json({ mensaje: "La invitación ha expirado" });
        }

        const { correo } = invitacion;
        const proyecto = invitacion.proyecto;

        // 🧠 Buscar el usuario por correo
        const usuario = await Usuario.findOne({ where: { correo } });
        if (!usuario) {
            return res.status(404).json({ mensaje: "No se encontró un usuario con el correo de la invitación" });
        }

        // Verificar si ya es colaborador
        const yaColabora = await ProyectoColaborador.findOne({
            where: {
                usuarioId: usuario.id,
                proyectoId: proyecto.id
            }
        });

        if (yaColabora) {
            await invitacion.destroy(); // Eliminamos invitación
            return res.status(200).json({
                mensaje: "Ya eres colaborador de este proyecto",
                proyecto: {
                    uuid: proyecto.uuid,
                    nombre: proyecto.nombre
                }
            });
        }

        // Agregar como colaborador
        await ProyectoColaborador.create({
            usuarioId: usuario.id,
            proyectoId: proyecto.id
        });

        await invitacion.destroy(); // Marcamos como usada

        res.json({
            mensaje: "Te has unido exitosamente al proyecto",
            proyecto: {
                uuid: proyecto.uuid,
                nombre: proyecto.nombre
            }
        });

    } catch (error) {
        console.error("❌ Error al aceptar invitación:", error);
        res.status(500).json({ mensaje: "Error al aceptar la invitación" });
    }
};

const importarDesdeImagen = async (req, res) => {
    try {
        const { uuid } = req.params;
        const imagen = req.file;

        console.log("📥 Imagen recibida:", imagen?.originalname || "❌ No recibida");

        if (!imagen) {
            console.warn("⚠️ No se subió ninguna imagen");
            return res.status(400).json({ mensaje: "No se subió ninguna imagen" });
        }

        const proyecto = await Proyecto.findOne({
            where: { uuid },
            include: [ArchivoPizarra],
        });

        if (!proyecto) {
            console.warn("❌ Proyecto no encontrado con UUID:", uuid);
            return res.status(404).json({ mensaje: "Proyecto no encontrado" });
        }

        console.log("📂 Proyecto encontrado:", proyecto.nombre);

        // 🔁 Convertir imagen a base64
        const imagenBase64 = fs.readFileSync(imagen.path, { encoding: "base64" });
        const base64String = `data:image/jpeg;base64,${imagenBase64}`;
        console.log("🖼️ Imagen convertida a base64");

        // 🧠 Prompt actualizado
        const prompt = `
Eres un sistema de visión por IA.

Detecta figuras geométricas (como círculos, rectángulos, líneas) y textos escritos en una imagen.

Responde SOLO con un array JSON. Cada objeto debe tener:

- Si es figura:
  {
    "tipo": "circle" | "rect" | "line",
    "x": número,
    "y": número,
    "radius" | "width" | "height": número,
    "color": "#RRGGBB"
  }

- Si es texto:
  {
    "tipo": "text",
    "texto": "contenido leído",
    "x": número,
    "y": número,
    "fontSize": número,
    "color": "#RRGGBB"
  }

No agregues explicaciones ni texto adicional. Solo responde el JSON.`;

        // 🚀 Enviar a GPT-4o
        const response = await axios.post(
            "https://api.openai.com/v1/chat/completions",
            {
                model: "gpt-4o",
                messages: [
                    {
                        role: "system",
                        content: "Eres un sistema de visión que interpreta imágenes y devuelve datos estructurados."
                    },
                    {
                        role: "user",
                        content: [
                            { type: "text", text: prompt },
                            { type: "image_url", image_url: { url: base64String } }
                        ]
                    }
                ],
                temperature: 0.2,
                max_tokens: 1500
            },
            {
                headers: {
                    Authorization: `Bearer `, // ← Reemplaza con tu token
                    "Content-Type": "application/json",
                },
            }
        );

        console.log("✅ Respuesta recibida de OpenAI.");

        let rawRespuesta = response.data?.choices?.[0]?.message?.content?.trim();
        console.log("📦 Respuesta original:", rawRespuesta);

        // 🧼 Limpiar texto ```json
        rawRespuesta = rawRespuesta.replace(/```(?:json)?\n?/, "").replace(/```$/, "").trim();

        if (!rawRespuesta.startsWith("[")) {
            console.warn("⚠️ La respuesta no es un JSON válido:", rawRespuesta);
            return res.status(500).json({ mensaje: "Respuesta inesperada de OpenAI" });
        }

        const objetosDetectados = JSON.parse(rawRespuesta);
        console.log("📐 Objetos detectados:", objetosDetectados);

        await proyecto.ArchivoPizarra.update({
            contenido: JSON.stringify({ objetos: objetosDetectados })
        });

        fs.unlinkSync(imagen.path);
        console.log("🗑️ Imagen temporal eliminada");

        res.json({
            mensaje: "Importación exitosa con texto, color y formas detectadas",
            objetos: objetosDetectados
        });

    } catch (error) {
        console.error("❌ Error al importar desde imagen:", error.response?.data || error.message || error);
        res.status(500).json({ mensaje: "Error al procesar la imagen con OpenAI" });
    }


};
// ✅ Actualizar SOLO la pizarra (React Flow) de un proyecto
const actualizarPizarra = async (req, res) => {
    const t = await Proyecto.sequelize.transaction();
    try {
        const {uuid} = req.params;
        const usuarioId = req.usuario.id;
        const {nodes, edges, meta, version, ui} = req.body || {};

        // 1) Validación básica del payload
        if (!Array.isArray(nodes) || !Array.isArray(edges)) {
            await t.rollback();
            return res.status(400).json({mensaje: "Formato inválido: 'nodes' y 'edges' deben ser arrays"});
        }

        // (opcional) límite de tamaño para evitar payloads gigantes
        const roughSize = Buffer.byteLength(JSON.stringify({nodes, edges, meta}), "utf8");
        const MAX_BYTES = 2 * 1024 * 1024; // 2MB
        if (roughSize > MAX_BYTES) {
            await t.rollback();
            return res.status(413).json({mensaje: "La pizarra excede el tamaño permitido (2MB)"});
        }

        // 2) Buscar proyecto y verificar permisos (creador o colaborador)
        const proyecto = await Proyecto.findOne({
            where: {uuid},
            include: [
                ArchivoPizarra,
                {model: Usuario, as: "colaboradores", attributes: ["id"]},
            ],
            transaction: t,
        });

        if (!proyecto) {
            await t.rollback();
            return res.status(404).json({mensaje: "Proyecto no encontrado"});
        }

        const esCreador = proyecto.usuarioId === usuarioId;
        const esColaborador = proyecto.colaboradores.some((c) => c.id === usuarioId);
        if (!esCreador && !esColaborador) {
            await t.rollback();
            return res.status(403).json({mensaje: "No tienes permisos para editar esta pizarra"});
        }

        // 3) Sanitizar: guardar solo campos serializables/útiles
        const pickNode = (n) => ({
            id: String(n.id),
            type: n.type || "classNode",
            position: {
                x: Number(n.position?.x || 0),
                y: Number(n.position?.y || 0),
            },
            data: n.data && typeof n.data === "object" ? n.data : {},
            width: typeof n.width === "number" ? n.width : undefined,
            height: typeof n.height === "number" ? n.height : undefined,
        });

        const pickEdge = (e) => ({
            id: String(e.id),
            source: String(e.source),
            target: String(e.target),
            label: typeof e.label === "string" ? e.label : "",
            data: e.data && typeof e.data === "object" ? e.data : {},
        });

        // 4) Concurrency: comparar versión del server vs. la que envía el cliente
        let stored = {};
        try {
            stored = proyecto.ArchivoPizarra?.contenido
                ? JSON.parse(proyecto.ArchivoPizarra.contenido)
                : {};
        } catch {
            stored = {};
        }
        const prevVersion = stored?.uml?.meta?.version ?? 0;

        if (typeof version === "number" && version !== prevVersion) {
            await t.rollback();
            return res.status(409).json({
                mensaje: "Conflicto de versión. Refresca el diagrama antes de guardar.",
                serverVersion: prevVersion,
                serverMeta: stored?.uml?.meta || null,
            });
        }

        const nextVersion = prevVersion + 1;
        const nowIso = new Date().toISOString();

        // 5) Construir payload final (preservamos 'ui' previo si no mandan uno nuevo)
        const payload = {
            ...(stored || {}),
            uml: {
                nodes: nodes.map(pickNode),
                edges: edges.map(pickEdge),
                meta: {
                    ...(meta || {}),
                    version: nextVersion,
                    savedAt: nowIso,
                    savedBy: usuarioId,
                },
            },
            ...(ui && typeof ui === "object"
                ? {ui: {...(stored.ui || {}), ...ui}}
                : stored.ui
                    ? {ui: stored.ui}
                    : {}),
        };

        // 6) Persistir en ArchivoPizarra
        if (!proyecto.ArchivoPizarra) {
            await ArchivoPizarra.create(
                {proyectoId: proyecto.id, contenido: JSON.stringify(payload)},
                {transaction: t}
            );
        } else {
            await proyecto.ArchivoPizarra.update(
                {contenido: JSON.stringify(payload)},
                {transaction: t}
            );
        }

        // 7) "Tocar" updatedAt del proyecto para que suba como reciente
        proyecto.changed("updatedAt", true);
        await proyecto.save({transaction: t});

        await t.commit();
        return res.json({
            mensaje: "Pizarra actualizada",
            version: nextVersion,
            savedAt: nowIso,
            bytes: Buffer.byteLength(JSON.stringify(payload), "utf8"),
        });
    } catch (error) {
        console.error("❌ Error al actualizar pizarra:", error);
        await t.rollback();
        return res.status(500).json({mensaje: "Error al actualizar la pizarra"});
    }
};



module.exports = {
    crearProyecto,
    eliminarProyecto,
    obtenerProyectosUsuario,
    obtenerProyectoPorUUID,
    actualizarProyecto,
    generarInvitacion,
    verificarInvitacion,
    aceptarInvitacion,
    obtenerProyectosComoColaborador,
    importarDesdeImagen,
    eliminarColaborador,
    actualizarPizarra,
};
