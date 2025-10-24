const express = require("express");
const router = express.Router();
const { exportarProyectoFlutter } = require("../controllers/exportarController");

router.get("/exportar/flutter/:uuid", exportarProyectoFlutter);

module.exports = router;
