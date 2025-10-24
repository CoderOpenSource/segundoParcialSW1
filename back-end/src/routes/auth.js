const express = require('express');
const router = express.Router();
const { solicitarCodigo } = require('../controllers/authController');
const { verificarCodigo } = require('../controllers/authController');
const {verificarNombre} = require('../controllers/authController');
const { login} = require('../controllers/authController');
// Ruta para solicitar el código de verificación
router.post('/solicitar-codigo', solicitarCodigo);
router.post('/verificar-codigo', verificarCodigo);
router.get('/verificar-nombre', verificarNombre);
router.post('/login', login);
module.exports = router;
