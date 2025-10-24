const express = require("express");
const router = express.Router();
const {
    obtenerPizarraPorUUID,
    actualizarContenidoPizarra,
} = require("../controllers/archivoPizarraController");
const verificarToken = require("../middlewares/auth");

// Obtener contenido de la pizarra
router.get("/:uuid", verificarToken, obtenerPizarraPorUUID);

// Actualizar contenido de la pizarra
router.put("/:uuid", verificarToken, actualizarContenidoPizarra);

module.exports = router;
