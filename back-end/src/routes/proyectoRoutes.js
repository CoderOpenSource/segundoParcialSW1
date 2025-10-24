// routes/proyectos.js
const express = require("express");
const router = express.Router();

// ✅ Controladores
const {
    crearProyecto,
    obtenerProyectosUsuario,
    obtenerProyectoPorUUID,
    actualizarProyecto,
    generarInvitacion,
    verificarInvitacion,
    aceptarInvitacion,
    obtenerProyectosComoColaborador,
    importarDesdeImagen,
    eliminarProyecto,
    eliminarColaborador,
    actualizarPizarra,            // 👈 añade este import
} = require("../controllers/proyectoController");

// ✅ Middleware para proteger rutas
const verificarToken = require("../middlewares/auth");

// ✅ Middleware para subir imagen
const upload = require("../middlewares/uploadImagen");

// ✅ Crear un nuevo proyecto
router.post("/proyectos", verificarToken, crearProyecto);

// ✅ Eliminar proyecto
router.delete("/proyectos/:uuid", verificarToken, eliminarProyecto);

// ✅ Obtener todos los proyectos del usuario autenticado (creados por él)
router.get("/proyectos", verificarToken, obtenerProyectosUsuario);

// ✅ Obtener todos los proyectos donde es colaborador
router.get("/proyectos/colaboraciones", verificarToken, obtenerProyectosComoColaborador);

// ✅ Obtener un proyecto específico por su UUID
router.get("/proyectos/:uuid", verificarToken, obtenerProyectoPorUUID);

// ✅ Actualizar un proyecto (metadatos)
router.put("/proyectos/:uuid", verificarToken, actualizarProyecto);

// ✅ 🔥 Actualizar SOLO la pizarra (React Flow: nodes/edges/meta/ui)
router.put("/proyectos/:uuid/pizarra", verificarToken, actualizarPizarra); // 👈 nueva ruta

// ✅ Generar invitación a un proyecto
router.post("/proyectos/:uuid/invitar", verificarToken, generarInvitacion);

// ✅ Verificar invitación por token (sin auth)
router.get("/proyectos/invitacion/:token", verificarInvitacion);

// ✅ Aceptar invitación
router.post("/proyectos/invitacion/:token/aceptar", verificarToken, aceptarInvitacion);

// ✅ Importar boceto desde imagen (sube imagen y llama microservicio)
router.post("/importar/imagen/:uuid", verificarToken, upload.single("imagen"), importarDesdeImagen);

// ✅ Retirar a un colaborador del proyecto
router.delete("/proyectos/:uuid/colaboradores", verificarToken, eliminarColaborador);

module.exports = router;
