const fs = require("fs-extra");
const path = require("path");
const os = require("os");
const archiver = require("archiver");
const { Proyecto, ArchivoPizarra } = require("../models");

const exportarProyectoFlutter = async (req, res) => {
    try {
        const { uuid } = req.params;
        console.log("🟡 Exportando proyecto con UUID:", uuid);

        // 📄 Buscar proyecto con su archivo de pizarra
        const proyecto = await Proyecto.findOne({
            where: { uuid },
            include: [{ model: ArchivoPizarra }],
        });

        if (!proyecto) {
            console.warn("⚠️ Proyecto no encontrado");
            return res.status(404).json({ mensaje: "Proyecto no encontrado" });
        }

        const contenido = proyecto.ArchivoPizarra?.contenido;
        if (!contenido) {
            console.warn("⚠️ Proyecto sin contenido de pizarra");
            return res.status(400).json({ mensaje: "Este proyecto no tiene contenido de pizarra" });
        }

        const nombreProyecto = proyecto.nombre.replace(/\s+/g, "_");
        const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `${nombreProyecto}_`));
        const carpetaDestino = path.join(tmpDir, "proyecto_flutter");
        const plantillaBase = path.join(__dirname, "..", "..", "prueba");

        console.log("📁 Plantilla base:", plantillaBase);
        console.log("📁 Carpeta temporal destino:", carpetaDestino);

        // 🧹 Copiar plantilla y generar .dart
        await fs.copy(plantillaBase, carpetaDestino);
        console.log("✅ Plantilla copiada");

        const vistaFlutter = generarVistaFlutter(JSON.parse(contenido));
        const archivoPizarraPath = path.join(carpetaDestino, "lib", "pizarra.dart");
        await fs.writeFile(archivoPizarraPath, vistaFlutter);
        console.log("✅ pizarra.dart generado");

        // 🎁 Comprimir
        const zipPath = path.join(tmpDir, `${nombreProyecto}.zip`);
        const output = fs.createWriteStream(zipPath);
        const archive = archiver("zip", { zlib: { level: 9 } });

        archive.pipe(output);
        archive.directory(carpetaDestino, false);
        await archive.finalize();

        output.on("close", async () => {
            console.log(`📦 ZIP generado: ${zipPath} (${archive.pointer()} bytes)`);

            if (!fs.existsSync(zipPath)) {
                console.error("❌ ZIP no encontrado");
                return res.status(404).json({ mensaje: "ZIP no encontrado" });
            }

            res.download(zipPath, `${nombreProyecto}.zip`, async (err) => {
                if (err) {
                    console.error("❌ Error al enviar ZIP:", err);
                    return res.status(500).json({ mensaje: "Error al enviar ZIP" });
                }

                console.log("📤 ZIP enviado, limpiando archivos...");
                try {
                    await fs.remove(tmpDir);
                    console.log("🧹 Carpeta temporal eliminada");
                } catch (cleanupErr) {
                    console.warn("⚠️ Error al eliminar temporales:", cleanupErr);
                }
            });
        });

        archive.on("error", (err) => {
            console.error("❌ Error al comprimir:", err);
            throw err;
        });

    } catch (error) {
        console.error("❌ Error general en exportación:", error);
        res.status(500).json({ mensaje: "Error al exportar el proyecto a Flutter" });
    }
};



// 🎨 Función que convierte el JSON a código Dart
function generarVistaFlutter(json) {
    const objetos = json.objetos || [];

    const widgets = objetos.map((obj) => {
        switch (obj.tipo) {
            case "rect":
                return `Positioned(
  left: ${obj.x},
  top: ${obj.y},
  child: Container(
    width: ${obj.width},
    height: ${obj.height},
    color: Color(0xFF${obj.color.replace("#", "")}),
  ),
)`;
            case "circle":
                return `Positioned(
  left: ${obj.x - obj.radius},
  top: ${obj.y - obj.radius},
  child: Container(
    width: ${obj.radius * 2},
    height: ${obj.radius * 2},
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      color: Color(0xFF${obj.color.replace("#", "")}),
    ),
  ),
)`;
            case "text":
                return `Positioned(
  left: ${obj.x},
  top: ${obj.y},
  child: Text(
    '${obj.texto ?? ""}',
    style: TextStyle(color: Color(0xFF${obj.color.replace("#", "")}), fontSize: 18),
  ),
)`;
            default:
                return null;
        }
    }).filter(Boolean).join(",\n");

    return `
import 'package:flutter/material.dart';

class PizarraView extends StatelessWidget {
  const PizarraView({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Pizarra Flutter')),
      body: Stack(
        children: [
          ${widgets}
        ],
      ),
    );
  }
}
`;
}

module.exports = {
    exportarProyectoFlutter
};
