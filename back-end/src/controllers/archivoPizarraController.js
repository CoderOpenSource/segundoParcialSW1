const { Proyecto, ArchivoPizarra } = require("../models");

// Obtener pizarra por UUID (ya lo tenías)
const obtenerPizarraPorUUID = async (req, res) => {
    try {
        const { uuid } = req.params;

        const proyecto = await Proyecto.findOne({
            where: { uuid },
            include: [ArchivoPizarra]
        });

        if (!proyecto || !proyecto.ArchivoPizarra) {
            return res.status(404).json({ mensaje: "Pizarra no encontrada" });
        }

        res.json({ contenido: proyecto.ArchivoPizarra.contenido });
    } catch (err) {
        console.error("❌ Error al obtener pizarra:", err);
        res.status(500).json({ mensaje: "Error interno" });
    }
};

// Actualizar contenido de pizarra
const actualizarContenidoPizarra = async (req, res) => {
    try {
        const { uuid } = req.params;
        const { contenido } = req.body;

        if (!contenido) {
            return res.status(400).json({ mensaje: "El contenido es obligatorio" });
        }

        const proyecto = await Proyecto.findOne({
            where: { uuid },
            include: [ArchivoPizarra]
        });

        if (!proyecto || !proyecto.ArchivoPizarra) {
            return res.status(404).json({ mensaje: "Proyecto o archivo no encontrado" });
        }

        proyecto.ArchivoPizarra.contenido = JSON.stringify(contenido);
        await proyecto.ArchivoPizarra.save();

        res.status(200).json({ mensaje: "Contenido actualizado correctamente ✅" });
    } catch (err) {
        console.error("❌ Error al actualizar pizarra:", err);
        res.status(500).json({ mensaje: "Error al actualizar la pizarra" });
    }
};

module.exports = {
    obtenerPizarraPorUUID,
    actualizarContenidoPizarra
};
