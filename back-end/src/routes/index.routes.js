const express = require('express');
const router = express.Router();

const authRoutes = require('./auth');
const usuarioRoutes = require('./usuarios');
const proyectoRoutes = require('./proyectoRoutes');
const pizarraRoutes = require('./pizarraRoutes');
const exportarRoutes = require('./exportar'); // ⬅️ Añade esta línea

// Ruta de prueba raíz
router.get('/', (req, res) => {
    res.json({ message: 'API funcionando 🎯' });
});

// Usar subrutas
router.use(authRoutes);
router.use('/usuarios', usuarioRoutes);
router.use(proyectoRoutes);
router.use('/pizarra', pizarraRoutes);
router.use(exportarRoutes); // ⬅️ Monta la ruta de exportación

module.exports = router;
