// src/components/ModalEditProyecto.tsx
import { useState } from "react";
import { X } from "lucide-react";

interface Props {
    proyecto: { uuid: string; nombre: string; descripcion: string };
    onClose: () => void;
    onSave: (nombre: string, descripcion: string) => void;
}

export default function ModalEditProyecto({ proyecto, onClose, onSave }: Props) {
    const [nombre, setNombre] = useState(proyecto.nombre);
    const [descripcion, setDescripcion] = useState(proyecto.descripcion);

    const handleSubmit = () => {
        if (!nombre.trim()) return alert("❌ El nombre no puede estar vacío.");
        onSave(nombre, descripcion);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-30 backdrop-blur-sm flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md animate-fade-in-up relative">
            <button
                    onClick={onClose}
                    className="absolute top-3 right-3 text-gray-500 hover:text-black"
                >
                    <X className="w-5 h-5" />
                </button>

                <h2 className="text-xl font-bold mb-4 text-gray-800">Editar Proyecto</h2>

                <div className="space-y-4">
                    <div>
                        <label className="block text-sm mb-1 text-gray-600">Nombre</label>
                        <input
                            type="text"
                            className="w-full border px-3 py-2 rounded-md outline-none focus:ring-2 focus:ring-blue-500"
                            value={nombre}
                            onChange={(e) => setNombre(e.target.value)}
                        />
                    </div>

                    <div>
                        <label className="block text-sm mb-1 text-gray-600">Descripción</label>
                        <textarea
                            rows={3}
                            className="w-full border px-3 py-2 rounded-md outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                            value={descripcion}
                            onChange={(e) => setDescripcion(e.target.value)}
                        />
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            onClick={onClose}
                            className="px-4 py-2 rounded-md border hover:bg-gray-100"
                        >
                            Cancelar
                        </button>
                        <button
                            onClick={handleSubmit}
                            className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
                        >
                            Guardar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
