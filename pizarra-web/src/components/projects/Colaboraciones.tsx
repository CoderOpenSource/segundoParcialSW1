import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, CalendarDays, Eye, Clock3, User } from "lucide-react";

interface ProyectoColaborador {
    uuid: string;
    nombre: string;
    descripcion: string;
    fechaCreacion: string;
    colaboradores: number;
    creador: {
        nombre: string;
    };
}

export default function Colaboraciones() {
    const [proyectos, setProyectos] = useState<ProyectoColaborador[]>([]);
    const navigate = useNavigate();

    useEffect(() => {
        const obtenerProyectos = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await fetch("http://localhost:3000/api/proyectos/colaboraciones", {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                });

                const data = await res.json();

                if (!res.ok) {
                    throw new Error(data.mensaje || "Error al obtener colaboraciones");
                }

                setProyectos(data.proyectos);
            } catch (error) {
                console.error("❌ Error al cargar colaboraciones:", error);
            }
        };

        obtenerProyectos();
    }, []);

    return (
        <div className="px-6 py-6 space-y-10">
            {/* Encabezado */}
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-800">👥 Colaboraciones</h2>
            </div>

            {/* Actividad reciente (estático) */}
            <div className="space-y-2">
                <h3 className="text-lg font-semibold text-gray-700">🕒 Actividad reciente</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {["Brainstorming UX", "Planificación Sprints", "Prototipo App Móvil"].map((nombre, idx) => (
                        <div
                            key={idx}
                            className="bg-indigo-50 border border-indigo-200 rounded-xl shadow-sm hover:shadow-md transition-all p-4 space-y-2"
                        >
                            <h4 className="text-md font-semibold text-indigo-800">{nombre}</h4>
                            <div className="text-sm text-indigo-600 flex items-center gap-2">
                                <Clock3 className="w-4 h-4" />
                                Editado hace {idx + 1} días
                            </div>
                            <div className="text-sm text-indigo-600 flex items-center gap-2">
                                <User className="w-4 h-4" />
                                Creado por: Samuel
                            </div>
                            <button className="text-indigo-700 text-sm hover:underline flex items-center gap-1">
                                <Eye className="w-4 h-4" /> Ver
                            </button>
                        </div>
                    ))}
                </div>
            </div>

            {/* Todos los proyectos colaborativos */}
            <div className="space-y-2">
                <h3 className="text-lg font-semibold text-gray-700">✅ Todos los proyectos colaborativos</h3>

                {proyectos.length === 0 ? (
                    <p className="text-gray-500 italic mt-2">No estás colaborando en ningún proyecto aún.</p>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {proyectos.map((proyecto, idx) => (
                            <div
                                key={idx}
                                className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-lg transition-all p-5 space-y-3"
                            >
                                <h3 className="text-lg font-semibold text-gray-800">{proyecto.nombre}</h3>
                                <div className="text-sm text-gray-500 flex items-center gap-2">
                                    <CalendarDays className="w-4 h-4" />
                                    Iniciado: {new Date(proyecto.fechaCreacion).toLocaleDateString()}
                                </div>
                                <div className="text-sm text-gray-500 flex items-center gap-2">
                                    <User className="w-4 h-4" />
                                    Creador: {proyecto.creador?.nombre || "Desconocido"}
                                </div>
                                <div className="text-sm text-gray-500 flex items-center gap-2">
                                    <Users className="w-4 h-4" />
                                    {proyecto.colaboradores} Colaboradores
                                </div>
                                <button
                                    onClick={() => navigate(`/main/proyectos/${proyecto.uuid}`)}
                                    className="mt-4 flex items-center gap-2 text-sm text-blue-600 hover:underline transition"
                                >
                                    <Eye className="w-4 h-4" />
                                    Ver Proyecto
                                </button>
                            </div>
                        ))}
                    </div>
                )}

            </div>
        </div>
    );
}
