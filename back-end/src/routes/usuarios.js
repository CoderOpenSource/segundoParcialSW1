const express = require('express');
const router = express.Router();
const {
    crearUsuario,
    obtenerUsuario,
    editarUsuario,
    eliminarUsuario,
    buscarUsuario
} = require('../controllers/usuarioController');

const verificarToken = require("../middlewares/auth"); // 👈 Middleware

// Ya no pongas /usuarios aquí. Eso se pone en el index.js
router.post('/crear-usuario', crearUsuario); // /api/usuarios/crear-usuario
router.get('/buscar-usuario',verificarToken, buscarUsuario); // /api/usuarios/buscar-usuario
router.get('/:id', verificarToken, obtenerUsuario); // /api/usuarios/:id
router.put('/:id', verificarToken, editarUsuario);  // /api/usuarios/:id
router.delete('/:id', verificarToken, eliminarUsuario); // /api/usuarios/:id

module.exports = router;
