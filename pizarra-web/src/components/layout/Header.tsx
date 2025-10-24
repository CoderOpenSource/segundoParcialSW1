import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { UserCircle2, LogOut, User, Menu } from "lucide-react";
import ModalSesionExpirada from "../utils/ModalSesionExpirada";
import { obtenerPerfil } from "../../services/usuarios.service";
import type { Usuario } from "../../types/auth";

export default function Header({ onToggleAside }: { onToggleAside: () => void }) {
    const [menuAbierto, setMenuAbierto] = useState(false);
    const [perfil, setPerfil] = useState<Usuario | null>(null);
    const [sesionExpirada, setSesionExpirada] = useState(false);

    const menuRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    // Obtener ID desde localStorage (string según tu type)
    const idGuardado = (() => {
        try {
            const usuario = JSON.parse(localStorage.getItem("usuario") || "{}");
            return usuario?.id as string | undefined;
        } catch {
            return undefined;
        }
    })();

    // Cargar perfil desde el service (apiFetch ya mete el token)
    useEffect(() => {
        const cargarPerfil = async () => {
            try {
                if (!idGuardado) return;
                const usuario = await obtenerPerfil(idGuardado);
                setPerfil(usuario);
            } catch (err: any) {
                if (err?.status === 401) setSesionExpirada(true);
                console.error("❌ Error al obtener perfil:", err);
            }
        };
        cargarPerfil();
    }, [idGuardado]);

    // Cierra el menú si haces clic afuera + tecla Escape
    useEffect(() => {
        const handleClickFuera = (e: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
                setMenuAbierto(false);
            }
        };
        const handleEsc = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMenuAbierto(false);
        };
        document.addEventListener("mousedown", handleClickFuera);
        document.addEventListener("keydown", handleEsc);
        return () => {
            document.removeEventListener("mousedown", handleClickFuera);
            document.removeEventListener("keydown", handleEsc);
        };
    }, []);

    // Cerrar sesión
    const cerrarSesion = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        navigate("/login");
    };

    // Saludo dinámico
    const obtenerSaludo = () => {
        const hora = new Date().getHours();
        if (hora < 12) return "¡Buenos días";
        if (hora < 18) return "¡Buenas tardes";
        return "¡Buenas noches";
    };

    return (
        <>
            {/* Header responsivo: conserva íconos, diseño y funcionalidades */}
            <header
                className="sticky top-0 z-40 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70 border-b border-gray-200 shadow-md"
                role="banner"
            >
                <div className="mx-auto max-w-screen-2xl px-4 sm:px-6">
                    <div className="flex h-14 sm:h-16 items-center justify-between">
                        {/* Marca + hamburguesa (SIEMPRE visible) */}
                        <div className="flex items-center gap-4">
                            <button
                                type="button"
                                aria-label="Abrir menú lateral"
                                onClick={onToggleAside}
                                className="inline-flex items-center justify-center rounded-xl p-2 hover:bg-gray-100 active:bg-gray-200 transition"
                            >
                                <Menu className="w-6 h-6 text-gray-700" />
                            </button>
                            <div className="flex items-center space-x-2 select-none">
                                <span className="text-2xl">🔐</span>
                                <h1 className="text-xl sm:text-2xl font-bold text-gray-800 tracking-tight">
                                    ClassDiagram EA
                                </h1>
                            </div>
                        </div>

                        {/* Perfil de usuario */}
                        <div className="relative" ref={menuRef}>
                            <button
                                onClick={() => setMenuAbierto((v) => !v)}
                                className="flex items-center gap-2 sm:gap-3 cursor-pointer select-none rounded-full px-2 sm:px-3 py-1.5 hover:bg-gray-100 active:bg-gray-200 transition"
                                aria-haspopup="menu"
                                aria-expanded={menuAbierto}
                            >
                <span className="text-xs sm:text-sm text-gray-700">
                  {obtenerSaludo()},{" "}
                    <span className="font-medium max-w-[9rem] sm:max-w-[12rem] inline-block truncate align-bottom">
                    {perfil?.nombre || "Usuario"}
                  </span>
                </span>
                                {perfil?.fotoPerfil ? (
                                    <img
                                        src={perfil.fotoPerfil}
                                        alt="Avatar"
                                        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border border-gray-300"
                                    />
                                ) : (
                                    <UserCircle2 className="w-8 h-8 sm:w-9 sm:h-9 text-gray-600 hover:text-black transition" />
                                )}
                            </button>

                            {/* Menú desplegable */}
                            {menuAbierto && (
                                <div
                                    className="absolute right-0 mt-2 w-48 sm:w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50 overflow-hidden"
                                    role="menu"
                                    aria-label="Menú de usuario"
                                >
                                    <div className="px-3 py-2 text-sm text-gray-500 border-b bg-gray-50">
                                        <p className="font-medium text-gray-700 truncate">
                                            {perfil?.nombre || "Usuario"}
                                        </p>
                                        <p className="truncate">{perfil?.correo || ""}</p>
                                    </div>
                                    <button
                                        className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition"
                                        onClick={() => console.log("➡️ Ver perfil")}
                                        role="menuitem"
                                    >
                                        <User className="w-4 h-4 mr-2" /> Ver perfil
                                    </button>
                                    <button
                                        className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition"
                                        onClick={cerrarSesion}
                                        role="menuitem"
                                    >
                                        <LogOut className="w-4 h-4 mr-2" /> Cerrar sesión
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </header>

            {/* Modal de sesión expirada */}
            <ModalSesionExpirada
                visible={sesionExpirada}
                onCerrar={() => setSesionExpirada(false)}
            />
        </>
    );
}
