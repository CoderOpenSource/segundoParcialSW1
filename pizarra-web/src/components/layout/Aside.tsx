// Aside.tsx
import { useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, FolderKanban, Users, Settings } from "lucide-react";

export default function Aside() {
    const location = useLocation();
    const navigate = useNavigate();

    const isActive = (path: string) => location.pathname === path;
    const go = (path: string) => {
        if (!isActive(path)) navigate(path, { replace: true });
    };

    const navClass = (path: string) =>
        `w-full flex items-center gap-3 px-4 py-2 rounded-md transition-all duration-200 text-sm ${
            isActive(path)
                ? "bg-blue-600 text-white shadow font-semibold border-l-4 border-blue-800"
                : "text-gray-700 hover:bg-blue-100 hover:text-blue-700"
        }`;

    return (
        <nav
            className="
        w-72 max-w-[85vw] bg-white h-full p-6
        md:w-64 md:max-w-none md:p-6 md:border-r md:border-blue-200
      "
            role="navigation"
            aria-label="Barra lateral"
        >
            {/* Header visual con imagen */}
            <button
                onClick={() => go("/main")}
                className="w-full group mb-6 text-left"
                aria-label="Ir al dashboard"
            >
                <div className="relative overflow-hidden rounded-2xl border border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 p-3 flex items-center gap-3 transition-shadow group-hover:shadow">
                    <img
                        src="https://res.cloudinary.com/dkpuiyovk/image/upload/v1757193366/pngwing.com_48_yedcvl.png"
                        alt="ClassDiagram EA"
                        loading="lazy"
                        className="h-10 w-10 sm:h-12 sm:w-12 object-contain drop-shadow-sm"
                    />
                    <div className="leading-tight">
                        <p className="text-sm sm:text-base font-semibold text-gray-800">
                            ClassDiagram EA
                        </p>
                        <p className="text-[11px] sm:text-xs text-gray-500">
                            Tus diagramas, organizados
                        </p>
                    </div>
                </div>
            </button>

            <div className="space-y-3 pb-4">
                <button onClick={() => go('/main')} className={navClass('/main')}>
                    <LayoutDashboard size={18} /> Dashboard
                </button>

                <button
                    onClick={() => go('/main/proyectos')}
                    className={navClass('/main/proyectos')}
                >
                    <FolderKanban size={18} /> Mis Proyectos
                </button>

                <button
                    onClick={() => go('/main/colaboraciones')}
                    className={navClass('/main/colaboraciones')}
                >
                    <Users size={18} /> Colaboraciones
                </button>
            </div>

            <div className="pt-4 space-y-3 border-t border-blue-200">
                <button
                    onClick={() => go('/main/ajustes')}
                    className={navClass('/main/ajustes')}
                >
                    <Settings size={18} /> Ajustes
                </button>
            </div>
        </nav>
    );
}
