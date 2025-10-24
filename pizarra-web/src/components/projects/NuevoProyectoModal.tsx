// src/components/proyectos/NuevoProyectoModal.tsx
import { useState } from "react";

export default function NuevoProyectoModal({ visible, onClose, onCrear }: {
    visible: boolean;
    onClose: () => void;
    onCrear: (proyecto: { nombre: string; descripcion: string }) => void;
}) {
    const [nombre, setNombre] = useState("");
    const [descripcion, setDescripcion] = useState("");

    if (!visible) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!nombre.trim()) return;

        const exito = await onCrear({ nombre, descripcion }); // ✅ espera la respuesta

        if (exito) {
            setNombre("");
            setDescripcion("");
            onClose(); // ✅ solo cerrar si salió bien
        }
    };


    return (
        <div className="fixed inset-0 bg-black bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md p-6">
                <h2 className="text-xl font-bold mb-4 text-gray-800">🎨 Crear nuevo proyecto</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Nombre del proyecto</label>
                        <input
                            type="text"
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring focus:ring-black/20 outline-none"
                            placeholder="Ej: Wireframe App"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Descripción</label>
                        <textarea
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                            className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm resize-none focus:ring focus:ring-black/20 outline-none"
                            rows={3}
                            placeholder="Describe el objetivo del proyecto..."
                        />
                    </div>

                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            className="px-4 py-2 bg-black text-white rounded hover:bg-gray-900 transition"
                        >
                            Crear
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
