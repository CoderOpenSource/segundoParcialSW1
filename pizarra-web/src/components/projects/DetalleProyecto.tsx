// src/views/proyectos/DetalleProyecto.tsx
import { useParams, useNavigate } from "react-router-dom";
import { useEffect, useState, useCallback } from "react";
import ModalEditProyecto from "./ModalEditProyecto";
import debounce from "lodash.debounce";

import {
    Users,
    UserPlus,
    ArrowRight,
    Pencil,
    CalendarDays,
    FileText,
    Loader2,
    MoreVertical,
    Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";
import ModalInvitarColaborador from "./ModalInvitarColaborador";

// 🧩 servicios
import {
    obtenerProyectoDetalle,
    actualizarProyecto,
    buscarUsuarioParaInvitar,
    invitarColaborador,
    eliminarColaborador, // ⬅️ usar para retirar colaborador
    type ProyectoDetalle,
    type UsuarioEncontrado,
} from "../../services/proyectos";
import { HttpError } from "../../lib/http";

export default function DetalleProyecto() {
    const { uuid } = useParams();
    const navigate = useNavigate();

    const [proyecto, setProyecto] = useState<ProyectoDetalle | null>(null);
    const [esCreador, setEsCreador] = useState(false);

    const [mostrarModalInvitar, setMostrarModalInvitar] = useState(false);
    const [cargandoInvitacion, setCargandoInvitacion] = useState(false);

    const [mostrarModal, setMostrarModal] = useState(false);
    const [usuariosEncontrados, setUsuariosEncontrados] = useState<UsuarioEncontrado[]>([]);
    const [cargandoProyecto, setCargandoProyecto] = useState(true);

    // menú de más opciones en cada colaborador
    const [menuAbierto, setMenuAbierto] = useState<number | null>(null);

    // cerrar menú al hacer click fuera
    useEffect(() => {
        const close = () => setMenuAbierto(null);
        if (menuAbierto !== null) {
            window.addEventListener("click", close, { once: true });
            return () => window.removeEventListener("click", close);
        }
    }, [menuAbierto]);

    // === actualizar proyecto usando servicio ===
    const handleGuardarCambios = async (nuevoNombre: string, nuevaDescripcion: string) => {
        if (!uuid) return;
        try {
            const p = await actualizarProyecto(uuid, { nombre: nuevoNombre, descripcion: nuevaDescripcion });
            setProyecto(p);
            toast.success("✅ Proyecto actualizado con éxito");
            setMostrarModal(false);
        } catch (err) {
            console.error("Error al actualizar proyecto:", err);
            if (err instanceof HttpError && err.status === 401) {
                toast.error("Sesión expirada. Inicia sesión nuevamente.");
            } else {
                toast.error("❌ No se pudo actualizar el proyecto");
            }
        }
    };

    // === buscar usuarios con servicio ===
    const buscarUsuario = async (username: string) => {
        if (!uuid) return;
        if (!username) {
            setUsuariosEncontrados([]);
            return;
        }
        setCargandoInvitacion(true);
        setUsuariosEncontrados([]);
        try {
            const usuarios = await buscarUsuarioParaInvitar(username, uuid);
            setUsuariosEncontrados(usuarios);
        } catch (err) {
            console.error("❌ Error al buscar usuario:", err);
            if (err instanceof HttpError && err.status === 401) {
                toast.error("Sesión expirada. Inicia sesión nuevamente.");
            } else {
                toast.error("❌ Error al buscar usuario");
            }
        } finally {
            setCargandoInvitacion(false);
        }
    };

    const debouncedBuscarUsuario = useCallback(
        debounce((username: string) => {
            buscarUsuario(username);
        }, 400),
        [uuid]
    );

    // === invitar colaborador con servicio ===
    const manejarInvitacion = async (usuario: UsuarioEncontrado) => {
        if (!uuid) return;
        setCargandoInvitacion(true);
        try {
            await invitarColaborador(uuid, usuario.id);
            toast.success(`✅ Invitación enviada a ${usuario.nombre}`);
            setMostrarModalInvitar(false);
        } catch (err) {
            console.error("Error al invitar:", err);
            if (err instanceof HttpError && err.status === 401) {
                toast.error("Sesión expirada. Inicia sesión nuevamente.");
            } else {
                toast.error("❌ No se pudo enviar la invitación");
            }
        } finally {
            setCargandoInvitacion(false);
        }
    };

    // === retirar colaborador (solo visible para el creador) ===
    const confirmarEliminarColaborador = async (colaborador: { id: number; nombre: string }) => {
        if (!uuid) return;
        const res = await Swal.fire({
            title: "¿Retirar colaborador?",
            html: `<div style="text-align:left">
               <p>Eliminar a <b>${colaborador.nombre}</b> de este proyecto.</p>
               <p class="text-sm" style="color:#6b7280">Esta acción es reversible solo reenviando una invitación.</p>
             </div>`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Sí, retirar",
            cancelButtonText: "Cancelar",
            reverseButtons: true,
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
            customClass: {
                popup: "rounded-xl",
                confirmButton: "rounded-md",
                cancelButton: "rounded-md",
            },
        });

        if (!res.isConfirmed) return;

        try {
            await eliminarColaborador(uuid, colaborador.id);
            setProyecto((prev) =>
                prev
                    ? { ...prev, colaboradores: prev.colaboradores.filter((c) => c.id !== colaborador.id) }
                    : prev
            );
            toast.success("Colaborador retirado 👋");
        } catch (err) {
            console.error("❌ Error al retirar colaborador:", err);
            if (err instanceof HttpError && err.status === 401) {
                toast.error("Sesión expirada. Inicia sesión nuevamente.");
            } else {
                toast.error("No se pudo retirar al colaborador.");
            }
        }
    };

    // === cargar detalle del proyecto con servicio ===
    useEffect(() => {
        const fetchProyecto = async () => {
            if (!uuid) return;
            try {
                const data = await obtenerProyectoDetalle(uuid);

                // determinar si es creador (usando usuario guardado localmente)
                const usuarioGuardado = JSON.parse(localStorage.getItem("usuario") || "{}");
                const usuarioId = usuarioGuardado?.id;
                setEsCreador(!!usuarioId && data.usuarioId === usuarioId);

                setProyecto(data);
            } catch (error) {
                console.error("❌ Error al cargar detalles del proyecto:", error);
                if (error instanceof HttpError && error.status === 401) {
                    toast.error("Sesión expirada. Inicia sesión nuevamente.");
                } else {
                    toast.error("No se pudo cargar el proyecto");
                }
            } finally {
                setCargandoProyecto(false);
            }
        };

        fetchProyecto();
    }, [uuid]);

    if (cargandoProyecto) {
        return (
            <div className="px-4 sm:px-6 lg:px-8 py-10 max-w-6xl mx-auto">
                <div className="flex items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-500" />
                    <span className="ml-2 text-gray-600 text-sm sm:text-base">Cargando proyecto…</span>
                </div>
            </div>
        );
    }

    if (!proyecto) {
        return (
            <div className="px-4 sm:px-6 lg:px-8 py-10 max-w-6xl mx-auto">
                <p className="text-gray-600 text-sm sm:text-base">Proyecto no encontrado.</p>
            </div>
        );
    }

    return (
        <div className="px-4 sm:px-6 lg:px-8 py-6 max-w-6xl mx-auto">
            {/* 🎞️ GIF decorativo (responsive) */}
            <div className="flex justify-center mb-4 sm:mb-6">
                <img
                    src="/menu.gif"
                    alt="Decoración"
                    className="w-20 sm:w-28 md:w-32 h-auto object-contain rounded-xl shadow-md"
                />
            </div>

            <div className="bg-white rounded-2xl shadow-xl p-4 sm:p-6 lg:p-8 space-y-6 relative">
                {/* Título y botón editar */}
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 break-words">
                        {proyecto.nombre}
                    </h2>

                    {esCreador && (
                        <button
                            onClick={() => setMostrarModal(true)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-md transition"
                        >
                            <Pencil className="w-4 h-4" />
                            Editar
                        </button>
                    )}
                </div>

                {/* Descripción y fecha */}
                <div className="space-y-2 text-gray-700">
                    <p className="flex items-start gap-2 text-sm sm:text-base break-words">
                        <FileText className="w-4 h-4 mt-0.5 shrink-0 text-gray-500" />
                        <span className="whitespace-pre-wrap">{proyecto.descripcion || "Sin descripción"}</span>
                    </p>
                    <p className="flex items-center gap-2 text-xs sm:text-sm text-gray-500">
                        <CalendarDays className="w-4 h-4" />
                        Creado el: {new Date(proyecto.fechaCreacion).toLocaleDateString()}
                    </p>
                </div>

                {/* Colaboradores + botón invitar */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <h3 className="text-lg font-semibold flex items-center gap-2 text-gray-800">
                        <Users className="w-5 h-5" />
                        Colaboradores
                    </h3>

                    {esCreador && (
                        <button
                            onClick={() => setMostrarModalInvitar(true)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition"
                        >
                            <UserPlus className="w-4 h-4" />
                            Añadir colaborador
                        </button>
                    )}
                </div>

                {/* Lista de colaboradores */}
                {proyecto.colaboradores?.length > 0 ? (
                    <div className="sm:max-h-64 md:max-h-72 overflow-y-auto pr-1">
                        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mt-2">
                            {proyecto.colaboradores.map((colaborador) => (
                                <li
                                    key={colaborador.id}
                                    className="relative flex items-center gap-3 p-3 bg-gray-100 rounded-lg shadow-sm"
                                >
                                    <img
                                        src={colaborador.fotoPerfil || "/default-avatar.png"}
                                        alt={colaborador.nombre}
                                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-full object-cover"
                                    />

                                    <div className="min-w-0">
                                        <p className="font-semibold text-sm sm:text-base truncate">
                                            {colaborador.nombre}
                                        </p>
                                        <p className="text-gray-500 text-xs sm:text-sm truncate">
                                            {colaborador.correo}
                                        </p>
                                    </div>

                                    {/* menú kebab: solo el creador puede retirar colaboradores */}
                                    {esCreador && (
                                        <div className="ml-auto">
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    setMenuAbierto((cur) => (cur === colaborador.id ? null : colaborador.id));
                                                }}
                                                className="p-1.5 rounded-md hover:bg-gray-200"
                                                aria-label={`Más opciones para ${colaborador.nombre}`}
                                            >
                                                <MoreVertical className="h-5 w-5 text-gray-600" />
                                            </button>

                                            {menuAbierto === colaborador.id && (
                                                <div
                                                    className="absolute right-2 top-10 w-44 rounded-xl border border-gray-200 bg-white shadow-lg z-10"
                                                    onClick={(e) => e.stopPropagation()}
                                                >
                                                    <button
                                                        onClick={() => {
                                                            setMenuAbierto(null);
                                                            confirmarEliminarColaborador(colaborador);
                                                        }}
                                                        className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-t-xl"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                        Retirar
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <p className="text-gray-500 italic text-sm sm:text-base">No hay colaboradores aún.</p>
                )}

                <hr className="my-2 sm:my-4 border-gray-200" />

                <div className="flex justify-end">
                    <button
                        onClick={() => navigate(`/main/proyectos/${uuid}/diagramas`)}
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2 bg-black text-white rounded-lg hover:bg-gray-900 hover:scale-[1.02] transition"
                    >
                        Ir a la pizarra <ArrowRight className="w-4 h-4" />
                    </button>
                </div>
            </div>

            {/* Modales */}
            {mostrarModal && proyecto && (
                <ModalEditProyecto
                    proyecto={proyecto}
                    onClose={() => setMostrarModal(false)}
                    onSave={handleGuardarCambios}
                />
            )}

            {mostrarModalInvitar && (
                <ModalInvitarColaborador
                    onClose={() => {
                        setMostrarModalInvitar(false);
                        setUsuariosEncontrados([]);
                    }}
                    onBuscar={debouncedBuscarUsuario}
                    onInvitar={manejarInvitacion}
                    cargando={cargandoInvitacion}
                    usuariosEncontrados={usuariosEncontrados}
                />
            )}
        </div>
    );
}
