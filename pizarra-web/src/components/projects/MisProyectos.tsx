// src/views/proyectos/MisProyectos.tsx
import { useEffect, useMemo, useState } from "react";
import { Plus, Users, CalendarDays, Eye, Clock3, Loader2, MoreVertical, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import NuevoProyectoModal from "./NuevoProyectoModal";
import ModalSesionExpirada from "../utils/ModalSesionExpirada";
import { toast } from "react-toastify";
import Swal from "sweetalert2";

// servicios
import {
    listarProyectos,
    crearProyecto,
    eliminarProyecto, // 👈 importar
    type Proyecto,
} from "../../services/proyectos";
import { HttpError } from "../../lib/http";

export default function MisProyectos() {
    const [mostrarModal, setMostrarModal] = useState(false);
    const [proyectos, setProyectos] = useState<Proyecto[]>([]);
    const [cargando, setCargando] = useState(true);
    const [sesionExpirada, setSesionExpirada] = useState(false);
    const [creando, setCreando] = useState(false);
    const [menuAbierto, setMenuAbierto] = useState<string | null>(null); // uuid del menú abierto
    const navigate = useNavigate();

    const cargarProyectos = async () => {
        try {
            const items = await listarProyectos();
            setProyectos(items);
        } catch (err) {
            console.error("❌ Error cargando proyectos:", err);
            if (err instanceof HttpError && err.status === 401) {
                setSesionExpirada(true);
            } else {
                toast.error("Error al cargar proyectos.");
            }
        } finally {
            setCargando(false);
        }
    };

    useEffect(() => {
        cargarProyectos();
    }, []);

    const handleCrearProyecto = async (nuevo: { nombre: string; descripcion: string }) => {
        try {
            setCreando(true);
            const proyecto = await crearProyecto(nuevo);
            setProyectos((prev) => [proyecto, ...prev]);
            toast.success("Proyecto creado correctamente 🎉");
            return true;
        } catch (err) {
            console.error("❌ Error creando proyecto:", err);
            if (err instanceof HttpError && err.status === 401) {
                setSesionExpirada(true);
            } else {
                toast.error("Error al crear proyecto.");
            }
            return false;
        } finally {
            setCreando(false);
        }
    };

    const confirmarEliminar = async (p: Proyecto) => {
        const res = await Swal.fire({
            title: "¿Eliminar proyecto?",
            html: `<div style="text-align:left">
               <p><b>${p.nombre}</b></p>
               <p class="text-sm" style="color:#6b7280">Esta acción no se puede deshacer.</p>
             </div>`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, eliminar",
            cancelButtonText: "Cancelar",
            reverseButtons: true,
            confirmButtonColor: "#dc2626", // rojo
            cancelButtonColor: "#6b7280",
            customClass: {
                popup: "rounded-xl",
                confirmButton: "rounded-md",
                cancelButton: "rounded-md",
            },
        });

        if (!res.isConfirmed) return;

        try {
            await eliminarProyecto(p.uuid);
            setProyectos((prev) => prev.filter((x) => x.uuid !== p.uuid));
            toast.success("Proyecto eliminado 🗑️");
        } catch (err) {
            console.error("❌ Error eliminando proyecto:", err);
            if (err instanceof HttpError && err.status === 401) {
                setSesionExpirada(true);
            } else {
                toast.error("No se pudo eliminar el proyecto.");
            }
        }
    };

    // cerrar menú al hacer click fuera (simple)
    useEffect(() => {
        const close = () => setMenuAbierto(null);
        if (menuAbierto) {
            window.addEventListener("click", close, { once: true });
            return () => window.removeEventListener("click", close);
        }
    }, [menuAbierto]);

    // 🔥 Top 3 proyectos por última edición: usa updatedAt si viene del backend; si no, cae a fechaCreacion
    const recientes = useMemo(() => {
        if (!proyectos?.length) return [];
        return [...proyectos]
            .sort(
                (a, b) =>
                    new Date(((b as any).updatedAt ?? b.fechaCreacion) as string).getTime() -
                    new Date(((a as any).updatedAt ?? a.fechaCreacion) as string).getTime()
            )
            .slice(0, 3);
    }, [proyectos]);

    return (
        <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-8 max-w-7xl mx-auto">
            <ModalSesionExpirada
                visible={sesionExpirada}
                onCerrar={() => {
                    setSesionExpirada(false);
                    localStorage.removeItem("token");
                    navigate("/login");
                }}
            />

            <NuevoProyectoModal
                visible={mostrarModal}
                onClose={() => setMostrarModal(false)}
                onCrear={handleCrearProyecto}
            />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-800">🗂️ Mis Proyectos</h2>
                <button
                    onClick={() => setMostrarModal(true)}
                    disabled={creando}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-black text-white px-4 py-2 rounded-lg hover:bg-gray-900 transition disabled:opacity-60"
                >
                    <Plus className="w-4 h-4" />
                    Nuevo Proyecto
                </button>
            </div>

            {/* 🕒 Proyectos recientes (dinámicos, top 3 por updatedAt/fechaCreacion) */}
            <div className="space-y-2">
                <h3 className="text-base sm:text-lg font-semibold text-gray-700">🕒 Proyectos recientes</h3>

                {recientes.length === 0 ? (
                    <p className="text-gray-500 text-sm sm:text-base">No hay proyectos recientes aún.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {recientes.map((p) => (
                            <div
                                key={p.uuid}
                                className="bg-gray-50 border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all p-4 space-y-2"
                            >
                                <h4 className="text-sm sm:text-md font-semibold text-gray-800 line-clamp-1">
                                    {p.nombre}
                                </h4>
                                <div className="text-xs sm:text-sm text-gray-500 flex items-center gap-2">
                                    <Clock3 className="w-4 h-4" />
                                    Última edición:{" "}
                                    {new Date(((p as any).updatedAt ?? p.fechaCreacion) as string).toLocaleString()}
                                </div>
                                <button
                                    onClick={() => navigate(`/main/proyectos/${p.uuid}`)}
                                    className="text-blue-600 text-sm hover:underline flex items-center gap-1"
                                >
                                    <Eye className="w-4 h-4" /> Abrir
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Lista de todos los proyectos */}
            <div className="space-y-2">
                <h3 className="text-base sm:text-lg font-semibold text-gray-700">✅ Todos mis proyectos</h3>

                {cargando ? (
                    <div className="flex justify-center py-10">
                        <Loader2 className="w-6 h-6 animate-spin text-gray-500" />
                    </div>
                ) : proyectos.length === 0 ? (
                    <p className="text-gray-500 text-sm sm:text-base">No tienes proyectos aún.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {proyectos.map((p) => (
                            <div
                                key={p.uuid}
                                className="relative bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-lg transition-all p-5 space-y-3"
                            >
                                {/* Kebab menu */}
                                <div className="absolute right-2 top-2">
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setMenuAbierto((cur) => (cur === p.uuid ? null : p.uuid));
                                        }}
                                        className="p-1.5 rounded-md hover:bg-gray-100"
                                        aria-label="Abrir menú"
                                    >
                                        <MoreVertical className="h-5 w-5 text-gray-600" />
                                    </button>

                                    {menuAbierto === p.uuid && (
                                        <div
                                            className="absolute right-0 mt-2 w-40 rounded-xl border border-gray-200 bg-white shadow-lg z-10"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                onClick={() => {
                                                    setMenuAbierto(null);
                                                    confirmarEliminar(p);
                                                }}
                                                className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-t-xl"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Eliminar
                                            </button>
                                        </div>
                                    )}
                                </div>

                                {/* Contenido card */}
                                <h3 className="text-base sm:text-lg font-semibold text-gray-800 line-clamp-1">
                                    {p.nombre}
                                </h3>

                                {p.descripcion && (
                                    <p className="text-sm text-gray-600 line-clamp-2">{p.descripcion}</p>
                                )}

                                <div className="text-xs sm:text-sm text-gray-500 flex items-center gap-2">
                                    <CalendarDays className="w-4 h-4" />
                                    <span className="truncate">
                    Creado el: {new Date(p.fechaCreacion).toLocaleDateString()}
                  </span>
                                </div>

                                <div className="text-xs sm:text-sm text-gray-500 flex items-center gap-2">
                                    <Users className="w-4 h-4" />
                                    {p.colaboradores || 1} Colaboradores
                                </div>

                                <button
                                    onClick={() => navigate(`/main/proyectos/${p.uuid}`)}
                                    className="w-full sm:w-auto mt-2 inline-flex items-center justify-center gap-2 text-sm text-blue-600 hover:underline transition"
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
